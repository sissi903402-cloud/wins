import json
import sys
import unittest
from pathlib import Path
from unittest import mock


SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))

import audit_formal_kb


class AuditEncodingTest(unittest.TestCase):
    def test_child_cli_forces_utf8_output_on_windows(self):
        completed = mock.Mock(stdout=json.dumps({"status": "ok"}, ensure_ascii=False))
        with mock.patch.object(audit_formal_kb.subprocess, "run", return_value=completed) as run:
            result = audit_formal_kb.cli(Path("book_kb.py"), Path("workspace"), "status")
        self.assertEqual(result["status"], "ok")
        self.assertEqual(run.call_args.kwargs["env"]["PYTHONIOENCODING"], "utf-8")

    def test_final_audit_includes_cross_book_disagreement_query(self):
        self.assertIn("哪些观点存在跨书籍分歧？", audit_formal_kb.QUESTIONS)
        self.assertEqual(len(audit_formal_kb.QUESTIONS), 5)


if __name__ == "__main__":
    unittest.main()
