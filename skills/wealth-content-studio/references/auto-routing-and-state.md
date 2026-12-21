# 自动路由与任务状态

## 判定表

| 输入 | 财富创作语境 | 内容用途 | 动作 |
|---|---:|---|---|
| 爆款参考文案、对标稿、多篇参考稿 | 是 | 明确 | 自动创建任务并执行原主题确认轮 |
| “分析这篇 / 参考这个 / 看看这个爆款”并附有文案 | 是 | 明确 | 自动创建任务并执行原主题确认轮 |
| 普通附件或看不出是否用于创作 | 是 | 不明确 | 只询问用途 |
| 任意附件 | 否 | 无财富创作信号 | 不触发本 Skill |
| “选第 N 个 / 用第 N 个方向” | 当前有 planned 任务 | 明确 | 确认选题并生成、审核10个 Hook |
| “选第 N 个 Hook” | 当前有 hook_planned 任务 | 明确 | 确认 Hook 并自动续写完整口播 |
| “就这个” | 只有一个清晰指代 | 明确 | 确认当前选题或 Hook 并进入对应下一阶段 |
| “就这个” | 多个可能指代 | 歧义 | 询问编号 |

新任务状态固定为 `input_received → analyzed → theme_planned → theme_approved → retrieved → planned → approved → hook_planned → hook_approved → drafted → reviewed → delivered`。`theme_planned` 只允许展示原爆款关键词与主题确认卡；只有三项明确确认并写入冻结字段后，才进入 `theme_approved` 和双库检索。

可选确定性检查：

```powershell
python scripts/studio.py route --wealth-context --content-kind viral_copy --text "看看这个爆款" --attachment "参考文案.txt"
```

## 新任务

单文件或多文件：

```powershell
python scripts/studio.py new --workspace "WORKSPACE" --input "a.txt" --input "b.md"
```

粘贴文案使用 `--stdin`，将原文通过进程标准输入传递，不把用户原文拼进命令字符串。每次新输入都生成新的 `wealth-xxxxxxxx`，旧任务不覆盖。

## 状态恢复

```powershell
python scripts/studio.py list --workspace "WORKSPACE"
python scripts/studio.py latest --workspace "WORKSPACE"
python scripts/studio.py status --workspace "WORKSPACE" --task wealth-xxxxxxxx
python scripts/studio.py confirm-theme --workspace "WORKSPACE" --task wealth-xxxxxxxx --core-keyword "结构性思维" --theme-keyword "收入瓶颈" --theme-keyword "靠技能换钱" --source-topic "能力很强却陷入收入瓶颈的人，如何用结构性思维改变靠技能换钱的方式" --confirmation "确认这三项"
python scripts/studio.py confirm --workspace "WORKSPACE" --task wealth-xxxxxxxx --topic "3" --confirmation "选第3个"
python scripts/studio.py select-hook --workspace "WORKSPACE" --task wealth-xxxxxxxx --hook "2" --confirmation "选第2个 Hook"
python scripts/studio.py replan --workspace "WORKSPACE" --task wealth-xxxxxxxx --reason "用户要求改选题"
python scripts/studio.py rehook --workspace "WORKSPACE" --task wealth-xxxxxxxx --reason "用户要求改 Hook"
```

`confirm-theme` 只接受 `theme_planned` 任务，要求 1 个规范核心关键词、2–4 个主题关键词、一句话原爆款主题和明确确认原话；确认后状态变为 `theme_approved`。`confirm` 只接受 `planned` 任务和明确选题，确认后状态变为 `approved`。保存并验证恰好10个 `hook-options.md` 后进入 `hook_planned`；`select-hook` 只接受明确的1–10编号，确认后进入 `hook_approved`，随后才进入完整口播与审核。冻结主题发生变化时退回 `theme_planned`，并使旧双库融合和全部下游失效；改选题时用 `replan` 返回 `planned`；改 Hook 时用 `rehook` 返回 `hook_planned`。原文件和历史不删除，但依赖旧选择的产物会被记录为失效。

## 修改与重新生成

将新的规范产物先保存到临时文件，再通过 `save` 写入任务；命令会同时保留 `versions/<artifact>.vN.*` 并记录历史事件：

```powershell
python scripts/studio.py save --workspace "WORKSPACE" --task wealth-xxxxxxxx --artifact draft.md --source "new-draft.md" --event regenerated
```

允许版本化的规范产物由 `ARTIFACTS` 定义。不得用版本管理命令写入两个外部知识库。
