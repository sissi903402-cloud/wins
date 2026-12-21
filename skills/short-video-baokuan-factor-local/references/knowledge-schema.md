# 知识库结构

知识库 schema v1 固定四库：

1. `case_study`／爆款案例研究：保存来源、表现前提、六维机制摘要和限制。
2. `factor`／可迁移爆款因子：保存归一化机制、适用条件、实施步骤、禁止照搬和验收方式。
3. `conversion_mechanism`／图书商品转化机制：保存内容需求、商品承接、使用场景、回故事和数据验证；禁止价格理由。
4. `performance_feedback`／平台与数据反馈：保存平台、指标口径、观察时间、样本和与既有因子的关系。

所有记录使用共同字段：`record_type`、`title`、`summary`、`source_refs`、`evidence_level`、`platforms`、`details`、`tags`、`related_ids`。正式记录另有 `id`、`revision`、`updated_at`。

证据层级固定为 `hypothesis`、`observed`、`replicated`。用户批准只代表同意保存，不会自动把证据升级为已验证。

