# Project Data Schema

## Boundaries

The skill is installed globally. All workflow data belongs under the active project root. Never write personal data into the skill directory.

## Identifiers

- JD: `JD-YYYYMMDD-NNN`
- Batch: `BATCH-YYYYMMDD-NN`
- Confirmed fact: `FACT-YYYYMMDD-NNN`
- Resume version: `RESUME-YYYYMMDD-NN`

## Project paths

```text
<root>/
├─ .resume-workflow/
│  ├─ manifest.json
│  ├─ state.json
│  ├─ pending-fact.json
│  ├─ pending-index-updates.json
│  └─ backups/
├─ JD档案/
│  ├─ JD总表.xlsx
│  └─ <batch-id>/
│     ├─ 00_批次说明.md
│     ├─ 01_原始截图/
│     ├─ 02_JD原文/
│     ├─ 03_单份分析/
│     ├─ 04_通用岗位画像.md
│     └─ 05_离群JD/
├─ 个人事实库/
│  ├─ 已确认事实.xlsx
│  └─ 已确认简历素材.md
├─ 原始简历/
├─ 文字确认稿/
├─ 定制简历/
└─ 归档/
```

## JSON roles

- `manifest.json`: durable source of truth for batches, JDs, confirmed facts, generated drafts, versions, and file locations.
- `state.json`: current workflow state and the last completed transition.
- `pending-fact.json`: at most one unconfirmed ability point; never a formal fact source.
- `pending-index-updates.json`: durable queue for Excel projection updates not yet acknowledged.

Excel files are human-facing projections. A failed Excel write must not corrupt or roll back the JSON source of truth.
