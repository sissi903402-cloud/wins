# 本地使用与迁移

## 放置
将完整Skill目录中的SKILL.md、agents、references、scripts、knowledge一起放在`F:\故事号爆款策划skill`下。不得只复制SKILL.md。这里是可被Agent读取的工作目录，不代表已自动注册到电脑上的Codex或Claude Code。

可以先在Agent对话中明确说：
“读取 F:\故事号爆款策划skill\SKILL.md，按该Skill先展示知识库可用技巧方向。”

需要注册为自动发现的Skill时，遵循你电脑当前工具的安装方式；保留一个权威knowledge副本，避免复制安装后两份库各自更新。无法确定安装路径时先明确工具与路径，不擅自改系统设置。

## Python
脚本需要Python 3.9或更新版本，只用标准库。Windows PowerShell可运行：
```powershell
Set-Location 'F:\故事号爆款策划skill'
py -3 scripts/kb.py check
py -3 scripts/kb.py menu
py -3 scripts/kb.py search '钩子'
py -3 scripts/kb.py search '长征' --type case_study
py -3 scripts/kb.py show C000001
py -3 scripts/kb.py pending
```
若电脑没有py启动器但有python，使用python替换`py -3`。脚本通过自身位置定位knowledge，路径包含中文或空格也可使用。`--root`可在子命令前指定另一完整Skill根目录，主要用于测试或显式选择知识副本，不把目录默认为磁盘根目录。

## 日常调用
- “调用故事号爆款策划”：先看已有技巧方向。
- “查看案例研究库／系列故事库”：只展示相应正式记录，空库也如实显示。
- “展开刚才菜单里的某个方向”：给出3套策略供整套选择。
- “独立调用并展开方向”：使用 `standalone_three`，仍给恰好3套策略。
- “上游以因子供给复刻模式调用”：仅在收到已校验简报与明确的 `factor_fed_replication` 时，先返回 `factorAbsorptionRecord`，再给恰好4套策略；A／B／C 为 `knowledge_guided`，D 为 `direct_factor_translation`。
- “这份文案先分析，给我拟入库内容”：先形成案例草案；可迁移技巧另列，不自动批准。
- “建立一个系列”：形成系列草案并单独确认，不因已有案例自动保存。
- “只批准提案P…中的第1条”：生成仅含该操作的新提案并展示，不夹带其他条目。
- “采用方案B，给我可以交给其他Skill的策略说明”：不自动入库或写故事。

## 更新与故障
当前知识结构为 schema v2，固定显示八库。旧 schema v1 仅在迁移前可用：先运行 `py -3 scripts/kb.py check`，确认后执行 `py -3 scripts/kb.py migrate`；脚本会先备份，再把旧技巧映射到前六库，并将旧待确认提案标为 `superseded`，不得直接批准。迁移后再次运行 `check` 与 `menu`。

已安装副本与项目副本只能选一个作为权威知识库。日常写入前确认本次 Skill 实际读取的目录，避免两个 `state.json` 各自增长。账号偏好保存在 `references/account-profile.md`。
升级规则前备份整个目录，保留原knowledge目录及其修订历史。文件夹不会自动跨电脑同步。发生校验错误时停止写入，保留当前状态及备份，不重新初始化覆盖。脚本的check检查结构与索引一致性，不证明技巧有效、史实正确或平台合规。
