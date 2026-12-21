import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest import mock


import sys

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))

import continuous_runner


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False), encoding="utf-8")


class ContinuousRunnerTest(unittest.TestCase):
    def make_workspace(self, root, count=3, completed=0):
        workspace = Path(root) / "workspace"
        book_id = "book-one"
        chapters = []
        for number in range(1, count + 1):
            chapter_id = f"CH{number:03d}"
            text = f"第{number}章\n长期积累需要耐心，也需要控制风险。"
            chapters.append({"id": chapter_id, "title": f"第{number}章", "text": text})
            task = {"book_id": book_id, "chapter_id": chapter_id, "status": "pending"}
            if number <= completed:
                task.update(status="complete", card_count=1)
                quote = "长期积累"
                start = text.index(quote)
                write_json(workspace / "candidates" / book_id / f"{chapter_id}.json", [{
                    "id": f"{book_id}:{chapter_id}:C01", "book_id": book_id,
                    "chapter_id": chapter_id, "type": "claim", "claim": "已有成果",
                    "quote": quote, "quote_start": start, "quote_end": start + len(quote),
                    "content_origin": "author_view", "verification_status": "source_matched",
                }])
            write_json(workspace / "tasks" / book_id / f"{chapter_id}.json", task)
        write_json(workspace / "books" / book_id / "chapters.json", chapters)
        write_json(workspace / "books" / book_id / "metadata.json", {
            "book_id": book_id, "title": "测试书", "quality_status": "pass"
        })
        return workspace

    def response_for(self, task, chapter):
        quote = "长期积累"
        start = chapter["text"].index(quote)
        return {
            "status": "ok",
            "cards": [{
                "id": f'{task["book_id"]}:{task["chapter_id"]}:C01',
                "book_id": task["book_id"], "chapter_id": task["chapter_id"],
                "type": "claim", "claim": "长期积累需要耐心",
                "quote": quote, "quote_start": start, "quote_end": start + len(quote),
                "reasoning": "作者把积累与耐心联系起来。", "limitations": "仍需控制风险。",
                "audience_problem": "追求短期结果。", "tags": ["积累"],
                "confidence": "high", "evidence_kind": "author_claim",
                "content_origin": "author_view", "verification_status": "pending",
            }],
            "chapter_synthesis": {"thesis": "长期积累", "argument_chain": ["耐心", "风控"]},
            "warnings": [],
        }

    def test_skips_completed_and_saves_each_success(self):
        with tempfile.TemporaryDirectory() as root:
            workspace = self.make_workspace(root, count=3, completed=1)
            calls = []

            def worker(task, chapter, attempt):
                calls.append((task["chapter_id"], attempt))
                return self.response_for(task, chapter)

            result = continuous_runner.run(
                workspace, worker=worker, batch_size=20, max_retries=3
            )
            self.assertEqual(calls, [("CH002", 1), ("CH003", 1)])
            self.assertEqual(result["completed_this_run"], 2)
            self.assertEqual(result["remaining"], 0)
            original = json.loads((workspace / "candidates/book-one/CH001.json").read_text(encoding="utf-8"))
            self.assertEqual(original[0]["claim"], "已有成果")
            for chapter_id in ("CH002", "CH003"):
                task = json.loads((workspace / f"tasks/book-one/{chapter_id}.json").read_text(encoding="utf-8"))
                self.assertEqual(task["status"], "complete")
                self.assertTrue((workspace / f"candidates/book-one/{chapter_id}.json").exists())

    def test_retries_three_times_then_skips_and_continues(self):
        with tempfile.TemporaryDirectory() as root:
            workspace = self.make_workspace(root, count=2)
            attempts = []

            def worker(task, chapter, attempt):
                attempts.append((task["chapter_id"], attempt))
                if task["chapter_id"] == "CH001":
                    raise RuntimeError("model failed")
                return self.response_for(task, chapter)

            result = continuous_runner.run(
                workspace, worker=worker, batch_size=20, max_retries=3
            )
            self.assertEqual(attempts[:3], [("CH001", 1), ("CH001", 2), ("CH001", 3)])
            self.assertIn(("CH002", 1), attempts)
            failed = json.loads((workspace / "tasks/book-one/CH001.json").read_text(encoding="utf-8"))
            complete = json.loads((workspace / "tasks/book-one/CH002.json").read_text(encoding="utf-8"))
            self.assertEqual(failed["status"], "failed")
            self.assertEqual(failed["attempt_count"], 3)
            self.assertEqual(complete["status"], "complete")
            self.assertEqual(result["failed_total"], 1)

    def test_writes_stage_report_and_indexes_at_batch_boundary(self):
        with tempfile.TemporaryDirectory() as root:
            workspace = self.make_workspace(root, count=21)
            worker = lambda task, chapter, attempt: self.response_for(task, chapter)
            with mock.patch.object(continuous_runner, "rebuild_index") as rebuild:
                rebuild.return_value = {"status": "ok", "indexed": 21}
                result = continuous_runner.run(
                    workspace, worker=worker, batch_size=20, max_retries=3
                )
            self.assertEqual(rebuild.call_count, 2)
            reports = sorted((workspace / "reports/continuous").glob("stage-*.json"))
            self.assertEqual(len(reports), 2)
            first = json.loads(reports[0].read_text(encoding="utf-8"))
            self.assertEqual(first["batch_completed"], 20)
            self.assertEqual(first["remaining"], 1)
            self.assertEqual(result["completed_this_run"], 21)

    def test_codex_global_approval_option_precedes_exec_subcommand(self):
        with tempfile.TemporaryDirectory() as root:
            skill_root = Path(root) / "skill"
            workspace = skill_root / "workspace"
            (skill_root / "schemas").mkdir(parents=True)
            (skill_root / "references").mkdir(parents=True)
            with mock.patch.object(continuous_runner.shutil, "which", return_value="codex"), \
                 mock.patch.object(continuous_runner.subprocess, "run") as run_process:
                run_process.return_value = subprocess.CompletedProcess([], 1, "", "expected stop")
                worker = continuous_runner.make_codex_worker(skill_root, workspace)
                with self.assertRaises(RuntimeError):
                    worker(
                        {"book_id": "B1", "chapter_id": "CH001"},
                        {"id": "CH001", "title": "测试", "text": "原文"}, 1,
                    )
            command = run_process.call_args.args[0]
            self.assertLess(command.index("--ask-for-approval"), command.index("exec"))

    def test_unique_exact_quote_repairs_wrong_offsets(self):
        with tempfile.TemporaryDirectory() as root:
            workspace = self.make_workspace(root, count=1)
            task = {"book_id": "book-one", "chapter_id": "CH001"}
            chapter = json.loads((workspace / "books/book-one/chapters.json").read_text(encoding="utf-8"))[0]
            response = self.response_for(task, chapter)
            card = response["cards"][0]
            original_start = card["quote_start"]
            card["quote_start"] = 0
            card["quote_end"] = len(card["quote"])

            verified = continuous_runner._validate_cards(workspace, task, chapter, [card])

            self.assertEqual(verified[0]["quote_start"], original_start)
            self.assertEqual(verified[0]["quote_end"], original_start + len(card["quote"]))
            self.assertEqual(verified[0]["offset_repaired_from"], {"start": 0, "end": len(card["quote"])})

    def test_repeated_quote_with_wrong_offsets_is_not_auto_repaired(self):
        with tempfile.TemporaryDirectory() as root:
            workspace = self.make_workspace(root, count=1)
            task = {"book_id": "book-one", "chapter_id": "CH001"}
            chapter = {"id": "CH001", "text": "长期积累，长期积累。"}
            response = self.response_for(task, {"text": "长期积累需要耐心，也需要控制风险。"})
            card = response["cards"][0]
            card["quote_start"] = 1
            card["quote_end"] = 5

            with self.assertRaisesRegex(RuntimeError, "quote does not exactly match"):
                continuous_runner._validate_cards(workspace, task, chapter, [card])


if __name__ == "__main__":
    unittest.main()
