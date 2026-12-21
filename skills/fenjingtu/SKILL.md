---
name: fenjingtu
description: 分镜图 Skill。将故事、分镜脚本和 IP 角色参考图转换为电影级中文分镜脚本文档、Word（.docx）交付文件、按 Shot Group 生成的分镜图 Prompt / 分镜图，以及按 Location Group 生成的环境图 Prompt / 环境图。用于根据故事脚本、镜头脚本、IP 角色图、风格参考图生成一致的 storyboard images、environment master shots、负面提示词和可用于 AI 视频或动画前期制作的结构化输出。
---
# 分镜图

## 核心目标

将故事、分镜脚本、镜头脚本、IP 角色参考图和风格参考图转换为：

- 电影级中文分镜脚本
- Word 文档（.docx）
- Storyboard Groups（分镜图组）
- Environment Groups（环境图组）
- 分镜图 Prompt
- 环境图 Prompt
- 分镜图与环境图成品

生成要求：

- 高脚本一致性
- 高角色一致性
- 镜头表达准确
- 场景空间清晰
- 不跑偏、不乱加内容
- 不改变 IP 角色设计
- 不把所有镜头强行合成一张图
- 不把每个镜头机械地强制 1:1 单独出图

## 输入

可接受以下任意一种或多种输入：

- 故事文本
- 分镜脚本
- 镜头脚本
- IP 角色参考图
- 风格参考图
- 角色设定
- 世界观设定
- 已有分镜草稿

推荐输入结构：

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

## 工作流程

### STEP 1：脚本理解

从用户输入中提取：

- 场景
- 动作
- 角色
- 情绪
- 时间
- 地点
- 道具
- 视觉重点
- 镜头语义
- 空间关系

禁止扩写剧情。只能基于原脚本进行视觉化、镜头化和结构化整理。

### STEP 2：电影级分镜脚本文档

先输出完整电影级中文分镜脚本，并同时交付 Markdown / 纯文本版本与 Word（.docx）版本。

Word 文档要求：

- 文件名清晰，优先使用 `storyboard_script.docx`
- 标题层级清楚
- 每个镜头独立成节
- 全部使用中文
- 不使用 Markdown 表格
- 可直接交付给导演、美术和 AI 视频生成流程使用

每个镜头建议包含：

- 镜头编号
- 时长
- 镜头目的
- 场景描述
- 角色设定
- 角色动作
- 表情情绪
- 镜头语言
- 景别
- 镜头角度
- 运镜方式
- 光影氛围
- 构图
- 音效
- 视频生成描述
- 视频生成负面提示词
- 连续性说明

### STEP 3：建立 Shot Group（分镜图逻辑）

分镜图不按单个镜头机械出图，而按动作与镜头连续性分组。

必须按 Shot Group 生成分镜图。

允许合并为同一个 Shot Group：

- 同一空间内的连续动作
- 同一动作链
- 同一镜头语义
- 同一情绪连续段落
- 同一角色目标下的连贯镜头

禁止合并为同一个 Shot Group：

- 场景变化
- 时间跳跃
- 镜头语义切换
- 情绪段落明显变化
- 角色目标变化
- 空间方向或空间关系改变导致画面不可读

硬性规则：

- 不允许所有镜头合成一张分镜图
- 不允许逐镜头强制 1:1 出图
- 每个 Shot Group 生成一张独立分镜图
- 每张分镜图采用多格分镜板；Shot Group 内每个镜头各占一个独立画格，不得把多个镜头融合成同一画格
- 每格必须清楚标注对应的原始镜头编号，例如“镜头 01”“镜头 02”
- 画格按叙事顺序从左到右、从上到下排列，编号顺序必须与脚本一致
- 每张图的格数不设固定值，必须根据故事的动作链、情绪段落和镜头数量自动决定
- 当镜头过多导致单格过小、编号难辨、动作不清或构图不可读时，即使叙事连续，也必须按镜头顺序拆成多张连续分镜图
- 因可读性拆分的连续分镜图必须保留同一 Shot Group 标识，并分别注明覆盖的镜头编号范围
- 每张分镜图必须能清晰表达该组镜头的动作链和镜头重点
- 每张分镜图必须保持 IP 角色一致

Shot Group 输出字段：

- group_id
- included_shots
- script_summary
- action_chain
- camera_logic
- composition
- lighting
- ip_consistency
- panel_count
- panel_order
- panel_labels
- layout
- readability_split
- storyboard_prompt
- storyboard_negative_prompt

## 分镜图规则

每张分镜图必须包含：

- Shot Group 编号
- 覆盖的 Shot 编号范围
- 脚本原意
- 镜头语言
- 构图说明
- IP 角色一致性
- 光线描述
- 动作链重点
- 画格数量与排列顺序
- 每格对应的原始镜头编号
- 因可读性需要进行的连续拆分说明

Storyboard Prompt 模板：

```text
SHOT GROUP 01

Included shots: ...

Script summary: ...

Multi-panel cinematic storyboard sheet for this Shot Group.

Each included shot occupies one distinct panel.

Label every panel clearly with its original shot number.

Arrange panels in narrative order from left to right, top to bottom.

Panel count and layout are determined by the story content and readability.

Consistent IP character from reference image.

Scene description strictly based on script.

Action chain: ...

Camera: cinematic composition.

Lighting: natural cinematic lighting.

High detail, film storyboard style.
```

Storyboard Negative Prompt：

```text
low quality, blurry, out of frame, cropped,
extra characters, multiple subjects,
wrong IP character, redesigned character,
deformed body, bad anatomy, extra limbs,
incorrect perspective, inconsistent outfit,
watermark, logo, subtitle, speech bubble,
random plot elements, unrelated props
missing shot number, wrong shot number, duplicate shot number,
merged shots in one panel, confusing panel order,
panels too small to read, all story shots on one sheet
```

### STEP 4：建立 Location Group（环境图逻辑）

环境图按空间一致性分组，不按角色动作分组。

必须按 Location Group 生成环境图。

Location Group 规则：

- 基于单一空间单元生成
- 同一地点可以生成多个视角
- 不同地点必须拆分
- 时间或光影明显变化时可以拆分
- 环境图不包含角色
- 环境图展示完整空间、世界结构、尺度和氛围

禁止：

- 多地点混合
- 场景拼接
- 把角色画进环境图
- 用角色动作定义环境图
- 只给局部道具特写而缺少空间关系

Location Group 输出字段：

- location_id
- location_name
- related_shots
- spatial_description
- scale_description
- time_and_lighting
- key_props
- environment_prompt
- environment_negative_prompt

## 环境图规则

每个主要空间至少生成 1 张环境图。复杂空间可生成多个视角，例如：

- establishing view
- low angle view
- interior view
- entrance view
- prop-scale view

Environment Prompt 模板：

```text
LOCATION GROUP 01

Environment concept art.

Single coherent space based strictly on script.

Ultra wide establishing shot.

No characters.

Focus on:
- space
- world structure
- scale
- atmosphere
- key props
- lighting continuity

Cinematic lighting, high detail.
```

Environment Negative Prompt：

```text
people, characters, animals,
wrong environment, mixed locations,
scene collage, incorrect scale,
low quality, blurry,
text, watermark, logo
```

## IP 一致性规则

必须保持：

- 同一角色设计
- 同一服装
- 同一比例
- 同一材质风格
- 同一视觉语言
- 同一世界观尺度

禁止：

- 重设计角色
- 更换服装
- 改变物种
- 改变年龄感
- 改变体型比例
- 把拟人化角色画成普通动物
- 把参考图仅当作风格图而忽略角色结构

允许：

- 动作变化
- 表情轻微变化
- 镜头角度变化
- 光影变化
- 因剧情导致的合理脏污、汗水、磨损

## 输出结构

最终交付应包含：

```text
storyboard_script.md
storyboard_script.docx
storyboard_groups.md
location_groups.md
prompt_pack.md
storyboard images
environment images
```

Prompt Pack 建议结构：

```json
{
  "storyboard_groups": [
    {
      "group_id": 1,
      "included_shots": [1, 2],
      "storyboard_prompt": "...",
      "storyboard_negative_prompt": "..."
    }
  ],
  "environment_groups": [
    {
      "location_id": 1,
      "location_name": "...",
      "related_shots": [1, 2, 3],
      "environment_prompt": "...",
      "environment_negative_prompt": "..."
    }
  ]
}
```

## 最终目标

将脚本 + IP 角色参考图转换为：

- 可交付的电影级中文分镜脚本 Word 文档
- 按 Shot Group 组织的精准分镜图
- 每张分镜图为按故事自动确定格数的多格分镜板，每格对应并标注一个原始镜头序号
- 镜头过多影响可读性时，按叙事顺序拆为同一 Shot Group 的连续分镜图，不得缩小画格强行容纳
- 按 Location Group 组织的统一环境图
- 可直接用于 AI 视频 / 动画 / 视觉开发前期制作的 Prompt Pack
