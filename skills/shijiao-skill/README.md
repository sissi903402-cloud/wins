# 视角 Skill

## 用途
把一个粗略剧情自动扩展成 10 个明显不同的专业视觉展现方案，尤其适合 AI 视频生成、短视频剧情、带货广告、IP 动画与 Vlog。

## 在 Codex 中使用
将整个文件夹放入你的项目或 Skills 目录，让 Codex 读取 `SKILL.md`。

常用调用方式：

```text
调用视角 Skill。
剧情：女生在厨房做饭，锅里的鱼突然活了过来。
```

也可以：

```text
调用 shijiao-skill。
剧情：男人准备偷偷拿桌上的钱，门外突然有人回来。
平台：TikTok
视频类型：真人剧情
时长：12秒
```

## Skill 默认行为
- 每次输出 10 个方案
- 专业镜头级描述
- AI 视频创意优先
- 允许为了视觉效果调整动作、位置、道具与表现顺序
- 不改变剧情核心
- 自动避免“俯拍/仰拍/特写”式伪创新

## 推荐目录
```text
shijiao-skill/
├── SKILL.md
├── README.md
├── perspective_library.md
├── quality_checklist.md
└── examples.md
```
