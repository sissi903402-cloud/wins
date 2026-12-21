# Character and Action Shot Structure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make story splitting create character-led establishment shots and separate distinct character actions without breaking exact narration conservation or complete joint actions.

**Architecture:** Keep `validate-shots.js` as the narrow text-conservation gate. Add a separate deterministic character/action structure validator, then pass the same structured records into the existing story-visual validator so Part 3 must visibly fulfill the Part 2 decisions.

**Tech Stack:** Markdown Skill contracts, Node.js CommonJS, `node:test`, existing deterministic validation scripts.

**Spec:** `docs/superpowers/specs/2026-10-31-character-action-shot-design.md`

## Global Constraints

- Preserve exact narration text, order, non-empty shots, and the minimum of 10 shots.
- Treat 35—60 characters as a weak balancing hint, never as the primary split rule.
- Do not split a joint action merely because it names multiple core characters.
- Do not merge distinct independent actions performed by the same or different characters into one shot.
- Keep all new character/action records internal and out of `分镜头.txt`.

## Review Focus

- Two core characters named in one indivisible joint action must remain one shot.
- Two characters acting differently at the same time and place must still become separate shots.
- A same-character micro-action chain with one goal and result must not be over-split.
- A major supporting character first seen jointly but acting independently later must be established at that later opportunity.
- A core character with no independent opportunity must require a grounded `joint_event_exempt` record rather than a fabricated portrait shot.

---

### Task 1: Add the Part 2 character/action structure validator

**Files:**
- Create: `scripts/validate-shot-structure.js`
- Create: `tests/validate-shot-structure.test.js`

**Interfaces:**
- Consumes: `{ source, shots, coreCharacters, actionBeatDecisions }`.
- Produces: `{ ok, checkedCoreCharacters, checkedActionBeats, establishedCharacters, exemptCharacters }` or a deterministic `TypeError`.

- [x] **Step 1: Write failing validator tests**

Cover valid independent establishment, a valid multi-character `joint` action in one shot, a valid `micro_chain`, rejection when two independent beats share one shot, rejection of unknown actors or shots, later-opportunity establishment, ungrounded evidence, and incomplete exemption records.

- [x] **Step 2: Run the new test file and verify RED**

Run: `node --test tests/validate-shot-structure.test.js`

Expected: FAIL because `validate-shot-structure.js` does not exist.

- [x] **Step 3: Implement `validateShotStructure(payload)` and its CLI**

Validate unique character/beat IDs; source-grounded names and evidence; shot-grounded establishment and action evidence; `lead|major_supporting`; `established|joint_event_exempt`; `independent|joint|micro_chain`; known actor IDs; known shot numbers; and one-to-one shot mapping for all distinct beat records.

- [x] **Step 4: Run the new test file and verify GREEN**

Run: `node --test tests/validate-shot-structure.test.js`

Expected: all tests pass.

### Task 2: Make the Skill produce and gate the new Part 2 records

**Files:**
- Modify: `references/part2-shot-splitting.md`
- Modify: `references/hard-quality-gates.md`
- Modify: `SKILL.md`
- Modify: `references/output-contract.md`
- Modify: `tests/part3-narrative-prompts.test.js`
- Create: `tests/character-action-shot-workflow.test.js`

**Interfaces:**
- Consumes: Task 1 validator contract.
- Produces: mandatory internal `coreCharacters` and `actionBeatDecisions` passed from Part 2 to Part 3.

- [x] **Step 1: Write failing workflow contract tests**

Assert core-character scoping, later independent-opportunity establishment, joint-action preservation, multi-actor/different-action splitting, same-actor state-changing action splitting, micro-chain preservation, weak-only length balancing, validator execution before Part 2 becomes valid, and downstream invalidation after either record changes.

- [x] **Step 2: Run the workflow tests and verify RED**

Run: `node --test tests/character-action-shot-workflow.test.js tests/part3-narrative-prompts.test.js`

Expected: new assertions fail against the current Skill contract.

- [x] **Step 3: Update the Skill contract and Part 2 workflow**

Define the approved role/action rules, exact internal fields, validator invocation order, retry behavior, user-visible output boundary, and invalidation semantics without weakening `validate-shots.js`.

- [x] **Step 4: Run the workflow tests and verify GREEN**

Run: `node --test tests/character-action-shot-workflow.test.js tests/part3-narrative-prompts.test.js`

Expected: all tests pass.

### Task 3: Enforce visual fulfillment in Part 3

**Files:**
- Modify: `scripts/validate-story-visual-quality.js`
- Modify: `tests/validate-story-visual-quality.test.js`
- Modify: `references/part3-visual-composition.md`
- Modify: `tests/part3-visual-composition.test.js`

**Interfaces:**
- Consumes: Task 2 `coreCharacters` and `actionBeatDecisions`; prompt fields `characterIds: string[]`, `primaryCharacterId: string|null`, and `actionBeatIds: string[]`.
- Produces: a story-visual PASS only when establishment shots and action beats are fulfilled by their assigned prompts.

- [x] **Step 1: Add failing visual-fulfillment tests**

Require known character/beat IDs, exact assigned-shot fulfillment, one primary core character on every establishment shot, no equal-primary ambiguity, action-beat coverage in the assigned prompt, and continued acceptance of grounded joint actions and exemptions.

- [x] **Step 2: Run the visual tests and verify RED**

Run: `node --test tests/validate-story-visual-quality.test.js tests/part3-visual-composition.test.js`

Expected: FAIL because the validator ignores character/action fulfillment fields.

- [x] **Step 3: Extend `validateStoryVisualQuality(payload)`**

Cross-check prompt metadata against the Part 2 records before density validation returns PASS; retain all existing first-frame, people-presence, empty-shot, density, and evidence checks.

- [x] **Step 4: Update Part 3 composition instructions**

Require character-led establishment prompts to remain action-based rather than portraits and require each assigned action beat to show its actor, action, and visible result.

- [x] **Step 5: Run the visual tests and verify GREEN**

Run: `node --test tests/validate-story-visual-quality.test.js tests/part3-visual-composition.test.js`

Expected: all tests pass.

### Task 4: Verify compatibility and the complete workflow

**Files:**
- Modify if needed: `tests/fixtures/adaptive-*.json`
- Modify if needed: `tests/adaptive-splitting-matrix.md`
- Test: `tests/*.test.js`

**Interfaces:**
- Consumes: Tasks 1—3 completed contracts.
- Produces: fresh evidence that the full Skill still passes with exact text conservation and the stronger role/action structure.

- [x] **Step 1: Run focused conservation and adaptive-splitting tests**

Run: `node --test tests/validate-shots.test.js tests/adaptive-fixtures.test.js`

Expected: all existing conservation tests pass without changing `validate-shots.js` behavior.

- [x] **Step 2: Run all Skill tests**

Run: `node --test tests/*.test.js`

Expected: zero failures; any intentional skip remains documented.

- [x] **Step 3: Run Skill structural validation**

Run: `python -X utf8 C:\Users\Administrator\.codex\skills\.system\skill-creator\scripts\quick_validate.py F:\故事号文案skill\.codex\skills\gushihao-bao-skill`

Expected: `Skill is valid!`
