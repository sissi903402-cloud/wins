# 来财精简人工关口 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将来财从逐阶段双确认改为核心人工关口与异常暂停，并将视觉候选扩展为5种、平台固定为抖音／视频号／小红书、封面选字后自动生图导出。

**Architecture:** 以 `SKILL.md` 的状态机为总控，以阶段交互、各部分规则和输出契约为单一语义链；先用契约测试固定新的人机暂停点，再同步修改引用规则与三集模式。确定性校验与合规审核仍按原 revision 和失效链运行，只改变何时需要用户输入。

**Tech Stack:** Markdown Skill 规范、Node.js `node:test` 契约测试、现有 Node.js 校验与导出脚本。

**Spec:** `docs/superpowers/specs/2026-10-27-streamlined-human-gates-design.md`

## Global Constraints

- 普通模式保留模式与项目目录、Hook、第一部分成稿、视觉设置、封面文字五类人工选择。
- 故事爆款复刻额外保留一次10选1新选题确认，并在选题后生成10个 Hook 供单选。
- 第一部分完成关口必须同时展示最终文案、独立对比报告和简版审核卡。
- 第三部分必须展示恰好5种视觉风格，用户只强制选择画幅／尺寸和风格。
- 第四部分固定生成并分别审核抖音、微信视频号、小红书，不要求用户确认。
- 封面固定展示10组文字主题；用户选字后沿用第三部分风格并自动生图、复审和导出。
- 合规修改用户可见第一部分或锁定字段时仍须用户确认；阻断性异常必须暂停。
- 保留现有五类 TXT、`通用封面.png`、revision、审核记录、失效链和三集目录布局。

## Review Focus

- 原文第一句话与开头段落相同：Hook 面板合并重复项，并仍提供10个新 Hook。
- 锁定原文开头存在合规风险：不得自动改写锁定内容，必须异常暂停。
- 故事爆款复刻：必须先选题、重新预检，再生成 Hook，不能提前生成或自动采用。
- 自动第二至第四部分发生校验或审核失败：停在真实失败阶段，不得跳到封面。
- 三集连载：共享设置只选一次，逐集 Hook、成稿对比和封面文字保持独立且不互相覆盖。

---

### Task 1: 用契约测试固定新的人工关口

**Files:**
- Modify: `tests/streamlined-autopilot-workflow.test.js`
- Modify: `tests/stage-gated-interaction.test.js`
- Modify: `tests/part1-hook-workflow.test.js`
- Modify: `tests/part4-workflow.test.js`
- Modify: `tests/part5-workflow.test.js`
- Modify: `tests/trilogy-workflow.test.js`

**Interfaces:**
- Consumes: 设计文档中的普通模式与故事复刻状态路径。
- Produces: 对暂停点、5种风格、三平台默认值、封面自动生成和三集批处理的文本契约断言。

- [ ] **Step 1: 将旧的“每阶段双确认”断言改为核心人工关口断言**

断言只允许模式／目录、Hook、`REVIEW_PART1`、第三部分视觉设置和封面文字选择暂停；第二部分产物、第三部分产物、第四部分和封面成品不要求普通确认。

- [ ] **Step 2: 添加 Hook 精确原文展示测试**

断言存在“原文第一句话”“原文开头段落”“完整展示”“相同则合并”“恰好10个新 Hook”和锁定风险异常暂停。

- [ ] **Step 3: 添加自动链与默认值测试**

断言第二部分自动进入第三部分设置、第三部分设置含5种风格、第四部分固定三个指定平台、封面10选1后自动调用生图和最终导出。

- [ ] **Step 4: 添加故事复刻与三集测试**

断言故事复刻按“10选题→重新预检→10 Hook→第一部分成稿”运行；三集共享设置一次并分别维护 Hook、对比报告和封面文字。

- [ ] **Step 5: 运行新契约测试并确认旧实现失败**

Run: `node --test tests/streamlined-autopilot-workflow.test.js tests/stage-gated-interaction.test.js tests/part1-hook-workflow.test.js tests/part4-workflow.test.js tests/part5-workflow.test.js tests/trilogy-workflow.test.js`

Expected: FAIL，失败信息指向旧的逐阶段确认、3种风格、平台选择和封面多重授权语义。

### Task 2: 重写总状态机与集中交互契约

**Files:**
- Modify: `SKILL.md`
- Modify: `references/stage-gated-interaction.md`
- Modify: `config/settings.yaml`

**Interfaces:**
- Consumes: Task 1 的人工关口测试。
- Produces: 核心关口状态机、结构化选择回退规则、默认三平台和5种视觉候选配置。

- [ ] **Step 1: 在 `SKILL.md` 替换逐阶段双确认总原则与状态表**

状态明确表达 `PART1_SETUP_PENDING → HOOK_SELECT → REVIEW_PART1 → AUTO_PART2 → PART3_SETUP_PENDING → AUTO_PART3_PART4 → COVER_TEXT_OPTIONS → AUTO_COVER_FINAL → FINAL`，保留 `TOPIC_DECISION` 和其他阻断状态。

- [ ] **Step 2: 在交互参考中定义集中选择和异常暂停**

第一步只收集创作模式与项目目录；结构化控件可用时优先使用单选卡和目录选择器，回退时只要求编号或路径。删除第二、第四部分以及第三、第五部分产物完成确认。

- [ ] **Step 3: 更新固定配置**

将默认发布平台固定为 `douyin`、`wechat_channels`、`xiaohongshu`，增加视觉候选数5和自动运行标记；四平台通用素材合规审核范围保持不变。

- [ ] **Step 4: 运行 Task 1 的交互测试**

Run: `node --test tests/streamlined-autopilot-workflow.test.js tests/stage-gated-interaction.test.js`

Expected: PASS。

### Task 3: 实现依赖式 Hook、故事复刻与第一部分完成关口

**Files:**
- Modify: `references/part1-rewriting.md`
- Modify: `references/part1-viral-story-replication.md`
- Modify: `references/compliance-gates.md`
- Modify: `references/output-contract.md`
- Modify: `SKILL.md`

**Interfaces:**
- Consumes: 已确认的创作模式、项目目录和题材预检结果。
- Produces: `hook_choice` 精确锁定值、故事复刻的 `selected_topic`、经确认的第一部分及其对比报告。

- [ ] **Step 1: 定义三分支 Hook 面板**

原文第一句话和开头段落必须逐字展示；开头段落附句数与字数；相同则合并。第三分支生成并完整审核恰好10个新 Hook 供单选。

- [ ] **Step 2: 固定锁定与异常语义**

选择保留的精确原文不得被普通润色或合规候选自动改变；若存在阻断风险，返回用户处理并生成新 revision。

- [ ] **Step 3: 保留故事复刻的依赖顺序**

先生成并审核5个同主题＋5个跨主题系列选题，用户单选后重新预检，再生成并审核10个 Hook 供单选。

- [ ] **Step 4: 固定第一部分完成输出**

`REVIEW_PART1` 同时展示完整最终文案、`compare-copy.js` 的独立对比结果和简版审核卡；只有用户确认后才进入自动第二部分。

- [ ] **Step 5: 运行第一部分测试**

Run: `node --test tests/part1-hook-workflow.test.js tests/part1-originality-workflow.test.js tests/pseudo-original-character-options.test.js tests/compare-copy.test.js`

Expected: PASS。

### Task 4: 自动化第二至第四部分并扩展视觉选择

**Files:**
- Modify: `references/part2-shot-splitting.md`
- Modify: `references/part3-visual-composition.md`
- Modify: `references/part4-platform-publishing.md`
- Modify: `references/output-contract.md`
- Modify: `references/compliance-gates.md`
- Modify: `SKILL.md`

**Interfaces:**
- Consumes: 经用户确认的第一部分和已选项目目录。
- Produces: 自动校验的分镜、按已确认5选1风格生成的提示词、三个默认平台发布内容。

- [ ] **Step 1: 将第二部分改为自动阶段**

系统自行决定镜头密度、节奏和标题，仍执行不少于10镜、逐字守恒和合规审核；通过后直接展示第三部分视觉设置，失败则暂停。

- [ ] **Step 2: 将视觉开始关口改为两个必选项**

展示画幅／尺寸和恰好5种视觉风格；强度、视角、人物、参考图、露脸和禁止项由系统分析预填并可选修改。

- [ ] **Step 3: 删除第三部分产物确认**

提示词通过画面差异检查与合规审核后自动成为当前版本并导出前三部分；失败时留在真实失败阶段。

- [ ] **Step 4: 固定并自动运行第四部分**

分别为抖音、微信视频号和小红书生成、审核并保存平台内容；不出现平台选择或完成确认。账号目标、语气、CTA和披露方式由第一部分与安全范围自动推导。

- [ ] **Step 5: 运行第二至第四部分测试**

Run: `node --test tests/validate-shots.test.js tests/adaptive-fixtures.test.js tests/part3-visual-composition.test.js tests/part3-narrative-prompts.test.js tests/character-reference-integration.test.js tests/build-part3-output.test.js tests/part4-workflow.test.js`

Expected: PASS。

### Task 5: 封面文字单选后自动生图、复审与导出

**Files:**
- Modify: `references/part5-cover-generation.md`
- Modify: `references/output-contract.md`
- Modify: `references/compliance-gates.md`
- Modify: `SKILL.md`

**Interfaces:**
- Consumes: 第三部分已确认的视觉风格、当前第一部分和三平台发布内容。
- Produces: 用户选定的封面文字、自动生成并验证的 `通用封面.png`、最终五个 TXT 和审核报告。

- [ ] **Step 1: 移除封面生成与模板重复确认**

封面默认生成，视觉风格继承第三部分；系统自动选择最适配模板并说明，不再要求用户确认模板、提示词、生图授权或成品。

- [ ] **Step 2: 保留唯一封面文字关口**

完整审核恰好10组“大标题＋小号悬念文案”，用户单选后锁定精确文字；任何文字修改重新审核。

- [ ] **Step 3: 自动生成与最终导出**

文字锁定且提示词审核 PASS 后直接调用 `image_gen`；按既有最多3次检查规则处理，成品复审与最终 `publication_ready` PASS 后自动导出。失败或需要新文字时暂停。

- [ ] **Step 4: 运行第五部分与导出测试**

Run: `node --test tests/part5-workflow.test.js tests/export-final.test.js tests/compliance-workflow.test.js`

Expected: PASS。

### Task 6: 对齐三集模式并完成全量验证

**Files:**
- Modify: `references/trilogy-mode.md`
- Modify: `tests/trilogy-workflow.test.js`
- Verify: `agents/openai.yaml`

**Interfaces:**
- Consumes: Tasks 2–5 的新状态与产物契约。
- Produces: 三集共享设置、逐集人工选择和自动导出的连续工作流。

- [ ] **Step 1: 更新三集关口**

模式和父目录选择一次；故事复刻选题选择一次；上中下 Hook 在一个批量面板分别选择；三集第一部分与对比报告一次确认；共享视觉设置一次确认；三集封面文字在一个批量面板分别10选1。

- [ ] **Step 2: 更新三集自动链与失效规则**

第二至第四部分逐集自动运行并保持独立 revision；三张封面共享视觉风格、分别检查复审并写入对应子目录。

- [ ] **Step 3: 运行三集测试**

Run: `node --test tests/trilogy-workflow.test.js`

Expected: PASS。

- [ ] **Step 4: 运行全部测试**

Run: `node --test tests/*.test.js`

Expected: 全部 PASS，0 failures。

- [ ] **Step 5: 运行 Skill 结构校验**

Run: `python C:/Users/Administrator/.codex/skills/.system/skill-creator/scripts/quick_validate.py D:/文案流程文件/viral-copy-storyboard-workflow`

Expected: Skill 校验成功，无未完成占位或 frontmatter 错误。

