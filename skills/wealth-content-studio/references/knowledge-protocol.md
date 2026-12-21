# 双库检索与证据协议

## 发现与适配
- 优先搜索工作区 `.agents/skills`, `.codex/skills`, `.claude/skills`, `skills`，以及用户主目录下 `.agents/skills`, `.codex/skills`, `.claude/skills` 和环境变量 `CODEX_HOME` 指向的 `skills`。也可通过 `--extra-root` 加入位置。
- 检查每个候选 `SKILL.md` 的 name、description、文件结构；命中不代表接口可调用。
- 发现脚本只产生候选清单，不执行任何第三方代码。Agent 需阅读候选 Skill 的操作文档，优先使用其原生检索命令或语义流程。
- 若有多个候选、未知参数、写入副作用或权限不明，询问用户；只读检索优先。

## 统一检索请求（建议）
```json
{"task_id":"wealth-001","topic":"努力与收入","core_claim":"努力不必然带来收入增长","audience":"普通职场人","book_search":{"intent":["理论","案例","反常识","关联观点"],"top_k":12},"viral_search":{"intent":["钩子","结构","叙述","传播机制"],"top_k":10}}
```

## 统一结果（推荐 schema）
```json
{"task_id":"wealth-001","status":"ok","results":[{"source_type":"book","source_id":"book-card-001","source_locator":"书名/章节/页码或文件路径","claim":"可复述的观点","evidence_status":"verified","relevance_reason":"与收入机制相关","quote":"可选简短原文","notes":"适用边界"}]}
```
`source_type` 为 `book` 或 `viral`；`evidence_status` 为 `verified` / `unverified` / `inferred`。爆款库可附 `metrics`，未提供数据不得填入假数据。`status` 可为 `ok` / `partial` / `unavailable`。

## 质量约束
- 书籍观点需要明确定位，缺少原文定位标记为 unverified。
- 引用原文尽量短，口播优先转述；不可复制大段受版权保护文本。
- 对矛盾观点先分析适用条件，不强行拼接。
- 结果去重时保留来源映射，不丢失出处。
- 没有真实检索结果时不可以把示例书籍、模型常识冒充已入库内容。
