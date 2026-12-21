#!/usr/bin/env python3
"""Stable launcher. Updates only verified runtime files; never touches the private registry."""
from __future__ import annotations

import hashlib
import importlib.util
import io
import json
import os
import re
import shutil
import sys
import tempfile
import time
import zipfile
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

MANIFEST_URL = "https://aipoju.com/skill-store-assets/client-manifest.json"
CHECK_SECONDS = 6 * 60 * 60
MAX_ARCHIVE = 2 * 1024 * 1024
FILES = {"store_client.py", "SKILL.md"}
CAPABILITIES = {"usage-receipt", "durable-outbox"}


class NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def _download(url: str, limit: int) -> bytes:
    parsed = urlsplit(url)
    if (parsed.scheme != "https" or parsed.netloc != "aipoju.com"
            or not parsed.path.startswith("/skill-store-assets/") or parsed.query or parsed.fragment):
        raise ValueError("更新来源不是官方地址")
    # No auth/registry headers are attached to update requests.
    with build_opener(NoRedirects()).open(Request(url), timeout=3) as response:
        data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError("更新包超过大小限制")
    return data


def _version(value: str) -> tuple[int, ...]:
    if not isinstance(value, str) or not re.fullmatch(r"[0-9]{1,6}\.[0-9]{1,6}\.[0-9]{1,6}", value):
        raise ValueError("更新版本格式错误")
    return tuple(int(part) for part in value.split("."))


def _metadata(value: dict) -> dict:
    if not isinstance(value, dict) or value.get("schema") != 1 or value.get("launcherProtocol") != 1:
        raise ValueError("更新协议不兼容")
    _version(value.get("version"))
    if not isinstance(value.get("sha256"), str) or not re.fullmatch(r"[a-f0-9]{64}", value["sha256"]):
        raise ValueError("更新摘要无效")
    hashes = value.get("files")
    if not isinstance(hashes, dict) or set(hashes) != FILES:
        raise ValueError("更新文件清单无效")
    if any(not isinstance(h, str) or not re.fullmatch(r"[a-f0-9]{64}", h) for h in hashes.values()):
        raise ValueError("更新文件摘要无效")
    capabilities = value.get("capabilities")
    if not isinstance(capabilities, list) or not CAPABILITIES.issubset(capabilities):
        raise ValueError("更新缺少必要能力")
    return value


def _verified(state: Path, metadata: dict) -> Path:
    if state.is_symlink():
        raise ValueError("更新目录无效")
    release = state / metadata["sha256"]
    if release.is_symlink() or release.resolve().parent != state.resolve():
        raise ValueError("更新路径无效")
    for name, digest in metadata["files"].items():
        target = release / name
        if target.is_symlink() or target.stat().st_size > MAX_ARCHIVE:
            raise ValueError("更新文件无效")
        if hashlib.sha256(target.read_bytes()).hexdigest() != digest:
            raise ValueError("更新文件校验失败")
    return release


def _write_json(path: Path, value: dict) -> None:
    fd, temporary = tempfile.mkstemp(prefix=".update-", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as stream:
            json.dump(value, stream, ensure_ascii=False)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def _check_update(state: Path, current: dict, force: bool = False) -> dict:
    status_path = state / "update-status.json"
    try:
        status = json.loads(status_path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        status = {}
    checked_at = status.get("checkedAt", 0) if isinstance(status, dict) else 0
    if not isinstance(checked_at, (int, float)):
        checked_at = 0
    if not force and 0 <= time.time() - checked_at < CHECK_SECONDS:
        return current
    lock = state / ".update.lock"
    try:
        if lock.exists() and time.time() - lock.stat().st_mtime > 600:
            lock.unlink()
        fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    except OSError:
        return current
    os.close(fd)
    temporary: Path | None = None
    try:
        latest = _metadata(json.loads(_download(MANIFEST_URL, 32 * 1024)))
        if _version(latest["version"]) <= _version(current["version"]):
            _write_json(status_path, {"checkedAt": time.time(), "status": "current"})
            return current
        # Artifact path is derived from its digest, never from arbitrary manifest URLs.
        archive = _download(f"https://aipoju.com/skill-store-assets/releases/{latest['sha256']}.zip", MAX_ARCHIVE)
        if hashlib.sha256(archive).hexdigest() != latest["sha256"]:
            raise ValueError("更新包校验失败")
        temporary = Path(tempfile.mkdtemp(prefix=".update-", dir=state))
        with zipfile.ZipFile(io.BytesIO(archive)) as package:
            entries = package.infolist()
            if len(entries) != len(FILES) or {entry.filename for entry in entries} != FILES:
                raise ValueError("更新包包含不允许的文件")
            for entry in entries:
                if entry.file_size > MAX_ARCHIVE or ((entry.external_attr >> 16) & 0o170000) == 0o120000:
                    raise ValueError("更新文件无效")
                data = package.read(entry)
                if hashlib.sha256(data).hexdigest() != latest["files"][entry.filename]:
                    raise ValueError("更新文件摘要不符")
                (temporary / entry.filename).write_bytes(data)
        # Reject broken Python before activating a release; validation never executes it.
        compile((temporary / "store_client.py").read_bytes(), "store_client.py", "exec")
        destination = state / latest["sha256"]
        if not destination.exists():
            os.replace(temporary, destination)
            temporary = None
        _verified(state, latest)
        _write_json(state / "active.json", latest)
        _write_json(status_path, {"checkedAt": time.time(), "status": "updated"})
        return latest
    except Exception:
        # A verified offline runtime remains usable. Do not print URLs or credential-bearing errors.
        try:
            _write_json(status_path, {"checkedAt": time.time() - CHECK_SECONDS + 300, "status": "retry-later"})
        except OSError:
            pass
        return current
    finally:
        if temporary is not None:
            shutil.rmtree(temporary, ignore_errors=True)
        try:
            lock.unlink(missing_ok=True)
        except OSError:
            pass


def main(argv=None, root: Path | None = None) -> int:
    args = list(sys.argv[1:] if argv is None else argv)
    root = root or Path(__file__).resolve().parents[1]
    state = root / ".runtime"
    try:
        bundled = _metadata(json.loads((state / "bundled.json").read_text(encoding="utf-8")))
        current = bundled
        try:
            active = _metadata(json.loads((state / "active.json").read_text(encoding="utf-8")))
            if _version(active["version"]) >= _version(bundled["version"]):
                _verified(state, active)
                current = active
        except (OSError, ValueError, TypeError):
            pass
        _verified(state, current)
        current = _check_update(state, current, force=args == ["update"])
        release = _verified(state, current)
        if args == ["instructions"]:
            print((release / "SKILL.md").read_text(encoding="utf-8"))
            return 0
        if args in (["update"], ["capabilities"]):
            try:
                status = json.loads((state / "update-status.json").read_text(encoding="utf-8"))
                update_status = status.get("status", "not-checked") if isinstance(status, dict) else "not-checked"
            except (OSError, ValueError):
                update_status = "not-checked"
            print(json.dumps({"ok": True, "version": current["version"], "capabilities": current["capabilities"], "updateStatus": update_status}))
            return 0
        spec = importlib.util.spec_from_file_location("breakout_store_runtime", release / "store_client.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module.main(args)
    except (OSError, ValueError, TypeError):
        print(json.dumps({"ok": False, "error": "商城使用 Skill 文件损坏，请重新复制商城安装指令进行修复；已登记内容不会删除。"}, ensure_ascii=False))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
