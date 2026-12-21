# 输出协议

## 1. 八库菜单
开头说明 schema 版本、知识库修订号，以及技巧／案例／系列的正式记录数。按固定顺序显示八库，空库也显示0条，不把暂存提案列入。

- 前六库：`编号｜库名｜记录数｜主要用途｜记录ID｜平台与证据状态`
- 爆款案例研究库：`编号｜库名｜案例数｜案例ID与标题｜来源状态｜表现数据状态`
- 系列故事库：`编号｜库名｜项目数｜系列ID与标题｜整体状态｜分集进度`

全部为空时说明账号档案已建立、八库暂无正式记录，并邀请投喂资料；不要生造内容或暗示初始化失败。

## 2. 方向展开：双模式策略契约

先明确本轮模式。普通独立调用使用 `standalone_three`：先说明本次需求、所用条目及已知限制，再给A/B/C恰好3套完整搭配的方案。因子供给复刻使用 `factor_fed_replication`：必须先输出 `factorAbsorptionRecord`，再给A/B/C/D恰好4套完整策略。篇幅随证据和需求调整，避免机械填满。

`factorAbsorptionRecord` 必须包含自身 `revision`，并绑定 `sourceRevision`、`briefRevision`、`knowledgeRevision`。其 `factors` 与全部核心爆款因子一一对应，每项固定包含：`factorId`、`sourceEvidence`、`normalizedMechanism`、`factCondition`、`transferableFunction`、`forbiddenImitation`、`downstreamPlacements`、`fitConclusion`；`downstreamPlacements` 覆盖策略、选题、Hook、第一部分。吸收记录未通过完整性或版本检查时，禁止生成策略卡。

因子供给复刻的A／B／C三套固定标记 `strategyMode: knowledge_guided`；D固定标记 `strategyMode: direct_factor_translation`，用户可见名为“爆款结构直译”。每套增加 `absorptionRevision` 并逐项对应全部核心因子。四套全部通过后才展示，只等待用户单选1套；不得把D写成原文换名字，也不得让知识库方向丢掉源稿的核心有效机制。

每套固定包含：
1. 策略名称与一句话核心，避免人名事件名；
2. 选材条件及不适用条件（只描述素材特征）；
3. 讲述角度与观众待解问题；
4. 钩子机制：先给什么信息、隐藏什么、承诺什么、何时兑现；
5. 信息揭示结构：以功能节点呈现，不强套固定幕数；
6. 节奏与情绪：推进、停顿、缓冲、高潮及收束的作用；
7. 口吻：讲述者姿态、与观众距离、用词句式、情绪强度；
8. 推荐依据：条目ID／本次样本观察／新建议待验证，逐项对应；
9. 风险与验证建议：失效条件、需观察的指标，标注平台。

同时提供机器可核对的沉浸式兼容字段：`strategyId`、唯一 `strategySignature`、`strategyMode`、`absorptionRevision`、`leadPlan`、`sceneEntryMechanism`、`trackingQuestion`、`narrativeEngine`、`informationReleasePattern`、`developmentMechanismPlan`、`changeProgressionRule`、`backgroundReleaseRule`、`properNounStaging`、`psychologyBudgetRule`、`antiRecapRule`、`endingImage`、`storyabilityConditions`、`invalidWhen`，以及 `candidateSpecificFactsDeferred: true`、`fixedActionObstacleFormulaApplied: false`、`narrativeDriven: true`、`hookPromisePayoff: true`、`backgroundIsSubordinate: true`、`compatible: true`。独立调用时 `strategyMode` 与 `absorptionRevision` 可省略。`developmentMechanismPlan` 只写机制类型、叙事作用和材料条件，不填写尚未选择的人物、事件或具体行动；真实 `storyNodes` 由下游在选题确定后按事实建立。`changeProgressionRule` 根据策略说明故事靠行动阻力、关系变化、物件／线索揭开、认识改变、处境变化、结果影响或其他材料支持的方式持续发展。禁止继续输出旧 `actionNodes`、`obstacleProgression`、`actionDriven` 和 `hookActionPayoff`。`psychologyBudgetRule` 必须说明按源稿指纹、篇幅、转折、敏感度和证据强弱动态决定，不能规定全文固定几次。

独立调用三套以及因子供给复刻四套的差异来自追踪中心、进入方式、待解问题、叙事发动机、信息释放、变化规则和结尾兑现等核心决策。任意两套至少有两项核心决策实质不同，不能只改策略名称或给同一行动阻力链换说法。历史复盘、组织任务讲解和纯知识解释不得作为其中一套备选。整组必须全部兼容才可展示。因子供给复刻的四套除上述要求外，还必须绑定同一吸收 revision；不能把不合格方案留给下游修正。

最后用紧凑比较表列出当前模式全部策略的主要差异、适用条件、取舍，推荐一套并说明理由，等用户整套选择。不能输出具体故事、标题、成品Hook或未来爆款概率。未经用户明确确认具体入库提案，因子吸收记录和策略选择都不得写入正式知识库。

## 3. 通用策略说明（用户选定后）
输出可复制的策略包：目标、账号约束、已选方案、选材要求、角度、钩子机制、结构、节奏情绪、口吻、必须保留／允许调整、禁止事项、证据边界、所用条目ID与修订号、待验证点，并完整保留该方案的上述沉浸式兼容字段。下游不得静默改选或删去失效条件。
如果有本次参考文案，保留原文件引用或单独注明原始资料来源，禁止拿策略包代替源稿。需要携带全文时原样附在独立来源区。无需新源文时不强求资料。
策略包是建议，不能替代下游的事实核查、原创性或发布审核。下游若要求不同接口，按其协议转换，不改变已确认策略；不能静默重新选定方向。默认在对话展示，不自动写单独文件或调用其他Skill。

## 4. 案例研究卡
展示：案例ID与标题、所属库、标签、来源资产及哈希状态、选题角度、开头分析、信息流、逐项机制与对应证据、表达分析、可迁移部分、不可照搬部分、事实风险、表现快照、来源、案例整体证据等级、两平台状态、限制、反例和关联记录。无表现数据时明确写“未提供”，不得用案例名称替代证据。

## 5. 系列项目卡
展示：系列ID与标题、所属库、标签、主题与定位、目标平台和受众、选题规则、语气与结构、整体状态、人物与时间线、已核事实边界、伏笔、回收点、下一集钩子、连续性要求、分集进度、已发布链接或文件、追加式表现反馈、关联技巧、关联案例、来源和其他关联记录。人物事件仍需下游核查。

## 6. 拟入库展示
先给“新增／修订／合并／冲突／重复”的清单；每条标明记录类型并展示完整拟保存内容：

- 技巧：标题、所属前六库、标签、机制、适用条件、用法、局限、来源、证据层级、平台状态、反例、关联记录。
- 案例：按案例研究卡全部字段展示。
- 系列：按系列项目卡全部字段展示。

显示提案ID和摘要指纹。案例与由其提炼的技巧不得互相代替授权；默认分开征求确认。若用户一句话明确确认同一提案内多项操作，可整批批准；部分接受时创建只含选中操作的新提案并重新展示。系列项目也必须被明确点名确认。

修改提案后旧批准失效。新增记录、采用策略、保存来源全文和修改账号档案是不同决定，不推定相互授权。

## 7. 语言与合规
用中文自然表达，功能标签用于便于选择，不堆术语。不承诺一定爆款、不保证平台通过。无数据只称分析假设；数据相关不等于因果。任何对外事实引用应核实来源，不把参考文案当事实证据。入库的创作方法不能成为编造史实的理由。
