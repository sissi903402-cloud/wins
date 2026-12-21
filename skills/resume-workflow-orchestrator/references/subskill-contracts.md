# 子 Skill 调用契约

总控规则优先于子 Skill 的默认建议。每次调用只提供完成当前阶段所需的资料，并要求返回来源事实编号、建议内容和未解决风险。

## job-description-analyzer
- **Input:** 指定 JD 原文/截图与获准比较的同批 JD。
- **Output:** 职责、要求、关键词、层级、分类依据与不确定项。
- **Forbidden:** 把岗位要求当作候选人能力，或把离群 JD 混入主画像。
- **Source IDs:** 每个结论标注 `JD-*`。

## resume-version-manager
- **Input:** 原简历只读副本、已确认文字稿和目标版本名。
- **Output:** 原件、母版、目标版之间的版本记录。
- **Forbidden:** 覆盖原件，或把未确认草稿标成正式版本。
- **Source IDs:** 标注简历版本与 `FACT-*`。

## resume-tailor
- **Input:** 原简历事实、正式事实库与获准的目标画像。
- **Output:** 重点、顺序和措辞调整建议。
- **Forbidden:** 补写缺失经历或使用待确认事实。
- **Source IDs:** 每条建议标注 `FACT-*`/原简历位置/`JD-*`。

## resume-bullet-writer
- **Input:** 已确认的背景、行动、结果和数字依据。
- **Output:** 可追溯的成就式描述及保守备选措辞。
- **Forbidden:** 发明动作、结果、工具、职责或数字。
- **Source IDs:** 每条描述标注 `FACT-*`。

## resume-quantifier
- **Input:** 用户回答和已确认事实中的频次、规模、周期与结果。
- **Output:** 计算方式、确定性标签和待确认候选数字。
- **Forbidden:** 将估算直接写入正式事实库或简历。
- **Source IDs:** 标注 `FACT-*` 或临时能力点 ID。

## resume-section-builder
- **Input:** 获批文字内容、目标岗位重点与原简历栏目。
- **Output:** 完整栏目顺序和内容覆盖建议。
- **Forbidden:** 擅自删除已批准事实或新增无来源栏目内容。
- **Source IDs:** 每个素材标注来源版本/`FACT-*`。

## resume-ats-optimizer
- **Input:** 完整文字稿、目标 JD 与拟用模板。
- **Output:** 真实关键词覆盖、文字提取、阅读顺序和风险提示。
- **Forbidden:** 自动删除照片、强制改成纯单栏或堆砌无事实支撑的关键词。
- **Source IDs:** 关键词标注 `JD-*`，经历标注 `FACT-*`。

## resume-formatter
- **Input:** `TEXT_APPROVED` 的文字稿和原模板视觉分析。
- **Output:** 层级、间距、对齐、分页与页面平衡方案。
- **Forbidden:** 改写已批准内容、覆盖原模板或擅自改变核心视觉身份。
- **Source IDs:** 标注获批文字稿版本。

## documents
- **Input:** 原模板副本、获批文字稿、视觉方案与检查表。
- **Output:** `.docx`、每页预览和验证结果。
- **Forbidden:** 在 `TEXT_APPROVED` 前生成 Word，覆盖原模板，或只检查文件结构不看页面。
- **Source IDs:** 标注文字稿版本、模板副本与使用的 `FACT-*`。
