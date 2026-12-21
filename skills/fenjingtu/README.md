# 分镜图

这是一个用于 AI 视频、动画前期和视觉开发的分镜提示词生成 Skill。它可以把分镜脚本和 IP 角色参考图转换为两类输出：分镜图 Prompt 和环境图 Prompt。

## 功能

- 根据脚本拆解 Shot 编号、动作、场景、情绪和视觉重点
- 生成保持 IP 角色一致性的分镜图 Prompt
- 生成不包含角色的环境图 Prompt
- 输出分镜负面提示词和环境负面提示词
- 支持电影感构图、自然光线、统一风格和清晰空间关系

## 输入

建议输入结构如下：

```json
{
  "script": [
    {
      "shot_id": 1,
      "text": "Milo站在巨型草莓田入口，看向前方"
    },
    {
      "shot_id": 2,
      "text": "Milo开始奔跑进入草莓田"
    }
  ],
  "ip_character_images": ["角色参考图"],
  "style": {
    "type": "cinematic",
    "aspect_ratio": "16:9"
  }
}
```

## 输出

每个 Shot 输出如下字段：

```json
{
  "shot_id": 1,
  "storyboard_prompt": "...",
  "storyboard_negative_prompt": "...",
  "environment_prompt": "...",
  "environment_negative_prompt": "..."
}
```

## 使用方式

1. 准备分镜脚本或故事文本。
2. 准备 IP 角色参考图，确保角色外观清晰。
3. 按 `SKILL.md` 中的规则提取场景、动作、角色、情绪和视觉重点。
4. 为每个 Shot 生成分镜图 Prompt。
5. 为每个主要场景生成不含角色的环境图 Prompt。
6. 检查输出是否严格基于原脚本，避免扩写剧情或添加无关内容。

## 文件说明

- `SKILL.md`：正式 Skill 文件，包含触发描述和完整生成规则。
- `fenjingtu.md`：原始整理文档。
- `README.md`：当前说明文件。

## 适用场景

- AI 分镜图生成
- AI 视频前期制作
- 动画概念设计
- IP 角色视觉一致性控制
- 环境设定图与世界观空间设计

