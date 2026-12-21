import sys
import hashlib
import json
import subprocess
import tempfile
import unittest
from pathlib import Path


SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))

from book_structure import analyze_quality, segment_document


def document(text, *, fmt=".txt", pages=None, supported=True):
    return {
        "source_path": "synthetic" + fmt,
        "format": fmt,
        "supported": supported,
        "text": text,
        "pages": pages or [],
        "page_offsets": [],
        "toc": [],
        "headings": [],
    }


class QualityAnalysisTest(unittest.TestCase):
    def test_clean_real_units_pass_with_required_metrics(self):
        text = "第一章 起点\n" + "这是清晰正文。" * 500 + "\n第二章 选择\n" + "这是另一章正文。" * 500
        units = [
            {"id": "CH001", "text": text[: len(text) // 2], "unit_type": "chapter", "confidence": "high", "synthetic": False},
            {"id": "CH002", "text": text[len(text) // 2 :], "unit_type": "chapter", "confidence": "medium", "synthetic": False},
        ]
        result = analyze_quality(document(text), units)
        self.assertEqual(result["quality_status"], "pass")
        for key in (
            "extracted_characters", "unit_count", "real_unit_count", "fallback_unit_count",
            "text_page_coverage", "replacement_ratio", "control_ratio", "cjk_ratio",
            "duplicate_paragraph_ratio", "unit_size", "issues", "remediation",
        ):
            self.assertIn(key, result)

    def test_fallback_only_is_review(self):
        doc = document("没有可靠章节边界的正文。" * 2000)
        result = analyze_quality(doc, segment_document(doc))
        self.assertEqual(result["quality_status"], "review")
        self.assertGreater(result["fallback_unit_count"], 0)

    def test_nearly_textless_image_pdf_requires_repair(self):
        pages = [{"page": n, "text": "" if n > 1 else "封面", "characters": 0 if n > 1 else 2, "images": 1} for n in range(1, 51)]
        doc = document("封面", fmt=".pdf", pages=pages)
        result = analyze_quality(doc, [])
        self.assertEqual(result["quality_status"], "repair_required")
        self.assertLess(result["text_page_coverage"], 0.1)

    def test_unsupported_format_is_reported(self):
        result = analyze_quality(document("", fmt=".mobi", supported=False), [])
        self.assertEqual(result["quality_status"], "unsupported")

    def test_heavily_fragmented_units_require_review(self):
        text = "正文" * 5000
        units = [
            {"id": f"CH{number:03d}", "text": "正文" * 100, "unit_type": "chapter", "confidence": "high", "synthetic": False}
            for number in range(1, 51)
        ]
        result = analyze_quality(document(text), units)
        self.assertEqual(result["quality_status"], "review")
        self.assertIn("over_fragmented_structure", result["issues"])

    def test_many_generic_numbered_epub_units_require_review(self):
        text = "正文" * 120000
        units = [
            {"id": f"CH{number:03d}", "title": f"穷查理宝典:第{number}章", "text": "正文" * 1000,
             "unit_type": "chapter", "confidence": "high", "synthetic": False}
            for number in range(1, 116)
        ]
        result = analyze_quality(document(text, fmt=".epub"), units)
        self.assertEqual(result["quality_status"], "review")
        self.assertIn("generic_numbered_conversion_units", result["issues"])

    def test_quality_repair_is_isolated_and_deterministic(self):
        script = SCRIPTS / "book_kb.py"
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            workspace = root / "workspace"
            inbox = workspace / "inbox"
            staging = workspace / "staging" / "repair"
            inbox.mkdir(parents=True)
            formal = workspace / "books" / "existing" / "chapters.json"
            formal.parent.mkdir(parents=True)
            formal.write_text('[{"id":"OLD"}]', encoding="utf-8")
            before = hashlib.sha256(formal.read_bytes()).hexdigest()
            (inbox / "structured.txt").write_text(
                "01 第一章\n" + "正文甲。" * 600 + "\n02 第二章\n" + "正文乙。" * 600,
                encoding="utf-8",
            )
            (inbox / "unstructured.txt").write_text("连续正文。" * 3000, encoding="utf-8")
            (inbox / "unsupported.mobi").write_bytes(b"BOOKMOBI")
            command = [
                sys.executable, str(script), "--workspace", str(workspace), "quality-repair",
                "--inbox", str(inbox), "--staging", str(staging), "--recursive",
            ]
            first = subprocess.run(command, check=True, capture_output=True, text=True)
            first_summary = json.loads((workspace / "reports" / "quality-summary.json").read_text(encoding="utf-8"))
            first_tasks = sorted(str(path.relative_to(staging)) for path in staging.glob("tasks/*/*.json"))
            second = subprocess.run(command, check=True, capture_output=True, text=True)
            second_summary = json.loads((workspace / "reports" / "quality-summary.json").read_text(encoding="utf-8"))
            second_tasks = sorted(str(path.relative_to(staging)) for path in staging.glob("tasks/*/*.json"))

            self.assertEqual(hashlib.sha256(formal.read_bytes()).hexdigest(), before)
            self.assertEqual(first_tasks, second_tasks)
            self.assertEqual(first_summary, second_summary)
            self.assertEqual(first_summary["book_count"], 3)
            self.assertEqual(len(first_tasks), 2)
            self.assertIn('"status": "ok"', first.stdout)
            self.assertIn('"status": "ok"', second.stdout)


if __name__ == "__main__":
    unittest.main()
