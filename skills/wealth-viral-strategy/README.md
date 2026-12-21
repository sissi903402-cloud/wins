# 财富认知爆款研究与策划 Skill V1.2（完整预置版）

## 能做什么
跨领域爆款学习（财富认知优先）；七层研究、候选卡审批、结构化知识存储、关键词检索、差异化选题策划、与其他 Skill 协作。**不自动爬取爆款、不自动分析播放数据、不自动生成完整文案。**

## 安装
1. 解压 zip，保留 `wealth-viral-strategy` 完整文件夹。
2. 在 Codex 中可放入用户级 `~/.agents/skills/wealth-viral-strategy/`（Windows 通常对应 `%USERPROFILE%\.agents\skills\wealth-viral-strategy\`）；也可按你的 Codex 版本使用项目级 Skills 目录。
3. Claude Code 通常使用 `~/.claude/skills/wealth-viral-strategy/`，或项目内 `.claude/skills/wealth-viral-strategy/`。
4. 确认 `SKILL.md` 在上述文件夹根目录；重开会话并让 Agent 检查 Skill 识别和执行测试。
5. 如果不确定目录，可在 Codex/Claude Code 中说：“请把这个文件夹作为用户级 Skill 安装，保留 knowledge、workspace、history 中已有数据，运行测试并告诉我安装结果。”

## 快速使用
- “用 wealth-viral-strategy 研究这篇爆款，展示拟入库卡片，先不要保存。”
- “把我批准的 workspace/pending/xxx.json 入库。”
- “调用 wealth-viral-strategy，针对普通人存钱难给我 5 个不同选题方向，标明知识库依据。”
- “检索知识库中适合反常识开头的技巧。”

## CLI
在本目录运行：
```bash
python -m unittest discover -s tests -v
python scripts/ingest.py --file example.txt --kind copy --domain wealth --platform douyin
python scripts/validate.py workspace/pending/TECH-0001.json
python scripts/deduplicate.py workspace/pending/TECH-0001.json
python scripts/approve.py workspace/pending/TECH-0001.json
python scripts/retrieve.py --query '收入 储蓄 反差' --limit 5
python scripts/rebuild_index.py
```
注意：`ingest.py` 只存储输入，不自动生成研究卡片。候选卡片由 Agent 按 schema 编写。`approve.py` 必须在用户明确批准后调用。

## 数据安全
所有数据默认在本地，不自动同步。更新程序前备份 `knowledge/`、`workspace/`、`history/`。索引可重建。脚本仅使用 Python 标准库（建议 Python 3.10+）。



## V1.2 已预置的基础知识库
本版已经将 **82 张基础方法论卡片** 直接放入 `knowledge/` 六类目录，并重建检索索引；安装后即可检索和策划，无须再批准这批预置卡片。各类数量：cases=10, hooks=15, psychology=12, structures=12, techniques=13, topics=20。

**证据边界：** 所有预置卡片 `evidence_level=hypothesis`，属于编辑性策划建议，**并非逐条核验过播放数据的真实爆款案例**；`cases` 是示范策划案例，而不是已核验的真实视频。新增用户素材仍执行“先展示候选、用户批准后入库”。

安装前无需安装 V1.0/V1.1；这是独立完整包。不要把压缩包直接当 Skill 文件，需解压并将文件夹安装到 Skills 目录。

首次验收：
```bash
python -m unittest discover -s tests -v
python scripts/rebuild_index.py
python scripts/retrieve.py --query '工资 存钱' --limit 5
```
