# Factor-Fed Story Workflow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the story strategy library absorb a validated viral-factor brief before producing four directions, reserve three of ten Hooks for source-Hook mechanism transfer, and reject short or recap-like first drafts that lack verifiable story depth.

**Architecture:** Keep `gushihao-bao-skill` as the orchestrator and `story-strategy-kb` as the strategy engine. Add a factor-fed mode to their shared strategy contract while preserving the strategy library's standalone three-strategy mode. Extend the existing deterministic validators instead of adding a second validation stack.

**Tech Stack:** Markdown Skill contracts, Node.js CommonJS validators and `node:test`, Python knowledge-base checks.

**Spec:** `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/docs/superpowers/specs/2026-11-03-factor-fed-story-workflow-design.md`

## Global Constraints

- Factor-fed replication produces exactly four strategies: three `knowledge_guided` and one `direct_factor_translation`.
- The strategy library must emit a revision-locked `factorAbsorptionRecord` before factor-fed strategies can validate.
- Hook selection remains ten candidates: exactly three `source_hook_mechanism` and seven `active_library`; every candidate still uses a real active `story-hook` structure.
- Effective source length is recomputed from source text and non-overlapping exclusions; exclusions are limited to enumerated non-narrative reasons and at most 25% of source length.
- First-part copy must be 80%–120% of effective source length; insufficient facts pause the workflow instead of lowering the minimum.
- Strong story validation requires lead, immediate task, three escalating obstacles, one sourced choice/disposition, two state changes, two concrete carriers, and an ending payoff.
- Existing fact verification, topic screening, compliance, revision invalidation, and downstream export rules remain in force.
- The workspace is not a Git repository, so commit steps are intentionally omitted; verification results must be reported explicitly.
- No subagents may be used unless the user explicitly selects a subagent-driven execution approach.

## Review Focus

- A valid standalone three-strategy call must remain valid while the same payload fails in factor-fed mode; Task 1 owns this test.
- Factor exclusions with overlapping UTF-16 offsets, unknown reasons, or more than 25% removal must fail; Task 5 owns these tests.
- Source-Hook transfer candidates that merely replace the person name or copy a long source span must fail; Task 4 owns these tests.
- A long but chronicle-like draft must fail even when it satisfies the length ratio; Task 5 owns this test.
- Trilogy routing must use one four-strategy factor-fed decision while preserving per-episode Hook selection; Task 6 owns this test.

---

### Task 1: Add the dual-mode strategy validation contract

**Files:**
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/scripts/validate-strategy-compatibility.js`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/validate-strategy-compatibility.test.js`

**Interfaces:**
- Consumes: `{ mode, sourceRevision, briefRevision, knowledgeRevision, coreFactorIds, factorAbsorptionRecord, strategies }`.
- Produces: `validateStrategyCompatibility(payload) -> { ok, mode, count, coreFactors, absorbedFactors }`.
- Preserves: legacy payloads without `mode` validate as standalone three-strategy mode.

- [ ] **Step 1: Write failing tests for factor-fed mode**

Add tests asserting that factor-fed mode rejects three strategies, a missing/incorrect revision-locked absorption record, generic “已覆盖” absorption text, a missing D strategy, multiple D strategies, and D coverage that does not reference the absorption record.

- [ ] **Step 2: Write the standalone compatibility test**

Assert that the existing three-strategy payload still returns `count: 3` in standalone mode and that the same group fails when `mode: 'factor_fed_replication'` is added.

- [ ] **Step 3: Run the focused test and verify RED**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/validate-strategy-compatibility.test.js`

Expected: new factor-fed tests fail because the validator still requires exactly three and has no absorption contract.

- [ ] **Step 4: Implement the minimal dual-mode validator**

Add mode-specific count and role checks, exact core-factor indexing for `factorAbsorptionRecord.factors`, revision equality, non-generic mechanism fields, and per-strategy absorption references. Keep existing immersive and factor placement checks shared by both modes.

- [ ] **Step 5: Run the focused test and verify GREEN**

Run the same `node --test` command; expected all tests pass.

### Task 2: Make factor absorption and four directions part of the main workflow

**Files:**
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/SKILL.md`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/references/part1-viral-story-replication.md`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/references/stage-gated-interaction.md`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/references/output-contract.md`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/references/trilogy-mode.md`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/part1-immersive-story-workflow.test.js`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/stage-gated-interaction.test.js`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/streamlined-autopilot-workflow.test.js`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/trilogy-workflow.test.js`

**Interfaces:**
- Consumes: Task 1 factor-fed validator contract.
- Produces: documented state transition `BAOKUAN_FACTOR_ANALYSIS -> FACTOR_ABSORPTION -> REPLICATION_STRATEGY_SELECT` with four user-visible strategies.

- [ ] **Step 1: Update workflow tests first**

Require a factor-absorption state/record before strategy selection, exactly four factor-fed strategies, A/B/C knowledge-guided roles, D direct-factor role, visible factor-bearing summaries, and one user choice. Remove obsolete assertions that factor-fed replication always uses exactly three.

- [ ] **Step 2: Run affected workflow tests and verify RED**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/part1-immersive-story-workflow.test.js .codex/skills/gushihao-bao-skill/tests/stage-gated-interaction.test.js .codex/skills/gushihao-bao-skill/tests/streamlined-autopilot-workflow.test.js .codex/skills/gushihao-bao-skill/tests/trilogy-workflow.test.js`

Expected: failures on missing factor-absorption state and old three-strategy wording.

- [ ] **Step 3: Update the main Skill and references**

Describe the factor absorption receipt, four strategy roles, D's direct functional sequence, the user-visible four-way comparison, and invalidation rules. State that direction choice does not authorize knowledge-base writes.

- [ ] **Step 4: Run affected workflow tests and verify GREEN**

Run the same command; expected all pass.

### Task 3: Add factor-fed mode to `story-strategy-kb`

**Files:**
- Modify: `C:/Users/Administrator/.codex/skills/story-strategy-kb/SKILL.md`
- Modify: `C:/Users/Administrator/.codex/skills/story-strategy-kb/references/output-contract.md`
- Modify: `C:/Users/Administrator/.codex/skills/story-strategy-kb/references/local-use.md`
- Modify: `C:/Users/Administrator/.codex/skills/story-strategy-kb/scripts/test_immersive_strategy_contract.py`
- Create: `C:/Users/Administrator/.codex/skills/story-strategy-kb/scripts/test_factor_fed_strategy_contract.py`

**Interfaces:**
- Consumes: a validated `viral_factor_transfer_brief` and the immersive constraints from Task 2.
- Produces: `factorAbsorptionRecord` plus four factor-fed strategy cards; standalone calls continue producing three strategies.

- [ ] **Step 1: Write the failing Python contract test**

Assert that the Skill and output contract distinguish standalone and factor-fed modes, require absorption before generation, name all absorption fields, require exactly four strategies in factor-fed mode, and reserve exactly one D role.

- [ ] **Step 2: Run strategy-library tests and verify RED**

Run: `python -X utf8 C:/Users/Administrator/.codex/skills/story-strategy-kb/scripts/test_factor_fed_strategy_contract.py`

Expected: failure because factor-fed mode and the four-strategy contract do not exist.

- [ ] **Step 3: Implement the minimal strategy-library contract**

Add the conditional route and output recipe. Preserve standalone three-strategy behavior and the no-write-without-approval rule. Require each factor absorption item to contain source evidence, normalized mechanism, fact condition, transferable function, forbidden imitation, downstream placements, and account/story-fit conclusion.

- [ ] **Step 4: Run all strategy-library checks**

Run:

```powershell
python -X utf8 C:/Users/Administrator/.codex/skills/story-strategy-kb/scripts/test_factor_fed_strategy_contract.py
python -X utf8 C:/Users/Administrator/.codex/skills/story-strategy-kb/scripts/test_immersive_strategy_contract.py
python -X utf8 C:/Users/Administrator/.codex/skills/story-strategy-kb/scripts/kb.py check
```

Expected: all exit successfully; knowledge base remains schema v2 and unchanged.

### Task 4: Enforce the 3＋7 Hook mix and source-Hook originality

**Files:**
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/scripts/validate-hook-story-voice.js`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/validate-hook-story-voice.test.js`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/fixtures/hook-story-voice-valid.json`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/references/part1-viral-story-replication.md`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/references/stage-gated-interaction.md`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/references/output-contract.md`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/story-hook-integration.test.js`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/part1-hook-workflow.test.js`

**Interfaces:**
- Consumes: `sourceHookText`, `sourceHookMechanismBrief`, ten hooks, and ten voice records.
- Produces: `validateHookStoryVoice(payload) -> { ok, count: 10, sourceMechanismHooks: 3, libraryHooks: 7, structureSource }`.

- [ ] **Step 1: Write failing tests for mix, distinct transfer aspects, and overlap**

Add tests for 2＋8 and 4＋6 failure, repeated `transferAspect`, missing source mechanism evidence, inactive/fabricated structure IDs, person-name-only replacement, and a longest contiguous overlap of ten or more characters with the source Hook.

- [ ] **Step 2: Run Hook tests and verify RED**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/validate-hook-story-voice.test.js .codex/skills/gushihao-bao-skill/tests/story-hook-integration.test.js .codex/skills/gushihao-bao-skill/tests/part1-hook-workflow.test.js`

Expected: failures because inspiration mode and overlap checks do not exist.

- [ ] **Step 3: Implement the minimal Hook validator changes**

Add `inspirationMode` and `transferAspect` validation without changing structure ownership. Implement an internal longest-common-substring check against `sourceHookText`; fail at ten UTF-16 code units. Require three distinct source transfer aspects and seven library candidates.

- [ ] **Step 4: Update Hook workflow documentation and visible card contract**

Add `来源类型` to all cards and `迁移说明` to the three source-mechanism cards. State that all ten still come from `story-hook` active structures and use only independently verified new-story facts.

- [ ] **Step 5: Run Hook tests and verify GREEN**

Run the same focused command; expected all pass.

### Task 5: Enforce relative length and seven-part story depth

**Files:**
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/scripts/validate-part1-story-quality.js`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/validate-part1-story-quality.test.js`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/fixtures/part1-immersive-story.json`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/fixtures/part1-history-recap.json`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/references/hard-quality-gates.md`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/references/part1-rewriting.md`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/references/output-contract.md`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/part1-immersive-story-workflow.test.js`

**Interfaces:**
- Consumes: `sourceCopy`, `sourceExclusions[]`, final `copy`, existing quality records, and `storyDepthRecord`.
- Produces: the existing quality result plus `effectiveSourceLength`, `minimumTargetLength`, `maximumTargetLength`, and `checkedStoryDepthDimensions: 7`.

- [ ] **Step 1: Write failing length tests**

Add the concrete regression: `sourceCopy.length === 1765` with no valid exclusion and `copy.length === 743` must fail. Add passing boundary tests at exactly 80% and 120%, plus failures for overlapping offsets, unknown exclusion reasons, incorrect excluded text, and more than 25% exclusion.

- [ ] **Step 2: Write failing story-depth tests**

Require exact evidence for lead, immediate task, three ordered escalating obstacles, one choice/disposition, two state changes, two concrete carriers, and ending payoff. Add a long chronicle fixture that meets length but lacks task/choice and must fail.

- [ ] **Step 3: Run quality tests and verify RED**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/validate-part1-story-quality.test.js .codex/skills/gushihao-bao-skill/tests/part1-immersive-story-workflow.test.js`

Expected: new tests fail because the validator trusts `targetLengthRange` and has no story-depth record.

- [ ] **Step 4: Implement effective-length validation**

Validate source text, UTF-16 offsets, exact excluded substrings, allowed reasons (`platform_cta`, `duplicate_boilerplate`, `non_narrative_metadata`), non-overlap, and the 25% cap. Compute and enforce `ceil(effective * 0.8)` and `floor(effective * 1.2)`; stop accepting caller-selected ranges as authority.

- [ ] **Step 5: Implement seven-part story-depth validation**

Add exact-quote checks, ordered obstacle progression, distinct state changes and carriers, and ending-payoff location. Cross-check the action-only retell so it contains the task, choice/disposition, and visible result.

- [ ] **Step 6: Update quality-gate documentation and fixtures**

Document the pause behavior when facts cannot support length or story depth. Update valid fixtures with real evidence and invalid fixtures with the intended failure.

- [ ] **Step 7: Run quality tests and verify GREEN**

Run the same focused command; expected all pass.

### Task 6: Reconcile all contracts, invalidation rules, and trilogy behavior

**Files:**
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/references/compliance-gates.md`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/references/baokuan-factor-integration.md`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/baokuan-factor-integration.test.js`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/revision-revalidation.test.js`
- Modify: `F:/故事号文案skill/.codex/skills/gushihao-bao-skill/tests/trilogy-workflow.test.js`

**Interfaces:**
- Consumes: Tasks 1–5 contracts.
- Produces: one consistent lifecycle for single stories and trilogies.

- [ ] **Step 1: Write failing integration assertions**

Require factor absorption invalidation, source-Hook revision invalidation, effective-length revision invalidation, one four-strategy decision for a trilogy, and separate 3＋7 Hook sets for each episode.

- [ ] **Step 2: Run integration tests and verify RED**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/baokuan-factor-integration.test.js .codex/skills/gushihao-bao-skill/tests/revision-revalidation.test.js .codex/skills/gushihao-bao-skill/tests/trilogy-workflow.test.js`

- [ ] **Step 3: Update contracts and invalidation prose**

Make every upstream revision invalidate exactly the downstream records specified in the design. Remove remaining factor-fed “three strategies” language and add the new review-card fields.

- [ ] **Step 4: Run integration tests and verify GREEN**

Run the same command; expected all pass.

### Task 7: Full verification and skill validation

**Files:**
- Verify only; edit earlier task files only if a failing test exposes a contract inconsistency.

**Interfaces:**
- Consumes: completed Tasks 1–6.
- Produces: verified local deployment of both Skills.

- [ ] **Step 1: Run every main-Skill Node test**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/*.test.js`

Expected: all tests pass with no warnings or unhandled errors.

- [ ] **Step 2: Run both knowledge checks and strategy-library tests**

Run:

```powershell
python -X utf8 C:/Users/Administrator/.codex/skills/story-strategy-kb/scripts/kb.py check
python -X utf8 C:/Users/Administrator/.codex/skills/story-strategy-kb/scripts/test_immersive_strategy_contract.py
python -X utf8 C:/Users/Administrator/.codex/skills/story-strategy-kb/scripts/test_factor_fed_strategy_contract.py
```

Expected: all exit successfully; no knowledge records are changed.

- [ ] **Step 3: Run structural validation for both Skills**

Run:

```powershell
python -X utf8 C:/Users/Administrator/.codex/skills/.system/skill-creator/scripts/quick_validate.py F:/故事号文案skill/.codex/skills/gushihao-bao-skill
python -X utf8 C:/Users/Administrator/.codex/skills/.system/skill-creator/scripts/quick_validate.py C:/Users/Administrator/.codex/skills/story-strategy-kb
```

Expected: both report valid Skill structure.

- [ ] **Step 4: Scan for obsolete integrated-workflow wording**

Run: `rg -n "恰好3套|整组三套|三套完整策略" F:/故事号文案skill/.codex/skills/gushihao-bao-skill C:/Users/Administrator/.codex/skills/story-strategy-kb`

Expected: remaining matches apply only to explicitly labeled standalone strategy-library mode; factor-fed workflow references four strategies.

- [ ] **Step 5: Review the final diff manually**

Because the workspace has no Git metadata, compare changed files against the design by reading their final contents and report the exact test totals and any limitations. Do not claim a commit or push.
