# 八库知识架构 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将故事号爆款策划从 schema v1 单一技巧库安全升级为包含六类技巧库、爆款案例研究库和系列故事库的 schema v2，并无损迁移现有正式知识与审计历史。

**Architecture:** 保留单一权威 `knowledge/state.json`，将正式记录拆成 `techniques`、`case_studies`、`series` 三种集合，以固定八库注册表和派生索引统一检索。所有新增或修订继续通过同一提案、摘要指纹、明确确认、备份和原子写入流程；纯迁移由独立 `migrate` 命令执行并写入迁移审计事件。

**Tech Stack:** Python 3.9+ 标准库、JSON、`unittest`、Markdown。

**Spec:** `docs/superpowers/specs/2026-10-30-eight-library-kb-design.md`

**Execution status:** 本文件保留实施时的静态步骤清单；实际完成状态、测试证据、迁移备份与审查修复以 `.superpowers/sdd/2026-10-30-eight-library-kb-implementation/progress.md` 为准。

## Global Constraints

- 八库名称和顺序必须与设计稿完全一致。
- 当前 15 条正式知识的 ID、条目 revision、正文、来源、证据等级、平台状态、反例和历史不得丢失。
- K000005 迁入“爆款叙事结构库”并增加“系列承接”标签；第七、第八库初始为 0 条。
- 三个 schema v1 待确认提案完整留档并标记 `superseded`，不得继续批准。
- 案例原文默认只记录路径、SHA256、必要摘录与分析；完整副本只有明确确认后才记录。
- 表现反馈使用追加快照，不覆盖旧数据。
- 系列和分集分别维护状态；反馈和历史均追加保存。
- 不修改账号定位、证据等级、平台验证状态、来财 Skill 或既有表达偏好。
- 写正式数据前必须备份；失败不得覆盖；迁移必须幂等检测。
- 当前目录不是 Git 仓库；不得擅自初始化 Git，任务中的“提交”以测试通过和文件校验快照代替。

## Review Focus

- schema v1 损坏、未知字段或索引不一致时，迁移必须失败且正式文件字节不变。
- schema v2 再次运行迁移时，必须拒绝重复迁移且不新增备份或历史。
- 混合类型提案中任一操作无效时，整个提案或批准必须原子失败。
- 案例的单个机制证据与整篇表现数据必须分开，不能因一条高表现快照自动升级所有机制。
- 系列级状态、分集级状态和追加反馈必须互不覆盖且能被搜索、读取和审计。

---

### Task 1: 固定八库、schema v2 与三类记录校验

**Files:**
- Create: `references/knowledge-schema-v2.md`
- Modify: `scripts/test_kb.py`
- Modify: `scripts/kb.py`

**Interfaces:**
- Produces: `LIBRARIES: tuple[str, ...]`, `TECHNIQUE_LIBRARIES: frozenset[str]`, `empty_state() -> dict`, `validate_technique(record, stored=False)`, `validate_case_study(record, stored=False)`, `validate_series(record, stored=False)`, `index_for(state) -> dict`, `validate_state_v2(state)`。
- Consumes: 设计稿中八库名称、案例与系列生命周期决定。

- [ ] **Step 1: 在 `references/knowledge-schema-v2.md` 写明精确 schema**

定义三类记录的必填字段、可选字段、ID前缀、状态枚举、追加字段与关联 ID 规则。固定：技巧 `K`、案例 `C`、系列 `S`；系列状态为 `策划中/连载中/已完结/暂停`；分集状态为 `选题/查证中/文案中/待发布/已发布`。

- [ ] **Step 2: 写 schema v2 的失败测试**

在 `scripts/test_kb.py` 增加测试：空状态固定显示八库；技巧只能进入前六库；案例必须进入第七库；系列必须进入第八库；未知字段、错误 ID、错误状态、覆盖式反馈结构、跨类型不存在关联均被拒绝。

- [ ] **Step 3: 运行测试并确认按预期失败**

Run: `py -3 scripts/test_kb.py`

Expected: 新测试因 `LIBRARIES`、schema v2 校验器或新字段尚不存在而失败；原 8 项测试仍能单独运行。

- [ ] **Step 4: 实现最小 schema v2 校验与索引**

在 `scripts/kb.py` 定义八库常量、三类记录校验器和 `index_for(state)`。`empty_state()` 返回 schema v2，含 `libraries`、`techniques`、`case_studies`、`series`、`index`、`proposals`、`history`。索引按八库固定顺序生成，并包含空库。

- [ ] **Step 5: 运行新增 schema 测试**

Run: `py -3 scripts/test_kb.py`

Expected: Task 1 新测试通过；尚未适配的旧提案流程测试允许保持失败并记录名称。

### Task 2: 三类记录的统一提案、批准与原子写入

**Files:**
- Modify: `scripts/test_kb.py`
- Modify: `scripts/kb.py`

**Interfaces:**
- Consumes: Task 1 的三类校验器和 `index_for(state)`。
- Produces: `Store.simulate(state, operations) -> tuple[dict, list]`；操作格式为新增 `{op, record_type, record}`，更新 `{op, record_type, id, expected_revision, record}`；`record_type` 取 `technique/case_study/series`。

- [ ] **Step 1: 写三类提案的失败测试**

覆盖：K/C/S 独立编号；新增与更新；旧来源、旧反例、旧表现快照、旧分集反馈不得删除；混合提案原子性；重复标题仅在同记录类型内拒绝；跨类型关联只能指向存在 ID；部分内容不能绕过提案确认。

- [ ] **Step 2: 运行测试确认失败原因是旧模拟器只支持 `entries`**

Run: `py -3 scripts/test_kb.py`

Expected: 新测试在 `record_type`、C/S 编号或新集合处失败。

- [ ] **Step 3: 泛化 `simulate`、`propose` 和 `approve`**

让 `simulate` 在状态副本上处理三类集合并返回完整候选状态和 changes；changes 记录 `record_type`、before、after。批准成功后重建索引、增加全局 revision、追加历史并原子写入。旧来源、反例、快照和反馈采用包含性校验。

- [ ] **Step 4: 运行提案与原子性测试**

Run: `py -3 scripts/test_kb.py`

Expected: 三类提案测试及原有摘要、确认、锁、备份、写入失败回滚测试全部通过。

### Task 3: schema v1 → v2 无损迁移

**Files:**
- Modify: `scripts/test_kb.py`
- Modify: `scripts/kb.py`

**Interfaces:**
- Produces: `validate_state_v1(state)`, `migrate_v1_state(state) -> dict`, `Store.migrate() -> dict`。
- Consumes: Task 1 的 schema v2、固定迁移映射和 Task 2 的原子写入设施。

- [ ] **Step 1: 建立最小但真实的 schema v1 迁移夹具**

测试夹具包含 15 个现有 ID、批准历史、三个 pending 提案、来源、平台状态、关联 ID和旧索引；同时增加损坏索引、未知 direction、重复迁移和写入故障场景。

- [ ] **Step 2: 写迁移失败测试**

断言：15 条转入 `techniques`；映射和标签准确；第七、第八库为空；历史原样保留并追加迁移事件；三个 pending 变为 `superseded` 且原 operations/digest 不变；正式记录内容不变；schema v2 重复迁移拒绝；失败时原文件字节不变。

- [ ] **Step 3: 运行迁移测试并确认失败**

Run: `py -3 scripts/test_kb.py`

Expected: 因 `migrate_v1_state` 或 `Store.migrate` 尚不存在而失败。

- [ ] **Step 4: 实现纯迁移函数**

使用显式旧 direction → 新 library 映射，并对 K000005 增加 `系列承接` 标签。保留旧记录顺序、ID、revision、updated_at、正文和证据字段。旧 pending 提案增加 `superseded_at` 与固定原因，不重算 digest；已批准提案不改。

- [ ] **Step 5: 实现带锁、备份和原子替换的 `Store.migrate`**

迁移先读取和验证 schema v1，再生成 schema v2 候选并完整校验，最后复用写前备份和原子替换。写入后返回旧/新 schema、revision、三类数量、superseded 数量和备份位置。

- [ ] **Step 6: 运行完整测试**

Run: `py -3 scripts/test_kb.py`

Expected: 全部迁移、回滚、幂等检测和旧安全测试通过。

### Task 4: CLI、菜单、搜索与读取

**Files:**
- Modify: `scripts/test_kb.py`
- Modify: `scripts/kb.py`

**Interfaces:**
- Produces: `Store.menu(platform=None) -> list[dict]` 固定返回八库；`Store.search(query, record_type=None) -> list[dict]`；`Store.show(record_id) -> dict`；CLI 新增 `migrate`，并扩展 `check/menu/search/show/pending` 输出。
- Consumes: schema v2 三类集合和索引。

- [ ] **Step 1: 写 CLI 与检索失败测试**

断言：八库含空库且顺序固定；平台筛选不误删不适用类型；搜索结果含 `record_type/id/library/title/record`；K/C/S 均可 show；superseded 不出现在 pending；check 分别报告 techniques、case_studies、series、pending、superseded。

- [ ] **Step 2: 运行测试确认旧 CLI 输出不满足新契约**

Run: `py -3 scripts/test_kb.py`

Expected: 新 CLI/菜单断言失败。

- [ ] **Step 3: 实现新菜单、搜索、读取和 CLI**

保留中文 JSON 输出和 `--root` 行为。`search` 默认搜三类，可选 `--type`。`show` 根据 ID 前缀定位。`pending` 只返回 pending；`preview` 可查看 pending、approved、superseded 的审计内容。

- [ ] **Step 4: 运行完整脚本测试**

Run: `py -3 scripts/test_kb.py`

Expected: 全部通过且无 warning/error。

### Task 5: 更新 Skill 路由、维护协议与输出契约

**Files:**
- Modify: `SKILL.md`
- Modify: `references/output-contract.md`
- Modify: `references/knowledge-maintenance.md`
- Modify: `references/local-use.md`
- Modify if needed: `agents/openai.yaml`

**Interfaces:**
- Consumes: Tasks 1–4 的真实命令、字段和行为。
- Produces: 未来 Agent 可正确区分技巧、案例和系列的操作说明。

- [ ] **Step 1: 建立文档行为检查清单**

检查必须明确：八库菜单；爆款文案先形成案例草稿；案例与技巧分别确认；完整原文默认不复制；系列仅在明确要求时创建；前六库输出策略；案例/系列不能替代史实核查；superseded 提案不能批准。

- [ ] **Step 2: 更新 `SKILL.md` 路由**

入口保持简洁，将详细 schema 链接到 `references/knowledge-schema-v2.md`。无资料调用时先显示八库；选择前六库进入策略，选择案例库进入案例查看，选择系列库进入系列查看或维护。

- [ ] **Step 3: 更新三个 reference 文件**

输出契约定义八库菜单、案例卡、系列卡和策略包；维护协议定义三类提案与证据边界；本地使用补充 `migrate`、新 `check/menu/search/show` 示例和升级警告。

- [ ] **Step 4: 核对 UI 元数据**

仅在现有简介与八库能力明显冲突时最小修改 `agents/openai.yaml`；不改变调用策略。

- [ ] **Step 5: 运行 Skill 结构校验和脚本测试**

Run: `$env:PYTHONUTF8='1'; py -3 C:\Users\Administrator\.codex\skills\.system\skill-creator\scripts\quick_validate.py F:\故事号爆款策划skill`

Run: `py -3 scripts/test_kb.py`

Expected: `Skill is valid!` 且测试全部通过。

### Task 6: 在正式知识库执行迁移并验收

**Files:**
- Modify through migration command: `knowledge/state.json`
- Create automatically: `knowledge/backups/<timestamp>-<id>.json`

**Interfaces:**
- Consumes: 已验证的 `py -3 scripts/kb.py migrate`。
- Produces: schema v2 正式知识库和可恢复备份。

- [ ] **Step 1: 迁移前记录基线**

Run: `py -3 scripts/kb.py check`

Expected: schema 1、revision 25、15 条正式知识、3 个 pending；同时计算 `knowledge/state.json` SHA256。

- [ ] **Step 2: 执行正式迁移**

Run: `py -3 scripts/kb.py migrate`

Expected: schema 2、15 techniques、0 case studies、0 series、3 superseded，并返回备份路径。

- [ ] **Step 3: 验证八库菜单和迁移映射**

Run: `py -3 scripts/kb.py menu`

Expected: 八库顺序固定，数量依次为 2、1、5、3、2、2、0、0。

- [ ] **Step 4: 验证正式记录、历史和旧提案**

逐项比较迁移前备份与迁移后记录：15 个 K ID、条目 revision、标题、机制、来源、证据、平台、反例和旧 history 等值；只允许字段 `direction → library`、新增 `tags`、顶层 schema/index 和迁移审计变化。

- [ ] **Step 5: 运行迁移后的完整测试与校验**

Run: `py -3 scripts/test_kb.py`

Run: `py -3 scripts/kb.py check`

Run: `$env:PYTHONUTF8='1'; py -3 C:\Users\Administrator\.codex\skills\.system\skill-creator\scripts\quick_validate.py F:\故事号爆款策划skill`

Expected: 全部通过；check 报告 schema 2、15/0/0、0 pending、3 superseded。

- [ ] **Step 6: 报告结果和恢复点**

向用户提供正式库路径、迁移前后数量、八库分布、测试结果、备份路径和是否需要重新打包 Skill。不得把分类迁移描述为爆款效果验证。
