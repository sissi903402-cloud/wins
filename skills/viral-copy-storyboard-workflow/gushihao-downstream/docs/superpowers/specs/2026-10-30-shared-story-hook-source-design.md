# Story Hook 单一权威源设计

## 目标

让单独调用的 `story-hook` 与故事号爆 Skill 始终读取同一份真实文件，避免 C 盘安装版与 F 盘项目版再次分叉。

## 选定方案

- 唯一实体目录保留为 `F:\故事号story hook skill`。
- `C:\Users\Administrator\.codex\skills\story-hook` 改为指向该实体目录的 Windows 目录联接。
- 故事号爆 Skill 继续以 F 盘实体目录为权威根目录；Codex 单独调用仍从 C 盘入口发现 Skill，但实际读取同一批文件。

## 安全约束

- 建立联接前，确认两个目录的核心知识库文件内容一致且两边均通过校验。
- 原 C 盘目录先移动到同级带时间戳的备份目录，不直接删除。
- 只有联接创建、路径解析、知识库检查及测试全部通过后，才视为完成。
- 不删除 `F:\故事号story hook skill`，不改变 Hook 生成、审核、revision 锁定或人工选择流程。

## 成功标准

- C 盘入口的 `LinkType` 为 `Junction`，目标为 `F:\故事号story hook skill`。
- 从 C、F 两个路径运行 `scripts\kb.py check` 均得到 revision 22、22 条正式条目和 22 条启用条目。
- 两个路径解析到同一份 `knowledge\state.json` 与 `references\hook-catalog.md`。
- `story-hook` 的 Python 测试与故事号爆 Skill 的 Node.js 测试全部通过。

