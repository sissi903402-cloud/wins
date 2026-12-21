---
name: resume-workflow-orchestrator
description: Use when a user supplies job-description screenshots and an existing resume for archived JD analysis, evidence-based resume interviewing, a reviewed full-text draft, or a visually refined Word resume.
---

# Resume Workflow Orchestrator

## Overview

Coordinate a truthful, recoverable resume workflow. Keep the reusable capability global and every user's JD, resume, fact, state, and output inside the active resume project.

## Start

1. Resolve the project data root from the user's current project. If none is supplied, default to `~/Documents/resume-workflow` and confirm it before writing.
2. Read [references/schemas.md](references/schemas.md).
3. Determine the current workflow state before taking action.

Read only the reference needed for the active phase:

- State/recovery: [references/workflow-states.md](references/workflow-states.md)
- JD intake/classification: [references/jd-classification.md](references/jd-classification.md)
- Interview/confirmation: [references/interview-truth.md](references/interview-truth.md)
- Delegated resume work: [references/subskill-contracts.md](references/subskill-contracts.md)
- Word/layout: [references/visual-delivery.md](references/visual-delivery.md)

## Core invariants

- Preserve original JD screenshots and resumes; edit copies only.
- A JD requirement is not evidence that the user has that capability.
- Only user-confirmed facts may enter the formal fact library or resume.
- New JD batches default to archive and analysis only. Do not update the long-term target profile or resume without an explicit update request.
- Store only confirmed facts and resume material. Temporary state may hold the current unconfirmed ability point, then must be promoted or discarded.

## Text approval gate

Show a complete resume text draft in final reading order before Word work. `TEXT_APPROVED` requires explicit approval after the user has seen that complete draft.

A request such as “直接生成 Word” does not itself approve an unseen or changed draft. If the complete current draft has not been displayed, display it and request approval. Do not create a final or provisional Word file before this state transition.

## Routing

- JD intake or classification: archive each source, classify by actual work, isolate outliers, and stop after analysis unless an update was requested.
- Resume discovery: extract the original resume before proposing changes.
- Evidence interview: handle one ability point at a time. Prefill from the original resume and confirmed facts, then present one complete numbered packet covering background, task, action, scale, result, and number evidence. Keep known fields visible as confirm-or-correct items, and give every question concrete choices plus a fill-in option. Ask a follow-up only for conflicts, missing critical fields, or unclear number evidence.
- Resume writing: use only original-resume facts and confirmed facts; show the complete text before layout.
- Word delivery: preserve the source template's photo, primary colors, blocks, and visual identity while refining hierarchy, alignment, spacing, and page balance. Render every page and inspect it before delivery.

For Word delivery, invoke the existing Documents capability only after `TEXT_APPROVED`; edit a copy, follow `visual-delivery.md`, and move to `VERIFIED` only after content extraction and every rendered page pass.

## Stop conditions

Stop and ask for the missing item when a screenshot is unreadable, a classification changes the target direction, a fact conflicts with the original resume, a major layout change is needed, or the current full text has not been approved.
