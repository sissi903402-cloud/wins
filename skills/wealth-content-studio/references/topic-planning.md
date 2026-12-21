# 选题引擎

## 母题硬约束

只读取 `confirmation_status: confirmed` 的 `source-theme-brief.md` 生成候选。默认10个候选仍为 A爆款延伸3、B跨知识关联4、C独立原创3，但三类都必须保持同一 `macro_topic`、同一 `topic_level`，并回答同一 `core_question`。冻结集合包括 `canonical_core_keyword`、`theme_keywords`、`supporting_keywords` 和 `confirmed_source_topic`：

- A：保持同一 `core_question`，更换知识依据或论证角度。
- B：跨章节或书籍组合证据，仍回答同一 `core_question`。
- C：论证、结构和表达原创，仍回答同一 `core_question`，不得另换主题。

10个候选应有不同的观点切口、证据路径和叙述策略，但差异化不能来自换题。案例、人物、方法、技巧和工具不得升格为独立选题或替代 `macro_topic`；它们的角色固定为证据、场景、点击切口或执行建议。

每个选题名称必须原词包含规范核心关键词 `canonical_core_keyword`；主题词要求为至少 1 个已确认主题关键词（`theme_keywords`）进入名称。不得用同义词替换规范核心词，不得新增主题关键词，不得把 `supporting_keywords` 临时升级为主题关键词。双库证据可以增加论证角度和知识支撑，但不能反向修改 `confirmed_source_topic`。

例如，母题是“普通人必须先开始存钱，而不是等赚得更多才开始存”时，记账、三账户、少喝奶茶、备用金、投资、还债和第二收入都只能作为局部材料；不得把“三账户怎么分”“备用金存几个月”“工资低该不该投资”“如何做第二收入”变成候选的核心问题。

## 主题守恒硬门槛

每张题卡必须记录：

- `macro_topic_match`: `PASS` 或 `FAIL`；
- `topic_level`: 必须与 `source_theme_brief.topic_level` 相同；
- `case_role`: 局部材料存在时固定为 `evidence_only`；
- `core_question_answer`: 该选题如何回答源 `core_question`。

逐题检查：删除案例名、人物名、技巧名和工具名后，标题与核心观点仍应让用户一眼识别 `macro_topic`；选题的主承诺仍应与源爆款处于同一主题层级。任一字段为 `FAIL` 或检查失败，立即退回重写，不能靠评分抵消。推荐前三必须全部通过本门槛。

## 评分（100分）

通过主题守恒硬门槛后再评分：认知冲突与吸引力20；书籍支撑25；观众代入20；差异化15；展开空间10；事实可靠与合规10。每项评分给理由，评分不等于播放量预测。严重事实风险、缺乏必要出处或明显违规的选题必须退回，不能用总分抵消。

## 每张选题卡

编号；分类；标题；观众问题；核心观点；`macro_topic_match`；`topic_level`；`case_role`；`core_question_answer`；知识卡ID与证据状态；参考爆款机制ID；建议钩子；叙述模式；差异化；潜在风险；评分与理由；预计口播时长。推荐前三时说明各自优势及取舍。

## 选题确认与 Hook 研究

用户选编号、合并编号、提出修改或要求重新出题均可。明确确认后立即恢复当前任务，写 `selected-topic.json`，记录用户原话、时间、选题编号和版本，并进入 Hook 研究，不直接进入完整口播。优先沿用当前任务双库证据与 `source-theme-brief.md`，证据不足时只读补检；生成并审核恰好 10 个 Hook 后停在 `hook_planned`。Hook 仍受 `macro_topic`、`core_question` 和 `topic_level` 约束。若“就这个”等确认语在上下文中没有唯一指代，先问清楚。不能从评分或推荐前三自动推断用户已确认。

## Hook 确认与续写

用户必须明确选择 1–10 中的一个 Hook，或明确授权系统自动选择。确认写入 `selected-hook.json` 后才进入完整口播与审核。更换 Hook 时返回 `hook_planned`，保留历史版本，但旧 Hook 确认、口播、审核和所有下游产物均失效。
