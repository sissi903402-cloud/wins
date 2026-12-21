---
name: gushihao-bao-skill
description: Use when a user says “故事号爆skill”, “调用故事号爆skill”, “来财”, “调用来财 skill”, or “使用来财”, provides a single viral-copy source, an 上下 two-TXT series, or an 上中下 three-TXT series, or requests 故事爆款复刻 with storyboards, image prompts, platform publishing copy, or a generated publishing cover.
---

# 故事号爆 Skill

把用户提供的爆款故事当作本次创作的最高叙事参考，直接生成一篇完整正文，再完成分镜、图片提示词、平台发布内容和封面。账号方向固定为红色历史、革命人物、英烈人物、人文历史与人文思政，不得擅自改成泛知识、鸡汤或普通人物简介。

## 核心原则

1. 参考爆款决定本次新稿的叙事机制和表达强度：开头停留、追踪对象、事件推进、信息释放、情绪递进、口语节奏、高潮兑现和结尾余味都要逐项对照。参考稿不是新题材的事实来源。
2. 题材与事实决定“讲什么”。事实边界只约束内容，不得把正文写成核验说明、人物简历、战役讲解或意义总结。
3. 第一部分不再展示或在后台生成、保留4套策略、15个选题、10个 Hook 等候选漏斗。开头与完整正文一起创作，不设独立 Hook 关口。
4. `compare-copy.js` 只检查表层重复和差异，不能代替爆款质量对照。低重复率不等于有吸引力。
5. 允许有事实边界的动作、即时反应、克制心理、短对话、情境转述和适度影视化；不能为了审核把故事削成事件清单。
6. 有图书任务时，商品只承接故事留下的真实了解缺口；不写价格、折扣、便宜、到手价、包邮或优惠券。

## 按阶段读取

开始只读：

- `config/settings.yaml`
- [核心人工关口与自动推进](references/stage-gated-interaction.md)
- [故事爆款直接复刻](references/part1-viral-story-replication.md)
- [第一部分改写与事实边界](references/part1-rewriting.md)
- [合规审核关口](references/compliance-gates.md)

按当前阶段再读：

- 两集／三集输入：[连载模式](references/trilogy-mode.md)
- 第一部分创作：[沉浸式故事创作引擎](references/part1-creative-engine.md)
- 第一部分交付：[输出契约](references/output-contract.md)
- 第二部分：[分镜拆分](references/part2-shot-splitting.md)
- 第三部分：[画面构成](references/part3-visual-composition.md)
- 第四部分：[平台发布](references/part4-platform-publishing.md)
- 第五部分：[封面生成](references/part5-cover-generation.md)

## 必需依赖

- REQUIRED SUB-SKILL：`cn-content-compliance`。审核第一至第五部分，但不得把有依据的心理、动作、短对话和适度影视化本身判成问题。
- REQUIRED SUB-SKILL：`dontbesilent`。第一部分通过创作、事实和合规检查后检查逻辑延续；只能修表达、衔接、重复和顺序，不能新增事实。
- `storyboard-visual-director`：第三部分必需，按安装名称解析，或使用 `config/settings.yaml` 的回退路径。

必需依赖找不到、不可读、确定性校验失败或输出不完整时，停止并报告真实错误，不得自行模仿依赖结果或填写 PASS。

## 五阶段流程

### 阶段一：参考爆款直接复刻与完整正文

固定状态顺序：

`SOURCE_ANALYSIS → PROJECT_SETUP → SUBJECT_ROUTE → FACT_BOUNDARY → DIRECT_DRAFT → REVIEW_PART1`

先从当前参考稿建立只服务于当前参考稿的 `sourceNarrativeBlueprint`，记录八项机制及其原稿证据，不把任何单篇样本固化为跨项目模板。然后锁定唯一写作路由：

- `same_subject_rewrite`：用户要求保留原人物、原事件或原故事时使用；在事实不变的边界内重写表达和叙事。
- `specified_subject_replication`：用户指定或提供新题材时直接锁定该题材，不再给选题列表。
- `automatic_subject_replication`：用户只提供参考爆款时，系统自行研究并锁定一个最适配题材；只有首选因事实或容量不成立时，才允许启用最多一个备选，不向用户展示候选池。

`same_subject_rewrite` 若原题材超出账号固定方向，以账号方向为上位约束，暂停并说明冲突，不擅自创作。其他路由若锁定题材无法承载参考稿的核心叙事机制，补充研究；仍无法承载则暂停说明缺口，不能降级成说明稿、普通写法或模板稿。

在 `FACT_BOUNDARY` 中明确可写事实、可克制重建内容、不可写内容和待核要点。随后先建立 `part1CreativeBrief`，进入 `DIRECT_DRAFT`，把开头、追踪过程、高潮和结尾作为一篇完整正文一起创作；正文完成后再从成稿建立 `storyProgressionBeats`，用于校验真实推进，不把节点表变成写作模板。

初稿完成后进行八维“爆款质量对照”：开头停留力、追踪牵引、事件推进、信息释放、情绪递进、口语节奏、高潮兑现、结尾余味。八项全部是核心维度；任一项明显弱于原稿时，在题材和事实边界内内部重写，最多两轮。两轮后仍有任一项为 `weaker`，必须暂停并说明事实、材料或题材缺口，不得进入 `REVIEW_PART1`。全部达到 `meet_or_exceed` 或 `stronger` 后按下列固定顺序校验；所有可能改动正文的检查结束后才生成差异化报告。该报告只验证表层表达没有贴写，不评价爆款潜力。

第一部分固定校验顺序：

1. `node scripts/validate-part1-compact-creative-quality.js`
2. 事实边界与 `cn-content-compliance`
3. `dontbesilent`
4. `node scripts/validate-logic-continuity-review.js`
5. `node scripts/compare-copy.js`
6. `node scripts/validate-part1-final-package.js`

在 `REVIEW_PART1` 同时交付最终完整正文、爆款质量对照、差异化报告、已完成改进、仍未解决的差距和简版审核卡，等待用户确认。用户确认后进入 `AUTO_PART2`；用户可见正文发生任何改动，都必须重跑两类对照与全部审核。

### 阶段二：分镜

默认均衡分镜，按一张静态图能否讲清来切分。普通段落每镜参考45—65字。依 part2-shot-splitting.md 完成冗余与生图成本复核，读取 validate-shots.js 的 densityReview，修订后重跑。用户指定镜数或密度优先。

有荐书的篇章先读 [少量商品图的剪辑规则](references/book-visuals.md)，在第二、三阶段及导出时执行。

只从当前有效第一部分拆镜。逐字守恒，按新信息形成叙事单元，并建立角色、物件、环境、状态变化、视觉接力和记忆点。依次运行：

1. `node scripts/validate-shots.js`
2. `node scripts/validate-narrative-units.js`
3. `node scripts/validate-shot-structure.js`
4. 合规审核

通过后进入 `VISUAL_STYLE_SELECT`：完整展示黑白历史纪实、黑白木刻版画与炭笔叙事插画、版画淡彩混合插画、年代连环画线描插画四种风格。系统可推荐，不得代替用户选择。

### 阶段三：图片提示词

用户选定风格后进入 `AUTO_PART3_PART4`。第三部分读取当前有效分镜、视觉风格和人物资料，含荐书时另读 bookBrief 和实拍清单，建立项目级 `visualLanguageBible`、`visual_composition_brief`、`coreCharacters` 和 `visualProgressionDecisions`；逐镜记录 `characterIds`、`primaryCharacterId` 与 `visualProgressionIds`，再生成独立完整的中文提示词。保持角色、时代和服装连续，使相邻镜头通过动作、视线、物件、空间或结果完成视觉接力。

故事后文存在明确主体形象或群像时，第一帧必须出现人物、角色或群像；有主体的故事中，无人物镜头不超过20%且不得连续。普通人物站立、无叙事信息空镜、连续两镜人物居中、连续两镜同一空间、只能依靠旁白才能理解，都属于需重写风险。画面构成检查失败时，在已确认设置内重写相关提示词并重新检查，未通过不得展示或进入合规审核。

总提示词必须要求生图工具生成全部图片后整合为压缩包。压缩包以选题标题优先命名；缺少明确主题时，从最终文案提炼关键词，禁止使用“图片”“未命名”“提示词”等通用名称。

先运行 `validate-story-visual-quality.js`，再运行 `validate-part3-prompts.js`，最后合规审核与构建。

### 阶段四：平台发布内容

只读取当前有效第一部分，分别生成并审核抖音、视频号、小红书发布内容。第三部分完成后保存前三部分并自动进入平台发布内容；不得把分镜或图片提示词反向写进发布文案。通过后自动保存，无需用户确认。

### 阶段五：封面

上下篇、上中下篇必须先读 [系列封面](references/series-covers.md)，在同一关口统一选主标题、分篇选悬念、逐篇标明篇次。系列使用该规则组织下述10组选项。

封面默认生成。进入 `COVER_TEXT_OPTIONS` 后，生成并审核10组“大标题＋小号悬念文案”，等待用户单选1组。系统先完成六种模板的推荐与理由，随后沿用第三部分风格自动生成封面、完成图像检查、组合复审和自动导出；只有 `publication_ready` 才进入 `FINAL`。

## 核心人工关口

正常流程只在以下位置等待用户：

1. 项目目录（缺失时）；
2. `REVIEW_PART1` 第一部分完整交付的用户确认；
3. `VISUAL_STYLE_SELECT` 四种视觉风格单选；
4. `COVER_TEXT_OPTIONS` 10组封面文字用户单选。

其余阶段自动推进。事实不足、T2/T3、校验失败、合规无法通过、依赖失败或连续生成失败时异常暂停。

## 连载

两份 TXT 按上／下处理，三份 TXT 按上／中／下处理；无法唯一确定顺序时只询问顺序，不得合并成长文。系列共用一个 `sourceNarrativeBlueprint`、一条题材路由、人物档案、事实时间线和视觉风格；每篇分别生成正文、两类对照、分镜、提示词、发布内容和封面。每篇都必须独立冷启动，同时继续推进系列总体主线。

## 版本与失效

- 替换参考爆款：`sourceNarrativeBlueprint`、第一部分和全部下游失效。
- 更换题材或路由：`factBoundary`、第一部分和全部下游失效。
- 第一部分改字：爆款质量对照、差异化报告、事实与合规、逻辑检查及第二至第五部分失效。
- 合规审核修改第一部分时，全部第二部分、全部第三部分、全部第四部分和第五部分同时失效。
- 第二部分变化：第三部分失效。
- 视觉风格或人物视觉设定变化：第三和第五部分失效。
- 第四部分只依赖第一部分；第五部分按封面规则处理依赖。

旧文件可以保留为历史，但不得传给下游或冒充当前产物；所有放行记录必须绑定同一正文 revision。

任何待审内容变化都会产生新 revision，并使旧审核失效。

## 停止条件

事实材料不足以形成完整故事时，补充研究或暂停，不能用解释、意义总结和同义改写撑长。确定性脚本失败、输出缺失或无法解析时报告原始错误；不得手工填写 PASS。无法在逐字守恒下形成至少10个非空镜头时，报告文本过短，不得添加不存在的口播或重复镜头。
