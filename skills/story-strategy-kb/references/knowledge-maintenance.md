# 知识维护与证据协议

## 数据与证据
唯一正式数据源为 `knowledge/state.json`；固定八库索引由 `techniques`、`case_studies`、`series` 派生并在同一事务写入，不能单独手改。三类记录的准确字段、枚举值和提案操作格式见 [八库结构](knowledge-schema-v2.md)。

`sources` 为非空 `{ref,note}` 列表。案例的 `source_assets` 默认记录路径或引用、SHA256、必要摘录和分析；无法取得哈希或未保存全文时用 `null`。保存大量全文到 `knowledge/sources/` 必须单独展示范围并取得明确确认，不能把“确认案例入库”解释为同意复制全文。

证据层级：hypothesis=样本机制假设；observed=有可核对的表现关联但不证明因果；replicated=多次复测有支持，须在来源中交代样本、对照局限与平台。用户同意、选中和单次爆款不能升级为replicated。
platforms必须分别含douyin、wechat_channels，各有status与note；status为untested、supported、mixed或not_applicable。没有该平台数据则untested；一个平台supported不推出另一个平台同状态。证据与平台状态升级要有相应sources支持，脚本只做结构检查，Agent负责证据判断。

## 确认入库流程
1. 读取三类正式记录并检索相似项，明确新建或修订理由。
2. 生成 operations JSON：每项必须带 `record_type`；`add` 提供 `record`，`update` 另带 `id`、`expected_revision`。同一提案可含多类记录，但默认把案例、提炼技巧、系列分别展示并允许独立确认。
3. 先告知用户“创建提案会把 pending 暂存到知识库并增加修订号，但不会进入正式八库”；用户要求拟入库即可视为授权暂存提案，单纯要求分析或规划则只在对话展示草案。获准暂存后运行 `python scripts/kb.py propose --file proposal.json`，自动给出提案ID、摘要指纹。
4. `python scripts/kb.py preview PROPOSAL_ID`，完整向用户展示提案，拿到针对该版本的明确确认。
5. 批准时运行 `python scripts/kb.py approve PROPOSAL_ID --digest SHA256 --confirmation "用户确认原话及对应消息说明"`。不得自动生成、猜测或伪造确认。CLI参数是操作记录，不是脚本能认证的人类授权；Agent必须核对实际对话是否点名对应记录。提案暂存后若知识库修订号改变，批准会被拒绝，必须基于最新状态重新生成并展示。
6. 脚本核对指纹、目标 revision 与重复标题，生成备份，单文件原子提交三类记录、固定索引和 history；任一步失败则整批不写入。重复批准拒绝，不新增第二份。

部分批准不直接修改原提案；创建只含获批操作的新提案并重新展示。案例获批不自动批准技巧，技巧获批不自动批准案例，系列也不随任一项自动建立。若用户明确点名同一提案的全部操作，可一次整批批准。

## 修订、合并和冲突
更新保留原记录完整快照、确认依据与来源，在 history 中保存。不得丢弃旧 `sources`、技巧或案例的 `counterexamples`、案例或系列表现快照、系列 `published_assets`；新反馈和发布资产只追加。关联记录必须存在。语义合并由 Agent 判断，脚本只能防范规范化后的完全同标题重复。

合并优先将新证据追加到已有条目，并保留ID、增加revision；历史中同类重复条目可先并存并通过related_ids关联，不静默删除。相互矛盾证据进入counterexamples，平台状态用mixed并说明边界。修改定位档案也必须先展示变更并单独得到用户确认，知识脚本不自动改profile。

备份保存在knowledge/backups/，含每次写入前状态。损坏、锁冲突或revision过期时停止并保留文件，不强行重试覆盖；读取最新状态后重新生成提案并展示。禁止自动删除锁（可能另一个Agent正在写）；确认进程已结束后再处理残留锁。restore前先备份当前文件，经用户确认后恢复有效快照。

## 最小技巧提案示例（仅字段示范，非预装知识）
```json
{"operations":[{"op":"add","record_type":"technique","record":{"title":"示例技巧标题","library":"爆款开头钩子技巧库","tags":[],"mechanism":"可迁移的作用机制","applicability":["具备必要事实条件"],"method":["按信息功能组织"],"limits":["不据此编造细节"],"sources":[{"ref":"用户本次资料001","note":"记录必要样本、指标口径及支持范围"}],"evidence_level":"hypothesis","platforms":{"douyin":{"status":"untested","note":"无该平台验证数据"},"wechat_channels":{"status":"untested","note":"无该平台验证数据"}},"counterexamples":[],"related_ids":[]}}]}
```
