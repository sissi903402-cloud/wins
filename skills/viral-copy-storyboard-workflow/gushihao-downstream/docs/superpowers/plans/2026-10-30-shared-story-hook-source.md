# Shared Story Hook Source Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Codex-installed `story-hook` entry and the story-number workflow use one physical Hook skill and knowledge base.

**Architecture:** Keep `F:\故事号story hook skill` as the only physical source. Replace the current C-drive copy with a recoverable Windows directory junction after proving both copies are valid and equivalent.

**Tech Stack:** Windows PowerShell directory junctions, Python knowledge-base checker and unittest, Node.js built-in test runner.

**Spec:** `docs/superpowers/specs/2026-10-30-shared-story-hook-source-design.md`

## Global Constraints

- Preserve `F:\故事号story hook skill` as the only physical source.
- Move the current C-drive directory to a timestamped sibling backup before creating the junction; do not delete it.
- Do not alter Hook generation, compliance, revision locking, or selection behavior.
- Do not declare completion unless both paths and both test suites pass fresh verification.

## Review Focus

- C and F knowledge bases differ before migration: stop without moving either directory.
- The C target is already a reparse point: inspect and stop unless it already targets the exact F source.
- The timestamped backup name already exists: generate a new collision-free name.
- Junction creation succeeds but resolves to the wrong target: restore the backup and report the mismatch.
- Tests fail after linking: keep the recoverable backup and report failures without deleting either source.

---

### Task 1: Prove the migration preconditions

**Files:**
- Read: `F:\故事号story hook skill\knowledge\state.json`
- Read: `C:\Users\Administrator\.codex\skills\story-hook\knowledge\state.json`
- Test: `F:\故事号story hook skill\tests\test_kb.py`

**Interfaces:**
- Consumes: the two existing physical skill directories.
- Produces: evidence that the C path is a normal directory and both knowledge bases are valid and identical.

- [ ] **Step 1: Run `scripts\kb.py check` from both roots**

Expected: both report `ok: true`, revision `22`, `entries: 22`, and `active_entries: 22`.

- [ ] **Step 2: Compare SHA-256 hashes for the two authoritative content files**

Compare `knowledge\state.json` and `references\hook-catalog.md`; expected: both pairs are identical.

- [ ] **Step 3: Inspect the C path reparse metadata**

Expected before migration: the path exists as a normal directory with no `LinkType` or target. If it is already a junction to the exact F root, skip Task 2 and proceed to Task 3.

### Task 2: Replace the duplicate with a recoverable junction

**Files:**
- Move: `C:\Users\Administrator\.codex\skills\story-hook`
- Create: `C:\Users\Administrator\.codex\skills\story-hook` as a directory junction

**Interfaces:**
- Consumes: Task 1 precondition evidence.
- Produces: a C-drive junction targeting `F:\故事号story hook skill`, plus a timestamped sibling backup of the former C directory.

- [ ] **Step 1: Move the exact C directory to a collision-free timestamped sibling backup**

Resolve and verify both absolute paths remain under `C:\Users\Administrator\.codex\skills` before moving.

- [ ] **Step 2: Create the junction at the original C path**

Use PowerShell `New-Item -ItemType Junction` with exact literal link and target paths.

- [ ] **Step 3: Verify the new link metadata and resolved target**

Expected: `LinkType` is `Junction` and target is exactly `F:\故事号story hook skill`. On mismatch, remove only the newly created junction and restore the timestamped backup.

### Task 3: Verify shared behavior end to end

**Files:**
- Test: `F:\故事号story hook skill\tests\test_contract.py`
- Test: `F:\故事号story hook skill\tests\test_kb.py`
- Test: `F:\故事号文案skill\.codex\skills\gushihao-bao-skill\tests\*.test.js`

**Interfaces:**
- Consumes: the junction created in Task 2.
- Produces: fresh proof that both entry paths share one valid knowledge base and the orchestrator contract remains intact.

- [ ] **Step 1: Run the knowledge-base checker through both paths**

Expected: identical revision and entry counts from C and F.

- [ ] **Step 2: Verify shared-file identity through both paths**

Expected: matching hashes for `knowledge\state.json` and `references\hook-catalog.md`, and a write-neutral path resolution check confirms both reach the F source.

- [ ] **Step 3: Run all `story-hook` Python tests**

Run `python -X utf8 -m unittest discover -s tests -v` from the F root; expected: all tests pass.

- [ ] **Step 4: Run all story-number Skill Node.js tests**

Run `node --test tests/*.test.js` from `F:\故事号文案skill\.codex\skills\gushihao-bao-skill`; expected: all tests pass.

- [ ] **Step 5: Report the backup path and recovery behavior**

State the exact backup directory retained and explain that removing the junction and moving the backup back restores the former two-copy layout.

