# 故事复刻专用流程与默认视觉 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 `gushihao-bao-skill` 收敛为故事爆款复刻专用流程，保留三集模式，把新选题扩展为可内部核验的5+5+5共15个，并默认自动使用 `9:16` 与“黑白历史纪实”视觉。

**Architecture:** 保留现有五阶段产物、合规关口、版本失效和导出脚本，仅重构第一部分路由、选题契约与第三部分默认值。以 `config/settings.yaml` 保存可机读的候选分组和视觉默认值，`SKILL.md` 负责总路由，`references/` 各文件负责阶段契约，Node测试固定可观察不变量。

**Tech Stack:** Markdown Skill instructions, YAML settings/UI metadata, Node.js `node:test`, Python skill validator.

**Spec:** `docs/superpowers/specs/2026-10-28-story-replication-only-default-visuals-design.md`

## Global Constraints

- 第一部分只允许故事爆款复刻；不得回退到二创、伪原创或伪原创2.0。
- `story-strategy-kb` 是单篇和三集每次必需依赖；依赖或知识库检查失败必须暂停。
- 选题恰好15个：A组01—05原人物／原事件延展，B组06—10同系列大主题，C组11—15同一历史阶段扩展。
- 用户只看 `编号｜选题标题｜核心人物或事件｜一句话核心看点｜所属类型`，整15个中只标一个“首选推荐”。
- 基础核验、证据、风险和评分内部消化；选中后再深度核验并重新执行 `TOPIC_SCREEN`。
- 任一分组不足5个可靠且差异足够的候选时暂停，不凑数；只告知缺口。
- 三集保留，共享策略、系列选题、人物档案和视觉；15个候选都必须支撑完整三集弧线。
- 默认视觉为 `9:16` 与 `black-and-white-historical-documentary`；无显式覆盖时不停留确认。
- 用户可显式覆盖尺寸或风格；新值需锁定、重新审核，并使已生成的第三、第五部分失效。
- 保留现有 `二创文案.txt` 文件名与其他导出合同。
- 项目当前不是 Git 工作树；实施中不执行提交步骤，以每任务独立测试结果作为检查点。

## Review Focus

- 非人物／事件型输入：明确报告不适用并暂停，不回退到已删除模式（Task 2 定向测试）。
- A组混合类型：同主角不同经历和同事件不同人物／角度都可用，但不得复述原稿（Task 3 定向测试）。
- C组时代边界：按同一历史阶段而非同一年判定，不得扩大到整个近现代史（Task 3 定向测试）。
- 候选资料不足：任一组不足5个即暂停并显示缺口，不暴露核验过程（Task 3 定向测试）。
- 显式视觉覆盖：覆盖默认值后只重做第三、第五部分，不使第一、二、四部分失效（Task 4 定向测试）。

---

### Task 1: 锁定专用技能发现与机读默认值

**Files:**
- Modify: `SKILL.md`
- Modify: `agents/openai.yaml`
- Modify: `config/settings.yaml`
- Test: `tests/skill-discovery.test.js`

**Interfaces:**
- Consumes: 设计文档中的专用触发边界、15候选契约和默认视觉值。
- Produces: YAML 配置 `replication.topic_candidates` 与 `visual_defaults`，供后续任务的 Markdown 规则统一引用。

- [ ] **Step 1: 先修改发现测试并确认红灯**

  在 `tests/skill-discovery.test.js` 断言：描述只触发故事爆款复刻；不再包含二创、伪原创、伪原创2.0；`agents/openai.yaml` 的短描述和默认提示与专用流程一致。新建配置断言：

  ```js
  assert.match(settings, /total:\s*15/);
  assert.match(settings, /group_size:\s*5/);
  assert.match(settings, /default_aspect_ratio:\s*"9:16"/);
  assert.match(settings, /default_style:\s*"black-and-white-historical-documentary"/);
  ```

- [ ] **Step 2: 运行定向测试，验证因旧描述和缺失配置而失败**

  Run: `node --test tests/skill-discovery.test.js`

  Expected: FAIL，失败信息指向旧模式关键词或缺失的15/9:16/黑白默认值。

- [ ] **Step 3: 实施最小发现与配置改动**

  - `SKILL.md` frontmatter 仅描述故事爆款复刻、单篇／三集、分镜、平台文案和封面。
  - `agents/openai.yaml` 保留名称，改为“故事复刻专用五阶段流程”类短描述与默认提示。
  - `config/settings.yaml` 新增：

    ```yaml
    replication:
      topic_candidates:
        total: 15
        group_size: 5
        groups: [source_anchor, same_series, same_era]
        recommend_count: 1
        visible_fields: [id, title, subject, core_point, group]
        trilogy_requires_full_arc: true
    visual_defaults:
      default_aspect_ratio: "9:16"
      default_style: "black-and-white-historical-documentary"
      allow_user_override: true
    ```

  删除已无用的 `interaction.max_character_candidates` 与 `interaction.visual_style_candidates`。

- [ ] **Step 4: 重跑定向测试**

  Run: `node --test tests/skill-discovery.test.js`

  Expected: PASS。

### Task 2: 收敛第一部分状态机与人工关口

**Files:**
- Modify: `SKILL.md`
- Modify: `references/part1-rewriting.md`
- Modify: `references/sensitive-topic-screening.md`
- Modify: `references/stage-gated-interaction.md`
- Modify: `references/output-contract.md`
- Modify: `references/compliance-gates.md`
- Test: `tests/part1-originality-workflow.test.js`
- Test: `tests/part1-hook-workflow.test.js`
- Test: `tests/stage-gated-interaction.test.js`
- Test: `tests/streamlined-autopilot-workflow.test.js`

**Interfaces:**
- Consumes: Task 1 的专用发现边界和 `replication.topic_candidates` 配置。
- Produces: 唯一第一部分路由 `TOPIC_SCREEN → PROJECT_SETUP → REPLICATION_STRATEGY_SELECT → REPLICATION_TOPIC_SELECT → HOOK_SELECT → REVIEW_PART1`。

- [ ] **Step 1: 将旧模式测试改为专用路由测试**

  - `part1-originality-workflow.test.js` 改名测试语义，断言主动规则不再存在二创／伪原创模式章节、`CHARACTER_SCREEN` 和模式选择关口。
  - `part1-hook-workflow.test.js` 断言只有“选中题材通过重新预检后生成恰好10个新 Hook”，不展示原文第一句或开头段落选项。
  - `stage-gated-interaction.test.js` 与 `streamlined-autopilot-workflow.test.js` 断言首个人工关口仅为项目目录，策略、选题、Hook和正文确认顺序固定。
  - 增加非人物／事件型输入断言：只能暂停并报告不适用，不能转入旧模式。

- [ ] **Step 2: 运行四个定向测试并确认红灯**

  Run: `node --test tests/part1-originality-workflow.test.js tests/part1-hook-workflow.test.js tests/stage-gated-interaction.test.js tests/streamlined-autopilot-workflow.test.js`

  Expected: FAIL，因为主文件仍含四模式、`CHARACTER_SCREEN`、原开头选项与视觉选择关口。

- [ ] **Step 3: 修改主状态机和第一部分路由**

  - 将 `PART1_SETUP_PENDING` 改为只收集项目目录的 `PROJECT_SETUP`，确认后直接进入 `REPLICATION_STRATEGY_SELECT`。
  - 删除 `CHARACTER_SCREEN`、四模式选择、原文第一句／开头段落选择和与旧模式相关的失效规则。
  - 将 `story-strategy-kb` 从条件依赖改为每次必需，保留 `scripts/kb.py check` 、账号档案和知识库验证。
  - `part1-rewriting.md` 只保留复刻共享的 Hook质量、事实核查、创作者身份净化和成稿语言规则，详细复刻流程继续路由到 `part1-viral-story-replication.md`。
  - 同步改写题材预检、合规关口和输出契约中的旧模式分支。

- [ ] **Step 4: 重跑定向测试**

  Run: `node --test tests/part1-originality-workflow.test.js tests/part1-hook-workflow.test.js tests/stage-gated-interaction.test.js tests/streamlined-autopilot-workflow.test.js`

  Expected: PASS。

### Task 3: 实施15选题、两层核验与三集承载契约

**Files:**
- Modify: `SKILL.md`
- Modify: `references/part1-viral-story-replication.md`
- Modify: `references/stage-gated-interaction.md`
- Modify: `references/output-contract.md`
- Modify: `references/compliance-gates.md`
- Modify: `references/trilogy-mode.md`
- Test: `tests/stage-gated-interaction.test.js`
- Test: `tests/compliance-workflow.test.js`
- Test: `tests/trilogy-workflow.test.js`
- Create: `tests/replication-topic-candidates.test.js`

**Interfaces:**
- Consumes: `replication.topic_candidates` 配置与 Task 2 的唯一复刻路由。
- Produces: `REPLICATION_TOPIC_SELECT` 的恰好15条用户契约、内部基础核验契约和三集完整弧线筛选契约。

- [ ] **Step 1: 新增15选题契约失败测试**

  `tests/replication-topic-candidates.test.js` 断言：

  ```js
  assert.match(replication, /A组01—05[\s\S]*同一主角[\s\S]*同一核心事件/);
  assert.match(replication, /B组06—10[\s\S]*同系列大主题/);
  assert.match(replication, /C组11—15[\s\S]*同一历史阶段/);
  assert.match(replication, /基础核验[\s\S]*选中[\s\S]*深度核验/);
  assert.match(replication, /恰好15个[\s\S]*只标泠1个[\s\S]*首选推荐/);
  assert.match(replication, /任一组[\s\S]*不足5个[\s\S]*暂停[\s\S]*不[\s\S]*凑数/);
  ```

  另断言用户可见模板只有5字段，禁止把核查状态、来源、风险、评分或迁移分析放入候选卡；三集的15个候选必须都可支撑起点、推进、转折、承接和结局。

- [ ] **Step 2: 运行新增与相关测试，确认红灯**

  Run: `node --test tests/replication-topic-candidates.test.js tests/stage-gated-interaction.test.js tests/compliance-workflow.test.js tests/trilogy-workflow.test.js`

  Expected: FAIL，因为现有规则仍是5+5共10个，且会展示核查状态与风险。

- [ ] **Step 3: 改写选题生成、排序、展示和异常契约**

  - 把所有“10个新选题”、“5个同主题＋5个跨主题”替换为 A/B/C 三组5+5+5。
  - A组允许两种类型动态混排，但必须避免复述原稿；B组锁定同系列大主题；C组先在内部定义同一历史阶段边界。
  - 展示前完成基础核验与整组合规审核；用户选中后才做深度核验和 `TOPIC_SCREEN`。
  - 用户候选卡只输出5字段，内部排序但只显示一个“首选推荐”标记。
  - 分组数量不足时只展示缺口并暂停；不展示内部来源、评分或不合格候选。
  - 三集模式对15个候选全部进行完整三集弧线筛选。

- [ ] **Step 4: 重跑选题与三集定向测试**

  Run: `node --test tests/replication-topic-candidates.test.js tests/stage-gated-interaction.test.js tests/compliance-workflow.test.js tests/trilogy-workflow.test.js`

  Expected: PASS。

### Task 4: 实施9:16黑白历史纪实默认值和显式覆盖路径

**Files:**
- Modify: `SKILL.md`
- Modify: `references/stage-gated-interaction.md`
- Modify: `references/part3-visual-composition.md`
- Modify: `references/part5-cover-generation.md`
- Modify: `references/trilogy-mode.md`
- Test: `tests/stage-gated-interaction.test.js`
- Test: `tests/part3-narrative-prompts.test.js`
- Test: `tests/part3-visual-composition.test.js`
- Test: `tests/part5-workflow.test.js`
- Test: `tests/trilogy-workflow.test.js`

**Interfaces:**
- Consumes: Task 1 的 `visual_defaults`。
- Produces: 无显式覆盖时直接进入 `AUTO_PART3_PART4` 的锁定 `visual_settings_brief`，以及显式覆盖时的局部失效契约。

- [ ] **Step 1: 先修改视觉测试并确认红灯**

  断言：

  ```js
  assert.match(skill, /9:16[\s\S]*黑白历史纪实[\s\S]*默认[\s\S]*不停留/);
  assert.match(visual, /黑白纪实摄影[\s\S]*历史档案[\s\S]*高反差[\s\S]*胶片颗粒[\s\S]*磨损[\s\S]*暗角/);
  assert.match(interaction, /用户明确[\s\S]*覆盖[\s\S]*重新审核/);
  assert.match(skill, /视觉[\s\S]*覆盖[\s\S]*第三部分[\s\S]*第五部分[\s\S]*失效/);
  ```

  三集测试断言三集共享默认 `9:16` 和黑白视觉；封面测试断言主画面保持黑白，仅允许文字层级使用中国红姓名与镏金事件／身份词。

- [ ] **Step 2: 运行视觉定向测试并确认红灯**

  Run: `node --test tests/stage-gated-interaction.test.js tests/part3-narrative-prompts.test.js tests/part3-visual-composition.test.js tests/part5-workflow.test.js tests/trilogy-workflow.test.js`

  Expected: FAIL，因为当前要求用户从5种风格和画幅／尺寸中单选。

- [ ] **Step 3: 改写第三部分默认与覆盖契约**

  - 删除常规 `PART3_SETUP_PENDING` 人工关口；第二部分通过后，无用户显式覆盖时自动锁定 `9:16` 和“黑白历史纪实”并继续。
  - 把视觉定义写入 `part3-visual-composition.md`：黑白纪实、档案质感、高反差、胶片颗粒、轻微磨损、暗角、事件现场感，禁止影棚写真和摆拍。
  - 保留现有逐角色露脸规则：低风险人物可自然露脸，受限人物使用背影、建筑、场景、物件或群体关系。
  - 显式覆盖时生成新 revision，重新审核视觉设置，仅使第三、第五部分失效。
  - 封面默认使用黑白纪实人物模板；主画面黑白，中国红和镏金仅用于精确文字层级。
  - 三集仅锁定一次共享视觉默认值，并保持跨集人物、环境和关键物件连续性。

- [ ] **Step 4: 让外部视觉导演契约测试在依赖缺失时显式 SKIP**

  在 `tests/part3-visual-composition.test.js` 中对只读外部 `storyboard-visual-director/SKILL.md` 的单个测试使用 `{ skip: !fs.existsSync(visualDirectorPath) }`。保留主 Skill 对缺失必需依赖时暂停的断言；不将 SKIP 解释为运行时可忽略依赖。

- [ ] **Step 5: 重跑视觉定向测试**

  Run: `node --test tests/stage-gated-interaction.test.js tests/part3-narrative-prompts.test.js tests/part3-visual-composition.test.js tests/part5-workflow.test.js tests/trilogy-workflow.test.js`

  Expected: PASS，若外部 `storyboard-visual-director` 仍未安装则恰好1个测试标记 SKIP。

### Task 5: 清理死分支并执行整体验收

**Files:**
- Modify as needed: `SKILL.md`
- Modify as needed: `references/*.md`
- Modify as needed: `tests/*.test.js`
- Validate: 整个 `gushihao-bao-skill/`

**Interfaces:**
- Consumes: Tasks 1—4 的专用路由、15选题契约和视觉默认值。
- Produces: 无旧路由歧义、可通过官方快速校验与项目测试的完整技能。

- [ ] **Step 1: 执行死分支扫描**

  Run:

  ```powershell
  rg -n "二创、伪原创|伪原创2\.0|四种模式|CHARACTER_SCREEN|5个同主题|5个跨主题|10个新选题|5种视觉风格" SKILL.md references tests config agents
  ```

  Expected: 不在当前规则或正向测试中发现旧分支；若负向断言需引用旧词，必须明确表达“禁止／不再支持”。

- [ ] **Step 2: 按扫描结果做最小清理**

  只修改当前会被 Skill 读取的主文件、references、config、agents和测试；不改历史工作稿、`.work/`、`.working/`、`tmp/` 或旧导出产物。

- [ ] **Step 3: 运行官方快速校验**

  Run:

  ```powershell
  $env:PYTHONUTF8='1'
  python C:\Users\Administrator\.codex\skills\.system\skill-creator\scripts\quick_validate.py .
  Remove-Item Env:PYTHONUTF8
  ```

  Expected: `Skill is valid!`

- [ ] **Step 4: 运行完整测试套件**

  Run: `node --test tests/*.test.js`

  Expected: 0 FAIL；外部 `storyboard-visual-director` 未安装时允许恰好1个 SKIP。

- [ ] **Step 5: 人工对照设计验收**

  逐项确认：唯一复刻模式、必调策划、15候选三层结构、内部两层核验、用户简洁面板、唯一推荐、三集承载、不凑数、`9:16`、黑白历史纪实、显式覆盖局部失效、旧文件名兼容。
