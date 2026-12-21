---
name: book-knowledge
description: Import and deeply analyze legally accessible books into evidence-grounded knowledge cards; retrieve and compare ideas for downstream agents. Trigger on book ingestion, chapter extraction, source verification, cross-book comparisons, or knowledge retrieval. Do not write viral scripts or invent citations.
---
# Book Knowledge V1.1

## Role and boundary
This is an evidence-first knowledge service, not a copywriting skill. It never converts a speculative creative hook into a book fact. Respect access rights and do not output substantial copyrighted passages.

## Project root
Run scripts from this skill folder or supply absolute paths. Default workspace is `workspace/` beneath the skill folder; override with `--workspace`. Never modify source books. Prefer user-confirmed book title, author, edition and rights notes.

## Workflow
1. **Quality staging first**: run `python scripts/book_kb.py --workspace workspace quality-repair --inbox workspace/inbox --staging workspace/staging/quality-repair-v1.2 --recursive`. Inspect `workspace/reports/quality-summary.md`. Only `pass` books may enter deep extraction; `review`, `repair_required`, and `unsupported` remain blocked.
2. **Promote quality-pass staging**: after reviewing the reports, run `python scripts/book_kb.py --workspace workspace sync-staged --staging workspace/staging/quality-repair-v1.2`. This archives an older formal queue before replacement, preserves exact-hash completed work, and never modifies source ebooks or candidate cards.
3. **Review chapters**: inspect `workspace/books/BOOK001/chapters.json`. Importer uses format structure plus heuristics; correct boundaries before analysis. `import` remains available for one-off TXT/DOCX/EPUB/text-PDF ingestion.
3. **Deep extraction**: for EACH chapter, read all its text in bounded segments; follow `references/extraction_protocol.md` and `schemas/card.schema.json`. Output evidence-grounded JSON card(s), each with exact source quote <= 120 chars, chapter ID, character offsets, claim, evidence, counterpoint, applicability, certainty, and `content_origin` (`author_view`, `book_reported_fact`, or `ai_inference`). Store candidate cards as `workspace/candidates/BOOK001/*.json`. DO NOT mark verified merely because the model generated the card.
4. **Verify**: run `python scripts/book_kb.py verify --book-id BOOK001 --candidate PATH`. Exact quote and offsets are checked against imported chapter text. Status becomes `source_matched` (not independent factual verification), `needs_review`, or `unsupported`. Only source-matched cards are indexed by default.
5. **Index/search**: run `python scripts/book_kb.py --workspace workspace index` then `search --query '...'`. Natural-language Chinese queries use explainable substring ranking, not opaque semantic claims. Every result includes book, chapter, quote and offsets.
6. **Connections**: create relation candidates following `schemas/relation.schema.json`; record `supports`, `contrasts`, `qualifies`, `extends`, `duplicates`, `applies_to`. Both endpoints must be source-matched. Cross-book connections are model hypotheses unless explicitly documented by source.
7. **Quality**: run `python scripts/book_kb.py quality --book-id BOOK001`. Also perform manual sample review, chapter coverage, duplicates, conflicting interpretations, and provenance checks.

## Output contract
Return `status`, `book_id`, `items`, `evidence`, `warnings`, `next_action`. For creative agents provide only knowledge + references + caveats, not a finished script. See `references/integration.md`.

## Unified CLI / JSON interface

All operations emit JSON on stdout:

- `search --query "..." [--limit 10] [--book-id ...] [--type ...]`
- `get --card-id CARD_ID`
- `related --card-id CARD_ID [--limit 10]` or `related --query "..."`
- `books`
- `status`

`related` marks curated relations as `reviewed_relation` and heuristic overlaps as `candidate_related`; consumers must not merge those verification levels.

## Extraction safeguards
- Treat `CH###` real structural units and `FC###` synthetic overlapping chunks differently. Never describe an `FC###` unit as a chapter.
- OCR and MOBI conversion must create derived copies; never overwrite or delete the original ebook.
- A two-chapter pilot belongs in an isolated pilot workspace and must not complete formal tasks.
- Distinguish author's claim, quoted third-party claim, empirical fact, example, model inference, and creative angle.
- Do not infer statistics, dialogue, motives or historical events absent in text.
- Every card must be anchored to exact source text and locator; uncertainty must be visible.
- Anti-common-sense cards require a grounded conventional assumption and explicit textual support for the counterclaim; avoid fabricated strawmen.
- For factual claims, source matching only proves the book says it, not that it is true. External corroboration is a separate optional downstream task.
- No downstream Skill may mutate source evidence or mark a card verified without checks.

## Dual-agent use
Canonical skill lives in one directory. Symlink/copy it into `.agents/skills/book-knowledge` for Codex and `.claude/skills/book-knowledge` for Claude Code. Avoid editing deployed copies separately. Include agent-specific root instructions from `references/integration.md`.

## V1.1 batch workflow (mandatory)
1. Run `quality-repair`, inspect the quality reports, then run `sync-staged` to create the formal queue from pass books. `batch` remains compatible with older workspaces. Parsing and queueing do **not** autonomously run model inference.
2. Run `progress`, then `next-task` to get one complete chapter. Process every pending task with the extraction protocol. Long chapters must be read in segments; do not truncate.
3. Save card candidates at `workspace/candidates/<book_id>/<chapter_id>.json`; run `verify --book-id ... --candidate ...`. This writes verified cards back to the same candidate path.
4. Only after all cards in a chapter are `source_matched`, call `complete-task --book-id ... --chapter-id ...`. A chapter with no supported cards needs manual review; do not mark complete falsely.
5. Repeat `next-task` until empty, then `index`, `quality --book-id ...`, `progress`. Produce an honest summary of skipped, failed, pending and completed work.
6. On interruption, rerun `sync-staged` (unchanged hashes preserve completed chapters) and resume `next-task`. Never claim background execution or unattended completion if the agent session ends.
7. Any semantic cross-book connections require separate source-grounded agent review; the CLI does not auto-generate them.

## Continuous deep-extraction mode

When the user explicitly requests unattended continuation and the local Codex CLI is installed and authenticated, follow `references/continuous_processing.md`. Run `continuous --batch-size 20 --max-retries 3`; it uses a real read-only Codex worker, saves each chapter immediately, rebuilds the index and writes a report after every batch, and resumes only `pending`/`retry` tasks. Never substitute a non-model Python summarizer. Never report full completion while a task is pending or failed. If the CLI, authentication, connection, or usage allowance is unavailable, preserve state and report the exact pause reason plus the same one-command resume instruction.
