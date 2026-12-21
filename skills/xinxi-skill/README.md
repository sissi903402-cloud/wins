# xinxi-skill

`xinxi-skill` 是一个用于从产品资料中提取广告卖点制作关键信息的 Codex Skill。它适合处理产品链接、商品详情页、产品截图、包装图、说明书、参数图、评价、App 页面或其他产品资料，并输出一份短、准、去重、可直接供广告 Hook、脚本、分镜和制作环节读取的《产品卖点制作关键信息包》。

> Codex 的实际运行入口是 `SKILL.md`。本 README 只作为给人阅读的项目说明，不参与 skill 触发或执行。

## 主要用途

- 识别产品名称、品类、形态、用途、功能和明确使用对象。
- 内部检查产品名称与品类、目标人群、核心卖点、产品证据、使用信息、交易信息、风险限制和可用素材 8 大类。
- 提取资料中已经出现的卖点、参数、价格、优惠、使用方法、素材和限制；缺失类别不输出。
- 按品类加载对应字段，避免把不相关字段塞进最终结果。
- 区分官方信息、商家声明、用户反馈、视觉观察、信息冲突和无法确认内容。
- 对目标人群、适用场景和用户需求可少量补充，但必须标注“基于资料推测”。
- 资料中明确的信息最终直接输出，不加“资料明确：”“已确认：”前缀。
- 输出结构化、可追溯、适合制作产品卖点的精炼信息包。

## 适用输入

- 产品截图、详情页截图、包装图、参数图、说明书、评价图。
- 软件、App、AI 工具或数字服务页面截图。
- 电商链接、产品落地页链接或其他产品资料链接。
- 多张属于同一产品的资料图片。

用户可以直接说：

```text
帮我提取产品信息
```

或：

```text
提取产品信息：整合我上传的全部产品资料，输出一份可直接供广告卖点制作使用的关键信息包。
```

也可以显式调用英文内部名称：

```text
使用 $xinxi-skill 整合我上传的全部产品资料，输出一份可直接供广告卖点制作使用的关键信息包。
```

说明：`SKILL.md` 里的内部 `name` 需要遵守 Codex Skill 命名规则，只能使用小写英文字母、数字和连字符，所以使用 `xinxi-skill`。中文调用依靠 `description`、`display_name` 和默认提示词触发。

## 输出内容

默认在对话中输出 Markdown 信息包。实际只保留有内容的 4-7 个短章节，缺失类别直接省略，核心章节可包括：

- 产品定位
- 目标市场/语言
- 目标用户
- 核心卖点信息
- 最大痛点
- 最大欲望/用户想要的结果
- 产品最强视觉点/使用动作
- 可用证明/数据
- 使用信息
- 目标人群与适用场景
- 价格/优惠/交易信息
- 素材信息
- 待确认风险

其中“目标市场/语言、目标用户、核心卖点、最大痛点、最大欲望/用户想要的结果、产品最强视觉点/使用动作”是优先检查字段；同时会内部检查产品名称与品类、目标人群、核心卖点、产品证据、使用信息、交易信息、风险限制和可用素材。所有字段有资料或可按规则推测时优先输出，完全没有有效内容时仍省略。没有价格就不写价格；没有评价就不写用户反馈；没有证据就不专门开证明章节。

## 信息边界

这个 skill 只整理来源材料中明确存在或可直接观察的信息，不做广告创作。

不会输出：

- 新创 Hook、脚本、口播、分镜或拍摄建议。
- 把推测的目标市场/语言、目标人群、痛点、欲望、购买动机或产品定位写成已确认事实。
- 未在资料中出现的卖点、功效、参数、价格或使用场景。
- 竞品、市场、销量或趋势分析。
- 把商家声明、用户评价或视觉观察升级成已证实事实。
- 用常识补齐价格、数据、功效、认证、活动规则、地区政策、提现条件等事实型信息。
- 在最终结果里给明确资料反复加“资料明确：”“已确认：”前缀。

如果用户同时需要广告脚本、创意变体或视频分镜，应先用本 skill 完成产品信息包，再交给对应的广告脚本或创意制作 skill。

## 目录结构

```text
xinxi-skill/
├── SKILL.md
├── README.md
├── agents/
│   └── openai.yaml
├── assets/
│   └── icon.svg
└── references/
    ├── category-routing.md
    ├── category-consumables.md
    ├── category-device-home.md
    ├── category-personal-wear.md
    ├── category-special-digital.md
    ├── common-fields.md
    ├── evidence-rules.md
    └── output-template.md
```

## 文件说明

- `SKILL.md`：skill 入口文件，包含触发描述、执行流程、硬性边界和资源读取规则。
- `agents/openai.yaml`：ChatGPT/Codex 界面展示信息，包括显示名称、简短描述、默认提示词和图标路径。
- `assets/icon.svg`：skill 图标。
- `references/category-routing.md`：根据产品品类选择需要读取的字段文件。
- `references/required-checklist.md`：产品名称与品类、目标人群、核心卖点、产品证据、使用信息、交易信息、风险限制和可用素材 8 大类必检信息。
- `references/common-fields.md`：所有品类都需要关注的通用字段。
- `references/category-consumables.md`：食品、营养补充剂、清洁用品等消耗品字段。
- `references/category-personal-wear.md`：护肤、彩妆、洗护、服装鞋包等个护与穿戴字段。
- `references/category-device-home.md`：家电、数码、家居、运动、汽车、工具等设备与家居字段。
- `references/category-special-digital.md`：母婴、宠物、软件、App、AI 工具等特殊与数字类字段。
- `references/evidence-rules.md`：来源优先级、证据状态、冲突处理和高风险声明边界。
- `references/output-template.md`：最终《产品卖点制作关键信息包》的章节模板和成文标准。

## 使用流程

1. 盘点用户提供的产品资料。
2. 识别产品名称、形态、用途和品类。
3. 按 `references/required-checklist.md` 内部检查 8 大类必检信息。
4. 根据 `references/category-routing.md` 加载匹配的品类字段。
5. 同时提取 `references/common-fields.md` 中的通用信息。
6. 按 `references/evidence-rules.md` 去重、合并、标注来源状态和处理冲突。
7. 按 `references/output-template.md` 输出精炼产品卖点信息包。

## 维护提示

- 修改触发范围或执行边界时，优先更新 `SKILL.md` 的 frontmatter `description` 和正文规则。
- 增加新品类字段时，先更新 `references/category-routing.md`，再新增或扩展对应字段文件。
- 修改最终交付格式时，更新 `references/output-template.md`。
- 保持 `SKILL.md` 精简，把详细字段、模板和证据规则放在 `references/` 中。
