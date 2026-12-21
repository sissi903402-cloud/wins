import hashlib
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "book_kb.py"


class FormalSyncTest(unittest.TestCase):
    def run_cli(self, workspace, *args):
        result = subprocess.run(
            [sys.executable, str(SCRIPT), "--workspace", str(workspace), *args],
            check=True, capture_output=True, text=True,
        )
        return json.loads(result.stdout)

    def test_sync_is_safe_idempotent_and_preserves_matching_completion(self):
        with tempfile.TemporaryDirectory() as directory:
            workspace = Path(directory) / "workspace"
            staging = workspace / "staging" / "quality-repair"
            book_id = "book-abc"
            chapter = {"id": "CH001", "title": "第一章", "text": "财富来自长期积累。" * 30}
            (staging / "books" / book_id).mkdir(parents=True)
            (staging / "books" / book_id / "chapters.json").write_text(
                json.dumps([chapter], ensure_ascii=False), encoding="utf-8"
            )
            (staging / "books" / book_id / "metadata.json").write_text(
                json.dumps({"book_id": book_id, "title": "测试书", "sha256": "source-hash", "quality_status": "pass"}, ensure_ascii=False),
                encoding="utf-8",
            )
            task_dir = staging / "tasks" / book_id
            task_dir.mkdir(parents=True)
            (task_dir / "CH001.json").write_text(json.dumps({"book_id": book_id, "chapter_id": "CH001", "status": "pending"}), encoding="utf-8")

            old = workspace / "books" / "old-book" / "chapters.json"
            old.parent.mkdir(parents=True)
            old.write_text('[{"id":"OLD"}]', encoding="utf-8")

            first = self.run_cli(workspace, "sync-staged", "--staging", str(staging))
            self.assertEqual(first["books_synced"], 1)
            self.assertTrue(list((workspace / "archive").glob("formal-sync-*")))
            task_path = workspace / "tasks" / book_id / "CH001.json"
            task = json.loads(task_path.read_text(encoding="utf-8"))
            expected_hash = hashlib.sha256(chapter["text"].encode("utf-8")).hexdigest()
            self.assertEqual(task["chapter_sha256"], expected_hash)

            task["status"] = "complete"
            task_path.write_text(json.dumps(task), encoding="utf-8")
            candidate = workspace / "candidates" / book_id / "CH001.json"
            candidate.parent.mkdir(parents=True)
            candidate.write_text(json.dumps([{
                "id": "CARD-1", "book_id": book_id, "chapter_id": "CH001",
                "quote": "财富来自长期积累。", "quote_start": 0, "quote_end": 9,
                "verification_status": "source_matched"
            }]), encoding="utf-8")

            second = self.run_cli(workspace, "sync-staged", "--staging", str(staging))
            self.assertEqual(second["preserved_complete"], 1)
            self.assertEqual(json.loads(task_path.read_text(encoding="utf-8"))["status"], "complete")
            self.assertEqual(second["archive_created"], False)


if __name__ == "__main__":
    unittest.main()
