import sys
import tempfile
import unittest
from pathlib import Path

import pymupdf
from ebooklib import epub


SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))

from book_structure import extract_document, segment_document


class StructureTest(unittest.TestCase):
    def test_pdf_toc_leaf_entries_beat_repeated_contents_titles(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "structured.pdf"
            document = pymupdf.open()
            contents = document.new_page()
            contents.insert_textbox(
                pymupdf.Rect(50, 50, 545, 790),
                "Contents\n01 First chapter\n02 Second chapter\n",
            )
            first = document.new_page()
            first.insert_textbox(
                pymupdf.Rect(50, 50, 545, 790),
                "01 First chapter\n" + "First body evidence.\n" * 25,
            )
            second = document.new_page()
            second.insert_textbox(
                pymupdf.Rect(50, 50, 545, 790),
                "02 Second chapter\n" + "Second body evidence.\n" * 25,
            )
            document.set_toc(
                [
                    [1, "Contents", 1],
                    [1, "Part One", 2],
                    [2, "01 First chapter", 2],
                    [2, "02 Second chapter", 3],
                ]
            )
            document.save(source)
            document.close()

            extracted = extract_document(source)
            units = segment_document(extracted)

            self.assertEqual([u["title"] for u in units], ["01 First chapter", "02 Second chapter"])
            self.assertEqual([u["id"] for u in units], ["CH001", "CH002"])
            self.assertTrue(all(u["segmentation_method"] == "pdf_toc" for u in units))
            self.assertTrue(all(u["synthetic"] is False for u in units))
            self.assertNotIn("Contents", " ".join(u["text"] for u in units))
            self.assertIn("First body evidence", units[0]["text"])
            self.assertIn("Second body evidence", units[1]["text"])

    def test_body_headings_create_real_chapters_and_skip_repeated_toc_titles(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "body.txt"
            source.write_text(
                "目录\n01 周期的力量\n02 财富的选择\n\n"
                "01 周期的力量\n" + "第一章正文证据。\n" * 80 + "\n"
                "02 财富的选择\n" + "第二章正文证据。\n" * 80,
                encoding="utf-8",
            )

            units = segment_document(extract_document(source))

            self.assertEqual([u["title"] for u in units], ["01 周期的力量", "02 财富的选择"])
            self.assertEqual([u["id"] for u in units], ["CH001", "CH002"])
            self.assertTrue(all(u["segmentation_method"] == "body_heading" for u in units))
            self.assertTrue(all(u["synthetic"] is False for u in units))
            self.assertIn("第一章正文证据", units[0]["text"])
            self.assertIn("第二章正文证据", units[1]["text"])
            self.assertNotIn("目录", "".join(u["text"] for u in units))

    def test_fallback_chunks_are_overlapping_and_never_claim_to_be_chapters(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "unstructured.txt"
            source.write_text("无结构正文" * 1300, encoding="utf-8")

            units = segment_document(extract_document(source), chunk_size=2000, overlap=200)

            self.assertGreater(len(units), 2)
            self.assertTrue(all(u["id"].startswith("FC") for u in units))
            self.assertTrue(all(u["unit_type"] == "fallback_chunk" for u in units))
            self.assertTrue(all(u["segmentation_method"] == "overlapping_window" for u in units))
            self.assertTrue(all(u["synthetic"] is True for u in units))
            self.assertEqual(units[0]["text"][-200:], units[1]["text"][:200])

    def test_pdf_part_container_on_its_own_page_is_not_a_chapter(self):
        document = {
            "supported": True,
            "format": ".pdf",
            "text": "A" * 300,
            "pages": [{"page": n} for n in range(1, 4)],
            "page_offsets": [
                {"page": 1, "start": 0, "end": 100},
                {"page": 2, "start": 100, "end": 200},
                {"page": 3, "start": 200, "end": 300},
            ],
            "toc": [
                {"level": 1, "title": "第一部分 周期", "page": 1},
                {"level": 1, "title": "01 第一章", "page": 2},
                {"level": 1, "title": "02 第二章", "page": 3},
            ],
            "headings": [],
        }
        units = segment_document(document)
        self.assertEqual([unit["title"] for unit in units], ["01 第一章", "02 第二章"])

    def test_epub_prefers_highest_heading_level_and_drops_contents(self):
        text = "目录\n" + "A" * 100 + "第一章\n" + "B" * 100 + "小节\n" + "C" * 100 + "第二章\n" + "D" * 100
        document = {
            "supported": True, "format": ".epub", "text": text, "pages": [], "page_offsets": [], "toc": [],
            "headings": [
                {"level": 1, "title": "目录", "start": 0, "method": "epub_heading"},
                {"level": 1, "title": "第一章", "start": text.index("第一章"), "method": "epub_heading"},
                {"level": 2, "title": "小节", "start": text.index("小节"), "method": "epub_heading"},
                {"level": 1, "title": "第二章", "start": text.index("第二章"), "method": "epub_heading"},
            ],
        }
        units = segment_document(document)
        self.assertEqual([unit["title"] for unit in units], ["第一章", "第二章"])

    def test_epub_extraction_follows_spine_and_ignores_ad_documents(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "spine.epub"
            book = epub.EpubBook(); book.set_identifier("spine"); book.set_title("spine"); book.set_language("zh")
            first = epub.EpubHtml(uid="c1", file_name="Chapter1.xhtml", content="<h1><span>第一章</span><span>起点</span></h1><p>甲正文</p>")
            tenth = epub.EpubHtml(uid="c10", file_name="Chapter10.xhtml", content="<h1>第十章 终点</h1><p>癸正文</p>")
            second = epub.EpubHtml(uid="c2", file_name="Chapter2.xhtml", content="<h1>第二章 选择</h1><p>乙正文</p>")
            advert = epub.EpubHtml(uid="ad", file_name="ad_chapter.xhtml", content="<h1>读累了记得休息一会哦~</h1><p>广告</p>")
            for item in (first, tenth, second, advert): book.add_item(item)
            book.add_item(epub.EpubNcx()); book.add_item(epub.EpubNav())
            book.spine = [first, advert, second, tenth]
            epub.write_epub(str(source), book)

            units = segment_document(extract_document(source))

            self.assertEqual([unit["title"] for unit in units], ["第一章 起点", "第二章 选择", "第十章 终点"])
            self.assertNotIn("广告", "".join(unit["text"] for unit in units))

    def test_epub_toc_fragment_anchors_segment_heading_free_content(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "toc.epub"
            book = epub.EpubBook(); book.set_identifier("toc"); book.set_title("toc"); book.set_language("zh")
            chapter = epub.EpubHtml(uid="body", file_name="body.xhtml", content=(
                "<a id='one'></a><div>第一节标题<p>第一节正文证据。</p></div>"
                "<a id='two'></a><div>第二节标题<p>第二节正文证据。</p></div>"
            ))
            book.add_item(chapter); book.add_item(epub.EpubNcx()); book.add_item(epub.EpubNav())
            book.toc = [epub.Link("body.xhtml#one", "第一节", "one"), epub.Link("body.xhtml#two", "第二节", "two")]
            book.spine = [chapter]
            epub.write_epub(str(source), book)

            units = segment_document(extract_document(source))

            self.assertEqual([unit["title"] for unit in units], ["第一节", "第二节"])
            self.assertTrue(all(unit["segmentation_method"] == "epub_toc" for unit in units))
            self.assertIn("第一节正文证据", units[0]["text"])
            self.assertIn("第二节正文证据", units[1]["text"])


if __name__ == "__main__":
    unittest.main()
