# 爆款视频拆解与创意迁移脚本生成器

这是一个可长期复用的 Codex Skill，用于把一个或多个爆款参考视频背后的创作机制，迁移到新的产品、主体、人物或主题上，生成可直接用于拍摄、AI 视频生成或后期剪辑的完整视频脚本。

它不是洗稿工具，也不是一比一复刻工具。它的重点是先拆解参考视频中可能有效的 Hook、结构、文案逻辑、视觉机制、镜头节奏和转化方式，再重新适配新产品与目标平台。

## 安装方式

把整个 `baokuan-skill` 文件夹复制到 Codex 的 skills 目录：

```text
C:\Users\Administrator\.codex\skills\baokuan-skill
```

重启 Codex 或刷新 Skill 列表后即可调用。

## 文件结构

```text
baokuan-skill/
├── SKILL.md
├── README.md
├── agents/
│   └── openai.yaml
├── references/
│   ├── analysis-framework.md
│   ├── creative-transfer-methods.md
│   ├── platform-adaptation.md
│   ├── script-output-standard.md
│   └── quality-checklist.md
├── templates/
│   ├── input-template.md
│   ├── video-analysis-template.md
│   ├── transfer-plan-template.md
│   └── final-script-template.md
└── examples/
    └── example.md
```

## 调用方式

在 Codex 中直接说：

```text
使用 $baokuan-skill，分析我上传的 3 个参考视频，把它们的爆款机制迁移到我的新品空气炸锅上。目标受众是 25-35 岁独居上班族，发布平台是小红书，目标时长 35 秒，制作方式是真人 UGC 拍摄。
```

也可以使用更短的说法：

```text
参考这些视频，帮我生成一个适合 TikTok 的新产品广告脚本。不要照搬原视频，只迁移 Hook、视觉节奏和产品展示方式。
```

## 建议输入

最少提供：

1. 参考视频。
2. 新产品、新主体或新主题信息。
3. 目标受众。
4. 发布平台。

效果更好的输入包括：产品卖点、用户痛点、使用场景、素材情况、目标时长、制作方式、品牌调性、转化目标、合规限制、希望借鉴或避免的部分。

可复制的输入模板见 `templates/input-template.md`。

## 输出内容

Skill 会按顺序输出：任务理解、参考视频拆解、可迁移元素清单、迁移组合方案、新视频创意概述、完整时间轴脚本、机制迁移说明、质量检查和备选创意。

最终脚本使用时间轴表格，包含画面、景别、动作、口播、字幕、音效、产品展示和制作备注，便于直接交给拍摄、AI 生成或剪辑执行。
