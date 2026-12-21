# 审阅与最终输出契约

## 用户可见输出

正常流程只在项目目录、第一部分整体确认、视觉风格四选一和封面文字10选1暂停。中间自动阶段必须先通过确定性校验与合规审核；校验失败时暂停，不得覆盖正式文件。

### 第一部分

第一部分只在 `REVIEW_PART1` 一次展示下列内容并等待用户确认：

1. **最终文案**：完整正文，不展示隐藏初稿。
2. **爆款质量对照**：按开头停留力、追踪牵引、事件推进、信息释放、情绪递进、口语节奏、高潮兑现、结尾余味逐项说明原稿怎么做、新稿怎么做、是否弱、完成了什么改进。
3. **独立差异化报告**：展示 `compare-copy.js` 的实际结果。
4. **已完成改进**：本轮因质量对照实际改动的内容。
5. **仍未解决的差距**：正常通过时写“无”；只可说明已经由等效功能补偿且八维状态达到 `meet_or_exceed` 或 `stronger` 的非阻断题材、事实差异。任一八维仍为 `weaker` 时不得进入本交付。
6. **简版审核卡**：事实、逻辑延续、合规和脚本结论。

以上顺序即“最终文案 → 两类独立对比报告 → 简版审核卡 → 等待用户确认”；未确认不得进入第二部分。

爆款质量对照与差异化报告是两类独立对比报告。前者判断新稿相对原稿的创作强弱，后者只检测表层重合。紧凑正文校验绑定 `sourceText`、`sourceRevision`、`sourceNarrativeBlueprint`、`subjectRoute`、`rewriteCount`、空的 `unresolvedMismatches` 和当前正文 revision；原稿证据必须逐字存在于原稿全文及对应蓝图维度，不能只靠自报标签。所有可能修改正文的审核完成后，再由 `compare-copy.js` 生成 `differenceReport`，并由 `validate-part1-final-package.js` 只读验真当前两份全文、revision 与计算结果。任何原稿或正文 revision 变化，两份报告都失效并重跑。最多内部重写两轮；这不是流量预测，也不承诺一定爆款。

差异化报告完整显示：`character`、`semantic`、`difference`、`text1Length`、`effectiveSourceLength`、`text2Length`、`sourceBenchmarkMinimum`、`sourceBenchmarkMaximum`、`copyToSourceRatio`、`commonKeywords`、`uniqueKeywords1`、`uniqueKeywords2`。工具语义相似度属于表面重合指标，不是 AI 语义理解；不设跨 `same_subject_rewrite` 与换题复刻路由的统一通过阈值。

最终 `二创文案.txt` 只写最终正文，不混入蓝图、初稿、对比报告、查证过程、审核记录或流程说明。用户确认当前正文后才进入第二部分。

### 第二部分

第二部分只消费已确认、当前有效的第一部分 revision。分镜至少10镜，逐字守恒；用户可见正文只有编号、标题、口播，每条固定为：

```text
【镜头01】
镜头标题：<标题>
口播文本：<连续原文片段>
```

依次通过 `validate-shots.js`、`validate-narrative-units.js`、`validate-shot-structure.js` 和合规审核。内部保留 `storyProgressionBeatIds`、`narrativeUnitDecisions`、`coreCharacters`、`visualTrackingCarriers`、`visualProgressionDecisions`、`visualHandoffPlan`、`memorySetPieces`，不写入 `分镜头.txt`。

第二部分通过后无需用户确认，进入 `VISUAL_STYLE_SELECT`。完整展示黑白历史纪实、黑白木刻版画与炭笔叙事插画、版画淡彩混合插画、年代连环画线描插画四种风格；系统可推荐，不得代选。选择后建立带 revision 的 `visual_style_brief`。

### 第三部分

第三部分消费当前有效分镜和 `visual_style_brief`，有荐书时另按 [商品实拍规则](book-visuals.md) 在交付说明中单列实拍替换镜号与素材，保持原有生图文件格式。建立 `continuityCard`、`visualLanguageBible` 与 `silentRetellCheck`，为每镜生成独立完整中文提示词。每条保留 `narrativeUnitId`、`narrativeTask`、`frozenMoment`、`visibleEvidence`、`primaryVisibleChange`、`visualType`、`visualProgressionIds` 和 `inferredDetails` 等内部记录。

先做画面构成检查；失败时重写，不得展示、不得进入合规审核。随后依次运行 `validate-story-visual-quality.js`、`validate-part3-prompts.js`、合规审核和 `build-part3-output.js`。人物镜头执行亚洲面孔默认规则；受限人物使用 `restricted_symbolic`，以建筑、场景、物件、背影或群体关系表达，不得生成可辨识正脸、仿真肖像或冒充档案原照。

总提示词要求生图工具最后把全部图片整合为压缩包。压缩包以选题标题或锁定题材名称优先；使用 `topicTitle`。缺少明确主题时，从最终文案提炼关键词并保存为 `copyKeywords`；两者都缺失则停止。第三部分最终文件必须包含总提示词和全部逐镜提示词，不能只写抽样。

生成前自动准备角色参考，不因没有上传角色参考图而询问。按逐角色风险决定 `reference_mode`：`public_sources`、`described_reconstruction`、`restricted_symbolic` 或 `mixed`，并以 `characterReferenceMode` 传给视觉子 Skill 与 `build-part3-output.js`；混合角色权限时 `characterReferenceMode` 取 `mixed`。低风险主要角色至少安排一个能识别身份的正面或三分之二侧面镜头；受限人物可使用 `restricted_symbolic`。

每条提示词必须按“地点或空间 → 当前角色或叙事主体 → 核心动作或其他可见变化 → 人物反应或关系 → 关键环境细节／物件／线索 → 变化后的状态 → 叙事作用”交付当前故事事件。若主要场景、角色组合、核心动作基本一致，只换镜头语言则拒绝；相邻镜头至少一项叙事元素实质变化。跨镜叙事差异检查在合规审核之前完成。

`visualOpeningPlan` 为当前故事动态选择前三镜，每镜交付不同新信息并共同兑现同一 Hook 承诺，记录 `fixedThreeShotFormulaApplied: false`。`VISUAL_STYLE_SELECT` 用户单选后建立 `visual_style_brief`，并应用到每条提示词。

开场不得依赖血腥、惊吓、危险模仿、低俗暗示、夸张财富或违规猎奇制造停滑。

有人物的镜头必须包含固定人物负面提示词；所有镜头必须包含“画面中不要出现任何文字。”

前三部分有效后自动运行 `scripts/export-final.js`，输入包含 `"scope": "part1to3"`，覆盖 `二创文案.txt`、`分镜头.txt`、`提示词.txt` 和审核报告。保存成功后自动进入第四部分；保存失败则异常暂停。后续任一部分更新并再次有效时，用最新版本覆盖旧文件。

### 第四部分

第四部分只读取第一部分当前正文，固定生成抖音、视频号、小红书发布内容，分别审核后自动导出 UTF-8、无 BOM 的 `平台发布内容.txt`，无需用户确认。不得把分镜或图片提示词写回发布文案。

### 第五部分

封面默认生成。进入 `COVER_TEXT_OPTIONS` 后生成恰好10组“大标题＋小号悬念文案”，运行 `validate-cover-text-options.js` 并审核，完整展示后由用户单选。文字选定后自动调用 `image_gen`，完成图像检查、成品复审、最终组合审核和自动导出；只有 `publication_ready` 才能结束。

受限人物的封面同样禁止可辨识正脸和仿真档案照。封面连续三次生成或复审失败时异常暂停，不把失败成品交付。

## 合规审核报告

每次当前有效审核变化后，以 `scope: compliance` 调用 `export-final.js`，覆盖 `合规审核报告.txt`。报告依次保留原始结论、风险点、修改记录、复审结论和最终版本；失效历史必须标明失效。

## 连载与目录

上下两集使用父目录下的 `上`、`下` 子目录；三集使用 `上`、`中`、`下` 子目录。每集分别导出 `二创文案.txt`、`分镜头.txt`、`提示词.txt`、`平台发布内容.txt`、`合规审核报告.txt` 和 `通用封面.png`，不得互相覆盖。

每一集都要有独立完整正文、爆款质量对照、差异化报告和逻辑延续检查；系列第一部分整批确认。共用一个 `visual_style_brief`，每集封面文字分别单选。所有集的 `publication_ready` 与连续性复核都通过后，才能声明整套完成。

## 最终导出

最终再次运行 `scripts/export-final.js`；该脚本只负责四个 TXT 产物，用当前有效版本覆盖。PNG 由封面流程保存，不由该脚本生成或覆盖。通过检查及审核的 `通用封面.png` 与 TXT 一起交付。每个文件只含对应最终产物，不加入原始输入、对比报告、查证过程、来源引用、校验详情、失效版本或流程说明。
