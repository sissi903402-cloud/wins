# Book Knowledge V1.1 — Codex / Claude Code

## Windows installation
1. Extract this ZIP into `F:\财富认知知识库\.agents\skills\book-knowledge` (or another Codex skills directory). Open that folder/project in Codex.
2. Install Python 3.10+ and run `python -m pip install -r requirements.txt` in the extracted skill directory.
3. Create `workspace/inbox` inside the skill directory and copy **legally accessible** PDF/EPUB/TXT/DOCX books there. Do not place original books inside the ZIP.
4. Run `python scripts/book_kb.py --workspace workspace quality-repair --inbox workspace/inbox --staging workspace/staging/quality-repair`, inspect the report, then run `python scripts/book_kb.py --workspace workspace sync-staged --staging workspace/staging/quality-repair`.
5. Tell Codex: `调用 book-knowledge，按 SKILL.md 的 V1.1 batch workflow 逐章完成待处理书籍的深度提取、验证、入库和报告；若任务中断请保留进度。`
6. To inspect: `python scripts/book_kb.py --workspace workspace status`, `books`, and `next-task`.
7. After extraction: run `index`, then use `search`, `get`, `related`, `books`, or `status`. Every command prints JSON.

## Claude Code
Copy the same folder into `.claude/skills/book-knowledge`, or link to one canonical folder; do not edit two divergent copies.

## What is automatic?
The batch CLI automatically discovers, hashes, parses and queues all supported books; skips identical successfully parsed books and records errors. Deep extraction still requires a real model. On a machine with an authenticated Codex CLI, the resumable coordinator can run that model chapter by chapter:

`python scripts/book_kb.py --workspace workspace continuous --batch-size 20 --max-retries 3`

This is not a Python imitation of AI: each chapter uses a real read-only Codex invocation. Progress is committed per chapter and indexed/reported per 20-chapter batch. Authentication, quota, or connection failure pauses honestly and the same command resumes. No OCR or automatic verified cross-book reasoning is claimed.

## Multi-Skill examples

`python scripts/book_kb.py --workspace workspace search --query "普通人为什么难以积累财富" --limit 10`

`python scripts/book_kb.py --workspace workspace get --card-id "CARD_ID"`

`python scripts/book_kb.py --workspace workspace related --card-id "CARD_ID" --limit 10`

`python scripts/book_kb.py --workspace workspace books`

`python scripts/book_kb.py --workspace workspace status`

## Cautions
PDF page markers are text locators, not independent fact verification. Scanned PDFs need separate OCR. Chapter detection is heuristic and needs review. Store copyrighted full text locally and avoid reproducing substantial excerpts in public output. Existing V1 workspaces can be reused with care; V1-imported books do not automatically get queued by `batch` unless placed in inbox. Back up your workspace before migration.
