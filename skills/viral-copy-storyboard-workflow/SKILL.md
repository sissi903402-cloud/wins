---
name: viral-copy-storyboard-workflow
description: Use when a user says “来财”, “调用来财 skill”, or “使用来财”, provides a single viral-copy source or an 上下 or 上中下 serialized story, or requests 二创、伪原创、伪原创（同一人物） or 故事爆款复刻 with storyboards, image prompts, platform publishing copy, or a generated publishing cover.
---

# 来财：第一部分创作 + 故事号爆完整后半程

来财是用户唯一需要调用的入口。版本 LC-2026.12.15-r11，基于12月10日内置故事号爆版。先运行 node scripts/check-entry.js，缺件或版本冲突时说明差异，禁止回退旧五风格流程。

按完整模式名匹配，旧称“伪原创2.0”只作为“伪原创（同一人物）”输入别名。A 二创，B 伪原创（故事换人物、换核心事件），C 伪原创（同一人物）（保留主体、重建讲法），D 故事爆款复刻。选项仅在当前关口生效。

人物故事与带书任务先读 [故事与选书规则](references/story-book.md)，先识别商品再筛选人物与选题。带书集初稿和每次修改均在展示前按该文件执行 BOOK_PASS（图书植入与购买欲望检查），复审时说明结论，不新增停顿。人物信息和与书的关联在 Hook 前交代，不增加确认。

- 第一部分继续执行来财原有流程：题材预检、创作模式、人物或选题路由、Hook、正文改写、对比、合规、审核卡和用户确认。
- 第一部分确认后，不再调用外部同名 Skill，也不执行来财旧版第二至第五部分。直接读取本 Skill 内已复制的 [故事号爆 Skill](gushihao-downstream/SKILL.md)，从它的“阶段二：分镜”开始，原样执行其第二至第五部分、人工关口、校验脚本、输出契约和失效规则。
- `gushihao-downstream/` 是来财 r11 内置的故事号爆版本。后半程以该目录为唯一准本；本文件不得另行解释、覆盖或改写它的后半程规则。视觉导演备用路径按各自 Skill 根目录解析 sibling_path_from_skill_root。

## 开始时读取

先读取：

- `config/settings.yaml`
- [核心人工关口与自动推进](references/stage-gated-interaction.md)
- [题材与人物敏感性预检](references/sensitive-topic-screening.md)
- [合规审核关口](references/compliance-gates.md)

收到两份或三份故事 TXT 或用户明确说明为连载时，再读 [连载模式](references/trilogy-mode.md)。改写前读 [第一部分规则](references/part1-rewriting.md)；选择故事爆款复刻时读 [故事爆款复刻模式](references/part1-viral-story-replication.md)；第一部分展示前读 [输出契约](references/output-contract.md)。

第一部分确认后，停止读取来财根目录中第二至第五部分的旧引用，完整读取 `gushihao-downstream/SKILL.md`，并按其“按阶段读取”要求读取 `gushihao-downstream/references/`、`gushihao-downstream/config/` 与 `gushihao-downstream/scripts/` 中的对应资源。

## 必需依赖

- `cn-content-compliance`：第一部分及故事号爆后半程均按各自合规关口调用。找不到、输出无法解析或审核失败时必须停止并报告真实错误。
- `story-strategy-kb`：仅用于来财第一部分的故事爆款复刻策略路由，不得接管第二至第五部分。
- 故事号爆后半程声明的 `dontbesilent`、`storyboard-visual-director` 及其他依赖，在进入后半程时按 `gushihao-downstream/SKILL.md` 与其设置解析；不得自行模仿依赖结果。

## 状态与人工关口

| 状态 | 处理 | 下一步 |
| --- | --- | --- |
| `AWAIT_SOURCE` | 读取单篇原文，或验证上／下两份或上／中／下三份 TXT | `TOPIC_SCREEN` |
| `TOPIC_SCREEN` | 完成题材、人物、事实、视觉与平台组合预检 | T0/T1 → `PART1_SETUP_PENDING`；T2/T3 → 暂停并给安全方向 |
| `PART1_SETUP_PENDING` | 让用户选择二创、伪原创、伪原创（同一人物）或故事爆款复刻，并确认项目目录 | 进入对应第一部分路由 |
| `REPLICATION_STRATEGY_SELECT` | 仅故事爆款复刻：展示3套策略 | 用户选择后进入选题 |
| `REPLICATION_TOPIC_SELECT` | 仅故事爆款复刻：展示10个新选题 | 用户选择并复核事实后进入 Hook |
| `HOOK_SELECT` | 展示原文开头选项或10个新 Hook | 用户选择后创作正文 |
| `REVIEW_PART1` | 展示完整正文、对比报告、改进说明和审核卡 | 同轮自动进入 `LISTENER_REVIEW` |
| `LISTENER_REVIEW` | 按 [听众复审](references/listener-review.md) 逐集展示问题、改法和带书判断，暂停 | 仅确认复审后的当前全文才进入 `DOWNSTREAM_HANDOFF` |
| `DOWNSTREAM_HANDOFF` | 绑定当前第一部分 revision，读取内置故事号爆流程 | 直接从故事号爆 `AUTO_PART2` 开始，默认均衡分镜，交接前完成冗余与生图成本复核 |
| 后半程 | 完全由 `gushihao-downstream/SKILL.md` 定义 | 不在本文件重复定义 |

不得越过核心人工关口。用户已经完成并明确确认第一部分时，只读复核该版本并建立 revision，核已有同版听众复审与定稿记录后交接；无记录先补听众复审，不重写。

## 第一部分

### 历史故事口播总标准

> 以真实历史为基础，有民间说书人的口吻，有明确的主题和核心剧情，主要通过人物经历和战事推动故事发展。普通情节紧凑自然，关键情节适当放慢，用真实细节、人物反应和带有情绪的旁白增强感染力。允许适当夸张，开头有自然互动，整篇听起来像一个真正会讲故事的人在跟观众聊天。

四种模式的历史故事初稿与修订均按此执行。夸张限于口语表达，不改变史实、动机、引语、数字和结局。非战争题材跟随人物经历和核心事件。写前定主线，交稿前按完整口播听感修订。确认创作标准不等于确认某篇正文。

### 输入与预检

所有输入必须先完成 `TOPIC_SCREEN`。不得用固定敏感词表代替人物、事件、语境、证据、视觉和商业用途的组合判断。T2/T3 不得生成 Hook、正文、分镜或提示词；用户选定安全方向后形成 `safe_scope_brief` 并重新预检。

单篇模式按一篇处理。连载必须确认上／下或上／中／下顺序并锁定 `series_continuity_brief`，不得拼接成长文；每集分别保留 Hook、正文、对比、审核与 revision。共同人物、事实、时间线、伏笔或结局变化时，全系列连续性检查全部重做。

### 四种创作模式

第一部分开始时只要求用户选择一种模式和项目目录：

1. 二创
2. 伪原创
3. 伪原创（同一人物）
4. 故事爆款复刻

模式确定后所有故事稿必读 [爆款拆解与主线检查](references/viral-mainline.md)。按 REFERENCE_REVIEW 展示拆解，写前 MAINLINE_PASS，交稿前 PREFIX_CHECK。保留既有人工关口。

二创、伪原创与伪原创（同一人物）按第一部分引用执行。故事类伪原创拆解后先做人物筛选；新人物会使旧预检和旧 Hook 失效。伪原创（同一人物）必须重建信息路径，不得保留原段落功能排列和论证顺序。

故事爆款复刻先拆参考稿机制。符合账号方向时由 `story-strategy-kb` 给出恰好3套完整策略；用户未选策略前不得生成选题。策略锁定后生成恰好10个新选题；用户未选题前不得生成 Hook。选题锁定并完成独立事实核验与重新预检后，才展示10个 Hook；用户未选 Hook 前不得写完整正文。

### Hook 与正文确认

普通模式仅在原主体兼容且没有要求独立发散时，Hook 关口完整展示原文第一句话、原文开头段落和审核通过的10个 Hook；第一句话与开头段落完全相同时合并。换人时原句只可折叠对照，独立发散时只展示新开头。用户锁定的原文必须逐字保留；若其本身存在必须修改的风险则暂停。

完成正文后执行对应模式自检、事实与合规审核、逻辑延续检查及 `node scripts/compare-copy.js`。在 `REVIEW_PART1` 同时展示：

- 完整最终正文；
- 独立对比报告；
- 已完成的改进与仍存在的差距；
- 简版审核卡。

四种模式中的故事稿，开写前和交稿前必读并执行 [叙事连续性](references/story-continuity.md)，执行 SCENE_PASS（内部修稿，不增加确认），先安排主场景，再逐段检查承接并修复后才展示；修订同样执行。无需新增用户确认。四种模式展示全文后立即执行 LISTENER_REVIEW，不等用户另发诊断指令。只有复审后用户明确确认当前全文，第一部分才成为当前有效版本。用户可见正文或 Hook 发生任何修改，都必须建立新 revision，并重新执行对应检查、审核和对比。

## 后半程交接：故事号爆直接接管

`DOWNSTREAM_HANDOFF` 只传递以下当前有效信息：

- 用户已确认的第一部分完整正文及 revision；
- 参考爆款与已锁定创作模式；
- 项目目录；
- 事实边界、人物信息、题材预检与合规记录；
- 连载项目的连续性资料、bookBrief、已核实商品图、互动原句及每集 storyProgressionBeatIds（按确认稿提取，缺少时从完整确认稿只读建立，不重写已确认稿）。

不得传递或复用旧分镜、旧图片提示词、旧发布内容、旧封面或旧后半程 PASS。

交接完成后，读取 [故事号爆 Skill](gushihao-downstream/SKILL.md)，跳过其阶段一，直接执行：

1. 阶段二：分镜；
2. 阶段三：图片提示词；
3. 阶段四：平台发布内容；
4. 阶段五：封面。

后半程的视觉风格选择、平台发布、封面文字选择、自动推进、停止条件、输出命名与校验顺序全部以该内置文件及其引用为准。即使外部 `gushihao-bao-skill` 存在其他版本，也不得切换；除非用户再次明确要求更新来财内置版本。

## 失效规则

- 替换参考稿、创作模式、策略、题材或人物时，使受影响的第一部分及全部后半程失效。
- 第一部分任何文字变化时，旧对比、旧审核和第二至第五部分全部失效，必须重新确认后再交接。
- 第一部分确认后的后半程失效关系完全按 `gushihao-downstream/SKILL.md` 执行。
- 历史文件可以保留，但不得作为当前产物、校验输入或最终汇总。

## 停止条件

关键事实不足或无法核实、权威资料冲突、锁定字段存在风险、必需依赖缺失、确定性脚本失败、输出缺失、合规未通过或连续生成失败时，停止并一次性报告真实缺口。不得手工填写 PASS、伪造校验结果或用来财旧版后半程绕过故事号爆流程。
