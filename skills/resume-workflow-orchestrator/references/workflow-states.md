# 状态、恢复与失败处理

项目状态以 `.resume-workflow/state.json` 为准，Excel 只是投影。所有写入都必须原子替换并保留最近备份。

## 状态顺序与进入条件

- `NEW`：项目刚初始化。
- `JD_RECEIVED`：收到一份或一批 JD，尚未完成归档。
- `JD_INPUT_INCOMPLETE`：截图模糊、缺页或识别结果不可靠；只记录缺口，禁止猜测。
- `JD_ARCHIVED`：单份 JD 的原图、原文、分析和分类均已保存。
- `CLASSIFICATION_PENDING`：岗位族、职业方向、层级或疑似离群项需要用户确认。
- `PROFILE_READY`：本批通用岗位画像已生成，离群项已排除。
- `PROFILE_MERGE_PENDING`：仅在用户提出更新长期画像时进入，等待明确授权。
- `RESUME_PARSED`：原简历已只读提取，并建立 JD—原简历差距映射。
- `INTERVIEWING`：一次只核实一个能力点。
- `FACT_CONFIRMATION_PENDING`：已形成结构化候选事实，等待用户确认、修正或否认。
- `TEXT_DRAFT_READY`：完整简历文字稿已按最终阅读顺序展示；状态证据保存项目内稿件路径、SHA-256 和展示时间。
- `TEXT_APPROVED`：用户在看到当前完整文字稿后明确确认；批准凭据绑定该稿件 SHA-256，文字发生任何变化即失效。
- `VISUAL_PLAN_READY`：原模板视觉分析和同风格精修方案完成。
- `LAYOUT_CHANGE_PENDING`：照片、色块、栏目、页数或其他重大变化等待批准。
- `WORD_GENERATED`：只在批准哈希仍与当前稿一致、视觉方案完成之后基于原模板副本生成 Word；状态保存输出路径与哈希。
- `VISUAL_REFINEMENT`：逐页预览发现可修复的视觉问题。
- `WORD_VERIFICATION_FAILED`：内容、提取、分页或视觉验证未通过，禁止交付。
- `VERIFIED`：必须有渲染页数、文字提取通过和逐页视觉通过三项证据。

## 恢复规则

恢复时先读 `state.json`、`manifest.json` 和 `pending-fact.json`。存在待确认事实时，先用简短结构化摘要请用户确认，不重复已经确认的问题，也不得将其用于写简历。用户确认后转正并删除临时副本；否认、跳过或放弃后立即删除。

Excel 更新失败时，JSON 正式记录保持有效，更新留在 `pending-index-updates.json`。不得声称 Excel 已同步；文件恢复可写后再执行并只确认对应更新。

同步队列采用由记录类型与内容计算的确定性更新编号。若 manifest 已写入而队列写入暂时失败，重试同一事实或 JD 时必须补建缺失的 outbox 项；重复重试不得制造重复项。确认同步后把编号移入 `acknowledged` 轻量墓碑，后续重复上传不得再次排队。

## 禁止跳转

不得从任何早期状态直接进入 `WORD_GENERATED`，也不得只靠依次写入状态名伪造批准。用户说“直接生成 Word”不等于批准尚未展示或刚修改的完整文字稿。重大版式调整还需单独批准。验证失败或缺少逐页证据不得进入 `VERIFIED`。
