# Four Historical Visual Styles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Require a user choice among four fixed historical illustration styles before Part 3 and make the selected style govern both image prompts and the generated cover.

**Architecture:** Add a controlled style catalog to settings and a `VISUAL_STYLE_SELECT` human gate between Part 2 and Part 3. Bind the selection to a revisioned `visual_style_brief`, pass it through Part 3, and require Part 5 to inherit the same brief. Preserve the existing invalidation boundary: changing style invalidates Parts 3 and 5 only.

**Tech Stack:** Markdown Skill instructions, YAML configuration, Node.js `node:test` contract tests.

**Spec:** `docs/superpowers/specs/2026-11-19-four-style-selection-design.md`

## Global Constraints

- The catalog contains exactly four styles: `black-and-white-historical-documentary`, `woodcut-charcoal-narrative`, `limited-color-printmaking-narrative`, and `period-lianhuanhua-line-art`.
- Every single-story project must pause at `VISUAL_STYLE_SELECT`; no style may be auto-selected.
- A trilogy selects one shared style once for all three episodes.
- The chosen style controls both Part 3 prompts and Part 5 cover visuals.
- Changing style invalidates Parts 3 and 5 only; for a trilogy it invalidates those parts for all three episodes.
- Aspect ratio remains `9:16` and is outside this new choice.
- This workspace is not a Git repository, so verification replaces commit steps.

## Review Focus

- A normal run must not bypass `VISUAL_STYLE_SELECT` by falling back to the former default.
- A recommendation must remain advisory and must not create a locked `visual_style_brief`.
- Part 5 must not revert colored or line-art selections to the black-and-white documentary template.
- A trilogy must not permit episode-local style divergence.
- Existing Part 1, Part 2, Part 4, compliance, face, and narrative-quality constraints must remain unchanged.

---

### Task 1: Lock the new gate and four-style contract in tests

**Files:**
- Modify: `tests/stage-gated-interaction.test.js`
- Modify: `tests/part3-narrative-prompts.test.js`
- Modify: `tests/part5-workflow.test.js`
- Modify: `tests/trilogy-workflow.test.js`
- Modify: `tests/skill-discovery.test.js`

**Interfaces:**
- Consumes: the approved four-style design.
- Produces: failing contract tests for catalog membership, mandatory selection, downstream inheritance, and trilogy sharing.

- [ ] **Step 1: Replace former auto-lock assertions with mandatory-gate assertions**

Assert that `VISUAL_STYLE_SELECT` follows `AUTO_PART2`, presents exactly four controlled styles, requires a user single choice, and precedes `AUTO_PART3_PART4`.

- [ ] **Step 2: Add Part 3 and Part 5 inheritance assertions**

Assert that a revisioned `visual_style_brief` reaches every Part 3 prompt and that cover templates, palette, line language, and material inherit it without black-and-white fallback.

- [ ] **Step 3: Add trilogy sharing and invalidation assertions**

Assert one shared selection, no episode-local divergence, and simultaneous invalidation of all three episodes' Parts 3 and 5 after a shared-style change.

- [ ] **Step 4: Run focused tests and verify RED**

Run: `node --test tests/stage-gated-interaction.test.js tests/part3-narrative-prompts.test.js tests/part5-workflow.test.js tests/trilogy-workflow.test.js tests/skill-discovery.test.js`

Expected: FAIL on the former auto-lock behavior and missing four-style catalog/gate.

### Task 2: Add the catalog and mandatory selection flow

**Files:**
- Modify: `config/settings.yaml`
- Modify: `SKILL.md`
- Modify: `references/stage-gated-interaction.md`
- Modify: `references/part3-visual-composition.md`
- Modify: `references/output-contract.md`

**Interfaces:**
- Consumes: the failing tests from Task 1.
- Produces: `VISUAL_STYLE_SELECT` and a revisioned `visual_style_brief` with one of the four exact style IDs.

- [ ] **Step 1: Define the controlled catalog in settings**

Keep `9:16` as the aspect-ratio default; replace the single automatic style with four named style entries containing exact ID, Chinese name, core language, suitability, and prohibitions.

- [ ] **Step 2: Route the main state machine through `VISUAL_STYLE_SELECT`**

Update state tables and prose so Part 2 pauses, shows all four, allows one recommendation with a reason, waits for a user single choice, locks `visual_style_brief`, then enters Part 3.

- [ ] **Step 3: Make Part 3 consume the selected style**

Update `visual_composition_brief` and prompt rules so every prompt carries the selected style's color, line, texture, and negative constraints while preserving all existing story-quality and compliance rules.

- [ ] **Step 4: Update output and invalidation contracts**

Record the chosen style and revision in intermediate/final state; make any style change invalidate Parts 3 and 5 only.

- [ ] **Step 5: Run focused tests and verify GREEN**

Run: `node --test tests/stage-gated-interaction.test.js tests/part3-narrative-prompts.test.js tests/part5-workflow.test.js tests/trilogy-workflow.test.js tests/skill-discovery.test.js`

Expected: PASS.

### Task 3: Bind trilogy and cover generation to the shared selection

**Files:**
- Modify: `references/trilogy-mode.md`
- Modify: `references/part5-cover-generation.md`
- Modify: `references/compliance-gates.md`

**Interfaces:**
- Consumes: the locked `visual_style_brief` from Task 2.
- Produces: one trilogy-wide style and a cover-generation contract that inherits the selected visual system.

- [ ] **Step 1: Update trilogy selection and invalidation**

Require one four-way choice for the parent project, apply it to all episodes, prohibit episode-local overrides, and invalidate all episodes' Parts 3 and 5 when it changes.

- [ ] **Step 2: Update cover style inheritance**

Evaluate the existing cover templates only within the selected visual system; inherit its palette, line language, texture, and character rendering instead of forcing black-and-white documentary visuals.

- [ ] **Step 3: Preserve locked-field compliance behavior**

Treat `visual_style_brief` as a user-locked field; compliance may recommend a change but must not switch styles without user confirmation.

- [ ] **Step 4: Run focused tests**

Run: `node --test tests/trilogy-workflow.test.js tests/part5-workflow.test.js tests/compliance-workflow.test.js`

Expected: PASS.

### Task 4: Validate the complete Skill

**Files:**
- Verify: all files under the Skill root.

**Interfaces:**
- Consumes: Tasks 1-3.
- Produces: a validated Skill with no regression in the existing workflow.

- [ ] **Step 1: Run the full Node.js suite**

Run: `node --test tests/*.test.js`

Expected: all tests PASS with no warnings.

- [ ] **Step 2: Run the Skill structural validator**

Run: `python -X utf8 D:/CodexData/skills/.system/skill-creator/scripts/quick_validate.py F:/故事号文案skill/.codex/skills/gushihao-bao-skill`

Expected: valid Skill result.

- [ ] **Step 3: Search for stale auto-lock language**

Run: `rg -n "自动锁定|9:16.*黑白历史纪实|默认风格|default_style" SKILL.md config references tests`

Expected: no active rule bypasses `VISUAL_STYLE_SELECT`; historical mentions appear only where explicitly labeled as one catalog option or replaced test context.

- [ ] **Step 4: Review the four controlled descriptions manually**

Confirm the catalog has exactly four unique IDs and that Part 3 and Part 5 use the same selected ID and revision.
