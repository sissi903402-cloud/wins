# 协作与接口语义

## 主Agent调用
创作Skill → 本审核Skill → 主Agent选择候选并校验版本 → 素材生成Skill → 最终组合审核 → 发布准备。
Skill文件是指令资源，不是常驻后台服务，也不提供真实平台审查API。JSON由模型按协议输出，调用方必须做Schema及语义校验。

## 输入
schema_version固定1.0；request_id为本请求标识；revision为不可变内容版本（可用内容哈希）；units为保留顺序的完整内容单元；每单元fields为所有待审字符串字段，metadata保留上游其他结构；editable_fields为空数组表示不许修改，默认省略表示所有fields可编辑。invariants是不可变元数据/语义约束，必须检查。
context含发布类型、账号/受众、AI参与与已完成条件；不得把未知值猜成满足。
纯文本快捷调用：`使用 $cn-content-compliance，按平衡型审核以下口播，四平台，给JSON和简短报告：[正文]`。
机器调用：主Agent加载SKILL.md，把归一化输入对象作为待审数据，要求仅JSON；参见examples/。

## 输出与补丁
每个patch指向unit_id与field，给before、after和finding_ids。补丁是该字段的完整替换；应用前同时核input_revision与精确before，不符则REVIEW并重新调用。仅使用replace，不删单元、不增单元、不移动顺序。不允许直接把finding的短quote当整字段替换。
modified_content是完整units列表，含未修改单元与metadata；不使用“其余不变”占位。候选的review中分别给平台状态与剩余finding编号，避免让原文风险影响修改版状态。
platform_results只覆盖请求的平台；finding的platforms必须为其子集。无差异依据可返回相同结论并注明原因，无须编造差异。

## 循环控制
round_index从0开始，max_rounds默认2且不超过3。主Agent负责计数；到达上限仍REVISE则改REVIEW，列remaining依赖。相同输入版本、平台、上下文与证据版本可复用，不盲目重复；证据更新或任何内容变化必须失效。下游重新润色、加广告链接也算版本变化。

## 放行范围
PASS + candidate_generation仅放行当前文案/提示词进入制作；publication_ready只有在最终实际素材已检查且mandatory条件全部满足后PASS。发布界面AI声明、版权授权、广告资质等conditions用required/fulfilled记录，未完成的强制项在发布阶段REVIEW。生成阶段可在条件尚待后期履行时条件放行，但必须向下游传递，不得声称已经满足。
review_only不给自动修改：返回原文完整内容作为候选或null，必要修改未解决则REVISE。模式为review_and_rewrite时生成A；include_conservative=true时额外B，若两者完全相同允许只给A并说明。
发布、修改上游文件与重跑生成器的权限属于主Agent，本Skill的PASS不是用户授权。
