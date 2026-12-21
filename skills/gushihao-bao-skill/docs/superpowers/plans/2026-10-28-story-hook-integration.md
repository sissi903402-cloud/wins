# Story Hook Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `story-hook` the required live Hook engine for every single-story and trilogy `HOOK_SELECT` run without copying its knowledge base.

**Architecture:** The story-number Skill remains the orchestrator and passes its verified subject, locked strategy, safe scope, voice, and platform to the independent `story-hook`. The independent Skill owns structure retrieval and no-match approval behavior; the orchestrator owns compliance review, the ten-candidate selection gate, and downstream invalidation.

**Tech Stack:** Markdown Skill contracts, Node.js built-in test runner, Python `story-hook` knowledge-base checker.

**Spec:** `docs/superpowers/specs/2026-10-28-story-hook-integration-design.md`

## Global Constraints

- The authoritative Hook knowledge base remains only at `F:\故事号story hook skill`.
- Every `HOOK_SELECT` returns exactly ten materially different, fact-supported candidates or pauses.
- A temporary structure requires explicit current-use approval and never implies knowledge-base approval.
- Trilogy episodes use one locked knowledge-base revision and retain separate Hook choices.

## Review Focus

- Missing `story-hook` files must pause with the checked path and original error.
- A valid but empty or unsuitable active library must enter the temporary-structure approval branch.
- Candidate metadata must expose the tracking question without forcing the narration to use a literal question sentence.
- Ten candidates must differ by structure or information strategy, not wording only.
- Trilogy generation must not silently switch knowledge-base revision between episodes.

---

### Task 1: Add and verify the live Story Hook contract

**Files:**
- Create: `tests/story-hook-integration.test.js`
- Modify: `SKILL.md`
- Modify: `references/part1-viral-story-replication.md`
- Modify: `references/part1-rewriting.md`
- Modify: `references/stage-gated-interaction.md`
- Modify: `references/trilogy-mode.md`

**Interfaces:**
- Consumes: verified subject facts, `story_replication_strategy_brief`, `safe_scope_brief`, platform, voice, and the live `story-hook` revision.
- Produces: exactly ten Hook cards containing narration, structure ID/name, fit reason, tracking question, delayed information, fulfillment requirements, and risk notes.

- [ ] **Step 1: Write the failing integration contract test**

Create assertions that require the main Skill to declare `story-hook` as a required sub-Skill; require checks for the specified root files and `kb.py check`; require the seven candidate fields; require the no-match current-use approval branch; and require one locked revision across trilogy episodes.

- [ ] **Step 2: Run the new test to verify RED**

Run: `node --test tests/story-hook-integration.test.js`

Expected: FAIL because the current Skill does not mention `story-hook`.

- [ ] **Step 3: Implement the minimal live dependency contract**

Add the dependency declaration and failure behavior to `SKILL.md`; define retrieval, input, output, no-match, and ten-candidate rules in `references/part1-viral-story-replication.md`; align the concise Hook rules in the other three references without duplicating the22-entry catalog.

- [ ] **Step 4: Verify GREEN and regression behavior**

Run: `node --test tests/story-hook-integration.test.js`

Expected: PASS.

Run: `node --test tests/*.test.js`

Expected: all existing and new tests PASS.

Run: `python -X utf8 C:\Users\Administrator\.codex\skills\.system\skill-creator\scripts\quick_validate.py F:\故事号文案skill\.codex\skills\gushihao-bao-skill`

Expected: `Skill is valid!`

Run: `python -X utf8 F:\故事号story hook skill\scripts\kb.py check`

Expected: `revision` is `22`, with `22` active entries.

- [ ] **Step 5: Review the final diff**

Confirm no Hook knowledge entries were copied, no unrelated workflow changed, and all modified references agree on dependency failure, output fields, temporary structures, and trilogy revision locking.
