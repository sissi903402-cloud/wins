# Short Video Baokuan Factor Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `short-video-baokuan-factor` the mandatory first analysis stage for uploaded viral copy and enforce its transferable factors through strategy, topic, Hook, and Part 1 validation.

**Architecture:** Add a controlled-Skill adapter contract in a focused reference, normalize the five-dimensional analysis into a validated `viral_factor_transfer_brief`, and carry that revision-locked brief through the existing replication workflow. Add deterministic Node validators for the brief and Part 1 realization, while moving `TOPIC_SCREEN` from the uploaded source to the user-selected new subject.

**Tech Stack:** Markdown Codex Skill instructions, YAML configuration, Node.js CommonJS, `node:test`, bundled `skill-creator` quick validator.

**Spec:** `docs/superpowers/specs/2026-11-03-short-video-baokuan-factor-integration-design.md`

## Global Constraints

- `short-video-baokuan-factor` remains a controlled 破局 Skill 商城 Skill; never copy it into a normal global Skill directory and never hardcode version `r1`.
- Remove only the uploaded reference copy's pre-analysis `TOPIC_SCREEN`; keep deep fact verification and `TOPIC_SCREEN` for the selected new subject.
- Keep all Part 1–5 and `publication_ready` compliance reviews.
- The factor report is visible but adds no confirmation gate; the next human gate remains project-directory confirmation.
- Do not write factor analysis into the formal `story-strategy-kb` without a separate explicit approval.
- Any source, factor brief, selected strategy, topic, Hook, or Part 1 revision change invalidates the dependent factor records.
- Do not claim a factor is proven viral without real performance data; describe it as a potentially effective mechanism.

## Review Focus

- A registered controlled Skill whose latest version changes between tasks: pin one version for one task and refresh only on the next task; covered in Task 3 protocol tests.
- A controlled Skill that is missing, inaccessible, or returns an incomplete five-dimension report: pause before project setup and never imitate the report; covered in Task 1 and Task 2 tests.
- A source with unsafe content but a safe transferable mechanism: allow mechanism analysis while ensuring the selected new topic still passes `TOPIC_SCREEN`; covered in Task 3 routing tests.
- A core factor with generic evidence such as “已体现” or evidence not found in the current draft: reject Part 1; covered in Task 4 validator tests.
- A trilogy with shared factors but different episode functions: preserve a series brief plus per-episode evidence without merging the three scripts; covered in Task 3 trilogy tests.

---

### Task 1: Lock the new routing and dependency contract with failing tests

**Files:**
- Create: `tests/baokuan-factor-integration.test.js`
- Modify: `tests/sensitive-topic-screening.test.js`
- Modify: `tests/replication-only-routing.test.js`

**Interfaces:**
- Consumes: current `SKILL.md`, first-part references, settings, and UI metadata as UTF-8 text.
- Produces: executable contract tests for the new state order and required controlled-Skill dependency.

- [ ] **Step 1: Add the new failing workflow tests**

Create assertions that require:

```js
assert.match(skill, /AWAIT_SOURCE[\s\S]*BAOKUAN_FACTOR_ANALYSIS[\s\S]*PROJECT_SETUP/);
assert.doesNotMatch(skill, /AWAIT_SOURCE[\s\S]{0,300}TOPIC_SCREEN[\s\S]{0,300}PROJECT_SETUP/);
assert.match(skill, /short-video-baokuan-factor/);
assert.match(skill, /breakout-skill-store/);
assert.match(replication, /viral_factor_transfer_brief/);
assert.match(replication, /策略[\s\S]*选题[\s\S]*Hook[\s\S]*第一部分/);
```

Also assert that `TOPIC_SCREEN` remains after selected-topic deep verification, that the factor report adds no confirmation gate, and that missing/invalid controlled-Skill output pauses rather than being imitated.

- [ ] **Step 2: Update the old source-screening assertion to describe selected-topic screening**

Rename the old test `screens topic and people before the first stage setup` and change it to require `REPLICATION_TOPIC_SELECT → deep verification → TOPIC_SCREEN → HOOK_SELECT`; retain the T0–T3, evidence, platform, and restricted-person tests.

- [ ] **Step 3: Run the focused tests and verify RED**

Run: `node --test tests/baokuan-factor-integration.test.js tests/sensitive-topic-screening.test.js tests/replication-only-routing.test.js`

Expected: FAIL because `BAOKUAN_FACTOR_ANALYSIS`, the controlled dependency, and factor propagation do not yet exist and the old route still screens the source.

- [ ] **Step 4: Record the exact failing assertions in the implementation notes**

Expected: failures are behavioral gaps, not syntax or path errors.

### Task 2: Add deterministic factor-brief validation

**Files:**
- Create: `scripts/validate-viral-factor-brief.js`
- Create: `tests/validate-viral-factor-brief.test.js`

**Interfaces:**
- Consumes: `validateViralFactorBrief(payload: object)` with `sourceRevision`, `analysisVersion`, `dimensions`, and `factors`.
- Produces: `{ ok: true, dimensions: 5, factors: number, coreFactors: number }` or throws a precise `TypeError`.

- [ ] **Step 1: Write the failing validator tests**

Test a valid payload and rejection of: a missing dimension, duplicate `factorId`, invalid transfer level, missing quoted/structural evidence, missing effect hypothesis, missing target transfer for a core factor, missing required downstream placement, and zero `core_required` factors.

Use these exact five dimension IDs:

```js
[
  'overall_viral_characteristics',
  'topic_and_content_value',
  'three_second_hook',
  'structure_and_pacing',
  'language_and_resonance',
]
```

Each factor interface is:

```js
{
  factorId,
  dimensionId,
  model,
  sourceEvidence,
  effectHypothesis,
  transferLevel: 'core_required' | 'supporting_optional' | 'forbidden',
  targetTransfer,
  requiredPlacements: ['strategy', 'topic', 'hook', 'part1'],
  forbiddenCopy,
}
```

- [ ] **Step 2: Run the new test and verify RED**

Run: `node --test tests/validate-viral-factor-brief.test.js`

Expected: FAIL with `Cannot find module '../scripts/validate-viral-factor-brief'`.

- [ ] **Step 3: Implement `validateViralFactorBrief(payload)`**

Follow the repository's CommonJS validator pattern: pure exported function, UTF-8 JSON stdin CLI, one JSON line on success, non-zero exit with a specific error on failure. Require all five dimensions exactly once and require every `core_required` factor to list all four downstream placements.

- [ ] **Step 4: Run the validator tests and verify GREEN**

Run: `node --test tests/validate-viral-factor-brief.test.js`

Expected: all tests PASS.

### Task 3: Integrate the controlled Skill and move source screening to the selected topic

**Files:**
- Create: `references/baokuan-factor-integration.md`
- Modify: `SKILL.md`
- Modify: `config/settings.yaml`
- Modify: `agents/openai.yaml`
- Modify: `references/stage-gated-interaction.md`
- Modify: `references/part1-viral-story-replication.md`
- Modify: `references/part1-rewriting.md`
- Modify: `references/sensitive-topic-screening.md`
- Modify: `references/compliance-gates.md`
- Modify: `references/output-contract.md`
- Modify: `references/trilogy-mode.md`
- Modify: `tests/baokuan-factor-integration.test.js`
- Modify: `tests/sensitive-topic-screening.test.js`
- Modify: `tests/trilogy-workflow.test.js`

**Interfaces:**
- Consumes: registered controlled Skill name `short-video-baokuan-factor`, latest store index version pinned per task, uploaded source revision(s).
- Produces: visible five-dimensional report plus validated internal `viral_factor_transfer_brief`; selected-topic `TOPIC_SCREEN` remains the only pre-Hook topic screen.

- [ ] **Step 1: Add failing trilogy and controlled-protocol assertions**

Require: list/index/get with one pinned version, actual-use start/finish semantics, no credential exposure, non-blocking receipt failures, series-level analysis plus episode-specific differences, and no concatenation of upper/middle/lower scripts.

- [ ] **Step 2: Run the Task 1 and trilogy tests and verify RED**

Run: `node --test tests/baokuan-factor-integration.test.js tests/sensitive-topic-screening.test.js tests/replication-only-routing.test.js tests/trilogy-workflow.test.js`

Expected: FAIL on the missing protocol reference and old trilogy source-screening route.

- [ ] **Step 3: Write `references/baokuan-factor-integration.md`**

Define the store adapter sequence, version pinning, five-dimension output, normalization into the Task 2 schema, visible report shape, failure behavior, usage receipt boundary, and trilogy handling. Reference the validator command `node scripts/validate-viral-factor-brief.js` and prohibit downstream use unless it returns parseable `ok: true`.

- [ ] **Step 4: Update the main state machine and dependency settings**

Add `BAOKUAN_FACTOR_ANALYSIS`, route source input there, then route to `PROJECT_SETUP`; add a controlled dependency block in `settings.yaml` with `store_skill: short-video-baokuan-factor` and `provider: breakout-skill-store`; update UI text to mention factor-first replication.

- [ ] **Step 5: Update first-part, screening, compliance, output, and trilogy references**

Remove only source-input `TOPIC_SCREEN` language. Preserve deep verification and `TOPIC_SCREEN` after one of 15 new topics is selected. Make `viral_factor_transfer_brief` mandatory input to all three strategies, all topic candidates, all Hook candidates, and Part 1. State that formal knowledge-base writes remain separately approved.

- [ ] **Step 6: Run the Task 1–3 tests and verify GREEN**

Run: `node --test tests/baokuan-factor-integration.test.js tests/sensitive-topic-screening.test.js tests/replication-only-routing.test.js tests/trilogy-workflow.test.js tests/validate-viral-factor-brief.test.js`

Expected: all tests PASS.

### Task 4: Enforce factor realization in Part 1

**Files:**
- Create: `scripts/validate-viral-factor-realization.js`
- Create: `tests/validate-viral-factor-realization.test.js`
- Modify: `SKILL.md`
- Modify: `references/part1-viral-story-replication.md`
- Modify: `references/part1-rewriting.md`
- Modify: `references/hard-quality-gates.md`
- Modify: `references/compliance-gates.md`
- Modify: `references/output-contract.md`
- Modify: `tests/baokuan-factor-integration.test.js`
- Modify: `tests/part1-immersive-story-workflow.test.js`
- Modify: `tests/revision-revalidation.test.js`

**Interfaces:**
- Consumes: `validateViralFactorRealization(payload: object)` with one exact source revision, brief revision, draft revision, narration, beat map, realization records, `forbiddenMatches`, `copiedSequences`, and `unverifiedFactDependencies`.
- Produces: `{ ok: true, checkedCoreFactors: number, checkedForbiddenFactors: number }` or throws a precise `TypeError`.

- [ ] **Step 1: Write the failing Part 1 realization tests**

The valid interface is:

```js
{
  sourceRevision,
  briefRevision,
  draftRevision,
  transferBrief: { sourceRevision, briefRevision, factors },
  beatMap: { sourceRevision, briefRevision, draftRevision, beats },
  narration,
  realization: { sourceRevision, briefRevision, draftRevision, factors },
  forbiddenMatches: [],
  copiedSequences: [],
  unverifiedFactDependencies: [],
}
```

Each core realization contains `factorId`, `evidenceQuote`, JavaScript UTF-16 code-unit offsets `[start,end)`, and `status: 'PASS'`. Test rejection of revision mismatch, a missing core beat, a missing core realization, generic evidence (`已体现`, `符合要求`), offsets that do not resolve to the exact quote, non-PASS status, forbidden matches, copied sequences, and unverified fact dependencies.

- [ ] **Step 2: Run the new test and verify RED**

Run: `node --test tests/validate-viral-factor-realization.test.js`

Expected: FAIL with `Cannot find module '../scripts/validate-viral-factor-realization'`.

- [ ] **Step 3: Implement `validateViralFactorRealization(payload)`**

Use the same CLI/export pattern as existing validators. Validate the embedded brief with `validateViralFactorBrief`, then require exactly one beat and one realization record for every `core_required` factor and confirm `narration.slice(start, end) === evidenceQuote`.

- [ ] **Step 4: Run the new tests and verify GREEN**

Run: `node --test tests/validate-viral-factor-realization.test.js tests/validate-viral-factor-brief.test.js`

Expected: all tests PASS.

- [ ] **Step 5: Insert the new gate into the Part 1 order**

Make the fixed order: oral rewrite and record rebuild → `validate-part1-story-quality.js` → `validate-viral-factor-realization.js` → `validate-strategy-realization.js` → fact and compliance review → `compare-copy.js`. Add “爆款因子兑现检查” to the visible Part 1 audit card and apply the existing three-rewrite limit.

- [ ] **Step 6: Add revision invalidation assertions and run focused workflow tests**

Run: `node --test tests/baokuan-factor-integration.test.js tests/part1-immersive-story-workflow.test.js tests/revision-revalidation.test.js tests/validate-viral-factor-realization.test.js`

Expected: all tests PASS and Part 1 edits invalidate factor realization plus every downstream artifact.

### Task 5: Full validation and deployment check

**Files:**
- Modify only if verification exposes a defect: files owned by Tasks 1–4.

**Interfaces:**
- Consumes: completed Skill tree.
- Produces: verified Skill with no known regression in existing workflows.

- [ ] **Step 1: Run all Node tests**

Run: `node --test tests/*.test.js`

Expected: all tests PASS with no warnings or unhandled errors.

- [ ] **Step 2: Run the Skill quick validator**

Run: `py -3 -X utf8 C:\Users\Administrator\.codex\skills\.system\skill-creator\scripts\quick_validate.py F:\故事号文案skill\.codex\skills\gushihao-bao-skill`

Expected: valid Skill result and exit code 0.

- [ ] **Step 3: Search for stale source-precheck routes and incorrect hardcoded versions**

Run searches for `AWAIT_SOURCE.*TOPIC_SCREEN`, source-input precheck language, `short-video-baokuan-factor`, `viral_factor_transfer_brief`, both validator names, and literal `r1` outside the approved design/temporary inspection artifacts.

Expected: no active instruction routes uploaded source copy through `TOPIC_SCREEN`; selected-topic screening remains; no runtime instruction hardcodes `r1`.

- [ ] **Step 4: Review the final diff manually**

Confirm that unrelated user files and existing work artifacts were not modified, controlled-Skill credentials were never copied, and the final instructions match the approved spec.

- [ ] **Step 5: Report verification evidence**

Include exact commands, passing counts, any pre-existing failures, and note that the workspace is not a Git repository so no commit was created.
