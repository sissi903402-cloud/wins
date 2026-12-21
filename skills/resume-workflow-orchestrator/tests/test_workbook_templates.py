import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import validate_skill  # noqa: E402
import workflow_store  # noqa: E402


def test_workbook_templates_have_required_sheets_and_headers() -> None:
    jd = validate_skill.inspect_xlsx_headers(ROOT / "assets" / "JD总表.xlsx")
    facts = validate_skill.inspect_xlsx_headers(ROOT / "assets" / "已确认事实.xlsx")

    assert jd["JD索引"][:5] == ["JD唯一编号", "批次编号", "接收日期", "公司名称", "原始岗位名称"]
    assert "是否离群" in jd["JD索引"]
    assert "是否已授权合并长期画像" in jd["JD索引"]
    assert facts["已确认事实"][:4] == ["事实编号", "所属公司", "岗位", "项目"]
    assert facts["版本使用记录"] == ["事实编号", "简历版本", "使用位置", "使用日期"]


def test_pending_index_queue_is_durable_and_acknowledgeable(tmp_path: Path) -> None:
    root = tmp_path / "project"
    workflow_store.init_project(root, ROOT / "assets")
    queue = root / ".resume-workflow" / "pending-index-updates.json"

    first = workflow_store.queue_index_update(root, {"record_type": "jd", "payload": {"JD唯一编号": "JD-001"}})
    second = workflow_store.queue_index_update(root, {"record_type": "fact", "payload": {"事实编号": "FACT-001"}})
    assert first != second
    assert len(workflow_store.load_json(queue)["updates"]) == 2

    assert workflow_store.ack_index_update(root, first) is True
    pending = workflow_store.load_json(queue)["updates"]
    assert [item["update_id"] for item in pending] == [second]
    assert workflow_store.ack_index_update(root, "missing") is False
