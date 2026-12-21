# 源 Hook 结构复刻候选 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让每批10条 Hook 固定包含1条可验证的源 Hook 结构复刻版、2条源机制迁移版和7条正式知识库版。

**Architecture:** 保留 `story-hook` 对全部正式结构ID的所有权，同时为唯一结构复刻候选增加可双向渲染的表层模板与源／目标槽位绑定。校验器对结构复刻版验证同骨架与全内容替换，对另外2条源机制候选继续执行最长连续重合限制。

**Tech Stack:** Node.js, `node:test`, Markdown Skill contracts.

**Spec:** `.codex/skills/gushihao-bao-skill/docs/superpowers/specs/2026-11-08-source-hook-structure-clone-design.md`

## Global Constraints

- 每批恰好10条：1条 `source_hook_structure_clone`、2条 `source_hook_mechanism`、7条 `active_library`。
- 结构复刻版保持句式骨架、表达形式、节奏和信息释放顺序，只替换新选题已核实且正文可兑现的具体内容。
- 结构复刻版至少3个内容槽位，必须含 `subject`、`action_or_state` 和至少一个事件／物件／冲突／结果槽位；全部目标值与源值不同。
- 结构复刻版豁免10个 UTF-16代码单元重合上限；2条机制迁移版不豁免。
- 全部10条仍使用 `story-hook` 当前 revision 的真实 active 结构，不把源模板冒充结构ID或写入正式库。
- 不新增人工关口；三集逐集独立执行相同配比和模板绑定。

## Review Focus

- 用无占位符或只有人名占位符的模板绕过“只换名字”限制。
- 模板无法逐字重建源 Hook 或新 Hook，却依靠自报字段获得通过。
- 结构复刻版之外的机制候选错误获得重合豁免。
- 结构复刻候选复制源具体内容，或目标槽位没有事实依据和正文兑现。
- 三集复用同一绑定记录，导致某集候选与本集源 Hook 不对应。

---

### Task 1: 扩展 Hook 校验器

**Files:**
- Modify: `.codex/skills/gushihao-bao-skill/scripts/validate-hook-story-voice.js`
- Modify: `.codex/skills/gushihao-bao-skill/tests/validate-hook-story-voice.test.js`

**Interfaces:**
- Consumes: `sourceHookText`、10个 hooks、10个 records，以及唯一结构复刻记录的 `sourceStructureClone`。
- Produces: 对1／2／7配比、模板双向重建、槽位类型与全量替换、差异化重合规则的确定性 PASS/FAIL。

- [ ] **Step 1: 写失败测试**

新增通过样例：唯一结构复刻版使用同一模板分别逐字重建源 Hook 与新 Hook，即使最长重合达到10仍通过；另外2条机制迁移与7条正式库保持现有约束。新增失败样例：0或2条结构复刻、只有人名槽位、少于3槽位、缺少必需槽位类型、模板不能重建任一文本、源目标值相同、机制迁移候选重合达到10。

- [ ] **Step 2: 运行校验器测试并确认新样例失败**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/validate-hook-story-voice.test.js`

Expected: FAIL，因为校验器尚不认识 `source_hook_structure_clone` 和 `sourceStructureClone`。

- [ ] **Step 3: 实现最小校验逻辑**

增加模板解析／渲染辅助函数和固定槽位类型集合；强制1／2／7配比、三个不同迁移切面、唯一结构复刻记录的模板双向重建及全部目标槽位替换。只对 `source_hook_mechanism` 保留最长连续重合与只换名字检查；结构复刻版由模板契约放行。

- [ ] **Step 4: 运行校验器测试并确认通过**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/validate-hook-story-voice.test.js`

Expected: PASS。

### Task 2: 更新主流程与用户输出契约

**Files:**
- Modify: `.codex/skills/gushihao-bao-skill/SKILL.md`
- Modify: `.codex/skills/gushihao-bao-skill/references/stage-gated-interaction.md`
- Modify: `.codex/skills/gushihao-bao-skill/references/part1-rewriting.md`
- Modify: `.codex/skills/gushihao-bao-skill/references/part1-viral-story-replication.md`
- Modify: `.codex/skills/gushihao-bao-skill/references/output-contract.md`
- Modify: `.codex/skills/gushihao-bao-skill/references/compliance-gates.md`
- Modify: `.codex/skills/gushihao-bao-skill/references/trilogy-mode.md`
- Modify: `.codex/skills/gushihao-bao-skill/tests/part1-hook-workflow.test.js`
- Modify: `.codex/skills/gushihao-bao-skill/tests/story-hook-integration.test.js`
- Modify: `.codex/skills/gushihao-bao-skill/tests/trilogy-workflow.test.js`

**Interfaces:**
- Consumes: Task 1 的 `source_hook_structure_clone` 与 `sourceStructureClone` 校验契约。
- Produces: 单篇和三集一致的1／2／7生成、展示、合规审核和失效规则。

- [ ] **Step 1: 更新流程测试并确认失败**

断言主入口、复刻模式、第一部分规则、输出契约、合规审核和三集模式均要求1条结构复刻、2条机制迁移、7条正式库候选；用户卡区分两种源稿候选；只有结构复刻版豁免重合上限；三集逐集独立绑定。

- [ ] **Step 2: 运行流程测试并确认旧3／7规则导致失败**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/part1-hook-workflow.test.js .codex/skills/gushihao-bao-skill/tests/story-hook-integration.test.js .codex/skills/gushihao-bao-skill/tests/trilogy-workflow.test.js`

Expected: FAIL，因为当前契约只有3条 `source_hook_mechanism`，且对三条统一执行重合上限。

- [ ] **Step 3: 实现最小文档契约更新**

统一所有必读文件中的配比、字段、展示标签、重合规则、active结构所有权和三集独立绑定；删除或替换与新规则冲突的旧3／7表述，不改其他阶段。

- [ ] **Step 4: 运行流程测试并确认通过**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/part1-hook-workflow.test.js .codex/skills/gushihao-bao-skill/tests/story-hook-integration.test.js .codex/skills/gushihao-bao-skill/tests/trilogy-workflow.test.js`

Expected: PASS。

### Task 3: 全量验证与独立审查

**Files:**
- Verify: `.codex/skills/gushihao-bao-skill/**`

**Interfaces:**
- Consumes: Tasks 1–2 的完整变更。
- Produces: 不破坏既有五阶段、Hook 10选1、逻辑延续关口和导出契约的已验证版本。

- [ ] **Step 1: 运行全部测试**

Run: `node --test .codex/skills/gushihao-bao-skill/tests/*.test.js`

Expected: 0 FAIL；已明确跳过项可继续 SKIP。

- [ ] **Step 2: 验证 Skill 结构**

Run: `python -X utf8 D:/CodexData/skills/.system/skill-creator/scripts/quick_validate.py .codex/skills/gushihao-bao-skill`

Expected: `Skill is valid!`

- [ ] **Step 3: 独立只读审查**

重点审查配比、模板可信性、重合豁免边界、active结构所有权、三集隔离和旧规则残留；重要问题必须补失败测试后修复，再跑全量测试。
