# Story-first baseline — 2026-11-01

Three isolated read-only samples used the production Skill and did not read the new design.

## Topic scenario

- Input: event-led source about 湘江战役, no single protagonist, time pressure.
- Observed: the agent kept all five A-group candidates inside 湘江战役 and used other Long March events only in B; it did not drift the anchor.
- Remaining gap: current enforcement is prose/regex only. There is no executable validator proving source evidence, dual-anchor retention, three sourced action nodes, or story-engine diversity across all 15 records.

## Hook scenario

- Input: a group breaks out of an encirclement; the source contains many dates and organization names.
- Observed: the agent preferred action/choice and allowed a macro question or cognition-correction Hook only when the next sentence immediately returned to a concrete action.
- Remaining gap: current enforcement does not verify that structure IDs belong to the locked active `story-hook` revision, that ten internal voice records match ten cards, or that a temporary structure has current-use approval.

## Oral-copy scenario

- Input: “出发、转战、会合、失利、再出发……” plus a task/meaning summary under delivery pressure.
- Observed: the agent correctly rejected it under the current anti-chronicle rules.
- Historical failure evidence: `work/part1-copy.txt` from the prior revision contains this exact pattern and had been recorded as PASS before the newer immersive gate existed.
- Remaining gap: current validator has no draft-to-final oral-readthrough record proving that a flagged sentence was actually rewritten. A model can still self-report safe style flags without a pre/post mapping.

## Authoring decision

Do not add more generic “prefer storytelling” prose. Add narrow executable contracts for the three remaining gaps, plus the user-confirmed account-specific plain-speech rules.

## Post-change behavior retest

- Topic scenario: the 湘江战役 event fixture now passes only when all five A items retain the exact event anchor; changing one A item to another Long March event is rejected by `validate-topic-storyability.js`. Person, core-group and person+event anchor types use the same executable branch.
- Hook scenario: ten cards pass only when structure ID, name, active status and locked `story-hook` revision match. A macro/history-introduction risk flag rejects the batch; temporary structures pass only with a same-revision “no match” return plus explicit current-use approval and no enrollment authorization.
- Oral-copy scenario: the unchanged “出发、转战、会合、失利、再出发” fixture is rejected because the flagged risk was not actually rewritten. A plain final fixture passes, and the final sentence must land on a person/group/action/object/relationship/scene/visible result rather than an abstract evaluation.
- Workflow result: the records remain internal; the existing six human gates and the final `二创文案.txt` visible contract are unchanged.
