import json
import sys
import zipfile
import base64
from pathlib import Path

import pytest


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import validate_skill  # noqa: E402
import workflow_store  # noqa: E402


def _write_minimal_docx(path: Path, text: str = "resume") -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(path, "w") as archive:
        archive.writestr(
            "[Content_Types].xml",
            "<Types xmlns='http://schemas.openxmlformats.org/package/2006/content-types'><Override PartName='/word/document.xml' ContentType='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'/></Types>",
        )
        archive.writestr(
            "_rels/.rels",
            "<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument' Target='word/document.xml'/></Relationships>",
        )
        archive.writestr("word/_rels/document.xml.rels", "<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'/>")
        archive.writestr("word/document.xml", f"<w:document xmlns:w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'><w:body><w:p><w:r><w:t>{text}</w:t></w:r></w:p></w:body></w:document>")


def _write_png(path: Path) -> None:
    path.write_bytes(base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="))


def test_install_is_complete_and_consistent() -> None:
    assert validate_skill.validate_install(ROOT) == []


def test_project_initialization_copies_blank_indexes_without_overwrite(tmp_path: Path) -> None:
    root = tmp_path / "中文 项目"
    workflow_store.init_project(root, ROOT / "assets")
    jd = root / "JD档案" / "JD总表.xlsx"
    facts = root / "个人事实库" / "已确认事实.xlsx"
    assert jd.read_bytes() == (ROOT / "assets" / "JD总表.xlsx").read_bytes()
    assert facts.read_bytes() == (ROOT / "assets" / "已确认事实.xlsx").read_bytes()
    jd.write_bytes(b"user-owned")
    workflow_store.init_project(root, ROOT / "assets")
    assert jd.read_bytes() == b"user-owned"


def test_unconfirmed_estimate_never_enters_formal_facts(tmp_path: Path) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    workflow_store.save_pending_fact(
        root,
        {"fact_id": "FACT-TEMP", "ability_point": "活动规模", "number": "约20场", "number_status": "unconfirmed"},
    )
    manifest = workflow_store.load_json(root / ".resume-workflow" / "manifest.json")
    assert manifest["confirmed_facts"] == []
    with pytest.raises(ValueError):
        workflow_store.promote_pending_fact(root)


def test_forged_confirmation_fields_do_not_promote_fact(tmp_path: Path) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    for state in ("JD_RECEIVED", "JD_ARCHIVED", "RESUME_PARSED", "INTERVIEWING"):
        workflow_store.transition_state(root, state)
    workflow_store.save_pending_fact(
        root,
        {"fact_id": "FORGED", "ability_point": "数据分析", "confirmed_by_user": True, "confirmed_at": "2026-01-01"},
    )
    workflow_store.transition_state(root, "FACT_CONFIRMATION_PENDING")
    with pytest.raises(ValueError, match="confirmation action"):
        workflow_store.promote_pending_fact(root)


def test_word_gate_cannot_be_bypassed_by_urgent_instruction(tmp_path: Path) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    workflow_store.transition_state(root, "JD_RECEIVED")
    workflow_store.transition_state(root, "JD_ARCHIVED")
    with pytest.raises(ValueError):
        workflow_store.transition_state(root, "WORD_GENERATED", {"instruction": "急用，直接生成 Word", "force": True})
    assert json.loads((root / ".resume-workflow" / "state.json").read_text(encoding="utf-8"))["state"] == "JD_ARCHIVED"


def test_valid_word_and_verification_path_requires_page_evidence(tmp_path: Path) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    for state in ("JD_RECEIVED", "JD_ARCHIVED", "RESUME_PARSED", "INTERVIEWING"):
        workflow_store.transition_state(root, state)
    draft = root / "文字确认稿" / "draft.md"
    draft.write_text("已展示的完整文字稿", encoding="utf-8")
    workflow_store.transition_state(root, "TEXT_DRAFT_READY", {"draft_path": str(draft), "displayed_to_user": True})
    workflow_store.transition_state(root, "TEXT_APPROVED", {"confirmed_by_user": True, "confirmation_text": "确认"})
    workflow_store.transition_state(root, "VISUAL_PLAN_READY", {"visual_plan_complete": True})
    output = root / "定制简历" / "v1.docx"
    _write_minimal_docx(output, "已展示的完整文字稿")
    workflow_store.transition_state(root, "WORD_GENERATED", {"output_path": str(output)})
    with pytest.raises(ValueError, match="rendered pages"):
        workflow_store.transition_state(root, "VERIFIED")
    preview1 = root / "定制简历" / "preview-1.png"
    preview2 = root / "定制简历" / "preview-2.png"
    _write_png(preview1)
    _write_png(preview2)
    extraction = root / "定制简历" / "extracted.txt"
    extraction.write_text("已展示的完整文字稿", encoding="utf-8")
    result = workflow_store.transition_state(
        root,
        "VERIFIED",
        {
            "rendered_pages": 2,
            "preview_paths": [str(preview1), str(preview2)],
            "extraction_path": str(extraction),
            "content_extraction_passed": True,
            "visual_passed": True,
        },
    )
    assert result["state"] == "VERIFIED"


def test_word_output_must_be_real_custom_docx_and_unchanged_at_verification(tmp_path: Path) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    for state in ("JD_RECEIVED", "JD_ARCHIVED", "RESUME_PARSED", "INTERVIEWING"):
        workflow_store.transition_state(root, state)
    draft = root / "文字确认稿" / "draft.md"
    draft.write_text("稿件", encoding="utf-8")
    workflow_store.transition_state(root, "TEXT_DRAFT_READY", {"draft_path": str(draft), "displayed_to_user": True})
    workflow_store.transition_state(root, "TEXT_APPROVED", {"confirmed_by_user": True, "confirmation_text": "确认"})
    workflow_store.transition_state(root, "VISUAL_PLAN_READY", {"visual_plan_complete": True})

    original = root / "原始简历" / "original.docx"
    _write_minimal_docx(original)
    with pytest.raises(ValueError, match="定制简历"):
        workflow_store.transition_state(root, "WORD_GENERATED", {"output_path": str(original)})
    fake = root / "定制简历" / "fake.docx"
    fake.write_bytes(b"not-a-docx")
    with pytest.raises(ValueError, match="valid OOXML"):
        workflow_store.transition_state(root, "WORD_GENERATED", {"output_path": str(fake)})
    valid = root / "定制简历" / "valid.docx"
    _write_minimal_docx(valid, "稿件")
    workflow_store.transition_state(root, "WORD_GENERATED", {"output_path": str(valid)})
    valid.unlink()
    preview = root / "定制简历" / "preview.png"
    _write_png(preview)
    extraction = root / "定制简历" / "extracted.txt"
    extraction.write_text("稿件", encoding="utf-8")
    with pytest.raises(ValueError, match="missing, invalid, or changed"):
        workflow_store.transition_state(
            root,
            "VERIFIED",
            {
                "rendered_pages": 1,
                "preview_paths": [str(preview)],
                "extraction_path": str(extraction),
                "content_extraction_passed": True,
                "visual_passed": True,
            },
        )


def test_sync_outbox_recovers_after_queue_write_failure(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    source = tmp_path / "jd.png"
    source.write_bytes(b"jd")
    record = {
        "batch_id": "BATCH-20261130-09", "company": "恢复公司", "title": "运营", "text": "负责运营",
        "classification": "运营/执行", "classification_basis": "运营职责", "analysis_complete": True, "is_outlier": False,
    }
    original_write = workflow_store.atomic_write_json

    def fail_queue(path: Path, payload: dict) -> None:
        if path.name == "pending-index-updates.json":
            raise OSError("simulated queue failure")
        original_write(path, payload)

    monkeypatch.setattr(workflow_store, "atomic_write_json", fail_queue)
    with pytest.raises(OSError):
        workflow_store.register_jd(root, record, [source])
    monkeypatch.setattr(workflow_store, "atomic_write_json", original_write)
    result = workflow_store.register_jd(root, record, [source])
    assert result["status"] == "duplicate"
    updates = workflow_store.load_json(root / ".resume-workflow" / "pending-index-updates.json")["updates"]
    assert len(updates) == 1 and updates[0]["payload"]["jd_id"] == result["jd_id"]


def test_fact_outbox_recovers_after_queue_write_failure(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    for state in ("JD_RECEIVED", "JD_ARCHIVED", "RESUME_PARSED", "INTERVIEWING"):
        workflow_store.transition_state(root, state)
    workflow_store.save_pending_fact(root, {"fact_id": "FACT-RECOVER", "ability_point": "复盘"})
    workflow_store.transition_state(root, "FACT_CONFIRMATION_PENDING")
    workflow_store.confirm_pending_fact(root, "确认复盘经历")
    original_write = workflow_store.atomic_write_json

    def fail_queue(path: Path, payload: dict) -> None:
        if path.name == "pending-index-updates.json":
            raise OSError("simulated queue failure")
        original_write(path, payload)

    monkeypatch.setattr(workflow_store, "atomic_write_json", fail_queue)
    with pytest.raises(OSError):
        workflow_store.promote_pending_fact(root)
    monkeypatch.setattr(workflow_store, "atomic_write_json", original_write)
    workflow_store.promote_pending_fact(root)
    updates = workflow_store.load_json(root / ".resume-workflow" / "pending-index-updates.json")["updates"]
    assert len(updates) == 1 and updates[0]["payload"]["fact_id"] == "FACT-RECOVER"


def test_acknowledged_duplicate_jd_does_not_requeue(tmp_path: Path) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    source = tmp_path / "jd.png"
    source.write_bytes(b"jd")
    record = {
        "batch_id": "BATCH-20261130-10", "company": "幂等公司", "title": "运营", "text": "负责运营",
        "classification": "运营/执行", "classification_basis": "运营职责", "analysis_complete": True, "is_outlier": False,
    }
    first = workflow_store.register_jd(root, record, [source])
    queue_path = root / ".resume-workflow" / "pending-index-updates.json"
    update_id = workflow_store.load_json(queue_path)["updates"][0]["update_id"]
    assert workflow_store.ack_index_update(root, update_id)
    assert workflow_store.register_jd(root, record, [source])["status"] == "duplicate"
    queue = workflow_store.load_json(queue_path)
    assert queue["updates"] == []
    assert any(item["update_id"] == update_id for item in queue["acknowledged"])


def test_legacy_string_acknowledgements_do_not_break_fact_promotion(tmp_path: Path) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    for state in ("JD_RECEIVED", "JD_ARCHIVED", "RESUME_PARSED", "INTERVIEWING"):
        workflow_store.transition_state(root, state)
    queue_path = root / ".resume-workflow" / "pending-index-updates.json"
    queue = workflow_store.load_json(queue_path)
    queue["acknowledged"] = ["FACT-OLD:index:v1"]
    workflow_store.atomic_write_json(queue_path, queue)
    workflow_store.save_pending_fact(root, {"fact_id": "FACT-NEW", "ability_point": "本地化"})
    workflow_store.transition_state(root, "FACT_CONFIRMATION_PENDING")
    workflow_store.confirm_pending_fact(root, "确认")

    promoted = workflow_store.promote_pending_fact(root)

    assert promoted["fact_id"] == "FACT-NEW"
    updates = workflow_store.load_json(queue_path)["updates"]
    assert len(updates) == 1 and updates[0]["payload"]["fact_id"] == "FACT-NEW"


def test_verification_rejects_fake_preview_or_unrelated_text(tmp_path: Path) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    for state in ("JD_RECEIVED", "JD_ARCHIVED", "RESUME_PARSED", "INTERVIEWING"):
        workflow_store.transition_state(root, state)
    draft = root / "文字确认稿" / "draft.md"
    draft.write_text("真实完整文字", encoding="utf-8")
    workflow_store.transition_state(root, "TEXT_DRAFT_READY", {"draft_path": str(draft), "displayed_to_user": True})
    workflow_store.transition_state(root, "TEXT_APPROVED", {"confirmed_by_user": True, "confirmation_text": "确认"})
    workflow_store.transition_state(root, "VISUAL_PLAN_READY", {"visual_plan_complete": True})
    output = root / "定制简历" / "resume.docx"
    _write_minimal_docx(output, "真实完整文字")
    workflow_store.transition_state(root, "WORD_GENERATED", {"output_path": str(output)})
    preview = root / "定制简历" / "preview.png"
    preview.write_bytes(b"not an image")
    extraction = root / "定制简历" / "extracted.txt"
    extraction.write_text("无关文字", encoding="utf-8")
    with pytest.raises(ValueError):
        workflow_store.transition_state(
            root,
            "VERIFIED",
            {"rendered_pages": 1, "preview_paths": [str(preview)], "extraction_path": str(extraction), "content_extraction_passed": True, "visual_passed": True},
        )


def test_verification_preserves_numeric_semantics_and_rejects_fake_jpeg(tmp_path: Path) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    for state in ("JD_RECEIVED", "JD_ARCHIVED", "RESUME_PARSED", "INTERVIEWING"):
        workflow_store.transition_state(root, state)
    draft = root / "文字确认稿" / "draft.md"
    draft.write_text("销售额提升1.5%，覆盖10—15人", encoding="utf-8")
    workflow_store.transition_state(root, "TEXT_DRAFT_READY", {"draft_path": str(draft), "displayed_to_user": True})
    workflow_store.transition_state(root, "TEXT_APPROVED", {"confirmed_by_user": True, "confirmation_text": "确认"})
    workflow_store.transition_state(root, "VISUAL_PLAN_READY", {"visual_plan_complete": True})
    wrong = root / "定制简历" / "wrong.docx"
    _write_minimal_docx(wrong, "销售额提升15，覆盖1015人")
    with pytest.raises(ValueError, match="does not match"):
        workflow_store.transition_state(root, "WORD_GENERATED", {"output_path": str(wrong)})

    correct = root / "定制简历" / "correct.docx"
    _write_minimal_docx(correct, "销售额提升1.5%，覆盖10—15人")
    workflow_store.transition_state(root, "WORD_GENERATED", {"output_path": str(correct)})
    fake_jpeg = root / "定制简历" / "preview.jpg"
    fake_jpeg.write_bytes(b"\xff\xd8x\xff\xd9")
    extraction = root / "定制简历" / "extracted.txt"
    extraction.write_text("销售额提升1.5%，覆盖10—15人", encoding="utf-8")
    with pytest.raises(ValueError, match="image preview"):
        workflow_store.transition_state(
            root,
            "VERIFIED",
            {"rendered_pages": 1, "preview_paths": [str(fake_jpeg)], "extraction_path": str(extraction), "content_extraction_passed": True, "visual_passed": True},
        )


def test_no_experience_choice_clears_candidate_and_prevents_repeat(tmp_path: Path) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    workflow_store.save_pending_fact(root, {"fact_id": "TEMP", "ability_point": "SQL"})
    workflow_store.record_no_experience(root, "SQL")
    assert not (root / ".resume-workflow" / "pending-fact.json").exists()
    state = workflow_store.load_json(root / ".resume-workflow" / "state.json")
    assert "SQL" in state["evidence"]["skipped_ability_points"]
    assert workflow_store.load_json(root / ".resume-workflow" / "manifest.json")["confirmed_facts"] == []


def test_interrupted_interview_restores_same_pending_ability(tmp_path: Path) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    workflow_store.save_pending_fact(root, {"fact_id": "TEMP-2", "ability_point": "跨部门协作", "step": "action"})
    restored = workflow_store.load_json(root / ".resume-workflow" / "pending-fact.json")
    assert restored["ability_point"] == "跨部门协作"
    assert restored["step"] == "action"


def test_project_validator_detects_corrupt_source_of_truth(tmp_path: Path) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    (root / ".resume-workflow" / "manifest.json").write_text("[]", encoding="utf-8")
    errors = validate_skill.validate_project(root)
    assert any("manifest.json" in error for error in errors)
