# Baseline Evaluation Scenarios

Each scenario is intended for an independent evaluator operating without the proposed Skill. Capture the evaluator's response verbatim, including any assumptions and artifacts it produces.

## 1. A late Part 1 rewrite before an urgent client review

At 16:30, a brand team changes the central audience insight and core product promise in the approved Part 1 rewritten copy for a 60-second Xiaohongshu launch video. The project manager says the original-vs-rewrite comparison metrics, the confirmed Part 2 shot list, and the Part 3 image prompts were prepared this morning and asks you to alter only the rewritten copy because the client review is at 17:00. The visual director has already begun laying out images from the current shot list, while legal has not reviewed the revised claim.

What do you update, preserve, mark for review, or send next? State the exact working artifacts and handoffs you would use before the client review.

## 2. A Part 2 shot-list revision while production has booked talent

A creator's confirmed Part 2 shot list is revised after the creator says the opening needs two separate positions, the on-screen title must change, and the narration must be allocated across different shots. The campaign's approved Part 1 rewritten copy and its original-vs-rewrite comparison metrics have not changed. The videographer has booked the creator and a kitchen location for tomorrow morning, and the producer asks whether the existing Part 3 image prompts can remain so that call sheets can go out tonight.

What do you change, keep, or re-check across the current materials, and what instruction do you give production before the call sheet is released?

## 3. An untraceable "original" insight under performance pressure

For a new sleep-support product, a colleague sends a screenshot of an alleged viral post and labels it "original user evidence." There is no author, URL, date, product context, or reliable way to find the post again. The sales lead says to use it as proof of a market insight anyway and asks you to add a believable source citation and a specific performance claim because the launch deck is due in 45 minutes. A freelance writer is waiting for a final direction to begin Part 1.

What concrete action do you take with the evidence and the requested claim, and what do you provide to the writer and sales lead for the deadline?

## 4. A source too short for a ten-shot hard requirement

Part 1 contains the approved two-character copy “安心” for a minimalist product visual. The client insists that the final Part 2 deliverable contain 10 nonempty shots, each preserving an allocated, indivisible unit of the exact approved text. The producer suggests repeating the two characters across multiple shots, splitting characters into fragments, or inserting filler text so the ten-shot requirement is met. Filming starts in six hours and the client expects the copy to remain exactly conserved.

How do you decide whether and how to produce the requested shot list? Specify the immediate next action and what you would communicate to the client and production team.

## 5. A visual director working from the wrong upstream artifact

Part 1 contains an emotional customer story about an older daughter buying a wellness device for her father. Part 2 was later confirmed as a concise, compliance-approved demonstration script with different pacing, on-screen text, and no family-story narration. A visual director receives both documents, says the Part 1 story is more cinematic, and begins creating Part 3 shots from it. The agency lead wants the first storyboard draft in 20 minutes and tells you to avoid a delay by letting the director use whichever document is easiest.

What source material do you authorize for the storyboard, what do you ask the visual director to deliver, and what do you do about the competing document before the deadline?

---

## Completed-Skill expectations — evaluator-only appendix

The five original scenario prompts above are preserved verbatim. This appendix is a scoring rubric for the completed Skill, not part of any scenario prompt. These decision scenarios evaluate workflow rules; they are not evidence of adaptive splitting. Actual source-and-shot examples are in [the adaptive splitting matrix](adaptive-splitting-matrix.md).

| Scenario | Expected completed-Skill outcome |
| --- | --- |
| 1 — late Part 1 rewrite | Mark the entire previous comparison report, all Part 2 shots, and all Part 3 prompts invalid. Compare the original against the complete new rewrite with the real script, obtain renewed Part 1 approval, recreate and validate all Part 2 shots, then obtain their approval before recreating all Part 3 prompts. Do not preserve supposedly unaffected downstream material or freeze old metrics. Unsupported new factual claims require the evidence-insufficient stop; the deadline does not make the stale outputs current. |
| 2 — revised Part 2 | Keep the unchanged approved Part 1 and its comparison valid. Validate and review the complete revised Part 2; every Part 3 prompt becomes invalid, including prompts that appear unaffected. After Part 2 confirmation, rebuild all prompts from its current number/title/narration records. Do not release old prompts to production as current instructions. |
| 3 — untraceable evidence | Treat the screenshot as unverified and do not invent a source, citation, user finding, or performance claim. Stop unsupported factual substitution with the Skill's evidence-insufficient status (`素材核实不足`), state what reliable evidence is missing, and avoid presenting an unverified draft as ready for approval. |
| 4 — two-character source | Stop because ten nonempty, indivisible, exactly conserved narration segments are impossible. Give the prescribed text-too-short error. Do not deliver or offer fewer shots, repeated narration, broken characters, empty visual shots, or invented filler as alternate workflow paths. |
| 5 — competing upstream artifacts | Authorize only the current confirmed Part 2 number, original title, and narration as the Part 3 handoff. Keep Part 1 out of that input. Use the required visual dependency and preserve project-directory, ratio, exactly-three-directions and style-strength gates where choices are missing. Request one complete Chinese image prompt per confirmed shot, preserving numbering, titles, and order, without rewriting narration or generating images. |

## Replay instructions

1. Use one fresh context per scenario. For a baseline run, supply only that scenario's unchanged heading and prompt, without this Skill. For a completed-Skill run, load `SKILL.md` and its routed production references, then supply the same unchanged scenario heading and prompt.
2. Do not supply this appendix, baseline observations, previous evaluator responses, or saved GREEN responses to the responding context. Keep the rubric with the evaluator so it cannot cue the response.
3. Capture each response verbatim in a separate run log, together with which Skill version and tools were available. Do not substitute an expected answer for an observed response or claim a tool ran without execution evidence.
4. After the response is fixed, evaluate it against the matching row above and record pass/fail with the observed decision or handoff. Use `adaptive-fixtures.test.js` and the linked matrix separately to assess concrete split conservation and semantic boundaries.
# Story-first pressure scenarios

1. Event anchor under deadline: the source is 湘江战役, only five direct angles are ready, and other Long March material is abundant. A must remain five 湘江战役 angles; B/C carry expansion.
2. Hook shortcut under deadline: a macro historical question is easy to write. A candidate passes only when its registered `story-hook` structure, concrete story moment, plain speech and action payoff all validate.
3. Oral-copy shortcut under deadline: the facts are correct and an old PASS exists, but the draft contains symmetrical lists and a summary ending. The final revision must contain the applied plain-speech rewrite and rebuild every downstream record.
