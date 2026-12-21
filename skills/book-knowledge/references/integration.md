# Multi-Skill integration

## Inputs
`{ "action":"search", "query":"财富与收入的区别", "filters":{"book_id":null,"type":null}, "limit":10 }`
`{ "action":"get", "card_id":"CARD_ID" }`
`{ "action":"related", "card_id":"CARD_ID", "limit":10 }`
`{ "action":"books" }`
`{ "action":"status" }`
`{ "action":"extract", "book_id":"BOOK001", "chapter_id":"CH001" }`
`{ "action":"verify", "book_id":"BOOK001", "candidate_path":"..." }`

## Outputs
`{ "status":"ok", "book_id":null, "items":[{"card_id":"...", "claim":"...", "book_id":"...", "chapter_id":"...", "quote":"...", "quote_start":0, "quote_end":12, "verification_status":"source_matched"}], "evidence":[], "warnings":[], "next_action":"choose_topic" }`

## Unified CLI / JSON

All commands print JSON to stdout and use the same formal workspace:

`python scripts/book_kb.py --workspace workspace search --query "财富自由" --limit 10`

`python scripts/book_kb.py --workspace workspace get --card-id "CARD_ID"`

`python scripts/book_kb.py --workspace workspace related --card-id "CARD_ID" --limit 10`

`python scripts/book_kb.py --workspace workspace related --query "资产 收入" --limit 10`

`python scripts/book_kb.py --workspace workspace books`

`python scripts/book_kb.py --workspace workspace status`

Only cards with `verification_status=source_matched` enter the index. `related` labels reviewed relations separately from low-confidence keyword/tag candidates.

## Boundaries
Topic planner: consumes knowledge cards, outputs topic candidates and card IDs; may not alter cards.
Viral analyst: outputs narrative mechanisms and risks, never treats viral copy as a factual source.
Script writer: consumes selected topic and card IDs, writes independent expression, and distinguishes evidence from speculation.
Fact checker: checks book source, independent real-world truth where needed, and platform risk separately.
Data review: records performance and content IDs, never rewrites book evidence.

## Project instruction suggestions
AGENTS.md: 'When asked to retrieve or analyze books, use book-knowledge. Do not generate citations without quote match. Ask for topic confirmation before drafting scripts.'
CLAUDE.md: same rule; refer to the skill by name. Avoid recursive auto-triggering between skills. Human confirms topic before long-form writing.

## Deployment
From project root on Windows PowerShell:
`New-Item -ItemType Directory -Force .agents/skills, .claude/skills`
`Copy-Item -Recurse book-knowledge .agents/skills/book-knowledge`
`Copy-Item -Recurse book-knowledge .claude/skills/book-knowledge`
Keep `book-knowledge` as canonical and redeploy copies after updates. Point both at the SAME external workspace via `--workspace`.
