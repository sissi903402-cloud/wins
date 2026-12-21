import json
import sys
from datetime import datetime
from pathlib import Path

import pytest


SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))

import workflow_store  # noqa: E402


def test_init_project_supports_chinese_paths_and_is_idempotent(tmp_path: Path) -> None:
    root = tmp_path / "中文 简历项目"
    assets = tmp_path / "assets"
    assets.mkdir()
    (assets / "batch-note.md").write_text("template", encoding="utf-8")

    created = workflow_store.init_project(root, assets)
    custom = root / "JD档案" / "keep.txt"
    custom.write_text("do not overwrite", encoding="utf-8")
    workflow_store.init_project(root, assets)

    assert created["metadata"] == root / ".resume-workflow"
    assert (root / "原始简历").is_dir()
    assert (root / "定制简历").is_dir()
    assert custom.read_text(encoding="utf-8") == "do not overwrite"
    assert json.loads((root / ".resume-workflow" / "manifest.json").read_text(encoding="utf-8"))["schema_version"] == 1


def test_atomic_write_json_keeps_a_recoverable_backup(tmp_path: Path) -> None:
    target = tmp_path / "state.json"
    workflow_store.atomic_write_json(target, {"state": "JD_RECEIVED"})
    workflow_store.atomic_write_json(target, {"state": "JD_ARCHIVED"})

    backup = tmp_path / "backups" / "state.json.bak"
    assert json.loads(target.read_text(encoding="utf-8")) == {"state": "JD_ARCHIVED"}
    assert json.loads(backup.read_text(encoding="utf-8")) == {"state": "JD_RECEIVED"}


def test_load_json_rejects_non_object_payload(tmp_path: Path) -> None:
    target = tmp_path / "bad.json"
    target.write_text("[]", encoding="utf-8")
    with pytest.raises(ValueError, match="JSON object"):
        workflow_store.load_json(target)


def _project(tmp_path: Path) -> Path:
    root = tmp_path / "项目"
    assets = tmp_path / "assets"
    assets.mkdir()
    workflow_store.init_project(root, assets)
    return root


def _advance_to_interview(root: Path) -> None:
    for state in ("JD_RECEIVED", "JD_ARCHIVED", "RESUME_PARSED", "INTERVIEWING"):
        workflow_store.transition_state(root, state)


def test_state_machine_enforces_text_approval_gate(tmp_path: Path) -> None:
    root = _project(tmp_path)
    workflow_store.transition_state(root, "JD_RECEIVED")
    workflow_store.transition_state(root, "JD_ARCHIVED")
    with pytest.raises(ValueError, match="Illegal transition"):
        workflow_store.transition_state(root, "WORD_GENERATED")
    with pytest.raises(ValueError, match="TEXT_APPROVED"):
        workflow_store.transition_state(root, "WORD_GENERATED", {"force": True})


def test_pending_fact_is_only_promoted_after_confirmation(tmp_path: Path) -> None:
    root = _project(tmp_path)
    _advance_to_interview(root)
    fact = {"fact_id": "FACT-001", "ability_point": "跨部门协作", "action": "协调设计与销售"}
    workflow_store.save_pending_fact(root, fact)
    workflow_store.transition_state(root, "FACT_CONFIRMATION_PENDING")
    assert workflow_store.load_json(root / ".resume-workflow" / "manifest.json")["confirmed_facts"] == []
    assert workflow_store.load_json(root / ".resume-workflow" / "pending-fact.json")["ability_point"] == "跨部门协作"

    with pytest.raises(ValueError, match="explicit user confirmation"):
        workflow_store.promote_pending_fact(root)

    workflow_store.confirm_pending_fact(root, "以上事实准确，可以保存")
    promoted = workflow_store.promote_pending_fact(root)
    assert promoted["fact_id"] == fact["fact_id"]
    assert promoted["confirmed_by_user"] is True
    assert not (root / ".resume-workflow" / "pending-fact.json").exists()
    stored = workflow_store.load_json(root / ".resume-workflow" / "manifest.json")["confirmed_facts"]
    assert [item["fact_id"] for item in stored] == [fact["fact_id"]]
    assert stored[0]["confirmed_by_user"] is True
    assert workflow_store.load_json(root / ".resume-workflow" / "pending-index-updates.json")["updates"][0]["record_type"] == "fact"


def test_discard_pending_fact_removes_temporary_material(tmp_path: Path) -> None:
    root = _project(tmp_path)
    workflow_store.save_pending_fact(root, {"fact_id": "FACT-X", "ability_point": "SQL"})
    workflow_store.discard_pending_fact(root)
    assert not (root / ".resume-workflow" / "pending-fact.json").exists()


def test_jd_registration_duplicate_review_supplement_and_incomplete(tmp_path: Path) -> None:
    root = _project(tmp_path)
    source = tmp_path / "JD 图 1.png"
    source.write_bytes(b"image-one")
    record = {
        "batch_id": "BATCH-20261130-01", "company": "星河科技", "title": "内容运营",
        "text": "负责 内容策划 与 数据复盘", "classification": "内容运营/执行",
        "classification_basis": "核心职责是内容策划和数据复盘", "analysis_complete": True, "is_outlier": False,
    }

    first = workflow_store.register_jd(root, record, [source])
    assert first["status"] == "registered"
    assert first["jd_id"].startswith(f"JD-{datetime.now().strftime('%Y%m%d')}-")
    assert workflow_store.register_jd(root, record, [source])["status"] == "duplicate"

    changed = dict(record, text="负责内容策划、用户增长和数据复盘")
    assert workflow_store.register_jd(root, changed, [source])["status"] == "needs_review"

    supplement = tmp_path / "JD 图 2.png"
    supplement.write_bytes(b"image-two")
    merged = workflow_store.attach_supplement(root, first["jd_id"], [supplement])
    assert merged["status"] == "supplemented"
    assert len(merged["source_paths"]) == 2

    incomplete = dict(record, company="新公司", title="增长运营", input_complete=False, missing="第2页模糊")
    result = workflow_store.register_jd(root, incomplete, [source])
    assert result["status"] == "incomplete"
    assert workflow_store.load_json(root / ".resume-workflow" / "state.json")["state"] == "JD_INPUT_INCOMPLETE"


def test_incremental_jd_during_interview_commits_atomically_without_changing_main_state(tmp_path: Path) -> None:
    root = _project(tmp_path)
    _advance_to_interview(root)
    source = tmp_path / "new.png"
    source.write_bytes(b"new")
    record = {
        "batch_id": "BATCH-20261130-02", "company": "云海", "title": "用户运营", "text": "负责用户增长",
        "classification": "用户运营/执行", "classification_basis": "以用户增长为核心产出",
        "analysis_complete": True, "is_outlier": False,
    }
    result = workflow_store.register_jd(root, record, [source])
    assert result["status"] == "registered"
    assert workflow_store.load_json(root / ".resume-workflow" / "state.json")["state"] == "INTERVIEWING"
    assert len(workflow_store.load_json(root / ".resume-workflow" / "pending-index-updates.json")["updates"]) == 1


def test_batch_id_cannot_escape_project_and_outlier_is_isolated(tmp_path: Path) -> None:
    root = _project(tmp_path)
    source = tmp_path / "x.png"
    source.write_bytes(b"x")
    base = {
        "company": "边界公司", "title": "销售", "text": "负责销售回款", "classification": "销售/执行",
        "classification_basis": "产出为销售回款，与运营主方向不同", "analysis_complete": True, "is_outlier": True,
    }
    with pytest.raises(ValueError, match="batch_id"):
        workflow_store.register_jd(root, dict(base, batch_id="..\\..\\outside"), [source])
    result = workflow_store.register_jd(root, dict(base, batch_id="BATCH-20261130-03"), [source])
    assert result["include_in_profile"] is False
    assert (root / "JD档案" / "BATCH-20261130-03" / "05_离群JD" / f"{result['jd_id']}.json").is_file()


def test_text_approval_requires_displayed_draft_hash_and_rechecks_before_word(tmp_path: Path) -> None:
    root = _project(tmp_path)
    _advance_to_interview(root)
    with pytest.raises(ValueError, match="displayed draft"):
        workflow_store.transition_state(root, "TEXT_DRAFT_READY")

    draft = root / "文字确认稿" / "v1.md"
    draft.write_text("完整文字稿 v1", encoding="utf-8")
    workflow_store.transition_state(root, "TEXT_DRAFT_READY", {"draft_path": str(draft), "displayed_to_user": True})
    with pytest.raises(ValueError, match="explicit user confirmation"):
        workflow_store.transition_state(root, "TEXT_APPROVED")
    workflow_store.transition_state(root, "TEXT_APPROVED", {"confirmed_by_user": True, "confirmation_text": "确认此完整文字稿"})
    workflow_store.transition_state(root, "VISUAL_PLAN_READY", {"visual_plan_complete": True})
    draft.write_text("完整文字稿被修改", encoding="utf-8")
    output = root / "定制简历" / "resume.docx"
    output.write_bytes(b"docx")
    with pytest.raises(ValueError, match="changed after approval"):
        workflow_store.transition_state(root, "WORD_GENERATED", {"output_path": str(output)})


def test_all_documented_states_are_available() -> None:
    expected = {
        "JD_RECEIVED", "JD_INPUT_INCOMPLETE", "JD_ARCHIVED", "CLASSIFICATION_PENDING", "PROFILE_READY",
        "PROFILE_MERGE_PENDING", "RESUME_PARSED", "INTERVIEWING", "FACT_CONFIRMATION_PENDING",
        "TEXT_DRAFT_READY", "TEXT_APPROVED", "VISUAL_PLAN_READY", "LAYOUT_CHANGE_PENDING", "WORD_GENERATED",
        "VISUAL_REFINEMENT", "WORD_VERIFICATION_FAILED", "VERIFIED",
    }
    assert expected <= set(workflow_store.WORKFLOW_STATES)
