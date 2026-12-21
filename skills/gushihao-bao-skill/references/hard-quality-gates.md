# 质量门兼容入口

旧版把第一部分正文、分镜和画面质量门写在同一个大文件中，导致每个阶段加载大量无关规则。当前版本已经拆分：

- 第一部分正文：[沉浸式故事创作引擎](part1-creative-engine.md)，运行 `node scripts/validate-part1-compact-creative-quality.js`；
- 第二、三部分：[故事画面质量门](visual-quality-gates.md)，运行对应分镜与图片提示词校验器。

旧 `validate-part1-story-quality.js` 和 `validate-creative-story-direction.js` 仅用于历史项目复查，不得作为新项目当前放行依据。
