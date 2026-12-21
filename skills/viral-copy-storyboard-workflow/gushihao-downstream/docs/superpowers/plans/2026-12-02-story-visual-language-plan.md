# Story Visual Language Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 升级故事号爆 Skill 的分镜与图片提示词，使其具备可验证的故事推进、视觉接力和项目级视觉语言。

**Architecture:** 第二部分建立视觉跟踪载体、关键状态变化和记忆点；第三部分消费这些记录并建立 `visualLanguageBible`。确定性脚本只验证必要结构和明显违规，具体构图与色彩仍由当前故事动态决定。

**Tech Stack:** Markdown Skill references, Node.js validators, `node:test`

**Spec:** `docs/superpowers/specs/2026-12-02-story-visual-language-design.md`

## Global Constraints

- 保持第二部分口播逐字守恒。
- 不采用固定镜头公式、固定颜色曲线或万家岭专属模板。
- 互动镜头不得跳出故事现场。
- 无真实商品素材时不得虚构商品封面。

## Review Focus

- 群像故事没有可单列核心人物时，仍必须有非空视觉跟踪载体。
- 状态变化字段不能用抽象套话冒充具体画面。
- 互动镜头不能出现主播、手机界面或互动图标。
- 商品段不能伪造书封并长期举书摆拍。
- 视觉语言必须贯穿镜头且能够随故事阶段变化。

---

### Task 1: 第二部分视觉故事推进

**Files:**
- Modify: `references/part2-shot-splitting.md`
- Modify: `references/visual-quality-gates.md`
- Modify: `scripts/validate-shot-structure.js`
- Modify: `tests/validate-shot-structure.test.js`
- Modify: `tests/character-action-shot-workflow.test.js`

**Interfaces:**
- Consumes: 当前有效 `shots`、`coreCharacters`、`visualProgressionDecisions`
- Produces: `visualTrackingCarriers`、具体前后状态、视觉接力与记忆点规划

- [ ] 写群像跟踪载体、具体状态变化和视觉接力的失败测试并确认 RED。
- [ ] 最小修改规则与校验器使测试通过。
- [ ] 运行第二部分相关测试。

### Task 2: 第三部分项目级视觉语言

**Files:**
- Modify: `references/part3-visual-composition.md`
- Modify: `references/visual-quality-gates.md`
- Modify: `scripts/validate-story-visual-quality.js`
- Modify: `tests/validate-story-visual-quality.test.js`
- Modify: `tests/part3-visual-composition.test.js`

**Interfaces:**
- Consumes: 第二部分视觉跟踪与推进记录、选定 `visual_style_brief`
- Produces: `visualLanguageBible`、逐镜视觉接力、互动／图书段视觉约束、静音复述结果

- [ ] 写视觉语言、互动镜头、商品真实性和静音复述的失败测试并确认 RED。
- [ ] 最小修改规则与校验器使测试通过。
- [ ] 运行第三部分相关测试。

### Task 3: 全量验证

**Files:**
- Verify: `.codex/skills/gushihao-bao-skill`

**Interfaces:**
- Consumes: Tasks 1–2 的最终文件
- Produces: 可被后续任意窗口调用的已验证新版 Skill

- [ ] 运行 Skill 全套 Node 测试。
- [ ] 运行 `quick_validate.py`。
- [ ] 检查改动未写入项目专属固定模板。
