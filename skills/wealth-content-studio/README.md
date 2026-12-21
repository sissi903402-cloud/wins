# 安装和使用

将 `wealth-content-studio` 文件夹解压到 Codex 可扫描的 Skill 目录（通常为 `~/.agents/skills/`；具体以你当前 Codex 的配置为准），或 Claude Code 的 `~/.claude/skills/`。也可让 Codex 阅读本目录 `SKILL.md` 并安装。重启或刷新 Agent 后测试触发。

先运行：
```bash
python scripts/studio.py discover --workspace "你的工作区"
```
这一步只发现候选 Skill，不代表两个知识库已成功连接。Agent 还须阅读两个库的 SKILL.md 并按原生接口检索。

在财富认知项目中，上传、拖入或粘贴用途明确的爆款参考文案会自动触发，无需重复输入 Skill 名称。普通附件或用途不明的内容会先询问。

手动建立单篇或多篇任务：
```bash
python scripts/studio.py new --workspace "你的工作区" --input "参考文案.txt"
python scripts/studio.py new --workspace "你的工作区" --input "参考一.txt" --input "参考二.md"
python scripts/studio.py status --workspace "你的工作区" --task wealth-xxxxxxxx
```

用户明确选择候选编号后，Skill 会恢复同一任务并继续写作与审核，无需重复完整创作要求。`list`、`latest`、`confirm`、`replan`、`save` 命令用于历史任务、续写确认、改选题与版本保留。

测试：`python -m unittest discover -s tests -v`（在本文件夹下运行）。

限制：不同版本的现有 Skill 没有统一可调用接口。本包提供自动发现、任务管理、统一结果协议和 Agent 操作规范；并不声称能够在未知接口下自动完成所有外部检索。需要 Agent 按发现结果阅读和执行各库的检索流程。
