import importlib.util
import json
import pathlib
import tempfile
import unittest


ROOT = pathlib.Path(__file__).resolve().parents[1]
MODULE_PATH = ROOT / "scripts" / "kb.py"


def load_module():
    if not MODULE_PATH.exists():
        return None
    spec = importlib.util.spec_from_file_location("story_hook_kb", MODULE_PATH)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def sample_entry(entry_id="story-hook-001", name="结果前置后的身份反差", formula="先给结果→指出身份反差→延迟关键原因"):
    return {
        "id": entry_id,
        "name": name,
        "status": "active",
        "revision": 1,
        "mechanism": "先用可核实结果建立反差，再让观众追问原因。",
        "formula": formula,
        "entry_method": "从人物已经发生的异常结果进入。",
        "delayed_information": "造成结果的关键选择或限制。",
        "tracking_question": "他为什么会走到这个结果？",
        "applicable_conditions": ["人物结果与常见认知存在真实反差"],
        "inapplicable_conditions": ["结果尚未核实"],
        "variable_slots": ["人物", "结果", "身份反差", "关键原因"],
        "fulfillment_requirements": ["正文解释结果成因", "正文兑现关键选择"],
        "risk_notes": ["不得夸大结果"],
        "source_summary": "用户确认的真实人物 Hook 样本结构摘要。",
        "evidence_status": "user_confirmed_structure",
    }


class KnowledgeBaseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.kb = load_module()

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = pathlib.Path(self.temp.name)
        self.state = self.root / "knowledge" / "state.json"
        self.catalog = self.root / "references" / "hook-catalog.md"
        self.backups = self.root / "knowledge" / "backups"

    def tearDown(self):
        self.temp.cleanup()

    def require_module(self):
        self.assertIsNotNone(self.kb, "scripts/kb.py must exist")

    def initialize(self):
        self.require_module()
        self.kb.initialize_empty(self.state, self.catalog)

    def test_module_exists(self):
        self.require_module()

    def test_empty_state_is_valid_and_catalog_reports_no_entries(self):
        self.initialize()
        report = self.kb.check(self.state)
        self.assertTrue(report["ok"])
        self.assertEqual(report["active_entries"], 0)
        self.assertIn("尚无已确认的正式 Hook 结构", self.catalog.read_text(encoding="utf-8"))

    def test_approve_writes_entry_backup_and_readable_catalog(self):
        self.initialize()
        result = self.kb.approve(self.state, self.catalog, self.backups, sample_entry())
        saved = json.loads(self.state.read_text(encoding="utf-8"))
        self.assertEqual(result["id"], "story-hook-001")
        self.assertEqual(len(saved["entries"]), 1)
        self.assertEqual(len(list(self.backups.glob("*.json"))), 1)
        catalog = self.catalog.read_text(encoding="utf-8")
        self.assertIn("story-hook-001", catalog)
        self.assertIn("结果前置后的身份反差", catalog)

    def test_rejects_duplicate_name_or_formula_under_a_new_id(self):
        self.initialize()
        first = sample_entry()
        self.kb.approve(self.state, self.catalog, self.backups, first)
        with self.assertRaisesRegex(ValueError, "duplicate name"):
            self.kb.approve(self.state, self.catalog, self.backups, sample_entry("story-hook-002", name=first["name"], formula="另一个公式"))
        with self.assertRaisesRegex(ValueError, "duplicate formula"):
            self.kb.approve(self.state, self.catalog, self.backups, sample_entry("story-hook-003", name="另一个名称", formula=first["formula"]))

    def test_search_returns_only_matching_active_entries(self):
        self.initialize()
        self.kb.approve(self.state, self.catalog, self.backups, sample_entry())
        self.kb.approve(self.state, self.catalog, self.backups, sample_entry("story-hook-002", "关键物件追问", "先呈现物件→指出异常→延迟物件来历"))
        matches = self.kb.search(self.state, "结果前置后的身份反差")
        self.assertEqual([entry["id"] for entry in matches], ["story-hook-001"])

    def test_deactivate_updates_status_and_catalog(self):
        self.initialize()
        self.kb.approve(self.state, self.catalog, self.backups, sample_entry())
        self.kb.deactivate(self.state, self.catalog, self.backups, "story-hook-001")
        self.assertEqual(self.kb.search(self.state, "身份反差"), [])
        self.assertIn("inactive", self.catalog.read_text(encoding="utf-8"))

    def test_corrupt_state_stops_without_overwriting(self):
        self.require_module()
        self.state.parent.mkdir(parents=True)
        original = "{broken json"
        self.state.write_text(original, encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "invalid knowledge state"):
            self.kb.approve(self.state, self.catalog, self.backups, sample_entry())
        self.assertEqual(self.state.read_text(encoding="utf-8"), original)

    def test_no_propose_write_api_exists(self):
        self.require_module()
        self.assertFalse(hasattr(self.kb, "propose"))
        self.assertNotIn('add_parser("propose")', MODULE_PATH.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
