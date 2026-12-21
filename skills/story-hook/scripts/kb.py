#!/usr/bin/env python3
import argparse
import datetime as dt
import json
import os
import pathlib
import shutil
import sys
import tempfile


ROOT = pathlib.Path(__file__).resolve().parents[1]
DEFAULT_STATE = ROOT / "knowledge" / "state.json"
DEFAULT_CATALOG = ROOT / "references" / "hook-catalog.md"
DEFAULT_BACKUPS = ROOT / "knowledge" / "backups"

REQUIRED_ENTRY_FIELDS = (
    "id",
    "name",
    "status",
    "revision",
    "mechanism",
    "formula",
    "entry_method",
    "delayed_information",
    "tracking_question",
    "applicable_conditions",
    "inapplicable_conditions",
    "variable_slots",
    "fulfillment_requirements",
    "risk_notes",
    "source_summary",
    "evidence_status",
)
LIST_FIELDS = (
    "applicable_conditions",
    "inapplicable_conditions",
    "variable_slots",
    "fulfillment_requirements",
    "risk_notes",
)


def now_iso():
    return dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z")


def empty_state():
    return {"schema_version": 1, "revision": 0, "entries": []}


def _validate_state(data):
    if not isinstance(data, dict):
        raise ValueError("invalid knowledge state: root must be an object")
    if data.get("schema_version") != 1:
        raise ValueError("invalid knowledge state: unsupported schema_version")
    if not isinstance(data.get("revision"), int) or data["revision"] < 0:
        raise ValueError("invalid knowledge state: revision must be a non-negative integer")
    if not isinstance(data.get("entries"), list):
        raise ValueError("invalid knowledge state: entries must be a list")
    seen = set()
    for entry in data["entries"]:
        _validate_entry(entry, require_timestamps=True)
        if entry["id"] in seen:
            raise ValueError(f"invalid knowledge state: duplicate id {entry['id']}")
        seen.add(entry["id"])
    return data


def _validate_entry(entry, require_timestamps=False):
    if not isinstance(entry, dict):
        raise ValueError("entry must be an object")
    missing = [field for field in REQUIRED_ENTRY_FIELDS if field not in entry]
    if missing:
        raise ValueError("entry missing fields: " + ", ".join(missing))
    for field in REQUIRED_ENTRY_FIELDS:
        if field in LIST_FIELDS:
            continue
        if field == "revision":
            if not isinstance(entry[field], int) or entry[field] < 1:
                raise ValueError("entry revision must be a positive integer")
        elif not isinstance(entry[field], str) or not entry[field].strip():
            raise ValueError(f"entry field {field} must be a non-empty string")
    for field in LIST_FIELDS:
        value = entry[field]
        if not isinstance(value, list) or not value or not all(isinstance(item, str) and item.strip() for item in value):
            raise ValueError(f"entry field {field} must be a non-empty string list")
    if entry["status"] not in {"active", "inactive", "deprecated"}:
        raise ValueError("entry status must be active, inactive, or deprecated")
    if require_timestamps:
        for field in ("created_at", "updated_at"):
            if not isinstance(entry.get(field), str) or not entry[field].strip():
                raise ValueError(f"entry field {field} must be a non-empty string")
    return entry


def _load_state(path):
    path = pathlib.Path(path)
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f"invalid knowledge state: {exc}") from exc
    return _validate_state(data)


def _atomic_write_text(path, content):
    path = pathlib.Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    handle = tempfile.NamedTemporaryFile("w", encoding="utf-8", newline="\n", delete=False, dir=path.parent, prefix=path.name + ".", suffix=".tmp")
    temp_path = pathlib.Path(handle.name)
    try:
        with handle:
            handle.write(content)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temp_path, path)
    finally:
        if temp_path.exists():
            temp_path.unlink()


def _atomic_write_json(path, data):
    _atomic_write_text(path, json.dumps(data, ensure_ascii=False, indent=2) + "\n")


def _backup(path, backup_dir, revision):
    path = pathlib.Path(path)
    backup_dir = pathlib.Path(backup_dir)
    backup_dir.mkdir(parents=True, exist_ok=True)
    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    target = backup_dir / f"state-r{revision}-{stamp}.json"
    shutil.copyfile(path, target)
    return target


def _catalog_text(state):
    lines = [
        "# Story Hook 正式结构目录",
        "",
        "> 本文件由 `knowledge/state.json` 自动生成，只供阅读；不得手工作为权威数据修改。",
        "",
        f"知识库 revision：{state['revision']}",
        "",
    ]
    if not state["entries"]:
        lines.extend(["尚无已确认的正式 Hook 结构。", ""])
        return "\n".join(lines)
    for entry in sorted(state["entries"], key=lambda item: item["id"]):
        lines.extend(
            [
                f"## {entry['id']}｜{entry['name']}",
                "",
                f"- 状态：`{entry['status']}`",
                f"- 条目 revision：{entry['revision']}",
                f"- 核心机制：{entry['mechanism']}",
                f"- 结构公式：{entry['formula']}",
                f"- 进入方式：{entry['entry_method']}",
                f"- 延迟信息：{entry['delayed_information']}",
                f"- 追踪问题：{entry['tracking_question']}",
                f"- 适用条件：{'；'.join(entry['applicable_conditions'])}",
                f"- 不适用条件：{'；'.join(entry['inapplicable_conditions'])}",
                f"- 正文兑现：{'；'.join(entry['fulfillment_requirements'])}",
                f"- 风险：{'；'.join(entry['risk_notes'])}",
                f"- 证据状态：`{entry['evidence_status']}`",
                "",
            ]
        )
    return "\n".join(lines)


def initialize_empty(state_path=DEFAULT_STATE, catalog_path=DEFAULT_CATALOG):
    state_path = pathlib.Path(state_path)
    if state_path.exists():
        state = _load_state(state_path)
    else:
        state = empty_state()
        _atomic_write_json(state_path, state)
    _atomic_write_text(catalog_path, _catalog_text(state))
    return state


def check(state_path=DEFAULT_STATE):
    state = _load_state(state_path)
    return {
        "ok": True,
        "schema_version": state["schema_version"],
        "revision": state["revision"],
        "entries": len(state["entries"]),
        "active_entries": sum(entry["status"] == "active" for entry in state["entries"]),
    }


def render(state_path=DEFAULT_STATE, catalog_path=DEFAULT_CATALOG):
    state = _load_state(state_path)
    _atomic_write_text(catalog_path, _catalog_text(state))
    return {"ok": True, "entries": len(state["entries"]), "catalog": str(pathlib.Path(catalog_path))}


def approve(state_path, catalog_path, backup_dir, proposed_entry):
    state = _load_state(state_path)
    proposed = dict(proposed_entry)
    _validate_entry(proposed)

    existing_by_id = next((entry for entry in state["entries"] if entry["id"] == proposed["id"]), None)
    for entry in state["entries"]:
        if entry["id"] == proposed["id"]:
            continue
        if entry["name"].strip().casefold() == proposed["name"].strip().casefold():
            raise ValueError(f"duplicate name: {proposed['name']}")
        if entry["formula"].strip().casefold() == proposed["formula"].strip().casefold():
            raise ValueError(f"duplicate formula: {proposed['formula']}")

    timestamp = now_iso()
    if existing_by_id:
        if proposed["revision"] <= existing_by_id["revision"]:
            raise ValueError("updated entry revision must be greater than the existing revision")
        proposed["created_at"] = existing_by_id["created_at"]
        proposed["updated_at"] = timestamp
        index = state["entries"].index(existing_by_id)
        state["entries"][index] = proposed
    else:
        proposed["created_at"] = timestamp
        proposed["updated_at"] = timestamp
        state["entries"].append(proposed)

    backup = _backup(state_path, backup_dir, state["revision"])
    state["revision"] += 1
    _validate_state(state)
    _atomic_write_json(state_path, state)
    _atomic_write_text(catalog_path, _catalog_text(state))
    return {"ok": True, "id": proposed["id"], "revision": proposed["revision"], "state_revision": state["revision"], "backup": str(backup)}


def search(state_path, query):
    state = _load_state(state_path)
    needle = query.strip().casefold()
    if not needle:
        raise ValueError("search query must not be blank")
    matches = []
    for entry in state["entries"]:
        if entry["status"] != "active":
            continue
        haystack = json.dumps(entry, ensure_ascii=False).casefold()
        if needle in haystack:
            matches.append(entry)
    return sorted(matches, key=lambda item: item["id"])


def deactivate(state_path, catalog_path, backup_dir, entry_id):
    state = _load_state(state_path)
    entry = next((item for item in state["entries"] if item["id"] == entry_id), None)
    if entry is None:
        raise ValueError(f"unknown entry id: {entry_id}")
    if entry["status"] != "active":
        raise ValueError(f"entry is not active: {entry_id}")
    backup = _backup(state_path, backup_dir, state["revision"])
    entry["status"] = "inactive"
    entry["revision"] += 1
    entry["updated_at"] = now_iso()
    state["revision"] += 1
    _validate_state(state)
    _atomic_write_json(state_path, state)
    _atomic_write_text(catalog_path, _catalog_text(state))
    return {"ok": True, "id": entry_id, "status": "inactive", "revision": entry["revision"], "backup": str(backup)}


def _print_json(value):
    print(json.dumps(value, ensure_ascii=False, indent=2))


def build_parser():
    parser = argparse.ArgumentParser(description="Maintain the confirmed Story Hook knowledge base.")
    subparsers = parser.add_subparsers(dest="command", required=True)
    subparsers.add_parser("check")
    subparsers.add_parser("list")
    search_parser = subparsers.add_parser("search")
    search_parser.add_argument("query")
    approve_parser = subparsers.add_parser("approve")
    approve_parser.add_argument("file")
    deactivate_parser = subparsers.add_parser("deactivate")
    deactivate_parser.add_argument("id")
    subparsers.add_parser("render")
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    try:
        if args.command == "check":
            result = check()
        elif args.command == "list":
            result = _load_state(DEFAULT_STATE)["entries"]
        elif args.command == "search":
            result = search(DEFAULT_STATE, args.query)
        elif args.command == "approve":
            proposed = json.loads(pathlib.Path(args.file).read_text(encoding="utf-8"))
            result = approve(DEFAULT_STATE, DEFAULT_CATALOG, DEFAULT_BACKUPS, proposed)
        elif args.command == "deactivate":
            result = deactivate(DEFAULT_STATE, DEFAULT_CATALOG, DEFAULT_BACKUPS, args.id)
        else:
            result = render()
        _print_json(result)
        return 0
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        _print_json({"ok": False, "error": str(exc)})
        return 1


if __name__ == "__main__":
    sys.exit(main())

