# 第一部分：沉浸式故事创作引擎

目标是在可靠事实边界内，按照当前参考爆款的有效叙事机制，直接写出一篇有人物、有动作、有情绪、有追踪动力的完整口播故事。

## 输入记录

动笔前只需要四项：

- `sourceNarrativeBlueprint`：当前参考稿的八维叙事蓝图；
- `subjectRoute`：三条路由之一及锁定题材；
- `factBoundary`：可写事实、克制重建、禁写断言和待核要点；
- `part1CreativeBrief`：主线承诺、追踪载体、讲述口吻、结尾落点和图书承接（如有）。

正文写完后建立 `storyProgressionBeats` 与 `part1ReviewCard`。不生成策略实现表、选题候选表、Hook 候选表或逐句重复审核表。

## DIRECT_DRAFT

1. 根据事实发生顺序排清人物、动作、阻力、变化和结果。
2. 从头到尾写完自然初稿；开头与完整正文一起创作。
3. 每段必须新增动作、关系、线索、认识、处境或结果，不能只是换词解释上一段。
4. 背景紧贴当前动作补充，补完立即回到追踪中心。
5. 完整朗读，删掉历史节目导语、教师腔、工整排比、标准悬念句和段尾批量升华。

允许有事实边界的动作过程、即时反应、克制心理、短对话和情境转述。无依据人物原话、秘密动机、改变因果的情节、重大定性和虚构经历不得写成事实。正文不得出现“根据资料、据公开资料、公开显示、经证实、有证据表明”等后台核验语言。

## 故事与口语要求

- 第一段让人立刻知道谁处在什么异常里，并建立观众接下来追什么。
- 上一句留下的人、动作、物件、危险或结果，下一句先接住其中一个再交付新变化。
- 句子长短自然，不靠“您记住、这里必须说清楚、这意味着、换句话说”等教师式表达组织正文。
- 讲述者可以惊讶、紧张、惋惜或敬佩，但态度必须落在具体事件上。
- 互动不是默认项。只有源稿的前置互动确实承担说书关系和继续追踪功能时，才迁移其功能与时机，不复制原句。启用时最多一处，必须位于故事线索之后并立即回到下一件具体事件。关注、收藏、转发和结尾重复互动禁止；不能固化为固定模板，也不能固定使用同一句。
- 有图书任务时，商品承接真实了解缺口，介绍后回到同一故事收口；禁止价格、折扣、便宜、到手价、包邮或优惠券。

## `viralQualityComparison`

完稿后必须对照原稿检查八项：

1. `openingRetention`：开头停留力；
2. `trackingPull`：追踪牵引；
3. `eventProgression`：事件推进；
4. `informationRelease`：信息释放；
5. `emotionalEscalation`：情绪递进；
6. `spokenRhythm`：口语节奏；
7. `climaxPayoff`：高潮兑现；
8. `endingAftertaste`：结尾余味。

每个维度必须包含 `sourceEvidence`、`copyEvidence`、`status`、`weaknessExplanation` 和 `appliedImprovement`。源稿证据与新稿证据必须分开，新稿证据必须逐字位于最终正文。八项全部属于核心维度；任一项 `status: weaker` 都不得通过。

初稿出现实质弱项时回到整段或整场重写，最多两轮。第二轮后仍有任一项 `weaker`，必须停止交付，在 `unresolvedMismatches` 说明是事实不适用、材料不足还是题材天然差异；不得进入 `REVIEW_PART1`，也不得堆字、虚构或自报 PASS。只有已经通过等效叙事功能补偿、状态达到 `meet_or_exceed` 或 `stronger` 的题材与事实差异，才可作为非阻断说明保留。这个比较用于创作质量控制，不声称客观预测流量或保证爆款。

## 审核顺序

1. `validate-part1-compact-creative-quality.js`；
2. 事实边界与 `cn-content-compliance`；
3. `dontbesilent` 逻辑延续检查；
4. `validate-logic-continuity-review.js`；
5. `compare-copy.js` 生成表层重复与差异报告；
6. `validate-part1-final-package.js` 只读验证报告确由当前原稿与当前正文生成。

`compare-copy.js` 不改算法、不设跨路由统一阈值；同题重写与换题复刻的自然重合水平不同。它只检测表层重合，不能代替 `viralQualityComparison`。正文任何改字都会产生新 revision，使两类对照和全部审核失效。

审核卡保留 `spokenStoryGate`，并在 `dontbesilent` 返回的 `logicContinuityReview` 中逐项检查 `plainSpeech`、`spokenTone`、`sentenceCarry`、`timeSpaceOrder`、`characterReference`、`causeAndEffect`、`formulaicVoice`。`unresolvedIssues` 与 `unsupportedRepairs` 必须为空；任一项非 `PASS` 都不得展示最终正文。

## 连载

上篇、下篇和上、中、下每一篇都独立冷启动，第一次刷到任一篇都能听懂，不能用“上集说到”代替必要背景。系列共用蓝图、题材路由、人物身份和事实时间线；每篇分别建立正文、推进节点、八维质量对照和差异化报告。
