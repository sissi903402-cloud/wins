# Part 3 Visual Composition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Strengthen 来财's Part 2 visual planning and Part 3 prompt composition so outputs are visually distinct, story- or viewpoint-driven, emotionally resonant where warranted, and led by a strong first frame.

**Architecture:** Add one focused visual-composition reference as the binding Part 3 brief, extend Part 2 with hidden planning metadata, and route the main skill and output contract through the new checks. Protect the behavior with static contract tests consistent with the existing skill test suite.

**Tech Stack:** Markdown skill instructions, Node.js built-in test runner.

**Spec:** `docs/superpowers/specs/2026-10-18-part3-visual-composition-design.md`

## Global Constraints

- Preserve all existing sensitive-topic, platform-compliance, output, and invalidation gates.
- Do not alter narration, shot count, or visible Part 2 and Part 3 output templates.
- Hidden planning metadata must never be exported to user-facing files.
- This directory is not a Git repository; verification replaces commit steps.

## Review Focus

- A story should retain character identity without permitting visually repeated adjacent shots.
- An opinion script should not accidentally receive a recurring protagonist or people in every frame.
- A highlight borrowed for the opening must not become a duplicate image later.
- Emotional imagery must remain grounded in source meaning rather than fabricate biography.
- Camera-only variation must fail the adjacent-shot difference check.

---

### Task 1: Lock the visual behavior with failing tests

**Files:**
- Create: `tests/part3-visual-composition.test.js`

**Interfaces:**
- Consumes: approved design spec.
- Produces: static contract assertions for all approved rules.

- [x] Write tests for content routing, hidden metadata, first-frame selection, adjacent diversity, emotional triggers, and pre-display self-check.
- [x] Run the new test and confirm it fails because the focused reference and routing do not yet exist.

### Task 2: Implement the visual composition contract

**Files:**
- Create: `references/part3-visual-composition.md`
- Modify: `references/part2-shot-splitting.md`
- Modify: `SKILL.md`
- Modify: `references/output-contract.md`

**Interfaces:**
- Consumes: Task 1 assertions.
- Produces: a binding `visual_composition_brief` passed to the visual sub-skill and a mandatory pre-display validator.

- [x] Add the focused reference with exact content-type routing, first-frame three-candidate selection, adjacency thresholds, emotional rules, and self-check failures.
- [x] Add hidden Part 2 planning metadata while preserving the visible contract.
- [x] Route Part 3 through the reference and pass its locked requirements to the visual sub-skill.
- [x] Update the output contract so failed visual checks cannot be displayed or reviewed for compliance.
- [x] Run the new test and confirm it passes.

### Task 3: Regression and skill validation

**Files:**
- Verify: all skill and test files.

**Interfaces:**
- Consumes: completed instructions.
- Produces: evidence that the feature and prior behavior coexist.

- [x] Run the complete Node test suite and confirm all tests pass.
- [x] Run the skill validator and confirm the skill is valid.
- [x] Verify the registered skill path resolves to this updated directory.
