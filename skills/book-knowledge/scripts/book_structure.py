"""Format-aware extraction, structural segmentation, and quality helpers."""

from __future__ import annotations

import re
import statistics
from pathlib import PurePosixPath
from urllib.parse import unquote
from pathlib import Path


SUPPORTED_SUFFIXES = {".pdf", ".epub", ".docx", ".txt"}
NOISE_TITLES = {
    "cover",
    "contents",
    "copyright",
    "封面",
    "书名页",
    "版权",
    "版权信息",
    "版权页",
    "目录",
}

CHINESE_NUMBER = "一二三四五六七八九十百千万零〇两0-9"
BODY_HEADING_PATTERNS = (
    re.compile(rf"^第[{CHINESE_NUMBER}]+(?:章|节|篇|编|卷|部|部分)(?:[　 \t:：.-]+.+)?$", re.I),
    re.compile(r"^(?:chapter|part)\s+[0-9ivxlcdm]+(?:[ .:：-]+.+)?$", re.I),
    re.compile(r"^\d{1,3}[　 \t.、．]+\S.{1,70}$"),
)


def normalize(text: str) -> str:
    return text.replace("\r\n", "\n").replace("\r", "\n").replace("\x00", "")


def _page_block(page_number: int, text: str) -> str:
    return f"[PDF PAGE {page_number}]\n{normalize(text)}"


def _flatten_epub_toc(items, level=1):
    flattened = []
    for item in items:
        if isinstance(item, (list, tuple)) and len(item) == 2 and isinstance(item[1], (list, tuple)):
            node = item[0]
            flattened.append((level, getattr(node, "title", str(node)), getattr(node, "href", "")))
            flattened.extend(_flatten_epub_toc(item[1], level + 1))
        else:
            flattened.append((level, getattr(item, "title", str(item)), getattr(item, "href", "")))
    return flattened


def _epub_part_structure(soup):
    """Create stable plain text and offsets for HTML fragment identifiers."""
    from bs4 import NavigableString

    pieces = []
    offsets = {}
    cursor = 0
    for node in soup.descendants:
        if getattr(node, "attrs", None):
            fragment = node.get("id")
            if fragment and fragment not in offsets:
                offsets[fragment] = cursor
        if not isinstance(node, NavigableString) or node.parent.name in {"script", "style"}:
            continue
        value = str(node).strip()
        if not value:
            continue
        for parent in node.parents:
            fragment = parent.get("id") if getattr(parent, "attrs", None) else None
            if fragment and fragment not in offsets:
                offsets[fragment] = cursor
        if pieces:
            cursor += 1
        pieces.append(value)
        cursor += len(value)
    return normalize("\n".join(pieces)), offsets


def _find_heading_offset(part: str, title: str):
    compact = re.sub(r"\s+", "", title)
    if not compact:
        return None
    match = re.search(r"\s*".join(re.escape(char) for char in compact), part)
    return match.start() if match else None


def _detect_body_headings(text: str) -> list[dict]:
    """Find plausible isolated headings and prefer their body occurrence over TOC copies."""
    occurrences: dict[str, list[dict]] = {}
    for match in re.finditer(r"(?m)^([^\n]{1,90})$", text):
        title = re.sub(r"\s+", " ", match.group(1)).strip()
        if not title or _is_noise_title(title):
            continue
        if not any(pattern.fullmatch(title) for pattern in BODY_HEADING_PATTERNS):
            continue
        key = re.sub(r"\s+", "", title).casefold()
        occurrences.setdefault(key, []).append(
            {
                "level": 1,
                "title": title,
                "start": match.start(1),
                "method": "body_heading",
            }
        )

    # A contents page commonly repeats exact chapter titles before the actual body.
    # The final occurrence is therefore the safest body anchor for exact duplicates.
    anchors = [items[-1] for items in occurrences.values()]
    return sorted(anchors, key=lambda item: item["start"])


def extract_document(path: Path) -> dict:
    """Extract text plus format structure without modifying ``path``."""
    source = Path(path).expanduser().resolve()
    suffix = source.suffix.lower()
    if suffix not in SUPPORTED_SUFFIXES:
        return {
            "source_path": str(source),
            "format": suffix,
            "supported": False,
            "text": "",
            "pages": [],
            "page_offsets": [],
            "toc": [],
            "headings": [],
        }

    if suffix == ".pdf":
        import pymupdf

        pages = []
        offsets = []
        blocks = []
        cursor = 0
        with pymupdf.open(str(source)) as pdf:
            for index, page in enumerate(pdf, start=1):
                page_text = normalize(page.get_text("text"))
                block = _page_block(index, page_text)
                if blocks:
                    cursor += 2
                start = cursor
                blocks.append(block)
                cursor += len(block)
                pages.append(
                    {
                        "page": index,
                        "text": page_text,
                        "characters": len(page_text.strip()),
                        "images": len(page.get_images(full=True)),
                    }
                )
                offsets.append({"page": index, "start": start, "end": cursor})
            toc = [
                {"level": level, "title": title.strip(), "page": page_number}
                for level, title, page_number in pdf.get_toc(simple=True)
                if title and 1 <= page_number <= len(pdf)
            ]
        return {
            "source_path": str(source),
            "format": suffix,
            "supported": True,
            "text": "\n\n".join(blocks),
            "pages": pages,
            "page_offsets": offsets,
            "toc": toc,
            "headings": _detect_body_headings("\n\n".join(blocks)),
        }

    if suffix == ".epub":
        from bs4 import BeautifulSoup
        from ebooklib import ITEM_DOCUMENT, epub

        book = epub.read_epub(str(source))
        parts = []
        headings = []
        document_offsets = {}
        fragment_offsets = {}
        cursor = 0
        spine_items = []
        for entry in book.spine:
            item = book.get_item_with_id(entry[0])
            if item is not None and item.get_type() == ITEM_DOCUMENT:
                spine_items.append(item)
        for item in spine_items:
            name = item.get_name()
            if PurePosixPath(name).name.lower().startswith("ad_"):
                continue
            soup = BeautifulSoup(item.get_content(), "html.parser")
            part, local_fragments = _epub_part_structure(soup)
            if not part:
                continue
            if parts:
                cursor += 2
            document_offsets[name] = cursor
            for fragment, local in local_fragments.items():
                fragment_offsets[(name, fragment)] = cursor + local
            for tag in soup.find_all(["h1", "h2", "h3"]):
                title = tag.get_text(" ", strip=True)
                local = _find_heading_offset(part, title)
                if title and local is not None:
                    headings.append(
                        {
                            "level": int(tag.name[1]),
                            "title": title,
                            "start": cursor + local,
                            "method": "epub_heading",
                        }
                    )
            parts.append(part)
            cursor += len(part)
        toc = []
        for level, title, href in _flatten_epub_toc(book.toc):
            location = unquote(href or "").split("#", 1)
            name = location[0]
            fragment = location[1] if len(location) == 2 else ""
            start = fragment_offsets.get((name, fragment), document_offsets.get(name))
            if title and start is not None:
                toc.append({"level": level, "title": title.strip(), "start": start, "href": href})
        return {
            "source_path": str(source),
            "format": suffix,
            "supported": True,
            "text": "\n\n".join(parts),
            "pages": [],
            "page_offsets": [],
            "toc": toc,
            "headings": headings,
        }

    if suffix == ".docx":
        from docx import Document

        paragraphs = [paragraph.text for paragraph in Document(str(source)).paragraphs]
        text = normalize("\n".join(paragraphs))
    else:
        text = normalize(source.read_text(encoding="utf-8-sig"))
    return {
        "source_path": str(source),
        "format": suffix,
        "supported": True,
        "text": text,
        "pages": [],
        "page_offsets": [],
        "toc": [],
        "headings": _detect_body_headings(text),
    }


def _is_noise_title(title: str) -> bool:
    compact = re.sub(r"\s+", "", title).lower()
    if compact in NOISE_TITLES:
        return True
    return bool(
        re.match(rf"^第[{CHINESE_NUMBER}]+部分", compact)
        or re.match(r"^part[0-9ivxlcdm]+", compact, re.I)
    )


def _toc_leaf_anchors(document: dict) -> list[dict]:
    toc = document.get("toc", [])
    leaves = []
    for index, item in enumerate(toc):
        if _is_noise_title(item["title"]):
            continue
        next_level = toc[index + 1]["level"] if index + 1 < len(toc) else 0
        if next_level > item["level"]:
            continue
        leaves.append(dict(item))
    by_page = {}
    for item in leaves:
        prior = by_page.get(item["page"])
        if prior is None or item["level"] >= prior["level"]:
            by_page[item["page"]] = item
    return [by_page[page] for page in sorted(by_page)]


def _units_from_pdf_toc(document: dict) -> list[dict]:
    anchors = _toc_leaf_anchors(document)
    if len(anchors) < 2:
        return []
    page_offsets = {item["page"]: item for item in document["page_offsets"]}
    text = document["text"]
    units = []
    for index, anchor in enumerate(anchors):
        start = page_offsets[anchor["page"]]["start"]
        if index + 1 < len(anchors):
            end = page_offsets[anchors[index + 1]["page"]]["start"]
            page_end = anchors[index + 1]["page"] - 1
        else:
            end = len(text)
            page_end = len(document["pages"])
        if end <= start:
            continue
        units.append(
            {
                "id": f"CH{len(units) + 1:03d}",
                "title": anchor["title"],
                "start": start,
                "end": end,
                "text": text[start:end],
                "unit_type": "chapter",
                "segmentation_method": "pdf_toc",
                "confidence": "high",
                "synthetic": False,
                "source_page_start": anchor["page"],
                "source_page_end": page_end,
                "hierarchy_level": anchor["level"],
            }
        )
    return units


def _units_from_headings(document: dict) -> list[dict]:
    anchors = [item for item in document.get("headings", []) if not _is_noise_title(item["title"])]
    if document.get("format") == ".epub" and anchors:
        for level in sorted({item.get("level", 1) for item in anchors}):
            candidates = [item for item in anchors if item.get("level", 1) == level]
            if len(candidates) >= 2:
                anchors = candidates
                break
    anchors = sorted(anchors, key=lambda item: item["start"])
    if len(anchors) < 2:
        return []
    text = document["text"]
    units = []
    for index, anchor in enumerate(anchors):
        start = anchor["start"]
        end = anchors[index + 1]["start"] if index + 1 < len(anchors) else len(text)
        if end <= start:
            continue
        units.append(
            {
                "id": f"CH{len(units) + 1:03d}",
                "title": anchor["title"],
                "start": start,
                "end": end,
                "text": text[start:end],
                "unit_type": "chapter",
                "segmentation_method": anchor.get("method", "body_heading"),
                "confidence": "high" if anchor.get("method") == "epub_heading" else "medium",
                "synthetic": False,
                "source_page_start": None,
                "source_page_end": None,
                "hierarchy_level": anchor.get("level", 1),
            }
        )
    return units


def _units_from_epub_toc(document: dict) -> list[dict]:
    anchors = []
    for item in document.get("toc", []):
        if _is_noise_title(item["title"]):
            continue
        if anchors and item["start"] == anchors[-1]["start"]:
            if item.get("level", 1) >= anchors[-1].get("level", 1):
                anchors[-1] = item
            continue
        anchors.append(item)
    anchors = sorted(anchors, key=lambda item: item["start"])
    if len(anchors) < 2:
        return []
    text = document["text"]
    units = []
    for index, anchor in enumerate(anchors):
        start = anchor["start"]
        end = anchors[index + 1]["start"] if index + 1 < len(anchors) else len(text)
        if end <= start:
            continue
        units.append(
            {
                "id": f"CH{len(units) + 1:03d}", "title": anchor["title"],
                "start": start, "end": end, "text": text[start:end],
                "unit_type": "chapter", "segmentation_method": "epub_toc",
                "confidence": "high", "synthetic": False,
                "source_page_start": None, "source_page_end": None,
                "hierarchy_level": anchor.get("level", 1),
            }
        )
    return units


def _fallback_chunks(text: str, chunk_size: int, overlap: int) -> list[dict]:
    if chunk_size <= overlap or overlap < 0:
        raise ValueError("chunk_size must be greater than overlap")
    units = []
    start = 0
    while start < len(text):
        end = min(len(text), start + chunk_size)
        units.append(
            {
                "id": f"FC{len(units) + 1:03d}",
                "title": f"兜底分块 {len(units) + 1}",
                "start": start,
                "end": end,
                "text": text[start:end],
                "unit_type": "fallback_chunk",
                "segmentation_method": "overlapping_window",
                "confidence": "low",
                "synthetic": True,
                "source_page_start": None,
                "source_page_end": None,
                "hierarchy_level": None,
                "overlap_chars": overlap if units else 0,
            }
        )
        if end == len(text):
            break
        start = end - overlap
    return units


def segment_document(document: dict, chunk_size: int = 12000, overlap: int = 1000) -> list[dict]:
    """Return real structural units when available, otherwise explicit chunks."""
    if not document.get("supported"):
        return []
    if document.get("format") == ".pdf":
        units = _units_from_pdf_toc(document)
        if units:
            return units
    if document.get("format") == ".epub":
        units = _units_from_epub_toc(document)
        if units:
            return units
    units = _units_from_headings(document)
    if units:
        return units
    return _fallback_chunks(document.get("text", ""), chunk_size, overlap)


def _duplicate_paragraph_ratio(text: str) -> float:
    paragraphs = [re.sub(r"\s+", "", item) for item in re.split(r"\n\s*\n|(?<=。)\n", text)]
    paragraphs = [item for item in paragraphs if len(item) >= 30 and not item.startswith("[PDFPAGE")]
    if not paragraphs:
        return 0.0
    seen = set()
    duplicate_chars = 0
    total_chars = sum(map(len, paragraphs))
    for item in paragraphs:
        if item in seen:
            duplicate_chars += len(item)
        seen.add(item)
    return duplicate_chars / total_chars if total_chars else 0.0


def analyze_quality(document: dict, units: list[dict]) -> dict:
    """Return deterministic parsing-quality metrics and a conservative gate status."""
    text = document.get("text", "")
    pages = document.get("pages", [])
    source_chars = sum(item.get("characters", 0) for item in pages) if pages else len(text.strip())
    denominator = max(1, len(text))
    visible = [char for char in text if not char.isspace()]
    visible_count = max(1, len(visible))
    replacement_ratio = text.count("\ufffd") / denominator
    control_ratio = sum(ord(char) < 32 and char not in "\n\r\t" for char in text) / denominator
    cjk_ratio = sum("\u3400" <= char <= "\u9fff" for char in visible) / visible_count
    text_page_coverage = (
        sum(item.get("characters", 0) >= 20 for item in pages) / len(pages) if pages else 1.0
    )
    real_units = [unit for unit in units if not unit.get("synthetic") and unit.get("unit_type") == "chapter"]
    fallback_units = [unit for unit in units if unit.get("synthetic") or unit.get("unit_type") == "fallback_chunk"]
    sizes = [len(unit.get("text", "").strip()) for unit in units]
    duplicate_ratio = _duplicate_paragraph_ratio(text)
    issues = []
    remediation = []

    if not document.get("supported"):
        status = "unsupported"
        issues.append(f"unsupported_format:{document.get('format', '')}")
        remediation.append("Convert a copy to EPUB or TXT with a local tool; keep the original unchanged.")
    elif document.get("format") == ".pdf" and (source_chars < 200 or text_page_coverage < 0.10):
        status = "repair_required"
        issues.append("image_only_or_nearly_textless_pdf")
        remediation.append("Create an OCR-derived copy and rerun quality repair; do not overwrite the source PDF.")
    elif replacement_ratio > 0.01 or control_ratio > 0.01:
        status = "repair_required"
        issues.append("probable_garbled_text")
        remediation.append("Repair encoding or extraction before deep analysis.")
    elif len(real_units) >= 2 and (not pages or text_page_coverage >= 0.50):
        status = "pass"
    else:
        status = "review"
        issues.append("no_reliable_real_chapter_boundaries" if fallback_units else "too_few_real_chapters")
        remediation.append("Review structural anchors; fallback chunks are searchable context, not real chapters.")

    if duplicate_ratio > 0.15:
        issues.append("high_duplicate_paragraph_ratio")
        if status == "pass":
            status = "review"
    if source_chars < 1000 and status == "pass":
        status = "review"
        issues.append("very_short_extraction")
    if len(sizes) >= 30 and statistics.median(sizes) < 500:
        issues.append("over_fragmented_structure")
        remediation.append("Use higher-level EPUB headings or merge tiny adjacent sections before deep extraction.")
        if status == "pass":
            status = "review"
    generic_numbered = sum(
        bool(re.search(r"第\d+章$", unit.get("title", ""))) for unit in real_units
    )
    if len(real_units) >= 80 and generic_numbered / len(real_units) >= 0.8:
        issues.append("generic_numbered_conversion_units")
        remediation.append("Verify whether numbered EPUB files are real chapters or conversion slices before extraction.")
        if status == "pass":
            status = "review"

    return {
        "quality_status": status,
        "extracted_characters": source_chars,
        "unit_count": len(units),
        "real_unit_count": len(real_units),
        "fallback_unit_count": len(fallback_units),
        "text_page_coverage": round(text_page_coverage, 6),
        "replacement_ratio": round(replacement_ratio, 8),
        "control_ratio": round(control_ratio, 8),
        "cjk_ratio": round(cjk_ratio, 6),
        "duplicate_paragraph_ratio": round(duplicate_ratio, 6),
        "unit_size": {
            "min": min(sizes) if sizes else 0,
            "median": int(statistics.median(sizes)) if sizes else 0,
            "max": max(sizes) if sizes else 0,
        },
        "issues": issues,
        "remediation": remediation,
    }
