# 知识库维护
用户要求新增风格、人物资料或案例时，读取现有索引和相关条目，只改相关文件。所有扩展使用Markdown正文＋YAML索引；验证使用 `knowledge/visual_style_v2/scripts/validate_library.py`。
新增风格：使用 `knowledge/visual_style_v2/templates/style_definition_template.md`，在对应 `knowledge/visual_style_v2/styles/` 分类中新建文件，同时登记 `knowledge/visual_style_v2/catalog.yaml` 与 `knowledge/visual_style_v2/STYLE_INDEX.md`。旧 `knowledge/style_library/` 与 `references/style-index.yaml` 只保留旧10风格别名、已确认固定开头和特殊要求，不再作为主推荐库。
新增人物：在 knowledge/character_library/ 写用户已指定的身份、可靠来源、时期特征、参考关联和未知项；登记 knowledge/catalog.yaml。不凭空填真人档案。
新增案例：在 knowledge/examples/ 写输入、用户选择、最终提示词、用户反馈与是否有真实图片验证；登记目录。没有反馈不能标记成功。
修改规则：当前用户新指令覆盖旧版；同步配置、入口和受影响模板，避免相互矛盾。保留原始材料或来源标记。版本写 config/settings.yaml，必要的更改说明放知识条目资料状态。旧项目迁移先读 `knowledge/visual_style_v2/integration/旧10风格迁移映射.md`。
默认不追溯改变既有项目；用户要求迁移时才修改项目视觉版本。检查所有相对路径和YAML解析，并按运行环境要求保存Skill变更。
