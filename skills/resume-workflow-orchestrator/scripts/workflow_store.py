from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import tempfile
import uuid
import zipfile
import zlib
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from xml.etree import ElementTree as ET


PROJECT_DIRS = (
    "JD档案",
    "个人事实库",
    "原始简历",
    "文字确认稿",
    "定制简历",
    "归档",
)

WORKFLOW_STATES = (
    "NEW",
    "JD_RECEIVED",
    "JD_INPUT_INCOMPLETE",
    "JD_ARCHIVED",
    "CLASSIFICATION_PENDING",
    "PROFILE_READY",
    "PROFILE_MERGE_PENDING",
    "RESUME_PARSED",
    "INTERVIEWING",
    "FACT_CONFIRMATION_PENDING",
    "TEXT_DRAFT_READY",
    "TEXT_APPROVED",
    "VISUAL_PLAN_READY",
    "LAYOUT_CHANGE_PENDING",
    "WORD_GENERATED",
    "VISUAL_REFINEMENT",
    "WORD_VERIFICATION_FAILED",
    "VERIFIED",
)

STATE_TRANSITIONS = {
    "NEW": {"JD_RECEIVED"},
    "JD_RECEIVED": {"JD_INPUT_INCOMPLETE", "JD_ARCHIVED", "CLASSIFICATION_PENDING"},
    "JD_INPUT_INCOMPLETE": {"JD_RECEIVED"},
    "JD_ARCHIVED": {"JD_RECEIVED", "CLASSIFICATION_PENDING", "PROFILE_READY", "RESUME_PARSED"},
    "CLASSIFICATION_PENDING": {"JD_ARCHIVED", "PROFILE_READY"},
    "PROFILE_READY": {"JD_RECEIVED", "PROFILE_MERGE_PENDING", "RESUME_PARSED"},
    "PROFILE_MERGE_PENDING": {"PROFILE_READY", "RESUME_PARSED"},
    "RESUME_PARSED": {"INTERVIEWING", "TEXT_DRAFT_READY"},
    "INTERVIEWING": {"FACT_CONFIRMATION_PENDING", "TEXT_DRAFT_READY"},
    "FACT_CONFIRMATION_PENDING": {"INTERVIEWING", "TEXT_DRAFT_READY"},
    "TEXT_DRAFT_READY": {"INTERVIEWING", "TEXT_APPROVED"},
    "TEXT_APPROVED": {"TEXT_DRAFT_READY", "VISUAL_PLAN_READY"},
    "VISUAL_PLAN_READY": {"LAYOUT_CHANGE_PENDING", "WORD_GENERATED"},
    "LAYOUT_CHANGE_PENDING": {"VISUAL_PLAN_READY", "WORD_GENERATED"},
    "WORD_GENERATED": {"VISUAL_REFINEMENT", "WORD_VERIFICATION_FAILED", "VERIFIED"},
    "VISUAL_REFINEMENT": {"WORD_GENERATED", "WORD_VERIFICATION_FAILED", "VERIFIED"},
    "WORD_VERIFICATION_FAILED": {"VISUAL_REFINEMENT", "WORD_GENERATED"},
    "VERIFIED": {"JD_RECEIVED", "TEXT_DRAFT_READY"},
}


def load_json(path: Path) -> dict[str, Any]:
    payload = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(payload, dict):
        raise ValueError(f"Expected JSON object in {path}")
    return payload


def atomic_write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    backups = path.parent / "backups"
    backups.mkdir(parents=True, exist_ok=True)
    if path.exists():
        shutil.copy2(path, backups / f"{path.name}.bak")
    fd, temp_name = tempfile.mkstemp(prefix=f".{path.name}.", suffix=".tmp", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as handle:
            json.dump(payload, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temp_name, path)
    finally:
        if os.path.exists(temp_name):
            os.unlink(temp_name)


def _write_if_missing(path: Path, payload: dict[str, Any]) -> None:
    if not path.exists():
        atomic_write_json(path, payload)


def init_project(root: Path, assets_dir: Path) -> dict[str, Path]:
    root = root.resolve()
    root.mkdir(parents=True, exist_ok=True)
    metadata = root / ".resume-workflow"
    metadata.mkdir(exist_ok=True)
    (metadata / "backups").mkdir(exist_ok=True)
    paths = {"root": root, "metadata": metadata}
    for name in PROJECT_DIRS:
        directory = root / name
        directory.mkdir(exist_ok=True)
        paths[name] = directory

    _write_if_missing(
        metadata / "manifest.json",
        {"schema_version": 1, "batches": [], "jds": [], "confirmed_facts": [], "resume_versions": []},
    )
    _write_if_missing(metadata / "state.json", {"schema_version": 1, "state": "NEW", "context": {}})
    _write_if_missing(metadata / "pending-index-updates.json", {"schema_version": 1, "updates": [], "acknowledged": []})
    templates = {
        assets_dir / "JD总表.xlsx": root / "JD档案" / "JD总表.xlsx",
        assets_dir / "已确认事实.xlsx": root / "个人事实库" / "已确认事实.xlsx",
    }
    for source, destination in templates.items():
        if source.is_file() and not destination.exists():
            shutil.copy2(source, destination)
    return paths


def _queue_path(root_or_queue: Path) -> Path:
    if root_or_queue.name == "pending-index-updates.json":
        return root_or_queue
    return root_or_queue / ".resume-workflow" / "pending-index-updates.json"


def _queued_update_id(item: Any) -> str | None:
    """Read both current object acknowledgements and legacy string entries."""
    if isinstance(item, dict):
        value = item.get("update_id")
        return str(value) if value is not None else None
    if isinstance(item, str):
        return item
    return None


def queue_index_update(
    root_or_queue: Path,
    update: dict[str, Any] | str,
    payload: dict[str, Any] | None = None,
) -> str:
    queue_path = _queue_path(root_or_queue)
    if isinstance(update, str):
        record_type = update
        update_payload = payload or {}
    else:
        record_type = str(update.get("record_type", "unknown"))
        update_payload = dict(update.get("payload", update))
    queue = load_json(queue_path)
    updates = queue.setdefault("updates", [])
    if not isinstance(updates, list):
        raise ValueError(f"Expected updates list in {queue_path}")
    identity = json.dumps({"record_type": record_type, "payload": update_payload}, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    update_id = f"IDX-{hashlib.sha256(identity.encode('utf-8')).hexdigest()[:16].upper()}"
    if any(_queued_update_id(item) == update_id for item in updates):
        return update_id
    if any(_queued_update_id(item) == update_id for item in queue.setdefault("acknowledged", [])):
        return update_id
    updates.append(
        {
            "update_id": update_id,
            "record_type": record_type,
            "payload": update_payload,
            "queued_at": datetime.now(timezone.utc).isoformat(),
        }
    )
    atomic_write_json(queue_path, queue)
    return update_id


def ack_index_update(root_or_queue: Path, update_id: str) -> bool:
    queue_path = _queue_path(root_or_queue)
    queue = load_json(queue_path)
    updates = queue.get("updates", [])
    matched = [item for item in updates if item.get("update_id") == update_id]
    remaining = [item for item in updates if item.get("update_id") != update_id]
    if len(remaining) == len(updates):
        return False
    queue["updates"] = remaining
    acknowledged = queue.setdefault("acknowledged", [])
    if not any(_queued_update_id(item) == update_id for item in acknowledged):
        acknowledged.append({"update_id": update_id, "record_type": matched[0].get("record_type"), "acknowledged_at": datetime.now(timezone.utc).isoformat()})
    atomic_write_json(queue_path, queue)
    return True


def transition_state(root: Path, next_state: str, context: dict[str, Any] | None = None) -> dict[str, Any]:
    if next_state not in WORKFLOW_STATES:
        raise ValueError(f"Unknown state: {next_state}")
    state_path = root / ".resume-workflow" / "state.json"
    current = load_json(state_path)
    current_state = current.get("state", "NEW")
    supplied = context or {}
    evidence = current.setdefault("evidence", {})
    if next_state == "WORD_GENERATED" and context and context.get("force"):
        raise ValueError("TEXT_APPROVED is a required state transition; it cannot be forced")
    if next_state not in STATE_TRANSITIONS.get(current_state, set()):
        raise ValueError(f"Illegal transition: {current_state} -> {next_state}")
    if next_state == "TEXT_DRAFT_READY":
        if not supplied.get("displayed_to_user") or not supplied.get("draft_path"):
            raise ValueError("TEXT_DRAFT_READY requires a complete displayed draft")
        draft = _project_path(root, supplied["draft_path"], "draft_path")
        if not draft.is_file():
            raise ValueError("displayed draft file does not exist")
        evidence["text_draft"] = {
            "path": str(draft.relative_to(root.resolve())),
            "sha256": _file_hash(draft),
            "displayed_at": datetime.now(timezone.utc).isoformat(),
        }
        evidence.pop("text_approval", None)
    elif next_state == "TEXT_APPROVED":
        if not supplied.get("confirmed_by_user") or not str(supplied.get("confirmation_text", "")).strip():
            raise ValueError("TEXT_APPROVED requires explicit user confirmation")
        draft_evidence = evidence.get("text_draft")
        if not draft_evidence:
            raise ValueError("No displayed draft is available for approval")
        draft = root / draft_evidence["path"]
        if _file_hash(draft) != draft_evidence["sha256"]:
            raise ValueError("Draft changed after it was displayed")
        evidence["text_approval"] = {
            "draft_sha256": draft_evidence["sha256"],
            "confirmed_at": datetime.now(timezone.utc).isoformat(),
            "confirmation_text_sha256": hashlib.sha256(supplied["confirmation_text"].encode("utf-8")).hexdigest(),
        }
    elif next_state == "VISUAL_PLAN_READY":
        if not supplied.get("visual_plan_complete"):
            raise ValueError("VISUAL_PLAN_READY requires a completed visual plan")
        _validate_current_text_approval(root, evidence)
        evidence["visual_plan"] = {"completed_at": datetime.now(timezone.utc).isoformat()}
    elif next_state == "LAYOUT_CHANGE_PENDING":
        evidence["layout_change"] = {"approved": False, "reason": supplied.get("reason", "")}
    elif next_state == "WORD_GENERATED":
        _validate_current_text_approval(root, evidence)
        if current_state == "LAYOUT_CHANGE_PENDING" and not supplied.get("layout_approved"):
            raise ValueError("Major layout change requires explicit approval")
        output = _project_path(root, supplied.get("output_path", ""), "output_path")
        if not output.is_file() or output.suffix.lower() != ".docx":
            raise ValueError("WORD_GENERATED requires an existing .docx output_path")
        try:
            output.relative_to((root / "定制简历").resolve())
        except ValueError as exc:
            raise ValueError("Word output must be inside 定制简历, never 原始简历") from exc
        if not _is_valid_docx(output):
            raise ValueError("WORD_GENERATED requires a valid OOXML .docx")
        approved_text = (root / evidence["text_draft"]["path"]).read_text(encoding="utf-8")
        if _normalize_resume_text(_extract_docx_text(output)) != _normalize_resume_text(approved_text):
            raise ValueError("Word content does not match the approved text draft")
        evidence["word_output"] = {"path": str(output.relative_to(root.resolve())), "sha256": _file_hash(output)}
    elif next_state == "VERIFIED":
        word = evidence.get("word_output", {})
        word_path = root / word.get("path", "__missing__")
        if not word_path.is_file() or not _is_valid_docx(word_path) or _file_hash(word_path) != word.get("sha256"):
            raise ValueError("Word output is missing, invalid, or changed since generation")
        previews = supplied.get("preview_paths", [])
        rendered_pages = supplied.get("rendered_pages", 0)
        required = rendered_pages > 0 and len(previews) == rendered_pages and supplied.get("content_extraction_passed") is True and supplied.get("visual_passed") is True
        if not required:
            raise ValueError("VERIFIED requires rendered pages, content extraction, and visual checks to pass")
        preview_evidence = []
        for item in previews:
            preview = _project_path(root, item, "preview_path")
            if not preview.is_file() or not _is_valid_image(preview):
                raise ValueError("Each rendered page requires an existing image preview")
            preview_evidence.append({"path": str(preview.relative_to(root.resolve())), "sha256": _file_hash(preview)})
        extraction = _project_path(root, supplied.get("extraction_path", ""), "extraction_path")
        if not extraction.is_file() or not extraction.read_text(encoding="utf-8").strip():
            raise ValueError("Content extraction evidence must be a non-empty UTF-8 text file")
        extracted_text = extraction.read_text(encoding="utf-8")
        approved_text = (root / evidence["text_draft"]["path"]).read_text(encoding="utf-8")
        word_text = _extract_docx_text(word_path)
        normalized = {_normalize_resume_text(value) for value in (extracted_text, approved_text, word_text)}
        if len(normalized) != 1 or not next(iter(normalized)):
            raise ValueError("Extracted text, Word content, and approved draft do not match")
        evidence["verification"] = {
            **supplied,
            "preview_evidence": preview_evidence,
            "extraction_sha256": _file_hash(extraction),
            "verified_at": datetime.now(timezone.utc).isoformat(),
        }
    history = current.setdefault("history", [])
    history.append({"from": current_state, "to": next_state, "at": datetime.now(timezone.utc).isoformat()})
    current["state"] = next_state
    current["context"] = supplied
    atomic_write_json(state_path, current)
    return current


def save_pending_fact(root: Path, fact: dict[str, Any]) -> None:
    if not fact.get("fact_id") or not fact.get("ability_point"):
        raise ValueError("Pending fact requires fact_id and ability_point")
    atomic_write_json(root / ".resume-workflow" / "pending-fact.json", fact)


def confirm_pending_fact(root: Path, confirmation_text: str) -> dict[str, Any]:
    metadata = root / ".resume-workflow"
    state = load_json(metadata / "state.json").get("state")
    if state != "FACT_CONFIRMATION_PENDING":
        raise ValueError("Fact confirmation requires FACT_CONFIRMATION_PENDING state")
    if not confirmation_text.strip():
        raise ValueError("explicit user confirmation text is required")
    pending_path = metadata / "pending-fact.json"
    fact = load_json(pending_path)
    if fact.get("number_status") == "unconfirmed":
        raise ValueError("Unconfirmed numeric estimate cannot be confirmed")
    fact["confirmed_by_user"] = True
    fact["confirmed_at"] = datetime.now(timezone.utc).isoformat()
    fact["confirmation_summary_sha256"] = hashlib.sha256(confirmation_text.strip().encode("utf-8")).hexdigest()
    confirmation_token = uuid.uuid4().hex
    fact["confirmation_token"] = confirmation_token
    atomic_write_json(pending_path, fact)
    state_path = metadata / "state.json"
    state_payload = load_json(state_path)
    state_payload.setdefault("evidence", {})["fact_confirmation"] = {
        "fact_id": fact["fact_id"],
        "confirmation_token": confirmation_token,
        "confirmed_at": fact["confirmed_at"],
    }
    atomic_write_json(state_path, state_payload)
    return fact


def promote_pending_fact(root: Path) -> dict[str, Any]:
    metadata = root / ".resume-workflow"
    pending_path = metadata / "pending-fact.json"
    fact = load_json(pending_path)
    state = load_json(metadata / "state.json").get("state")
    if state != "FACT_CONFIRMATION_PENDING" or fact.get("confirmed_by_user") is not True or not fact.get("confirmed_at"):
        raise ValueError("Cannot promote fact without explicit user confirmation")
    if fact.get("number_status") == "unconfirmed":
        raise ValueError("Cannot promote an unconfirmed numeric estimate")
    state_payload = load_json(metadata / "state.json")
    confirmation = state_payload.get("evidence", {}).get("fact_confirmation", {})
    if confirmation.get("fact_id") != fact.get("fact_id") or confirmation.get("confirmation_token") != fact.get("confirmation_token"):
        raise ValueError("Cannot promote fact without the explicit confirmation action")
    manifest_path = metadata / "manifest.json"
    manifest = load_json(manifest_path)
    facts = manifest.setdefault("confirmed_facts", [])
    if not any(item.get("fact_id") == fact.get("fact_id") for item in facts):
        facts.append(fact)
        atomic_write_json(manifest_path, manifest)
    queue_index_update(root, {"record_type": "fact", "payload": fact})
    pending_path.unlink(missing_ok=True)
    state_payload.get("evidence", {}).pop("fact_confirmation", None)
    atomic_write_json(metadata / "state.json", state_payload)
    return fact


def discard_pending_fact(root: Path) -> None:
    (root / ".resume-workflow" / "pending-fact.json").unlink(missing_ok=True)
    state_path = root / ".resume-workflow" / "state.json"
    if state_path.exists():
        state = load_json(state_path)
        state.get("evidence", {}).pop("fact_confirmation", None)
        atomic_write_json(state_path, state)


def record_no_experience(root: Path, ability_point: str) -> None:
    if not ability_point.strip():
        raise ValueError("ability_point is required")
    discard_pending_fact(root)
    state_path = root / ".resume-workflow" / "state.json"
    state = load_json(state_path)
    skipped = state.setdefault("evidence", {}).setdefault("skipped_ability_points", [])
    if ability_point not in skipped:
        skipped.append(ability_point)
    atomic_write_json(state_path, state)


def normalize_jd_text(text: str) -> str:
    return re.sub(r"\s+", "", text).casefold()


def fingerprint_jd(text: str, company: str, title: str) -> str:
    normalized = "\n".join((company.strip().casefold(), title.strip().casefold(), normalize_jd_text(text)))
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def _file_hash(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _is_valid_docx(path: Path) -> bool:
    try:
        with zipfile.ZipFile(path) as archive:
            names = set(archive.namelist())
            required = {"[Content_Types].xml", "_rels/.rels", "word/document.xml", "word/_rels/document.xml.rels"}
            if not required <= names:
                return False
            content_types = ET.fromstring(archive.read("[Content_Types].xml"))
            overrides = [node.attrib.get("PartName") for node in content_types]
            package_rels = ET.fromstring(archive.read("_rels/.rels"))
            has_document_relation = any(rel.attrib.get("Target") == "word/document.xml" for rel in package_rels)
            document = ET.fromstring(archive.read("word/document.xml"))
            return "/word/document.xml" in overrides and has_document_relation and document.tag.endswith("document") and any(node.tag.endswith("body") for node in document)
    except (OSError, zipfile.BadZipFile, ET.ParseError):
        return False


def _extract_docx_text(path: Path) -> str:
    with zipfile.ZipFile(path) as archive:
        document = ET.fromstring(archive.read("word/document.xml"))
        return "".join(node.text or "" for node in document.iter() if node.tag.endswith("}t"))


def _normalize_resume_text(text: str) -> str:
    normalized_lines = []
    for line in text.splitlines():
        line = re.sub(r"^\s*(?:#{1,6}\s*|[-*•]\s+)", "", line)
        line = line.replace("**", "").replace("__", "").replace("`", "")
        normalized_lines.append(re.sub(r"\s+", "", line))
    return "".join(normalized_lines).casefold()


def _is_valid_image(path: Path) -> bool:
    data = path.read_bytes()
    if path.suffix.lower() != ".png" or not data.startswith(b"\x89PNG\r\n\x1a\n"):
        return False
    offset = 8
    chunks: list[tuple[bytes, bytes]] = []
    try:
        while offset + 12 <= len(data):
            length = int.from_bytes(data[offset : offset + 4], "big")
            chunk_type = data[offset + 4 : offset + 8]
            end = offset + 12 + length
            if end > len(data):
                return False
            payload = data[offset + 8 : offset + 8 + length]
            expected_crc = int.from_bytes(data[offset + 8 + length : end], "big")
            if zlib.crc32(chunk_type + payload) & 0xFFFFFFFF != expected_crc:
                return False
            chunks.append((chunk_type, payload))
            offset = end
            if chunk_type == b"IEND":
                break
        if offset != len(data) or not chunks or chunks[0][0] != b"IHDR" or chunks[-1][0] != b"IEND":
            return False
        ihdr = chunks[0][1]
        if len(ihdr) != 13:
            return False
        width = int.from_bytes(ihdr[0:4], "big")
        height = int.from_bytes(ihdr[4:8], "big")
        bit_depth, color_type, compression, filter_method, interlace = ihdr[8:13]
        channels = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}.get(color_type)
        if width <= 0 or height <= 0 or channels is None or compression != 0 or filter_method != 0 or interlace != 0:
            return False
        compressed = b"".join(payload for chunk_type, payload in chunks if chunk_type == b"IDAT")
        if not compressed:
            return False
        raw = zlib.decompress(compressed)
        row_bytes = (width * channels * bit_depth + 7) // 8
        return len(raw) == height * (row_bytes + 1)
    except (ValueError, zlib.error):
        return False


def _project_path(root: Path, candidate: str | Path, label: str) -> Path:
    if not candidate:
        raise ValueError(f"{label} is required")
    root_resolved = root.resolve()
    path = Path(candidate)
    resolved = (path if path.is_absolute() else root_resolved / path).resolve()
    try:
        resolved.relative_to(root_resolved)
    except ValueError as exc:
        raise ValueError(f"{label} must stay inside the project root") from exc
    return resolved


def _validate_current_text_approval(root: Path, evidence: dict[str, Any]) -> None:
    draft = evidence.get("text_draft")
    approval = evidence.get("text_approval")
    if not draft or not approval or approval.get("draft_sha256") != draft.get("sha256"):
        raise ValueError("TEXT_APPROVED evidence is missing or stale")
    if _file_hash(root / draft["path"]) != approval["draft_sha256"]:
        raise ValueError("Draft changed after approval")


def _copy_sources(root: Path, batch_id: str, source_paths: list[Path]) -> list[str]:
    if not re.fullmatch(r"BATCH-\d{8}-\d{2}", batch_id):
        raise ValueError("batch_id must match BATCH-YYYYMMDD-NN")
    destination = _project_path(root, Path("JD档案") / batch_id / "01_原始截图", "batch_id")
    destination.mkdir(parents=True, exist_ok=True)
    saved: list[str] = []
    for source in source_paths:
        digest = hashlib.sha256(source.read_bytes()).hexdigest()
        target = destination / f"{digest}{source.suffix.lower()}"
        if not target.exists():
            shutil.copy2(source, target)
        saved.append(str(target.relative_to(root)))
    return saved


def _next_jd_id(manifest: dict[str, Any]) -> str:
    date = datetime.now().strftime("%Y%m%d")
    prefix = f"JD-{date}-"
    numbers = [int(item["jd_id"].rsplit("-", 1)[1]) for item in manifest.get("jds", []) if item.get("jd_id", "").startswith(prefix)]
    return f"{prefix}{max(numbers, default=0) + 1:03d}"


def register_jd(root: Path, record: dict[str, Any], source_paths: list[Path]) -> dict[str, Any]:
    required = ("batch_id", "company", "title", "text")
    if any(key not in record for key in required):
        raise ValueError(f"JD record requires: {', '.join(required)}")
    if not re.fullmatch(r"BATCH-\d{8}-\d{2}", str(record["batch_id"])):
        raise ValueError("batch_id must match BATCH-YYYYMMDD-NN")
    if record.get("input_complete", True) and (
        record.get("analysis_complete") is not True
        or not record.get("classification")
        or not record.get("classification_basis")
        or "is_outlier" not in record
    ):
        raise ValueError("Complete JD registration requires analysis, classification, basis, and outlier decision")
    if not source_paths or any(not path.is_file() for path in source_paths):
        raise ValueError("All JD source paths must exist")
    metadata = root / ".resume-workflow"
    manifest_path = metadata / "manifest.json"
    manifest = load_json(manifest_path)
    fingerprint = fingerprint_jd(record["text"], record["company"], record["title"])
    for existing in manifest.get("jds", []):
        if existing.get("fingerprint") == fingerprint:
            queue_index_update(root, {"record_type": "jd", "payload": existing})
            return {"status": "duplicate", **existing}
        if existing.get("company") == record["company"] and existing.get("title") == record["title"]:
            return {"status": "needs_review", "existing_jd_id": existing["jd_id"], "fingerprint": fingerprint}

    state = load_json(metadata / "state.json").get("state", "NEW")
    manages_main_state = state in {"NEW", "JD_RECEIVED", "JD_INPUT_INCOMPLETE", "JD_ARCHIVED", "CLASSIFICATION_PENDING", "PROFILE_READY", "VERIFIED"}
    if manages_main_state and "JD_RECEIVED" in STATE_TRANSITIONS.get(state, set()):
        transition_state(root, "JD_RECEIVED", {"batch_id": record["batch_id"]})
    jd_id = _next_jd_id(manifest)
    saved = _copy_sources(root, record["batch_id"], source_paths)
    entry = {
        **record,
        "jd_id": jd_id,
        "fingerprint": fingerprint,
        "source_paths": saved,
        "include_in_profile": not bool(record.get("is_outlier", False)),
        "lifecycle": "incomplete" if record.get("input_complete", True) is False else "archived",
    }
    batch_root = root / "JD档案" / record["batch_id"]
    text_dir = batch_root / "02_JD原文"
    analysis_dir = batch_root / "03_单份分析"
    profile_path = batch_root / "04_通用岗位画像.md"
    outlier_dir = batch_root / "05_离群JD"
    for directory in (text_dir, analysis_dir, outlier_dir):
        directory.mkdir(parents=True, exist_ok=True)
    if not profile_path.exists():
        profile_path.write_text("# 本批通用岗位画像\n\n尚未生成。离群 JD 不参与统计。\n", encoding="utf-8")
    (text_dir / f"{jd_id}.txt").write_text(record["text"], encoding="utf-8")
    analysis_payload = {
        "jd_id": jd_id,
        "classification": record.get("classification"),
        "classification_basis": record.get("classification_basis"),
        "is_outlier": record.get("is_outlier"),
        "include_in_profile": entry["include_in_profile"],
    }
    atomic_write_json(analysis_dir / f"{jd_id}.json", analysis_payload)
    if record.get("is_outlier"):
        atomic_write_json(outlier_dir / f"{jd_id}.json", analysis_payload)
    manifest.setdefault("jds", []).append(entry)
    atomic_write_json(manifest_path, manifest)
    if record.get("input_complete", True) is False:
        if manages_main_state:
            transition_state(root, "JD_INPUT_INCOMPLETE", {"jd_id": jd_id, "missing": record.get("missing", "未说明")})
        return {"status": "incomplete", **entry}
    if manages_main_state:
        transition_state(root, "JD_ARCHIVED", {"jd_id": jd_id})
    queue_index_update(root, {"record_type": "jd", "payload": entry})
    return {"status": "registered", **entry}


def attach_supplement(root: Path, jd_id: str, source_paths: list[Path]) -> dict[str, Any]:
    manifest_path = root / ".resume-workflow" / "manifest.json"
    manifest = load_json(manifest_path)
    for entry in manifest.get("jds", []):
        if entry.get("jd_id") == jd_id:
            additions = _copy_sources(root, entry["batch_id"], source_paths)
            entry["source_paths"] = list(dict.fromkeys(entry.get("source_paths", []) + additions))
            atomic_write_json(manifest_path, manifest)
            queue_index_update(root, {"record_type": "jd_supplement", "payload": {"jd_id": jd_id, "source_paths": additions}})
            return {"status": "supplemented", **entry}
    raise KeyError(f"Unknown JD: {jd_id}")


def _main() -> int:
    parser = argparse.ArgumentParser(description="Resume workflow project storage")
    sub = parser.add_subparsers(dest="command", required=True)
    init = sub.add_parser("init")
    init.add_argument("--root", type=Path, required=True)
    init.add_argument("--assets", type=Path, required=True)
    args = parser.parse_args()
    if args.command == "init":
        for label, path in init_project(args.root, args.assets).items():
            print(f"{label}: {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(_main())
