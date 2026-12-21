import copy
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("viral_factor_kb", ROOT / "scripts" / "kb.py")
KB = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(KB)


def sample_record(record_type="factor"):
    return {
        "title": "异常结果前置",
        "summary": "先呈现可核异常结果，再延迟解释原因。",
        "source_refs": [{"ref": "fixture://sample", "note": "模拟样本证据"}],
        "evidence_level": "hypothesis",
        "platforms": ["wechat_channels"],
        "details": {"mechanism": "异常结果—常识对照—分层兑现"},
        "tags": ["开头钩子"],
        "related_ids": [],
        "record_type": record_type,
    }


class KnowledgeStoreTests(unittest.TestCase):
    def make_root(self):
        temp = tempfile.TemporaryDirectory()
        root = Path(temp.name)
        (root / "knowledge").mkdir()
        state = KB.empty_state()
        (root / "knowledge" / "state.json").write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")
        return temp, root

    def test_empty_state_is_valid_and_has_fixed_libraries(self):
        state = KB.empty_state()
        KB.validate_state(state)
        self.assertEqual(state["schema_version"], 1)
        self.assertEqual(state["revision"], 0)
        self.assertEqual(state["libraries"], ["爆款案例研究", "可迁移爆款因子", "图书商品转化机制", "平台与数据反馈"])
        self.assertTrue(all(not state[name] for name in ["case_studies", "factors", "conversion_mechanisms", "performance_feedback"]))
        self.assertNotIn("万家岭", json.dumps(state, ensure_ascii=False))

    def test_proposal_does_not_mutate_formal_records_until_locked_approval(self):
        temp, root = self.make_root()
        self.addCleanup(temp.cleanup)
        store = KB.Store(root)
        proposal = store.propose({"operations": [{"op": "add", "record_type": "factor", "record": sample_record()}]})
        after_propose = store.read()
        self.assertEqual(after_propose["factors"], [])
        self.assertEqual(store.pending()[0]["id"], proposal["id"])
        with self.assertRaisesRegex(ValueError, "digest"):
            store.approve(proposal["id"], "wrong", "用户确认")
        result = store.approve(proposal["id"], proposal["digest"], "用户明确确认当前提案")
        self.assertEqual(len(store.read()["factors"]), 1)
        self.assertEqual(result["record_ids"], ["F000001"])
        self.assertTrue(any((root / "knowledge" / "backups").iterdir()))

    def test_stale_revision_and_price_conversion_are_rejected(self):
        temp, root = self.make_root()
        self.addCleanup(temp.cleanup)
        store = KB.Store(root)
        proposal = store.propose({"operations": [{"op": "add", "record_type": "factor", "record": sample_record()}]})
        state = store.read()
        state["revision"] += 1
        state["index"] = KB.index_for(state)
        store.write(state)
        with self.assertRaisesRegex(ValueError, "修订号"):
            store.approve(proposal["id"], proposal["digest"], "用户确认")

        conversion = sample_record("conversion_mechanism")
        conversion["title"] = "价格转化"
        conversion["details"] = {"method": "用折扣推动点击"}
        with self.assertRaisesRegex(ValueError, "价格"):
            store.propose({"operations": [{"op": "add", "record_type": "conversion_mechanism", "record": conversion}]})

    def test_menu_search_show_and_source_preservation(self):
        temp, root = self.make_root()
        self.addCleanup(temp.cleanup)
        store = KB.Store(root)
        proposal = store.propose({"operations": [{"op": "add", "record_type": "factor", "record": sample_record()}]})
        store.approve(proposal["id"], proposal["digest"], "确认")
        menu = store.menu()
        self.assertEqual([item["library"] for item in menu], KB.LIBRARIES)
        self.assertEqual(store.search("异常")[0]["id"], "F000001")
        shown = store.show("F000001")
        self.assertEqual(shown["source_refs"][0]["ref"], "fixture://sample")


if __name__ == "__main__":
    unittest.main()
