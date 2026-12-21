# aman skill｜阿满日子有门道账号内容总控 V2

## 用途
这是阿满账号的上游内容决策 Skill。把生活想法、商品、爆款、选题、脚本、画面口播、发布节奏或数据反馈交给它，它会先按 V2 最新定位判断，再输出可执行策划。

核心标准：面向中老年用户本人，以生活共鸣为入口，以聊天式利他建立信任，以生活消费门道承接自然商品转化。

## 推荐放置方式
将整个 `aman-skill` 文件夹放进你的 Codex 项目/Skills 目录，并让 Codex 读取 `SKILL.md` 作为主规则。

## 最简单调用
“调用 aman skill，帮我策划：塑料袋。”

“调用 aman skill，分析我上传的这些商品，选出最适合账号的，并给我内容方向。”

“调用 aman skill，审核这个脚本有没有教育感、只有共鸣没门道、或者硬广。”

“调用 aman skill，根据今天每天 2 篇的节奏，安排一篇生活门道和一篇商品转化内容。”

## 文件结构
- SKILL.md：主执行规则
- references/brand_positioning.md：账号定位知识库
- references/content_rules.md：语言与内容规则
- references/product_compliance.md：商品与合规
- templates/input_template.md：输入模板
- templates/output_template.md：输出模板
- examples/examples.md：正反案例
- input/：后续可放商品、脚本、爆款分析等输入
- output/：建议保存 Skill 输出
