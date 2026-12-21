# Deep chapter extraction protocol

## Pass 1: structural understanding
Read the entire chapter in consecutive windows with overlap. Record chapter objective, major claims, logical sequence, explicit counterarguments, anecdotes, caveats, definitions, and any citations in the book. Avoid assuming a section is absent if it was not read.

## Pass 2: atomize
Make one card per independently useful proposition. Types: `claim`, `case`, `counterintuitive`, `method`, `problem`. Each card: book_id, chapter_id, quote, quote_start, quote_end, claim, reasoning, limitations, audience_problem, creative_angles, tags, confidence, evidence_kind, verification_status=`pending`.
- `case`: actor, event, outcome, dates only if actually present; distinguish anecdote from generalizable evidence.
- `counterintuitive`: `common_assumption`, `surprising_claim`, `why_counterintuitive`; do not invent an assumption as a factual claim about the public.
- `method`: steps and scope, avoid claims of guaranteed results.
- `problem`: separate observed pain point from hypothetical application.
- `creative_angles`: ideas only; never stored as evidence.

## Pass 3: chapter synthesis
Write a concise chapter synthesis with thesis, argument chain, conflicts, unresolved questions, and card IDs. Check all chapter sections, not just the introduction and conclusion.

## Pass 4: book synthesis
Build chapter-to-chapter relations and book-level thesis. Flag conflicting definitions, recurring examples and duplicate cards. Distinguish book's own claims from externally validated truth.

## Pass 5: cross-book comparison
Search by themes and semantic equivalents; compare supported cards. Record `supports`, `contrasts`, `qualifies`, `extends`, `duplicates`, `applies_to`, with a short reasoning note and confidence. Never collapse different contexts into one universal rule.

## Source and copyright
Quotes in cards are short locating anchors only, not reusable passages for publication. Check usage rights and keep full originals local. Never output long excerpts to downstream creative agents.
