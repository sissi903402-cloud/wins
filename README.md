# Codex 工作流与 Skills 可迁移仓库

这是从当前 Windows Codex 环境整理出的活动准本，目标是在 Windows 与 macOS 间通过 Git 同步，而不是复制整套 Codex 用户目录。

仓库包含 58 个自定义 Skill、本次选取的来财／故事号爆／财富爆／IP爆／真人剧情工作流、缺失的子 Skill、运行所需的正式知识索引，以及暂停状态的 Automation 模板。登录凭据、会话记录、系统 Skill、插件缓存、原始电子书、隔离区、构建缓存和机器临时文件不在仓库中。

## Mac 安装

仅用于个人私有仓库。Git 包含图书检索数据库和摘录。完整章节、候选卡和处理日志仅保留在本地，继续入库或重新核对原文时需单独安全迁移 book-knowledge/workspace。Mac 已有同名 Skill 会被移到旁边的备份目录，先核对项目中 .agents/skills 和 .codex/skills 的旧副本。

需 Python 3 和 Node.js。口播剪辑另需 faster-whisper、已缓存的 small 模型、imageio-ffmpeg 和可用中文字体。IP爆的 natural-text-polisher 需重新验证破局商城授权。MoneyPrinterTurbo 主程序、账号、个人档案、插件和模型需单独准备。此包尚未在 macOS 实机验收。

```bash
git clone <你的私有仓库地址> codex-workflows
cd codex-workflows
python3 scripts/verify.py
bash scripts/install-macos.sh
```

安装器默认把每个 Skill 链接到 `~/.agents/skills/`。这符合当前 Codex 的用户级 Skill 目录约定，也方便以后只用 `git pull` 更新。可用 `CODEX_SKILLS_DIR=/其他目录` 覆盖目标目录。

安装后关闭并重新打开 Codex，开启一个新会话，再运行：

```bash
python3 scripts/verify.py --installed "$HOME/.agents/skills"
```

## Windows 安装

```powershell
python scripts/verify.py
powershell -ExecutionPolicy Bypass -File scripts/install-windows.ps1
```

如当前 Codex 使用自定义目录，可显式指定：

```powershell
powershell -ExecutionPolicy Bypass -File scripts/install-windows.ps1 -Target "D:\CodexData\skills"
```

## 更新方式

源电脑修改 Skill 后，把改动同步进本仓库，运行验证并提交；Mac 执行 `git pull` 即可。Mac 安装使用符号链接，所以一般无需重复安装。

不要把以下内容提交到 Git：API Key、`auth.json`、`.env`、Codex 会话数据库、浏览器数据、原始电子书或未经确认可以同步的个人资料。Automation 模板需要在 Mac 的 Codex 中重新创建；线程 ID、创建时间和本机运行状态不具备可迁移性。

## 目录

- `skills/`：唯一 Skill 准本。
- `automations/templates/`：去除机器 ID 的 Automation 模板。
- `manifest/`：来源、依赖与迁移决策。
- `scripts/`：Mac/Windows 安装与完整性验证。

官方资料说明，仓库级 Skill 可放在 `.agents/skills/`，用户级 Skill 可放在 `~/.agents/skills/`；Skill 目录应包含带 `name` 和 `description` 的 `SKILL.md`。本仓库使用 `skills/` 作为 Git 准本，再由安装器链接到用户级目录。


## 真人剧情

[真人剧情 Skill](skills/juqingzhenren-skill/SKILL.md) 随安装脚本一起安装。原文中的 koubo 对应本仓库的 koubo-skill。huanjing-skill 未随包安装，缺少时按真人剧情说明中的环境描写规则执行。
