# Dontbesilent 第一部分必检接入 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 安装用户提供的 `dontbesilent` v2.0，并让“故事号爆skill”在第一部分终稿展示前强制完成与正文 revision 绑定的逻辑延续检查。

**Architecture:** 将原包原样安装到工作区 `.codex/skills/dontbesilent`，在主 Skill 的 `REVIEW_PART1` 内新增必需子 Skill 契约与逻辑延续记录。任何修复都产生新正文 revision 并使第一部分全部旧校验失效；通过后才运行对比并进入原有整体确认，不新增人工关口或导出文件。

**Tech Stack:** Markdown Skill instructions, YAML configuration/UI metadata, Node.js `node:test`, Python skill validator.

**Spec:** `.codex/skills/gushihao-bao-skill/docs/superpowers/specs/2026-11-08-dontbesilent-part1-integration-design.md`

## Global Constraints

- `dontbesilent` 只调整表达、必要衔接、重复内容和叙述顺序，不得新增或改变人物、时间、地点、数字、动机、心理、对话、历史因果、价值判断、互动或带货引导。
- 第一部分每次文字变化都必须使旧口头通读、质量、爆款因子、策略、事实、合规、逻辑延续和对比记录全部失效。
- 阻碍主线理解的待补充、待确认或待核查项必须暂停；不得自行补造内容。
- `二创文案.txt` 继续只包含最终正文；不新增交付文件和正常路径人工关口。
- 三集分别检查，并额外检查跨篇承接；三份当前 revision 全部通过后才能整批展示。

## Review Focus

- Skill 缺失或不可读时必须暂停，不能由主 Skill 模仿检查结果。
- 检查报告与正文 revision 不一致时必须拒绝放行。
- 逻辑修复改变正文后，所有第一部分旧 PASS 和旧对比报告必须失效并重跑。
- 内容缺口不能被连接词、确定性心理或新增因果掩盖。
- 三集模式中单集 PASS 不能放行整套，且必须检查相邻篇承接。

---

### Task 1: 安装并验证 `dontbesilent` v2.0

**Files:**
- Create: `.codex/skills/dontbesilent/SKILL.md`
- Create: `.codex/skills/dontbesilent/agents/openai.yaml`
- Test: `.codex/skills/gushihao-bao-skill/tests/dontbesilent-part1-integration.test.js`

**Interfaces:**
- Consumes: `F:/故事号文案检索skill/dontbesilent-story-v2.0.zip` 中的 `dontbesilent/SKILL.md` 与 `dontbesilent/agents/openai.yaml`。
- Produces: 可按名称发现、内容与用户提供 v2.0 一致的工作区 `dontbesilent` Skill。

- [ ] **Step 1: 写安装契约失败测试**

新增测试，断言工作区 Skill 文件存在，frontmatter 名称为 `dontbesilent`，正文包含“表达修复与内容缺口分开”“叙事检查不等于史实核查”“保留作者口吻”，UI 默认提示要求先出检查报告且不擅自补充史实或人物心理。

- [ ] **Step 2: 运行测试并确认因尚未安装而失败**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/dontbesilent-part1-integration.test.js`

Expected: FAIL，原因是 `.codex/skills/dontbesilent` 不存在。

- [ ] **Step 3: 从用户压缩包安装两个文件**

只创建上述两个文件，不增加 README、变更日志或无用目录；保留 v2.0 的职责边界与 UI 元数据。

- [ ] **Step 4: 验证独立 Skill**

Run: `python -X utf8 D:/CodexData/skills/.system/skill-creator/scripts/quick_validate.py .codex/skills/dontbesilent`

Expected: `Skill is valid!`

### Task 2: 锁定第一部分逻辑延续关口

**Files:**
- Modify: `.codex/skills/gushihao-bao-skill/SKILL.md`
- Modify: `.codex/skills/gushihao-bao-skill/config/settings.yaml`
- Modify: `.codex/skills/gushihao-bao-skill/references/stage-gated-interaction.md`
- Modify: `.codex/skills/gushihao-bao-skill/references/part1-rewriting.md`
- Modify: `.codex/skills/gushihao-bao-skill/references/part1-viral-story-replication.md`
- Modify: `.codex/skills/gushihao-bao-skill/references/output-contract.md`
- Test: `.codex/skills/gushihao-bao-skill/tests/dontbesilent-part1-integration.test.js`

**Interfaces:**
- Consumes: 当前第一部分正文 revision 与已通过的故事质量、爆款因子、策略、事实和合规记录；已安装 `dontbesilent`。
- Produces: `logic_continuity_review`，包含正文 revision、总体判断、确定性问题、修复记录、待确认、待补充、待核查、跨篇检查和放行结论。

- [ ] **Step 1: 扩展失败测试覆盖路由与边界**

断言主 Skill 声明 `dontbesilent` 为必需子 Skill；第一部分在既有检查之后、`compare-copy.js` 之前执行逻辑延续检查；正文变化使全部旧记录失效；缺依赖、越权修改、阻碍理解的缺口或 revision 不一致会暂停；通过后展示逻辑延续简报但不新增人工关口或导出文件；三集逐集并做跨篇检查。

- [ ] **Step 2: 运行测试并确认因主流程尚未接入而失败**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/dontbesilent-part1-integration.test.js`

Expected: FAIL，至少缺少主 Skill 依赖声明和 `logic_continuity_review` 契约。

- [ ] **Step 3: 实现最小主流程接入**

在配置中声明第一部分依赖；在主入口、交互规则、第一部分规则、复刻模式和输出契约中统一写明调用顺序、修复边界、revision 绑定、全链失效、最多三轮、异常暂停、用户可见简报和三集行为。不得复制 `dontbesilent` 的完整检查目录。

- [ ] **Step 4: 运行定向测试并确认通过**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/dontbesilent-part1-integration.test.js`

Expected: PASS。

### Task 3: 全量回归与 Skill 校验

**Files:**
- Verify: `.codex/skills/gushihao-bao-skill/**`
- Verify: `.codex/skills/dontbesilent/**`

**Interfaces:**
- Consumes: Tasks 1–2 的完整改动。
- Produces: 不破坏现有五阶段、六个人工关口、自动阶段和导出契约的已验证接入。

- [ ] **Step 1: 运行第一部分与交互相关回归**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/stage-gated-interaction.test.js .codex/skills/gushihao-bao-skill/tests/streamlined-autopilot-workflow.test.js .codex/skills/gushihao-bao-skill/tests/revision-revalidation.test.js .codex/skills/gushihao-bao-skill/tests/trilogy-workflow.test.js`

Expected: 全部 PASS。

- [ ] **Step 2: 运行主 Skill 全量测试**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/*.test.js`

Expected: 全部 PASS，无失败或警告。

- [ ] **Step 3: 验证两个 Skill 的结构**

Run: `python -X utf8 D:/CodexData/skills/.system/skill-creator/scripts/quick_validate.py .codex/skills/dontbesilent`

Run: `python -X utf8 D:/CodexData/skills/.system/skill-creator/scripts/quick_validate.py .codex/skills/gushihao-bao-skill`

Expected: 两次均输出 `Skill is valid!`。

- [ ] **Step 4: 检查最终差异与工作区状态**

确认只新增 `dontbesilent`、设计/计划、定向测试，并只修改第一部分相关主 Skill 文件；确认未改动现有临时产物、用户文件或无关 Skill。当前目录不是 Git 仓库，因此不执行提交或推送。
