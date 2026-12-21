import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "book_kb.py"


class InterfaceTest(unittest.TestCase):
    def run_cli(self, workspace, *args):
        result = subprocess.run([sys.executable, str(SCRIPT), "--workspace", str(workspace), *args], check=True, capture_output=True, text=True)
        return json.loads(result.stdout)

    def test_search_get_related_books_and_status(self):
        with tempfile.TemporaryDirectory() as directory:
            w = Path(directory) / "workspace"
            bid = "book-one"
            (w / "books" / bid).mkdir(parents=True)
            (w / "books" / bid / "metadata.json").write_text(json.dumps({"book_id": bid, "title": "财富测试", "quality_status": "pass"}, ensure_ascii=False), encoding="utf-8")
            (w / "books" / bid / "chapters.json").write_text(json.dumps([{"id": "CH001", "title": "积累", "text": "长期积累带来财富。"}], ensure_ascii=False), encoding="utf-8")
            (w / "tasks" / bid).mkdir(parents=True)
            (w / "tasks" / bid / "CH001.json").write_text(json.dumps({"book_id": bid, "chapter_id": "CH001", "status": "complete"}), encoding="utf-8")
            cards = [
                {"id": "CARD-1", "book_id": bid, "chapter_id": "CH001", "type": "claim", "claim": "财富依赖长期积累", "quote": "长期积累带来财富。", "quote_start": 0, "quote_end": 9, "reasoning": "时间放大持续行动。", "limitations": "不保证收益。", "tags": ["财富", "长期"], "content_origin": "author_view", "verification_status": "source_matched"},
                {"id": "CARD-2", "book_id": bid, "chapter_id": "CH001", "type": "method", "claim": "保留长期参与能力", "quote": "长期积累带来财富。", "quote_start": 0, "quote_end": 9, "tags": ["财富", "长期"], "content_origin": "ai_inference", "verification_status": "source_matched"},
            ]
            (w / "candidates" / bid).mkdir(parents=True)
            (w / "candidates" / bid / "CH001.json").write_text(json.dumps(cards, ensure_ascii=False), encoding="utf-8")
            (w / "relations").mkdir(parents=True)
            (w / "relations" / "reviewed.json").write_text(json.dumps([{"source_card_id": "CARD-1", "target_card_id": "CARD-2", "relation": "extends", "rationale": "从观点延伸到行动", "confidence": "high", "verification_status": "reviewed"}], ensure_ascii=False), encoding="utf-8")

            self.assertEqual(self.run_cli(w, "index")["indexed"], 2)
            search = self.run_cli(w, "search", "--query", "财富")
            self.assertEqual(search["items"][0]["source"]["book_title"], "财富测试")
            natural = self.run_cli(w, "search", "--query", "普通人为什么难以积累财富")
            self.assertGreater(natural["count"], 0)
            self.assertEqual(self.run_cli(w, "get", "--card-id", "CARD-1")["item"]["id"], "CARD-1")
            related = self.run_cli(w, "related", "--card-id", "CARD-1")
            self.assertEqual(related["items"][0]["relation"], "extends")
            self.assertEqual(self.run_cli(w, "books")["books"][0]["chapters_complete"], 1)
            status = self.run_cli(w, "status")
            self.assertEqual(status["cards_source_matched"], 2)
            self.assertEqual(status["chapters_pending"], 0)

    def test_failed_tasks_are_reported_but_not_requeued_as_pending(self):
        with tempfile.TemporaryDirectory() as directory:
            w = Path(directory) / "workspace"
            bid = "book-failed"
            (w / "books" / bid).mkdir(parents=True)
            (w / "books" / bid / "chapters.json").write_text(
                json.dumps([{"id": "CH001", "title": "失败章", "text": "原文"}], ensure_ascii=False),
                encoding="utf-8",
            )
            (w / "tasks" / bid).mkdir(parents=True)
            (w / "tasks" / bid / "CH001.json").write_text(
                json.dumps({"book_id": bid, "chapter_id": "CH001", "status": "failed", "attempt_count": 3}),
                encoding="utf-8",
            )
            status = self.run_cli(w, "status")
            self.assertEqual(status["chapters_pending"], 0)
            self.assertEqual(status["chapters_failed"], 1)
            self.assertIsNone(self.run_cli(w, "next-task")["task"])

    def test_status_derives_completed_books_from_actual_tasks(self):
        with tempfile.TemporaryDirectory() as directory:
            w = Path(directory) / "workspace"
            bid = "book-complete"
            (w / "state").mkdir(parents=True)
            (w / "state" / "manifest.json").write_text(json.dumps({
                "books": {bid: {"status": "ready_for_analysis"}}
            }), encoding="utf-8")
            (w / "tasks" / bid).mkdir(parents=True)
            (w / "tasks" / bid / "CH001.json").write_text(json.dumps({
                "book_id": bid, "chapter_id": "CH001", "status": "complete"
            }), encoding="utf-8")

            status = self.run_cli(w, "status")

            self.assertEqual(status["books_complete"], 1)
            self.assertEqual(status["books_ready"], 0)


if __name__ == "__main__":
    unittest.main()
