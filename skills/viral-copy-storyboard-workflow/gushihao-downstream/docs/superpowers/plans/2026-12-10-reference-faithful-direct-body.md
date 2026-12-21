# Reference-Faithful Direct Body Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the story Skill's strategy/topic/Hook candidate funnel with a reference-faithful direct-body workflow while preserving the existing storyboard, image-prompt, publishing, and cover stages.

**Architecture:** Stage 1 becomes a three-route writing engine: same-subject rewrite, user-specified new-subject replication, or one-candidate automatic subject replication. A per-source narrative blueprint and a compact fact boundary drive the full draft; source-strength comparison and the existing surface-difference tool gate delivery. Stages 2–5 continue to consume the confirmed Part 1 revision through their existing contracts.

**Tech Stack:** Markdown Skill contracts, Node.js built-in test runner, CommonJS validation scripts, existing `compare-copy.js`, existing compliance and continuity dependencies.

**Spec:** `.codex/skills/gushihao-bao-skill/docs/superpowers/specs/2026-12-10-reference-faithful-direct-body-design.md`

## Global Constraints

- Do not generate the removed 4-strategy, 15-topic, or 10-Hook artifacts in the background.
- The current viral source controls narrative structure; current-subject evidence controls factual content.
- Automatic subject discovery checks one candidate and at most one fallback; it never builds a candidate list.
- `compare-copy.js` remains a surface-overlap diagnostic and never acts as proof of viral quality.
- Part 1 copy changes invalidate both comparison reports and all downstream outputs.
- Existing Part 2–5 behavior remains unchanged except for accepting the new confirmed Part 1 contract.
- The workspace is not a Git repository; commit steps are replaced by explicit changed-file and test-result recording.

## Review Focus

- A request that keeps the source person and event must route to same-subject rewriting without forcing a new subject — pinned in Task 1.
- A supplied new subject must be locked directly and must not trigger candidate generation — pinned in Task 1.
- A source-only request must stop after two unsupported subject attempts rather than expanding a hidden candidate pool — pinned in Task 2.
- A draft that copies distinctive source wording while claiming structural fidelity must fail the originality/difference review — pinned in Task 4.
- A confirmed Part 1 must still enter the existing storyboard, image-prompt, publishing, and cover chain — pinned in Task 5.

---

### Task 1: Pin the New Stage-1 Routing Contract

**Files:**
- Create: `.codex/skills/gushihao-bao-skill/tests/reference-faithful-direct-body-workflow.test.js`
- Modify: `.codex/skills/gushihao-bao-skill/tests/stage-gated-interaction.test.js`
- Modify: `.codex/skills/gushihao-bao-skill/tests/replication-only-routing.test.js`
- Modify: `.codex/skills/gushihao-bao-skill/tests/part1-hook-workflow.test.js`

**Interfaces:**
- Consumes: approved design specification.
- Produces: executable text-contract tests for `same_subject_rewrite`, `specified_subject_replication`, and `automatic_subject_replication`.

- [ ] **Step 1: Write failing routing tests**

Add assertions that the Skill defines exactly the three routes, locks a user-specified subject without candidate generation, routes “保留原人物／原事件” to same-subject rewriting, and routes source-only input to single-candidate automatic selection with one fallback maximum.

- [ ] **Step 2: Write failing removal tests**

Assert that active Stage-1 instructions no longer require `REPLICATION_STRATEGY_SELECT`, `REPLICATION_TOPIC_SELECT`, fixed four strategies, fixed fifteen topics, fixed ten Hooks, or a user Hook selection before a full draft.

- [ ] **Step 3: Write downstream-preservation assertions**

Assert that `REVIEW_PART1` confirmation still precedes `AUTO_PART2`, and that the active contract still names Part 2 storyboard, Part 3 image prompts, Part 4 publishing, and Part 5 cover output.

- [ ] **Step 4: Run focused tests and confirm RED**

Run: `node --test ".codex/skills/gushihao-bao-skill/tests/reference-faithful-direct-body-workflow.test.js" ".codex/skills/gushihao-bao-skill/tests/stage-gated-interaction.test.js" ".codex/skills/gushihao-bao-skill/tests/replication-only-routing.test.js" ".codex/skills/gushihao-bao-skill/tests/part1-hook-workflow.test.js"`

Expected: FAIL on old strategy/topic/Hook requirements and missing three-route contract.

- [ ] **Step 5: Record changed tests and RED output**

Record the exact failing test names in the execution notes because Git commits are unavailable.

### Task 2: Replace the Main Skill and Human-Gate State Machine

**Files:**
- Modify: `.codex/skills/gushihao-bao-skill/SKILL.md`
- Modify: `.codex/skills/gushihao-bao-skill/references/stage-gated-interaction.md`
- Modify: `.codex/skills/gushihao-bao-skill/config/settings.yaml` only if it contains active legacy Stage-1 state or dependency keys.

**Interfaces:**
- Consumes: the route names and forbidden legacy requirements pinned in Task 1.
- Produces: active state sequence `SOURCE_ANALYSIS → PROJECT_SETUP → SUBJECT_ROUTE → FACT_BOUNDARY → DIRECT_DRAFT → REVIEW_PART1`, followed by the unchanged downstream chain.

- [ ] **Step 1: Replace the Stage-1 state sequence in `SKILL.md`**

Define the three route predicates, direct full-draft behavior, one-candidate/one-fallback automatic discovery, and the two normal Stage-1 human gates: project directory when missing and final Part 1 confirmation.

- [ ] **Step 2: Remove active strategy and Hook-library dependencies**

Remove `story-strategy-kb` and `story-hook` from Stage-1 required dependencies; retain `cn-content-compliance` and `dontbesilent` at their post-draft review positions. Keep legacy scripts/files only when another current caller still uses them, but do not route new work through them.

- [ ] **Step 3: Rewrite `stage-gated-interaction.md`**

Replace strategy, topic, and Hook selection sections with source blueprint, subject routing, fact boundary, direct draft, internal comparison/rewrite, and final confirmation sections. Preserve visual-style and cover-text human gates.

- [ ] **Step 4: Update settings only when active keys conflict**

Search `config/settings.yaml` for strategy/topic/Hook state names or fixed candidate counts; remove or rename only conflicting keys and preserve unrelated downstream configuration.

- [ ] **Step 5: Run Task-1 tests and confirm routing GREEN**

Run the Task-1 focused test command.

Expected: PASS for route/removal/state assertions; unrelated tests may still fail until later tasks update their contracts.

- [ ] **Step 6: Record changed files and results**

List modified files and passing focused tests in the execution notes.

### Task 3: Rewrite the Reference-Replication and Fact-Boundary Guidance

**Files:**
- Modify: `.codex/skills/gushihao-bao-skill/references/part1-viral-story-replication.md`
- Modify: `.codex/skills/gushihao-bao-skill/references/baokuan-factor-integration.md`
- Modify: `.codex/skills/gushihao-bao-skill/references/sensitive-topic-screening.md`
- Modify: `.codex/skills/gushihao-bao-skill/tests/baokuan-factor-integration.test.js`
- Modify: `.codex/skills/gushihao-bao-skill/tests/local-viral-factor-skill-integration.test.js`
- Modify: `.codex/skills/gushihao-bao-skill/tests/sensitive-topic-screening.test.js`
- Retire from active routing tests: `.codex/skills/gushihao-bao-skill/tests/replication-topic-candidates.test.js`

**Interfaces:**
- Consumes: route and state contract from Task 2.
- Produces: `sourceNarrativeBlueprint`, `subjectRoute`, and `factBoundary` guidance used by direct drafting.

- [ ] **Step 1: Update tests for the lightweight source blueprint**

Assert that the blueprint contains tracking subject, opening function, paragraph developments, reveal order, emotional curve, climax/payoff, voice/rhythm, ending response, must-preserve mechanisms, adjustable mechanisms, and fact-inapplicable mechanisms. Assert that no long factor report or absorption record is required before drafting.

- [ ] **Step 2: Update tests for fact-bound automatic discovery**

Assert one candidate plus one fallback maximum, no displayed or hidden candidate list, and a hard stop when neither candidate can carry every core mechanism.

- [ ] **Step 3: Rewrite `part1-viral-story-replication.md` around the three routes**

Define same-subject invariants, specified-subject locking, automatic-subject evidence requirements, exact source-blueprint fields, and the rule that unsupported mechanisms produce a visible mismatch rather than a silent generic rewrite.

- [ ] **Step 4: Reduce `baokuan-factor-integration.md`**

Replace the long six-dimension report and factor-absorption handoff with current-source blueprint extraction. Keep source evidence quotes and migration conditions needed for later comparison; remove strategy/topic/Hook landing records.

- [ ] **Step 5: Redirect sensitive screening**

Make the screen evaluate only the locked source subject, user-specified subject, or current automatic candidate. T2/T3 returns to `SUBJECT_ROUTE` or stops; it never returns to batch topic selection or Hook selection.

- [ ] **Step 6: Run focused tests**

Run: `node --test ".codex/skills/gushihao-bao-skill/tests/reference-faithful-direct-body-workflow.test.js" ".codex/skills/gushihao-bao-skill/tests/baokuan-factor-integration.test.js" ".codex/skills/gushihao-bao-skill/tests/local-viral-factor-skill-integration.test.js" ".codex/skills/gushihao-bao-skill/tests/sensitive-topic-screening.test.js"`

Expected: PASS.

- [ ] **Step 7: Record changed files and results**

List the retired active requirements separately from files retained for historical compatibility.

### Task 4: Make Part-1 Quality Comparison and Difference Checking the Delivery Gate

**Files:**
- Modify: `.codex/skills/gushihao-bao-skill/references/part1-creative-engine.md`
- Modify: `.codex/skills/gushihao-bao-skill/references/output-contract.md`
- Modify: `.codex/skills/gushihao-bao-skill/scripts/validate-part1-compact-creative-quality.js`
- Modify: `.codex/skills/gushihao-bao-skill/tests/validate-part1-compact-creative-quality.test.js`
- Modify: `.codex/skills/gushihao-bao-skill/tests/compare-copy.test.js`
- Modify: `.codex/skills/gushihao-bao-skill/tests/part1-immersive-story-workflow.test.js`

**Interfaces:**
- Consumes: `sourceNarrativeBlueprint`, `factBoundary`, complete draft, and `copyRevision`.
- Produces: final copy, `viralQualityComparison`, `differenceReport`, completed-improvements list, unresolved-mismatches list, and a compact review card bound to one revision.

- [ ] **Step 1: Write failing comparison-contract tests**

Require eight dimensions: opening retention, tracking pull, event progression, information release, emotional escalation, spoken rhythm, climax/payoff, and ending aftertaste. Each dimension must contain source evidence, final-copy evidence, status, weakness explanation, and applied improvement; a `weaker` core dimension cannot pass.

- [ ] **Step 2: Pin the two-rewrite maximum**

Add contract assertions that the hidden initial draft may be rewritten at most twice for substantive source-strength gaps, after which unresolved mismatches are disclosed rather than hidden or padded.

- [ ] **Step 3: Adapt the compact validator**

Rename or map the existing `sourceStrengthComparison` to `viralQualityComparison`, replace the old strength dimension list with the eight approved dimensions, require distinct source/copy evidence, and keep factual/story-voice checks that still serve direct drafting. Do not add a validator claim that objectively predicts virality.

- [ ] **Step 4: Preserve and reframe `compare-copy.js`**

Keep its algorithm and output fields unchanged. Update tests and documentation to state that it detects surface overlap only, is rerun after every copy revision, and uses no universal pass threshold across same-subject and changed-subject routes.

- [ ] **Step 5: Rewrite the user-visible Part-1 output contract**

Require final copy, viral-quality comparison, independent surface-difference report, completed improvements, unresolved mismatches/reasons, and compact fact/logic/compliance card. Remove strategy-realization and Hook-realization reports from the active release gate.

- [ ] **Step 6: Run focused tests**

Run: `node --test ".codex/skills/gushihao-bao-skill/tests/validate-part1-compact-creative-quality.test.js" ".codex/skills/gushihao-bao-skill/tests/compare-copy.test.js" ".codex/skills/gushihao-bao-skill/tests/part1-immersive-story-workflow.test.js" ".codex/skills/gushihao-bao-skill/tests/reference-faithful-direct-body-workflow.test.js"`

Expected: PASS.

- [ ] **Step 7: Record changed files and results**

Record the exact validator schema changes for downstream fixture maintainers.

### Task 5: Preserve Trilogy and Stages 2–5

**Files:**
- Modify: `.codex/skills/gushihao-bao-skill/references/trilogy-mode.md`
- Modify: `.codex/skills/gushihao-bao-skill/tests/trilogy-workflow.test.js`
- Modify: `.codex/skills/gushihao-bao-skill/tests/streamlined-autopilot-workflow.test.js`
- Verify unchanged behavior in: `references/part2-shot-splitting.md`, `references/part3-visual-composition.md`, `references/part4-platform-publishing.md`, `references/part5-cover-generation.md`
- Verify unchanged tests: `tests/validate-shots.test.js`, `tests/part3-visual-composition.test.js`, `tests/part4-workflow.test.js`, `tests/part5-workflow.test.js`, `tests/export-final.test.js`

**Interfaces:**
- Consumes: confirmed Part-1 revision and its current review records.
- Produces: the existing storyboard, image-prompt, platform-publishing, cover, and export chain.

- [ ] **Step 1: Rewrite trilogy Stage-1 routing**

Use one route decision and one series-level source blueprint; write each episode directly with its own complete comparison and difference report. Remove shared strategy selection, batch topic selection, and per-episode ten-Hook selection while preserving continuity, independent cold starts, and joint confirmation.

- [ ] **Step 2: Pin downstream entry**

Assert that only a confirmed current Part-1 revision can enter Part 2, and that Part 2–5 state names, required artifacts, visual-style choice, cover-text choice, and invalidation rules remain present.

- [ ] **Step 3: Run trilogy and downstream regression tests**

Run: `node --test ".codex/skills/gushihao-bao-skill/tests/trilogy-workflow.test.js" ".codex/skills/gushihao-bao-skill/tests/streamlined-autopilot-workflow.test.js" ".codex/skills/gushihao-bao-skill/tests/validate-shots.test.js" ".codex/skills/gushihao-bao-skill/tests/part3-visual-composition.test.js" ".codex/skills/gushihao-bao-skill/tests/part4-workflow.test.js" ".codex/skills/gushihao-bao-skill/tests/part5-workflow.test.js" ".codex/skills/gushihao-bao-skill/tests/export-final.test.js"`

Expected: PASS.

- [ ] **Step 4: Record changed files and results**

State explicitly that the four downstream reference files were not behaviorally redesigned.

### Task 6: Remove Stale Active Assertions and Validate the Whole Skill

**Files:**
- Modify only failing Stage-1 tests that still assert retired strategy/topic/Hook behavior.
- Preserve historical scripts and tests only when clearly marked as non-active or still called by another current workflow.
- Verify: `.codex/skills/gushihao-bao-skill/agents/openai.yaml`

**Interfaces:**
- Consumes: all prior task outputs.
- Produces: a self-consistent Skill package with no active path back to the removed funnel.

- [ ] **Step 1: Search for stale active requirements**

Run: `rg -n "REPLICATION_STRATEGY_SELECT|REPLICATION_TOPIC_SELECT|恰好15个|固定15|恰好10个新 Hook|1个源结构复刻|2个源机制|7个正式库|story-strategy-kb|story-hook" ".codex/skills/gushihao-bao-skill" -g "SKILL.md" -g "*.md" -g "*.yaml" -g "*.test.js"`

Expected: matches only in historical design/plan records, explicit migration notes, or clearly retired compatibility tests; no active instruction requires the old funnel.

- [ ] **Step 2: Run the complete Node test suite**

Run: `node --test ".codex/skills/gushihao-bao-skill/tests"`

Expected: all tests PASS.

- [ ] **Step 3: Run Skill package validation**

Run: `python "D:\CodexData\skills\.system\skill-creator\scripts\quick_validate.py" ".codex/skills/gushihao-bao-skill"`

Expected: validation success with no frontmatter, naming, or placeholder errors.

- [ ] **Step 4: Perform a bounded manual scenario review**

Check three dry scenarios without generating downstream media: same person/event, supplied new subject, and source-only automatic subject. Confirm each reaches a complete Part-1 delivery without strategy/topic/Hook candidate output and that the confirmed revision is eligible for Part 2.

- [ ] **Step 5: Record final verification evidence**

Save commands, pass/fail counts, any intentionally retained legacy files, and remaining known limitations in the implementation handoff.

