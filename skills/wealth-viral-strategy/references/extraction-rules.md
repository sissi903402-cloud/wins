# 卡片提取与入库规则
六类：topics、hooks、structures、psychology、techniques、cases。卡片以可操作机制为单位，标题清晰、规则可执行、包含反例/失效条件。跨领域来源保留 source_domain；迁移目标 target_domains 默认包含 wealth，但并不意味着适用性已验证。

必须字段见 schemas/knowledge-card.schema.json。`evidence_level` 可为 hypothesis、observed、validated；仅有自称爆款但没有指标的内容为 hypothesis；有真实指标可标 observed；validated 要有多次可比较结果或可靠外部研究，不由单条爆款决定。

来源存储：原始输入单独存 inbox，卡片只保留 source_ids、短摘录与概述。对版权材料避免全文复制到输出。所有新增卡片先保存 pending 并展示摘要，审批后写入 knowledge。

去重：先按 ID 与规范化标题进行确定性检查，再由 Agent 比较机制是否相同；同义表达不应重复入库。发现冲突时保留不同适用条件，不能强行合并。
