#!/usr/bin/env python3
"""Audit formal cards against exact local chapter sources and write QA reports."""
import argparse
import json
import os
import subprocess
import sys
from collections import Counter, defaultdict
from pathlib import Path

from jsonschema import Draft202012Validator


QUESTIONS = [
    "普通人为什么难以积累财富？",
    "有哪些关于赚钱的反常识观点？",
    "不同书籍对财富自由有哪些不同解释？",
    "哪些真实案例适合讲成故事？",
    "哪些观点存在跨书籍分歧？",
]


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8")


def cli(script, workspace, *args):
    environment = os.environ.copy()
    environment["PYTHONIOENCODING"] = "utf-8"
    result = subprocess.run([sys.executable, str(script), "--workspace", str(workspace), *args], check=True, capture_output=True, text=True, encoding="utf-8", env=environment)
    return json.loads(result.stdout)


def audit(workspace, skill_root):
    schema = read(skill_root / "schemas" / "card.schema.json")
    validator = Draft202012Validator(schema)
    script = skill_root / "scripts" / "book_kb.py"
    chapters = {}
    metadata = {}
    for path in (workspace / "books").glob("*/metadata.json"):
        book_id = path.parent.name
        metadata[book_id] = read(path)
        chapters[book_id] = {item["id"]: item for item in read(path.parent / "chapters.json")}
    cards = []
    for path in sorted((workspace / "candidates").glob("*/*.json")):
        data = read(path);cards.extend(data if isinstance(data, list) else [data])
    ids = Counter(card.get("id") for card in cards)
    claims = Counter((card.get("book_id"), card.get("chapter_id"), card.get("claim", "").strip()) for card in cards)
    checks = []
    for card in cards:
        chapter = chapters.get(card.get("book_id"), {}).get(card.get("chapter_id"))
        start, end = card.get("quote_start"), card.get("quote_end")
        exact = bool(chapter and isinstance(start, int) and isinstance(end, int) and 0 <= start < end <= len(chapter["text"]) and chapter["text"][start:end] == card.get("quote"))
        errors = [error.message for error in validator.iter_errors(card)]
        checks.append({
            "card_id": card.get("id"), "book_id": card.get("book_id"), "chapter_id": card.get("chapter_id"),
            "book_title": metadata.get(card.get("book_id"), {}).get("title"), "type": card.get("type"),
            "content_origin": card.get("content_origin"), "exact_quote_match": exact,
            "quote_length_ok": len(card.get("quote", "")) <= 120, "schema_errors": errors,
            "duplicate_id": ids[card.get("id")] > 1,
            "duplicate_claim": claims[(card.get("book_id"), card.get("chapter_id"), card.get("claim", "").strip())] > 1,
        })
    searches = []
    for question in QUESTIONS:
        result = cli(script, workspace, "search", "--query", question, "--limit", "5")
        searches.append({"question": question, "count": result["count"], "items": [{"id": item["id"], "claim": item["claim"], "book_id": item["book_id"], "chapter_id": item["chapter_id"], "quote": item["quote"]} for item in result["items"]]})
    relations = []
    for path in sorted((workspace / "relations").glob("*.json")):
        data = read(path);relations.extend(data if isinstance(data, list) else [data])
    disagreement = [rel for rel in relations if rel.get("relation") in {"contrasts", "qualifies"} and rel.get("verification_status") == "reviewed"]
    by_book = Counter(card["book_id"] for card in cards)
    failures = [item for item in checks if not item["exact_quote_match"] or not item["quote_length_ok"] or item["schema_errors"] or item["duplicate_id"] or item["duplicate_claim"]]
    report = {
        "status": "pass" if len(cards) >= 20 and len(by_book) >= 2 and not failures else "fail",
        "cards_audited": len(cards), "books_represented": len(by_book), "cards_by_book": dict(by_book),
        "exact_quote_matches": sum(item["exact_quote_match"] for item in checks),
        "schema_valid": sum(not item["schema_errors"] for item in checks),
        "failures": failures, "checks": checks, "queries": searches,
        "cross_book_disagreements_or_qualifications": disagreement,
        "truth_boundary": "source_matched only proves the excerpt matches the local book text; external facts and statistics remain book-reported unless separately verified.",
    }
    out = workspace / "reports" / "formal-build" / "quality-audit"
    write(out.with_suffix(".json"), report)
    lines = ["# 正式知识库质量抽检", "", f"- 结果：`{report['status']}`", f"- 抽检卡片：{len(cards)}", f"- 覆盖书籍：{len(by_book)}", f"- 原文逐字匹配：{report['exact_quote_matches']}/{len(cards)}", f"- Schema 合格：{report['schema_valid']}/{len(cards)}", f"- 重复或失败：{len(failures)}", "", "## 五类问题检索", ""]
    for item in searches:
        lines.append(f"### {item['question']}")
        lines.append("")
        lines.extend(f"- {row['claim']}（{row['book_id']} / {row['chapter_id']}）" for row in item["items"])
        lines.append("")
    lines += ["## 跨书分歧或限定", ""]
    lines.extend(f"- `{rel['relation']}`：{rel['rationale']}" for rel in disagreement)
    lines += ["", "## 核查边界", "", report["truth_boundary"], ""]
    out.with_suffix(".md").parent.mkdir(parents=True, exist_ok=True)
    out.with_suffix(".md").write_text("\n".join(lines), encoding="utf-8")
    print(json.dumps({"status": report["status"], "cards_audited": len(cards), "books_represented": len(by_book), "failures": len(failures), "report": str(out.with_suffix('.json'))}, ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser();parser.add_argument("--workspace", required=True);parser.add_argument("--skill-root", required=True)
    args = parser.parse_args();audit(Path(args.workspace).resolve(), Path(args.skill_root).resolve())
