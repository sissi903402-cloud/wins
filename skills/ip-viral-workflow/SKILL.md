---
name: ip-viral-workflow
description: Use when the user explicitly says “调用IP爆”, “使用IP爆 Skill”, or invokes `$ip-viral-workflow` for one personal-IP reference copy, topic, or local video. Do not invoke implicitly for ordinary copywriting requests.
---

# IP爆

## Overview

为“离职后探索更多可能的20+女生”个人IP生产选题、风格、Hook、完整口播和三平台包装内容。核心原则是：先完成真实的人工选择，再生成对应下游；不把参考案例、图书案例、网络案例或AI举例伪装成用户亲历。

开始时先读取 [九项真人口播规则](references/ip-upgrade.md)，再读取 `config/settings.yaml`、[输入路由](references/input-routing.md)、[IP档案](references/ip-profile.md)、[Hook与口播](references/hooks-and-script.md)、[终稿对照](references/copy-comparison.md) 和 [输出契约](references/output-contract.md)。

## 显式调用边界

只有明确调用“IP爆”时启动。用户仅粘贴文案、上传视频、提出选题或要求普通口播时不自动触发。

用户要求“赶时间”“直接写”“别提问”不能跳过项目位置、选题、IP素材卡入档、风格、Hook或一次逻辑延续检查。可以压缩解释，但不能越过状态。

## 必需依赖

按 `config/settings.yaml` 解析依赖。`book-knowledge` 必须优先使用 `sibling_path_from_skill_root` 指向的只读库，再尝试安装名称和备用路径；其他依赖先按安装名称，再检查从主 Skill 根目录解析的兄弟路径或当前机器绝对备用路径：

- **REQUIRED SUB-SKILL：`book-knowledge`**。只读检索最新图书知识库，不导入、不修改、不写回。
- **REQUIRED SUB-SKILL：`wealth-viral-strategy`**。只读检索选题、Hook、结构和传播机制，不审批入库。
- **REQUIRED CONTROLLED SKILL：`natural-text-polisher`**。通过 `breakout-skill-store` 调用；完整口播初稿生成后先做自然文风润色，再进入逻辑延续检查。
- **REQUIRED SUB-SKILL：`dontbesilent`**。每个完整口播版本只在指定关口调用一次。
- **REQUIRED SUB-SKILL：`video-packaging`**。接收干净终稿、自动判定的创作角色、当前有效选题、核心关键词和主题关键词。

依赖名称和备用路径都不可用时暂停，一次性说明检查结果和需要用户提供的位置；不得自行假装已经调用。`natural-text-polisher` 未登记、远程内容不可用、校验失败或实际调用失败时同样暂停，不得跳过它直接调用 `dontbesilent`。

## 状态机

| 状态 | 用户可见输出 | 下一步 |
| --- | --- | --- |
| `PROJECT_DIR_PENDING` | 询问本次项目保存位置 | 明确路径后进入 `PROFILE_SETUP` |
| `PROFILE_SETUP` | 首次确认IP档案位置和基础档案；后续只读取 | 完成后进入 `AWAIT_SOURCE` |
| `AWAIT_SOURCE` | 请求一篇爆款文案、一个选题或一条本地视频 | 路由到对应输入流程 |
| `TRANSCRIPT_CONFIRM` | 展示轻量转写稿 | 用户确认后进入 `SOURCE_TOPIC_CONFIRM` |
| `SOURCE_TOPIC_CONFIRM` | 只展示核心关键词和一句话主题 | 用户确认或修正；确认后进入 `TOPIC_RESEARCH` |
| `TOPIC_RESEARCH` | 爆款输入3个选题；单选题输入4个选题 | 进入 `TOPIC_SELECT` |
| `TOPIC_SELECT` | 精简选题卡和推荐 | 用户单选后进入 `MATERIAL_MATCH` |
| `MATERIAL_MATCH` | 检索IP档案；仅在必要时逐个询问具体问题 | 新素材需进入 `PROFILE_CARD_CONFIRM`；否则进入 `STYLE_SELECT` |
| `PROFILE_CARD_CONFIRM` | 展示待入档IP素材卡 | 用户确认后写入；修改或拒绝则按决定处理 |
| `STYLE_SELECT` | 3种风格卡和推荐 | 用户单选后进入 `HOOK_RESEARCH` |
| `HOOK_RESEARCH` | 10个精简Hook卡和前三推荐 | 进入 `HOOK_SELECT` |
| `HOOK_SELECT` | 等待单选 | 明确选择后进入 `DRAFT` |
| `DRAFT` | 内部形成口播工作稿 | 自动进入 `NATURAL_POLISH` |
| `NATURAL_POLISH` | `natural-text-polisher` 的自然化完整初稿 | 成功后自动进入 `CONTINUITY_REVIEW`；失败则暂停 |
| `CONTINUITY_REVIEW` | 完整润色稿、对标摘要、逐段诊断与真人试读建议 | 要求修改则回到 DRAFT；明确确认当前干净全文才进入 FINALIZE |
| `FINALIZE` | 锁定已确认的无标记正文，待对照通过或纯选题跳过后写入 | 自动进入 `COPY_COMPARE` |
| `COPY_COMPARE` | 核验当前终稿的对照结果，保留完整报告并展示摘要；纯选题入口明确跳过 | 成功或跳过后自动进入 `PACKAGE` |
| `PACKAGE` | 调用 `video-packaging`，展示小红书与抖音各3套完整候选及各1套推荐，并展示视频号包装 | 自动进入 `EXPORT` |
| `EXPORT` | 纯选题入口写入两个最终文件；爆款文案／视频入口写入三个 | `FINAL` |
| `FINAL` | 返回本次所有最终文件的可用位置 | 任务结束 |

## 项目位置关口

每个新任务第一步都问：“这次的项目保存位置在哪里？”用户在当前任务已经明确提供时记录后继续，不重复询问。

不得默认当前工作区、沿用旧任务目录或从选题推断路径。在获得路径前不得写项目文件、转写输出或最终文件。确认路径存在且可写；解析最终文件的绝对路径并确认父目录仍是该项目目录。

## 不变量

- 每次只处理一个主输入；多篇参考文案要求用户本次选择一篇。
- 爆款文案或已确认的视频转写稿未完成原文关键词与主题确认，不得生成3个选题候选。
- 爆款入口的每个选题名称必须原词包含已确认的核心关键词和至少1个主题关键词；只在解释中出现不算通过。
- 爆款入口的关键词、人群、痛点、角度、观点和展开路径都必须能在原文中找到依据；选题确认前不得加入IP适配、新人群或新主题。
- 未选题，不询问经历、不推荐风格、不生成Hook。
- 未选风格，不生成Hook。
- 未选Hook，不生成完整口播。
- 完整初稿未成功通过 `natural-text-polisher`，不得调用 `dontbesilent`。
- 自然润色只调整表达，不得改变已选Hook、选题、事实、案例、数据、观点、清单数量与顺序、结论或CTA；越界输出无效，不得传给下游。
- 每个有效版本调用一次 `dontbesilent`，先诊断再按用户决定修改。正文变化后必须重新检查。
- 爆款文案和视频入口的当前终稿未成功完成 `COPY_COMPARE`，不得进入发布包装或最终导出。
- 关键事实无法核实时暂停询问，不得静默删除、替换或写成确定事实。
- 只有用户确认的IP素材卡可以入档和跨任务复用。
- 纯选题入口最终只保存 `最终口播.txt` 与 `平台发布内容.txt`；爆款文案和视频入口额外保存 `爆款对照报告.md`。

## 失效规则

- 原文关键词、目标人群、痛点、角度或原爆款主题发生修正：旧选题候选及其全部下游失效，退回 `SOURCE_TOPIC_CONFIRM`；按修正重新检查并确认提取卡后，才能重新生成3个选题。
- 更换选题：素材匹配、风格、Hook、口播、检查报告、对照报告、包装全部失效。
- 更换风格：Hook、口播初稿、自然润色稿、检查报告、对照报告、包装失效。
- 更换Hook：口播初稿、自然润色稿、检查报告、对照报告、包装失效。
- 口播初稿变化：旧自然润色稿、检查报告、对照报告和包装失效，回到 `NATURAL_POLISH`。
- 自然润色成功后：润色稿成为唯一有效待检版本；旧初稿不得传给 `dontbesilent`、发布包装或最终文件。
- 在 `CONTINUITY_REVIEW` 后，包括采用已确认建议在内的任何正文改写，都要把新稿送回 NATURAL_POLISH → CONTINUITY_REVIEW。旧对比和包装失效。
- 用户在 `FINALIZE` 后改变正文时重新润色、诊断、对标及确认；同版只复用，不反复检查。
- 终稿变化：旧对照报告、包装和最终文件失效；爆款文案／视频入口必须对新终稿重新计算。
- 失效内容可留在对话历史，但不得传给下游或写入最终文件。

## 常见错误

| 错误做法 | 正确处理 |
| --- | --- |
| 用户催促就直接交稿 | 保留所有人工关口，只压缩解释 |
| 把聊天记忆当成已建档事实 | 只信当前任务或已确认IP档案 |
| 把Hook、核心概念或结论直接当成爆款主题 | 分开提取关键词、主题、角度、观点和内容形式，先让用户确认原主题 |
| 关键词只写在选题解释里 | 核心关键词和至少1个主题关键词必须原词进入选题名称 |
| 为凑3个候选发明新角度 | 只使用原文可追溯角度；原文不足3个时暂停说明，不凭空补齐 |
| 选题阶段提前讨论IP适配 | 先完成原文提取和选题选择，IP适配留到 `MATERIAL_MATCH` |
| 选题改变却沿用旧Hook | 按失效规则重做下游 |
| 用第三方案例写“我赚了……” | 改用观点、观察或举例表达 |
| 初稿后直接做逻辑检查 | 先通过 `breakout-skill-store` 调用 `natural-text-polisher`，成功后只检查润色稿 |
| 润色时顺便改观点或清单 | 判定为越界输出并暂停，不把该版本传给下游 |
| 为卡60秒删掉论证 | 内容完整优先，时长只做估算 |
| `dontbesilent` 自动改稿或反复调用 | 同版只检一次，改稿后按新版本复核 |
| 终稿后直接做平台包装 | 爆款文案／视频入口先用当前终稿完成 `COPY_COMPARE`；纯选题入口明确跳过 |

## 不负责的内容

不生成分镜、图片提示词、视频提示词、封面图片成品或合规报告，也不调用 `cn-content-compliance`。
