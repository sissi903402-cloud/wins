# Ending CTA and Book-Visual Rules Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep one early engagement prompt, remove ending comment guidance, and deterministically prevent all book imagery from book-commerce storyboards, visual styles, and covers while requiring character-led suspense alternatives.

**Architecture:** Update the Part 1 record contract from two interactions to one `early_engagement` record and reject comment CTAs in the final 20% of the copy. Add a focused `validate-book-visual-policy.js` validator for the conditional book-commerce visual rule instead of overloading the general historical-story validator; wire its required invocation and fields into Part 3, Part 5, and output-contract instructions. Static workflow tests pin the documentation contract, while behavior tests pin both validators.

**Tech Stack:** Markdown skill instructions, Node.js CommonJS, `node:test`, existing `quick_validate.py` skill validator.

**Spec:** `docs/superpowers/specs/2026-11-24-ending-and-book-visual-rules-design.md`

## Global Constraints

- Keep exactly one `early_engagement` interaction at 15%–40% of Part 1 sentences.
- Reject invitations to comment, leave a message, write a name, or express a view in the final 20% of Part 1.
- End on a person, action, object, relationship, scene, visible result, or unresolved story suspense—not an abstract evaluation or engagement request.
- In book-commerce projects, Part 3 prompts, the visual-style brief, the Part 5 cover prompt, and final cover inspection must contain no book-related visual element.
- Book-related visual elements include books, covers, pages, shelves, spines, holding books, carrying books, opening books, turning pages, and reading.
- When no explicit story character exists, every book-commerce visual scene uses an ordinary character with a visible action and suspense clue grounded in the copy.
- Non-book projects remain compatible with the existing story-visual workflow.
- This workspace is not a Git repository; commit steps are not applicable.

## Review Focus

- A natural historical sentence mentioning comments without asking the audience to act must not be rejected; only CTA wording in the final 20% is prohibited.
- A book-commerce prompt containing the exact negative rule must not be mistaken for a positive book visual.
- Synonyms such as `书脊`, `捧书`, `翻页`, and `阅读` must be rejected, not only `书本`.
- A non-book historical scene containing a factually necessary written document must remain valid.
- An unnamed ordinary character standing still without an action or suspense clue must fail even if no book is visible.

---

### Task 1: Part 1 single-interaction contract

**Files:**
- Modify: `tests/validate-part1-story-quality.test.js`
- Modify: `scripts/validate-part1-story-quality.js`

**Interfaces:**
- Consumes: existing `validatePart1StoryQuality(payload)` and `validateInteractionRecords(payload)`.
- Produces: a Part 1 payload contract with exactly one record `{id:'early_engagement', type:'early_engagement', ...}` and `checkedInteractions: 1`.

- [ ] **Step 1: Write failing tests**

Change the valid fixture to one early record, expect `checkedInteractions: 1`, and add tests named `rejects an ending comment CTA in the final twenty percent`, `rejects a second or unregistered interaction`, and `does not reject a non-CTA historical mention of comments`.

- [ ] **Step 2: Run tests and verify RED**

Run: `node --test tests/validate-part1-story-quality.test.js`

Expected: FAIL because the current validator requires `ending_comment` and exactly two records.

- [ ] **Step 3: Implement the single-interaction validator**

In `validate-part1-story-quality.js`, reduce `INTERACTION_TYPES` to `early_engagement`, require exactly one matching record, preserve its position/anchor/bridge/next-story checks, scan only the final 20% for audience-directed comment CTA patterns, and continue rejecting unregistered engagement requests anywhere in the copy.

- [ ] **Step 4: Run focused tests and verify GREEN**

Run: `node --test tests/validate-part1-story-quality.test.js`

Expected: all tests PASS and the valid result reports `checkedInteractions: 1`.

### Task 2: Conditional book-commerce visual validator

**Files:**
- Create: `scripts/validate-book-visual-policy.js`
- Create: `tests/validate-book-visual-policy.test.js`

**Interfaces:**
- Consumes: `validateBookVisualPolicy(payload)` with `{isBookCommerce:boolean, hasExplicitStoryCharacter:boolean, prompts:Array<{number,imagePrompt,visibleElements,usesOrdinaryCharacter,visibleAction,suspenseClue}>, visualStyleBrief:string, coverPrompt:string, coverInspection:{bookVisualDetected:boolean}}`.
- Produces: `{ok:true, applicable:boolean, checkedPrompts:number, ordinaryCharacterFallback:boolean}` or throws a `TypeError` naming the violating field.

- [ ] **Step 1: Write failing tests**

Create tests for: non-book bypass; valid named-character book project; valid ordinary-character fallback; rejection of every forbidden visual synonym in prompt/style/cover/visible-elements; rejection when final cover inspection reports a book; rejection of a motionless unnamed character; and allowance of the exact negative rule without a false positive.

- [ ] **Step 2: Run tests and verify RED**

Run: `node --test tests/validate-book-visual-policy.test.js`

Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement `validateBookVisualPolicy(payload)`**

Export `BOOK_VISUAL_NEGATIVE_RULE`, `FORBIDDEN_BOOK_VISUAL_PATTERN`, and `validateBookVisualPolicy`. For `isBookCommerce:false`, return a non-applicable PASS without applying the ban. For `true`, require the exact negative rule in each image and cover prompt, remove only that exact rule before scanning prose, scan structured `visibleElements` without removal, require `bookVisualDetected:false`, and when `hasExplicitStoryCharacter:false` require every prompt to set `usesOrdinaryCharacter:true` with non-empty `visibleAction` and `suspenseClue`.

- [ ] **Step 4: Run focused tests and verify GREEN**

Run: `node --test tests/validate-book-visual-policy.test.js`

Expected: all tests PASS.

### Task 3: Skill rules and workflow integration

**Files:**
- Modify: `SKILL.md`
- Modify: `references/part1-rewriting.md`
- Modify: `references/hard-quality-gates.md`
- Modify: `references/part3-visual-composition.md`
- Modify: `references/part5-cover-generation.md`
- Modify: `references/output-contract.md`
- Modify: `tests/part1-immersive-story-workflow.test.js`
- Modify: `tests/static-prompt-narrative-workflow.test.js`
- Modify: `tests/part5-workflow.test.js`
- Create: `tests/book-visual-workflow.test.js`

**Interfaces:**
- Consumes: Task 1's single `early_engagement` contract and Task 2's `validateBookVisualPolicy(payload)`.
- Produces: skill instructions that invoke `node scripts/validate-book-visual-policy.js` before saving Part 3 and again after inspecting the generated Part 5 cover.

- [ ] **Step 1: Write failing static workflow tests**

Assert that all Part 1 rule locations say one early interaction and story-only ending; all Part 3/Part 5/output locations define the book-commerce predicate, exact negative rule, ordinary-character fallback, and validator invocation; and old phrases such as `两处互动`, `双互动检查`, and required `ending_comment` are absent from current rules.

- [ ] **Step 2: Run static tests and verify RED**

Run: `node --test tests/part1-immersive-story-workflow.test.js tests/static-prompt-narrative-workflow.test.js tests/part5-workflow.test.js tests/book-visual-workflow.test.js`

Expected: FAIL on the old double-interaction and book-carrier wording.

- [ ] **Step 3: Update the skill and references**

Replace double-interaction rules and audit labels with the single early interaction contract. Add a single authoritative book-commerce visual section in `part3-visual-composition.md`, cross-reference it from the main skill, Part 5, and output contract, and require both pre-save and post-cover validation. State that spoken copy and platform text may mention the book while visuals may not.

- [ ] **Step 4: Run focused static tests and verify GREEN**

Run: the same four-file `node --test` command.

Expected: all tests PASS.

### Task 4: Regression and deployment verification

**Files:**
- Verify only: all files under the skill root.

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces: a validated deployable skill directory.

- [ ] **Step 1: Search for stale active rules**

Run `rg` across `SKILL.md`, `references`, `scripts`, and `tests` for `ending_comment`, `两处互动`, `双互动检查`, and positive book-visual instructions; classify historical work artifacts as out of scope and remove every stale occurrence from active rules/tests.

- [ ] **Step 2: Run the full Node test suite**

Run: `node --test tests/*.test.js`

Expected: all tests PASS with no warnings or unhandled errors.

- [ ] **Step 3: Run skill structure validation**

Run: `python -X utf8 D:/CodexData/skills/.system/skill-creator/scripts/quick_validate.py F:/故事号文案skill/.codex/skills/gushihao-bao-skill`

Expected: validation success.

- [ ] **Step 4: Review the resulting diff manually**

Because no Git repository exists, compare the changed files directly against the approved spec and report the exact files, test counts, and any intentionally untouched historical work artifacts.
