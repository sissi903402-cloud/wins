# 多 Skill 协作协议
输入 JSON：`{"task":"strategy_recommendation","topic":"...","domain":"wealth","platforms":["douyin"],"audience":"...","facts":[{"claim":"...","source":"..."}],"constraints":[],"output":["topic_angles","hook_strategies"]}`。

输出 JSON：`{"status":"ok","task":"strategy_recommendation","strategies":[{"angle":"...","mechanism":"...","hook_idea":"...","structure":[],"evidence_level":"hypothesis","card_ids":[],"risks":[]}],"fact_checks_needed":[],"handoff_to":"writing_skill"}`。

书籍知识库提供观点与出处；本 Skill 只决定包装与表达策略；文案 Skill 负责完整写作；钩子 Skill 负责精炼开头；合规 Skill 提示平台风险。没有其他 Skill 也可独立使用。严禁其他 Skill 未经用户批准写入 knowledge。跨 Skill 传递事实时保留原始出处，禁止以策略建议覆盖事实。
