# 第二、三部分故事画面质量门

本文件只负责分镜与图片提示词。第一部分正文质量使用 [沉浸式故事创作引擎](part1-creative-engine.md)，不得调用旧版第一部分大表单。

## 第二部分

固定依次运行：

1. `node scripts/validate-shots.js`：口播逐字守恒；
2. `node scripts/validate-narrative-units.js`：每个叙事单元承担一个主要新信息并绑定 `storyProgressionBeatId`；
3. `node scripts/validate-shot-structure.js`：验证核心角色、群像／物件／环境视觉跟踪载体与视觉推进；
4. 合规审核。

拆镜同步建立 `densityDecisions`、非空 `visualTrackingCarriers`、`visualHandoffPlan` 和动态 `memorySetPieces`。核心人物可以因故事形态为空，但人物、群像、关键物件或环境状态中至少要有一个可持续跟踪的载体。每个推进节点写清具体前态、发生中的变化和后态，并选择信息或冲突最强的凝固瞬间。镜头数量来自真实可见变化，不能机械一句一镜，也不能重复同一动作只换景别。

## 第三部分

把 `storyProgressionBeatIds`、`narrativeUnitDecisions`、`densityDecisions`、`coreCharacters`、`visualProgressionDecisions`、动态 `visualOpeningPlan`、第一帧三选一和逐镜提示词传给：

```text
node scripts/validate-story-visual-quality.js
```

同时传入项目级 `visualLanguageBible`、视觉接力、记忆点场面和 `silentRetellCheck`。视觉语言必须由当前故事动态生成，明确构图力量关系、人物与环境比例、空间与行动方向、色彩和光线轨迹、材质叙事、群像层级、关键物件状态与禁用俗套；不得把选定风格做成全片等量滤镜。

互动镜头必须留在故事现场，不出现主播、手机界面、点赞图标或评论框。图书段必须从前文了解缺口进入真实阅读场景，再回到同一故事；没有真实商品素材时不得虚构封面、书名或包装。

遮住旁白后，按顺序看画面仍须能说清主体、关键变化、转折与结果；否则 `silentRetellCheck` 失败并重写。

每个视觉推进节点只在指定镜头落实一次。行动型节点呈现人物、阻碍、动作和可见结果；关系、线索、认识、处境、结果、人物反应或物件状态型节点呈现其真实可见变化，不能强行补动作。

只要故事存在主体人物或群像，第一帧必须出现与故事直接相关的人物或群像，并制造一个尚未回答的问题；受限人物可以背影、剪影、遮挡或群体关系出现。无人物镜头最多占总数20%且不得连续，真正没有事件、变化、线索或叙事作用的空镜一律失败。

相邻镜头至少发生真实叙事变化。只改变景别、机位、焦段、构图、光线、姿势或表情不算变化；同一场景可以连续，但必须形成动作、关系、线索或结果推进链。

故事画面质量门通过后，运行：

```text
node scripts/validate-part3-prompts.js
```

校验数量、编号、顺序、原标题、独立提示词、角色引用和人物面孔规则。随后完成跨镜差异检查、合规审核和 `build-part3-output.js`。任一失败都重写相关提示词并从第一道画面质量门重跑，最多三轮；仍失败则异常暂停，不展示、构建或导出失败内容。
