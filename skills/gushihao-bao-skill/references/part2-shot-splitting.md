# 第二部分：严格守恒的故事推进自适应分镜

唯一输入是当前已确认第一部分的完整最终文案。去除真实 CR/LF 换行符，以及字面反斜杠序列 `\n`、`\r`（含连续组合 `\r\n`）；除此之外一个字符也不改。清洗后的正文成为本阶段不可变的唯一旁白源。

三集连载模式中，每集只接收本集已确认第一部分，并且每集独立拆出至少 10 镜；上集、中集、下集的编号都从 `镜头01` 开始。逐字守恒、顺序守恒与校验均按集执行，不跨集拼接口播、不把另一集的镜头数计入本集，也不改变 `series_continuity_brief` 中的共同事实与承接关系。

## 拆分契约

- 每条口播必须是源文的一个连续、非空、不重叠片段；按镜头顺序拼接全部口播，必须逐字等于清洗后的源文。
- 禁止增删、替换、润色、纠错、改标点、重排、重复或省略任何源字符。原文中的错误也不能在此阶段修正；若第一部分被调整，依主 Skill 全链失效并退回审阅。
- 最少 10 个镜头，无固定上限；`config/settings.yaml` 的 35—60 字只保留为弱均衡提示，不是硬性区间，也不是切分目标。不得为了凑数拆碎语义或塞入空口播，不再追求各镜口播长度接近或平均字数整齐。
- 每镜头承载一个清晰的视觉／语义单元。同一画面能承载的连续单元可以合并，需要不同画面的单元拆开；语义完整优先于机械等长。
- 优先在人、时、地、动作、事件、情绪、视角、叙述重心或句／短语自然边界切分。兼顾相邻镜头长度，不强行一句一镜。
- 不拆开姓名、地名、数字、固定短语、引语、完整金句、紧密因果关系或情绪落点。

## 按新信息建立镜头单位

不按标点机械拆分，而按新信息拆分。每个镜头单位只保留一个主要主体，以及一个核心动作、关系变化、线索、认识变化、情绪结果、事实或状态变化。行动段可先用“主语＋动词”圈出节拍；关系、线索、认识、处境和结果型段落则直接判断本单元让什么发生了新变化，不强行补造动作。

候选切点固定记录为：`time_change`、`location_change`、`subject_change`、`action_change`、`emotion_change`、`turn_change`、`result_change`、`new_information`。时间、地点或主要主体发生实质变化时原则上拆分；动作、情绪、转折和结果只有产生独立信息或后果时才拆分。关键词只是发现候选切点的线索，不能因“但是、随后、终于”等词机械切分；没有变化词但出现独立新事实时仍须切分。

同一主体、同一目标、同一结果的连续微动作合并；不同主体的独立动作，或同一主体造成不同状态、理解和结果的动作拆开。每个候选单位依次检查：是否出现新人物、新动作或新事实；是否改变观众对事件的理解；是否推动冲突、转折或结果。任一项成立才可独立成镜。三项都不成立的空泛评价、重复预告或无效铺垫不能删除，必须逐字并入语义最相关的前一镜或后一镜，并记录在 `attachedNonIndependentText`。

为每镜建立 `narrativeUnitDecisions`，记录 `shotNumber`、`sourceQuote`、`primarySubject`、`primaryBeat`、`newInformation`、`splitReasons`、`independentValue`、`storyProgressionBeatId`、`progressionBindingMode` 和 `attachedNonIndependentText`。`storyProgressionBeatIds` 必须来自第一部分当前有效的 `storyProgressionBeats`；每个故事推进节点至少由一个 `direct` 单元直接覆盖，附着解释使用 `supporting` 并写清 `attachmentReason`，不能让拆镜后的漂亮画面丢掉原主线。内部可用 `/`、`//`、`【转】`、`【悬】`、`【果】`、`【书】` 辅助分析；这些标记不得写入 `shots.narration`、不得写入 `分镜头.txt`，也不得传给下游。

## 角色与视觉推进节点复核

故事型与混合型的故事段先建立 `coreCharacters`，只纳入主角 `lead` 和重要配角 `major_supporting`。重要配角必须实际影响主线、关键转折、因果结果或持续人物关系；不把所有被点名或有名字的人都列为核心角色。每个核心角色记录唯一 ID、姓名、角色等级、来自原文的 `importanceEvidence`、`firstMentionQuote`、覆盖状态和角色建立证据。

`coreCharacters` 只解决“谁需要被建立”，不能代替整篇故事的视觉跟踪。同步建立非空的视觉跟踪载体 `visualTrackingCarriers`：根据当前故事选择人物、群像、关键物件或环境状态作为观众一路跟着看的对象。即使群像故事没有适合单列的核心人物、`coreCharacters` 可以是空数组，视觉跟踪载体 `visualTrackingCarriers` 也不能为空。每个载体记录 `id`、`carrierType`、`label`、原文 `sourceQuotes`、关联角色、首次出现镜头、`continuityFunction`，以及具体的 `initialState`、`turningState`、`resultState`。例如不能只写“队伍处境变化”，而要写出“沿山路向前—山口被封后停住—转身寻找另一条路”。

核心角色首次只参与多人共同事件时不强拆。继续扫描后文，在第一次出现自然完整的独立身份描述或独立行动时建立角色主导镜头；该角色是画面唯一主要视觉主体，其他人物只能作为关系背景，镜头仍须呈现自然叙事情境、身份线索、动作、处境或可见结果，禁止人物摆拍、证件照或影棚写真。全文没有任何自然独立机会时才可标记 `joint_event_exempt`，并记录共同事件原文证据和不能安全拆分的理由。`joint_event_exempt` 只适用于全文没有独立机会的核心角色。

同步建立 `visualProgressionDecisions`。每个视觉推进节点固定记录 `id`、`progressionType`、`sourceQuote`、`carrierIds`、`visualChange`、`beforeState`、`afterState`、`mainlineContribution` 和唯一 `shotNumber`。`progressionType` 可为行动、关系、线索、认识、处境、结果、人物反应或物件状态；画面必须让观众看见前后发生了什么实际变化，不能用摆拍、普通远景或装饰物冒充推进。

每个推进节点还必须用 `trackingCarrierIds` 绑定至少一个 `visualTrackingCarriers`，并写清“前态—发生中的动作或变化—后态”。`visualChange` 说的是画面里此刻能看见的变化，不得写“冲突升级、情绪加深、局势恶化、主线推进”等抽象结论。为该镜选择一个信息或冲突最强的 `frozenMoment`，也就是冲突或信息最强的凝固瞬间：人物动作要停在结果即将发生或刚刚显现的一刻，关系、线索和结果镜头则停在证据最清楚的一刻，不把连续多步动作塞进同一张静态图。

只有 `action` 类型额外强制记录 `actorIds`、`action`、`target`、`obstacle`、`visibleResult`、`stateChange` 与 `kind`：

- `independent`：单一角色完成的独立行动或反应。不同角色执行不同动作时必须拆镜，即使同时发生在同一地点；同一角色连续完成多个会产生不同可见结果或故事状态变化的独立行动时也必须拆镜。
- `joint`：多人共同完成同一个不可分割动作，保持一个节点、一镜；不得为了让每个人单独出现而拆碎共同动作或完整关系。
- `micro_chain`：连续微动作只有在同一角色、同一目标、同一结果时才合并为一个完整节点、一镜；例如“伸手拿起信封”不拆成“伸手”和“拿起”。

两个不同的 `visualProgressionDecisions` 不得映射到同一镜头。镜头先按新信息与 `narrativeUnitDecisions` 切分，再按当前故事发动机检查视觉推进：行动节点核验执行者、阻碍、动作和结果；关系节点核验人物关系状态变化；线索节点核验具体物件／细节与判断依据；认识节点必须让改变理解的证据进入画面；结果节点呈现前后状态或具体影响。字数均衡只能作为弱提示。

镜头密度按口播的可视丰富度和已识别的视觉推进节点自适应决定。逐段检查动作、场景、人物关系、信息变化、情绪转折和关键物件：画面信息丰富、事件阶段连续变化的段落可以加密镜头；单一说明、同一变化自然延续或一个画面即可完整承载的内容应合并。不机械采用一句一镜，也不得为了增加画面数量把紧密语义拆碎。无论密度如何变化，仍须至少 10 镜、无固定上限、逐字守恒、顺序守恒和每镜口播非空。

拆镜时必须同步按 [第二、三部分故事画面质量门](visual-quality-gates.md) 建立 `densityDecisions`。每个来源语义单元明确记录画面丰富度、互不重复的 `visualBeats`、对应 `shotNumbers` 和拆分／合并理由；每个镜头必须且只能被一个决策覆盖。`high` 至少两个独立可见节点，`low` 只能一个节点。该记录必须原样传给第三部分的 `validate-story-visual-quality.js`；缺失、重复覆盖或镜头数量与可见节点不一致时，第二部分不得标记为有效。

## 视觉接力与记忆点场面

拆镜完成后建立 `visualHandoffPlan`，让相邻镜头通过动作、视线、物件、空间或结果中的一种完成接力。例如上一镜人物看向山口，下一镜直接交代山口发生的变化；上一镜把名单塞进衣襟，后文再由同一名单的湿透、交出或缺失状态接回。接力必须服务当前故事，不能用统一转场词或只换景别冒充连续性。人物和群像的行进方向、敌我位置、门内门外、山上山下等空间关系一旦建立，后续若改变必须有故事原因。

根据篇幅、转折数量和材料强度动态选择少量 `memorySetPieces`。记忆点场面必须落在不可逆变化、强关系对照、关键线索显现或结果兑现处，并写清它为什么值得被记住，以及它和普通镜头在人物—环境、前景—后景或物件状态上的独特关系。不固定数量，不要求每篇都有同一种高潮，也不把某个样本的“围困、关门、撞门”复制到别的故事。

## 按文体安排密度

| 文体 | 切分依据 |
| --- | --- |
| 故事型 | 铺垫、发展、冲突、转折、高潮、结局；冲突、反转、高潮可加密镜头 |
| 金句／观点型 | Hook、完整观点、判断、建议、比喻、对比、递进、反问、情绪落点；不强制一句一镜 |
| 混合型 | 按各段落实际文体采用对应规则 |

“加密”只指新增了独立动作、场景、关系、信息、情绪转折或关键物件所需要的视觉单元，不是把同一主体与同一动作切成远景、近景和侧拍。“合并”也不能吞掉需要独立呈现的新行动、新线索或不可逆结果。

## 内部视觉规划标签

拆镜时同步建立仅供第三部分使用的内部 `visual_plan`，每镜记录以下字段：

- `content_type`：人物故事类、非故事观点类，或混合类中的当前段落类型；
- `semantic_core`：本镜唯一的核心观点、事件或信息；
- `visual_function`：悬念、解释观点、推进事件、呈现对比、揭示信息或承接情绪中的一个主要功能；
- `carrier_type`：人物、物件、空间、自然现象、数据关系或抽象隐喻；
- `emotion_function`：无，或由关系转折、遗憾、期待、选择、失去、释怀、结尾落点触发的具体功能。

这些标签与 `coreCharacters`、`visualProgressionDecisions` 一起用于后续生成 `visual_composition_brief`、建立角色主导镜头和避免相邻画面重复，不属于 `shots` 的用户可见结构。它们只能内部传递给第三部分，第二部分审阅时不得展示，也不得写入最终 `分镜头.txt`；内部记录不得改变、增删或概括口播文本。

## 自动拆镜与校验

1. 内部形成 `shots` 数组，每项为 `{"number":1,"title":"镜头标题","narration":"连续原文片段"}`，按源文顺序编号；另建与编号一一对应的内部 `narrativeUnitDecisions`、`visual_plan`、覆盖全部镜头的 `densityDecisions`、`coreCharacters`、非空 `visualTrackingCarriers`、`visualProgressionDecisions`、`visualHandoffPlan` 和动态 `memorySetPieces`，不得把规划标签混入 `shots`。
2. 在 Skill 目录运行 `node scripts/validate-shots.js`，以 UTF-8 标准输入传入 `{"source":"已确认第一部分全文","shots":[...]}`。原文只由工具按上述规则清洗；输入不得改成自行润色后的正文。此 CLI 固定至少 10 镜，不传较小阈值。
3. 读取实际 JSON：`valid`、`errors`、`warnings`、`cleanedSource`、`concatenated`。有效报告 `valid:false` 是候选分镜硬错误：在内部重拆再运行，即使这次进程退出码为 1；不得将未通过结果展示给用户。进程不能运行、输出无法解析或没有有效报告属于脚本失败，停止并报告实际失败，不伪造通过。
4. 守恒校验通过后运行 `node scripts/validate-narrative-units.js`，传入 `source`、`shots`、第一部分 `storyProgressionBeatIds` 和 `narrativeUnitDecisions`；只有返回可解析的 `ok:true`，才证明镜头单位逐字覆盖、独立价值、相邻新信息、主线推进绑定与内部标记符合契约。
5. 随后运行 `node scripts/validate-shot-structure.js`，传入同一份 `source`、`shots`、`storyHasSubjectOrGroup`、`coreCharacters`、`visualTrackingCarriers` 和 `visualProgressionDecisions`。只有脚本返回可解析的 `ok:true`，才证明角色建立、群像／物件／环境跟踪、动态视觉推进、行动节点细则和共同事件豁免均满足结构契约。
6. 对 `warnings` 进行语义判断，在安全边界内重新均衡并再次依次运行 `validate-shots.js`、`validate-narrative-units.js` 与 `validate-shot-structure.js`。警告不等同硬错误；不能为了消除警告破坏完整语义。
7. 三道确定性校验的硬错误全部消除、`densityDecisions` 完整且合规审核 PASS 后，才把分镜标为当前有效版本，并把 `storyProgressionBeatIds`、`narrativeUnitDecisions`、`visual_plan`、`densityDecisions`、`coreCharacters`、`visualTrackingCarriers`、`visualProgressionDecisions`、`visualHandoffPlan`、`memorySetPieces` 直接传入第三部分，无需用户确认。

若遵守以上约束无法形成至少 10 个非空守恒片段，立即停止并输出：

> 文本过短，无法在口播逐字守恒且每镜头非空的约束下拆出至少10个镜头。

不得交付少于 10 镜、空口播画面、重复口播或新编文字，也不得将这些作为本流程的替代方案建议。用户调整第二部分任何内容，或 `coreCharacters`、`visualProgressionDecisions` 任一记录变化后，全部第三部分失效；当前第一部分及其已确认对比保持有效。
