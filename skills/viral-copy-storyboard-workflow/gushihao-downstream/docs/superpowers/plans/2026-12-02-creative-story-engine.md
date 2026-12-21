# Creative Story Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Part 1 draft as a natural storyteller-led story before post-draft validation, while separating narrative audience address from prohibited social CTAs.

**Architecture:** Add one focused creative-direction validator and integrate it into the existing Part 1 quality gate. Update workflow references so source mechanisms survive strategy handoff, drafting happens before records, and source comparison judges creative strength separately from text similarity.

**Tech Stack:** Markdown skill instructions, Node.js `node:test`, CommonJS validators.

**Spec:** `docs/superpowers/specs/2026-12-02-creative-story-engine-design.md`

## Global Constraints

- No fixed universal counts for scenes, audience address, reversals, psychology, or dialogue.
- Social CTAs and price language remain prohibited.
- Bounded, fact-grounded cinematic expression remains allowed.
- Review records are created only after a complete natural draft exists.

## Review Focus

- Narrative audience address must not be rejected as social CTA.
- A merely chronological battle summary must fail the creative-direction gate.
- Self-reported PASS without source and draft evidence must fail.
- Stories without direct address may pass only when the approved blueprint chooses implicit listener presence for material-driven reasons.
- Existing Part 1 fixtures must be migrated without weakening fact and continuity checks.

---

### Task 1: Creative direction contracts

**Files:**
- Create: `scripts/validate-creative-story-direction.js`
- Create: `tests/validate-creative-story-direction.test.js`

- [x] Write failing tests for drafting order, storyteller address, memorable scenes, experience/explanation grounding, retention events, and source-strength comparison.
- [x] Run the new test and verify RED.
- [x] Implement the focused validator.
- [x] Run the new test and verify GREEN.

### Task 2: Main Part 1 integration

**Files:**
- Modify: `scripts/validate-part1-story-quality.js`
- Modify: `tests/validate-part1-story-quality.test.js`
- Modify: `tests/validate-part1-remaining-commitments.test.js`

- [x] Write/update failing integration tests for `socialCtaRecords` and `narrativeAddressRecords`.
- [x] Verify RED against the existing gate.
- [x] Integrate creative-direction validation and update revision binding/output summary.
- [x] Run focused integration tests and verify GREEN.

### Task 3: Skill workflow and output contract

**Files:**
- Modify: `SKILL.md`
- Modify: `references/part1-rewriting.md`
- Modify: `references/hard-quality-gates.md`
- Modify: `references/part1-viral-story-replication.md`
- Modify: `references/output-contract.md`
- Modify: `tests/part1-immersive-story-workflow.test.js`

- [x] Add failing static workflow assertions for creative-first drafting and separated interaction types.
- [x] Verify RED.
- [x] Update the workflow documents and contract.
- [x] Verify GREEN.

### Task 4: Regression and deployment validation

**Files:**
- Modify: `tests/validate-part1-creative-regression.test.js`

- [x] Add the current summary-style failure characteristics as regression cases without copying the viral source into the Skill.
- [x] Run focused regression tests.
- [x] Run the complete Node test suite.
- [x] Run Skill quick validation and inspect all changed files for stale `interactionRecords` requirements.

