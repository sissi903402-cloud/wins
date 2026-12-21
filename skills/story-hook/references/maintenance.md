# Story Hook 维护协议

## 提炼原则

用户可以投喂单条 Hook、多条 Hook、完整故事开头或已经总结的结构。先区分不可复制的表层事实和可迁移的叙事机制，再与正式库对照，判断为新增、合并、修订、重复或冲突。

## 拟入库结构卡

每个候选结构先只在聊天中展示，不得持久化；不得写入知识库、目录、缓存、临时提案文件或其他持久位置。结构卡固定包含：

1. 建议名称
2. 一句话机制
3. 结构公式
4. 如何进入人物处境
5. 隐藏或延迟的信息
6. 观众持续追踪的问题
7. 适用故事条件
8. 不适用条件
9. 可替换变量
10. 正文兑现要求
11. 事实与表达风险
12. 与现有条目的关系
13. 来源摘要与证据状态

展示后等待用户判断结构是否正确。用户要求调整时修改结构卡并重新展示；不得把“对”“可以”“就这个”等缺少入库对象的模糊回复自动解释为正式保存授权。

## 两个独立授权

“允许本次使用”和“确认入库”是两个独立授权：

- 允许本次使用：只允许当前故事按该临时结构生成 Hook，不写入正式库。
- 确认入库：用户明确指向刚展示的结构并要求保存，才允许调用批准命令。

采用某条 Hook、选择首选推荐、继续写正文、认可分析或允许本次使用，都不等于确认入库。

## 正式入库

获得明确入库批准后，把刚展示且未被修改的完整结构写成 UTF-8 JSON 文件，再运行：

```powershell
python -X utf8 scripts/kb.py approve <结构文件.json>
```

命令成功后才报告入库成功，并给出正式 ID 与 revision。命令失败时报告原始错误，不得手工绕过校验直接修改 `knowledge/state.json`。批准后删除一次性结构输入文件；它不能留在 Skill 中充当第二份知识库。

## 修订、停用与检索

- 查看：`python -X utf8 scripts/kb.py list`
- 检索：`python -X utf8 scripts/kb.py search <关键词>`
- 停用：`python -X utf8 scripts/kb.py deactivate <结构ID>`
- 重建目录：`python -X utf8 scripts/kb.py render`

需要修改正式结构时，先按拟入库结构卡展示完整修订版；用户明确确认修订后，使用同一 ID 和更高 revision 通过批准命令写入。不得覆盖历史备份。

## 正式结构字段

`id`、`name`、`status`、`revision`、`mechanism`、`formula`、`entry_method`、`delayed_information`、`tracking_question`、`applicable_conditions`、`inapplicable_conditions`、`variable_slots`、`fulfillment_requirements`、`risk_notes`、`source_summary`、`evidence_status`、`created_at`、`updated_at`。
