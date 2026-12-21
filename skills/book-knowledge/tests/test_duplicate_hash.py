import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "book_kb.py"


class DuplicateHashTest(unittest.TestCase):
    def test_same_content_with_a_different_filename_is_skipped_by_hash(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            workspace = root / "workspace"
            inbox = root / "inbox"
            inbox.mkdir()
            content = "第一章 重复识别\n" + "财富需要长期积累。" * 60
            (inbox / "alpha.txt").write_text(content, encoding="utf-8")
            (inbox / "renamed-copy.txt").write_text(content, encoding="utf-8")

            result = subprocess.run(
                [
                    sys.executable,
                    str(SCRIPT),
                    "--workspace",
                    str(workspace),
                    "batch",
                    "--inbox",
                    str(inbox),
                ],
                check=True,
                capture_output=True,
                text=True,
            )
            payload = json.loads(result.stdout)

            self.assertEqual(
                [item["status"] for item in payload["results"]],
                ["ready_for_analysis", "skipped_duplicate"],
            )
            self.assertEqual(
                payload["results"][0]["book_id"],
                payload["results"][1]["book_id"],
            )
            manifest = json.loads(
                (workspace / "state" / "manifest.json").read_text(encoding="utf-8")
            )
            self.assertEqual(len(manifest["books"]), 1)


if __name__ == "__main__":
    unittest.main()
