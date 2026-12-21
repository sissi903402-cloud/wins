# Continuous deep-extraction mode

Continuous mode is a deterministic coordinator around a real, authorized Codex CLI worker. Python never manufactures semantic cards. The coordinator invokes one read-only, ephemeral model session per chapter, validates every quote against the parsed chapter, and alone performs writes.

## Start or resume

From the Skill directory:

```powershell
python scripts/book_kb.py --workspace workspace continuous --batch-size 20 --max-retries 3
```

The same command resumes from tasks whose status is `pending` or `retry`. Tasks already marked `complete` are skipped. A verified candidate left by an interrupted run is recovered without overwriting it. `failed` tasks are reported and excluded from automatic requeue after three attempts.

Use `--max-chapters N` only for a bounded acceptance test. Use `--model MODEL` only when an explicitly selected authorized model is required. The command runs in the foreground so usage errors and termination are visible; rerun the same command after a session, connection, or usage limit interruption.

## Persistence and safety

- Cards, exact-source verification, synthesis, and task state are saved after every successful chapter.
- The search index and a Markdown/JSON stage report are written after every batch of up to 20 chapters.
- Model output and logs are retained under `workspace/continuous/`; final cards remain under `workspace/candidates/`.
- A lock prevents two coordinators from writing the same queue concurrently.
- Source books and parsed chapter files are read-only. Continuous mode never calls import, quality repair, or formal sync.
- Workers run in a read-only sandbox and cannot invoke the coordinator, other Skills, or book scripts.
- Auth, quota, and connection failures pause the run instead of being misreported as completed extraction.

## Completion semantics

`complete` means no pending or failed chapter remains. If any chapter reaches three failures, the overall run is `paused`; inspect its task JSON and stage report before manually repairing or resetting that task to `pending`. Full-library duplicate, relation, and retrieval QA remains a separate final step after all processable tasks complete.
