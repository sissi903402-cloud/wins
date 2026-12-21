# Repository guidance

- `skills/` is the canonical copy. Do not edit generated or installed copies as a separate source of truth.
- Preserve every skill's `name`, trigger intent, required human gates, and authorization boundaries.
- Keep paths relative to the skill root or configurable through environment variables. Do not add drive-letter paths or user-specific home paths.
- Never commit credentials, Codex session state, browser data, raw copyrighted books, caches, or `.env` files.
- After changing skills, run `python3 scripts/verify.py` and the affected skill's tests.
- Keep `skills/viral-copy-storyboard-workflow/gushihao-downstream` synchronized with `skills/gushihao-bao-skill` when the downstream workflow is intentionally upgraded.

