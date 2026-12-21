---
name: breakout-skill-store
description: Use when the user asks to install, list, remove, or use a controlled Skill from 破局 Skill 商城.
---

# 破局 Skill 商城

客户端协议版本：`0.4.1`

开始安装、管理或使用前，选择本机已存在的 Python 3.10+ 解释器，在本目录运行 `scripts/store_client.py instructions`，完整阅读其返回的当前操作指引，然后按需执行。Windows 可用 `py -3`，macOS/Linux 可用 `python3`；不为此自行安装解释器。
启动入口会检查官方更新，离线时使用已校验的本地代码。需要检查更新状态时运行 `scripts/store_client.py update`；不要自行删除或修改 `.runtime`。
不要输出 Token、请求头或注册表原文。更新与回执失败不应导致重试用户任务。商城发布 MCP 是独立发布入口，不在本 Skill 的更新范围。
