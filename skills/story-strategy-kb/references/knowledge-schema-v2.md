# 八库知识结构（schema v2）

## 固定库

按以下顺序固定显示，不因空库省略：

1. 爆款选题角度库
2. 爆款开头钩子技巧库
3. 爆款叙事结构库
4. 观众心理机制库
5. 情绪与节奏控制库
6. 爆款语言表达与叙述风格库
7. 爆款案例研究库
8. 系列故事库

前六库保存技巧记录，第七库只保存案例研究，第八库只保存系列项目。题材、历史阶段、人物类型和内容形态放在 `tags`，不另建平级库。

## 公共规则

- 技巧、案例、系列分别使用 `K000001`、`C000001`、`S000001` 编号。
- 正式记录由脚本补充 `id`、`revision`、`updated_at`。
- `sources` 是非空的 `{ref,note}` 列表；来源文案只能支持创作机制观察，不能充当历史事实证据。
- `related_ids` 可跨三类记录关联，但引用必须存在。
- 技巧和案例的 `platforms` 分别记录 `douyin`、`wechat_channels`，状态只能是 `untested`、`supported`、`mixed`、`not_applicable`；系列不用该字段，以 `target_platforms` 记录一个或两个目标平台。
- 证据等级只能是 `hypothesis`、`observed`、`replicated`。
- 更新不得删除旧来源、旧反例、旧表现快照或旧反馈。

## 技巧记录

必填字段：

- `title`
- `library`：只能是前六库之一
- `tags`：字符串列表
- `mechanism`
- `applicability`
- `method`
- `limits`
- `sources`
- `evidence_level`
- `platforms`
- `counterexamples`
- `related_ids`

## 案例研究记录

必填字段：

- `title`
- `library`：固定为“爆款案例研究库”
- `tags`
- `source_assets`：非空列表；每项含 `ref`、`note`、`sha256`、`excerpt`、`stored_copy_ref`。无法取得文件哈希或未保存全文时对应值为 `null`。
- `topic_angle`
- `opening_analysis`
- `information_flow`：非空字符串列表
- `mechanisms`：非空列表；每项含 `name`、`observation`、`transfer_conditions`、`evidence_level`、`linked_technique_ids`、`risks`
- `expression_analysis`
- `transferable`：非空字符串列表
- `noncopyable`：非空字符串列表
- `factual_risks`
- `performance_snapshots`：追加列表；每项含 `platform`、`captured_at`、`metrics`、`scope`、`source_ref`、`note`，其中 `metrics` 必须是非空对象
- `sources`
- `evidence_level`：案例整体证据边界，只能是 `hypothesis`、`observed`、`replicated`；不替代各机制自己的证据等级
- `platforms`
- `limits`：非空字符串列表
- `counterexamples`：反例或失效观察，更新时只追加
- `related_ids`

案例整体表现与单项机制证据分开。没有表现数据时 `performance_snapshots` 可以为空；单条高表现不能自动把所有机制升级为已验证。

## 系列故事记录

必填字段：

- `title`
- `library`：固定为“系列故事库”
- `tags`
- `theme`
- `target_platforms`：非空列表，只能使用 `douyin`、`wechat_channels`
- `audience`
- `positioning`
- `selection_rules`：非空字符串列表
- `tone`
- `structure`：非空字符串列表
- `status`：`策划中`、`连载中`、`已完结`、`暂停`
- `characters`：每项含 `name`、`role`、`note`、`source_ref`
- `timeline`
- `fact_boundaries`：非空字符串列表，记录已核事实、未核设想和禁止混写的边界
- `foreshadowing`：伏笔列表
- `callbacks`：回收点列表
- `next_episode_hooks`：下一集承接钩子列表
- `continuity_constraints`
- `episodes`：非空列表；每项含唯一 `episode_id`、`status`、`title_direction`、`subject`、`continuity_in`、`continuity_out`、非空 `sources`；分集状态为 `选题`、`查证中`、`文案中`、`待发布`、`已发布`
- `published_assets`：追加列表；每项含已存在的 `episode_id`、链接或文件引用 `ref`、说明 `note`
- `performance_snapshots`：追加列表；每项含 `episode_id`（系列级数据可为 `null`）、`platform`、`captured_at`、非空对象 `metrics`、`scope`、`source_ref`、`note`
- `linked_technique_ids`
- `linked_case_ids`
- `sources`
- `related_ids`

系列项目只保存策划、连续性和反馈。人物、事件、时间线和分集内容仍需由下游独立核查。

## 提案操作

新增：

```json
{"op":"add","record_type":"technique","record":{}}
```

更新：

```json
{"op":"update","record_type":"technique","id":"K000001","expected_revision":1,"record":{}}
```

`record_type` 只能是 `technique`、`case_study`、`series`。同一提案可包含多种记录；任一操作失败，整批不写入。
