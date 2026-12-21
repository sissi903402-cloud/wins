# 叙事分镜与静态图片提示词 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让第二部分按新信息逐字切分镜头单位，并让第三部分静态图片提示词逐镜落实新增信息、叙事任务和可见证据。

**Architecture:** 新增独立的第二部分镜头单位校验器，保持现有逐字守恒与角色行动校验职责不变；扩展现有第三部分画面质量校验器，使其消费第二部分的叙事单位记录和连续性卡。Markdown 规则负责语义判断，Node.js 校验器负责结构、覆盖、明确重复与禁止项。

**Tech Stack:** Markdown Skill 指令、Node.js CommonJS、`node:test`、`node:assert/strict`。

**Specs:** `docs/superpowers/specs/2026-11-08-narrative-shot-unit-splitting-design.md`；`docs/superpowers/specs/2026-11-08-static-image-prompt-narrative-design.md`

## Global Constraints

- 第二部分对第一部分正文逐字、顺序、完整守恒，禁止增删改。
- 第三部分不得改变第二部分镜头数量、编号、标题或旁白。
- 每个镜头单位只有一个主要主体和一个核心动作、情绪结果、事实或状态变化。
- 每张静态图只定格一个主要动作或一个主要状态变化，不写视频运镜指令。
- 保留至少 10 镜、默认 `9:16`、黑白历史纪实、人物露脸权限、亚洲面孔规则和无人物镜头限制。
- 当前目录不是 Git 仓库，因此以每任务测试通过作为检查点，不执行提交步骤。

## Review Focus

- 空泛评价必须逐字保留并入相邻镜头，不能被校验器误判为可删除文本。
- 中文同义的新信息无法可靠由字符串比较识别，规则必须要求语义复核，脚本只拒绝明确重复。
- 连续微动作在同一目标和结果下可合并，多状态动作不得被静态图合并。
- 无人物的环境、道具和象征镜头仍可合格，但必须有可见叙事证据。
- 老测试载荷缺少新字段时应按新契约更新，不能通过兼容分支绕过必填质量门。

---

### Task 1: 第二部分叙事单位校验器

**Files:**
- Create: `scripts/validate-narrative-units.js`
- Create: `tests/validate-narrative-units.test.js`

**Interfaces:**
- Consumes: `{source, shots, narrativeUnitDecisions}`。
- Produces: `validateNarrativeUnits(payload)`，成功返回 `{ok, checkedUnits, attachedTextCount}`，失败抛出 `TypeError`；CLI 从标准输入读取 JSON。

- [ ] 写失败测试：有效逐字单位通过；来源覆盖不完整、编号不匹配、内部标记泄漏、重复 `newInformation`、空泛文字独立占镜、非独立文字未出现在口播时失败；微动作链合并样例通过。
- [ ] 运行 `node --test tests/validate-narrative-units.test.js`，确认因模块不存在而失败。
- [ ] 实现字段、枚举、逐字覆盖、镜头映射、明确重复和内部标记校验。
- [ ] 重跑测试并确认全部通过。

### Task 2: 第二部分规则与工作流接入

**Files:**
- Modify: `references/part2-shot-splitting.md`
- Modify: `references/hard-quality-gates.md`
- Modify: `references/output-contract.md`
- Modify: `SKILL.md`
- Modify: `tests/character-action-shot-workflow.test.js`
- Modify: `tests/part3-narrative-prompts.test.js`
- Create: `tests/narrative-unit-workflow.test.js`

**Interfaces:**
- Consumes: Task 1 的 `validateNarrativeUnits(payload)` 契约。
- Produces: 第二部分固定执行顺序 `validate-shots.js` → `validate-narrative-units.js` → `validate-shot-structure.js`，并把 `narrativeUnitDecisions` 传给第三部分。

- [ ] 写失败测试：规则包含八类候选切点、主语＋动词判断、三问独立价值、空话并入不删除、内部标记不外泄和新的三校验顺序。
- [ ] 运行相关测试并确认新增断言失败。
- [ ] 最小修改四份规则文件，移除“角色行动节点是所有故事段首要切分依据”的冲突表述，保留其角色动作核对职责。
- [ ] 重跑 Task 1 与本任务测试并确认通过。

### Task 3: 第三部分静态叙事质量校验

**Files:**
- Modify: `scripts/validate-story-visual-quality.js`
- Modify: `tests/validate-story-visual-quality.test.js`

**Interfaces:**
- Consumes: 现有载荷加 `narrativeUnitDecisions`、`continuityCard`；每条 prompt 加 `narrativeUnitId`、`narrativeTask`、`frozenMoment`、`visibleEvidence`、`primaryAction`、`visualType`、`inferredDetails`。
- Produces: 原返回值加 `checkedNarrativeUnits` 与 `continuityCharacters`。

- [ ] 更新有效测试载荷并写失败测试：单位未一一覆盖、可见证据未进入提示词、相邻定格或动作明确重复、视频运镜词、字段缺失和连续性核心人物缺失时失败；低风险推断细节、无人物道具镜头和单一状态变化通过。
- [ ] 运行测试并确认新断言因校验缺失而失败。
- [ ] 扩展校验器，保持首帧、人物行动、密度和无人物镜头现有校验不变。
- [ ] 重跑测试并确认全部通过。

### Task 4: 第三部分规则与输出契约接入

**Files:**
- Modify: `references/part3-visual-composition.md`
- Modify: `references/hard-quality-gates.md`
- Modify: `references/output-contract.md`
- Modify: `SKILL.md`
- Modify: `tests/part3-visual-composition.test.js`
- Modify: `tests/part3-narrative-prompts.test.js`

**Interfaces:**
- Consumes: Task 2 的 `narrativeUnitDecisions` 和 Task 3 的提示词结构。
- Produces: 固定静态提示词顺序、连续性卡、五类画面、抽象词可见证据和合理补充边界。

- [ ] 写失败测试：静态图单一动作、三类叙事任务、五类画面、连续性卡、抽象词可视化、提示词顺序、禁止视频运镜和低风险推断边界均有明确规则。
- [ ] 运行相关测试并确认新增断言失败。
- [ ] 最小修改规则文件，删除或改写会把静态提示词当视频提示词的表述，不改变现有安全与人物规则。
- [ ] 重跑 Task 3 与本任务测试并确认通过。

### Task 5: 全量验证与 Skill 校验

**Files:**
- Verify: `SKILL.md`、`references/`、`scripts/`、`tests/`

**Interfaces:**
- Consumes: Tasks 1—4 的最终状态。
- Produces: 可通过完整 Node 测试套件与 Skill 快速校验的交付版本。

- [ ] 运行 `node --test tests/*.test.js`，修复由新必填契约暴露的所有真实回归。
- [ ] 运行 `python -X utf8 D:/CodexData/skills/.system/skill-creator/scripts/quick_validate.py .`。
- [ ] 搜索旧流程顺序、视频运镜指令和与新切分规则冲突的残留文字。
- [ ] 复核只修改第二部分拆分与第三部分静态图片提示词相关文件，并记录验证结果。
