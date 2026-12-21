---
name: moneyprinterturbo-dialogue-video
description: Use when the user wants MoneyPrinterTurbo to create a video from an incomplete brief, rough idea, script, voice-over copy,口播文案, short-video copy, or natural-language video request and expects a dialogue-based confirmation before generation.
---

# MoneyPrinterTurbo Dialogue Video

## Overview

This skill turns a rough video idea or口播文案 into a confirmed MoneyPrinterTurbo generation brief. The core rule: do not call MoneyPrinterTurbo until the user has reviewed the creative details and explicitly confirmed generation.

Use this as the planning layer before `moneyprinterturbo-video`. After confirmation, use the local MoneyPrinterTurbo project or its generation skill normally.

## Default Understanding

When the user only provides copy, infer a first-pass creative brief instead of asking for a rigid form:

| Field | Default |
|---|---|
| Language | Chinese |
| Format | 9:16 short video |
| Voice | natural Chinese voice-over |
| Subtitles | enabled, clear and readable |
| Music | light background music |
| Material source | Pexels unless the user provides local material |

Treat these as draft defaults, not permission to generate.

## Dialogue Workflow

1. Identify the copy type: life resonance, product seeding, knowledge explainer, story口播, account persona, ad, or other.
2. Summarize the intended finished video: theme, audience, mood, platform fit, suggested duration, aspect ratio, voice style, material direction.
3. Ask the user to choose or revise the important creative details. Prefer compact choices over open-ended interrogation.
4. Propose Pexels search keywords before generation. Include 5-10 English search terms plus short Chinese explanations of likely visuals.
5. If the script would benefit from rewriting, provide two options: original-preserved and lightly-polished. Do not heavily rewrite unless the user asks.
6. Present a final confirmation checklist covering script version, material keywords, voice, subtitles, music, aspect ratio, duration, and any special constraints.
7. Call MoneyPrinterTurbo only after the user replies with clear approval such as “确认生成”, “可以生成”, or equivalent.

## Required Confirmation Questions

Cover these before generation when they are not already clear:

- Keep original wording or lightly polish for voice-over?
- Duration: 15s, 30s, 45s, or 60s?
- Aspect ratio: 9:16, 16:9, or 1:1?
- Material style: real-life people, home/kitchen scenes, product closeups, atmosphere shots, or mixed?
- Human presence: yes, no, or occasional?
- Pexels keywords: show and ask whether to change them.
- Voice style: middle-aged female, middle-aged male, warm female, calm narrator, emotional resonance, or chatty real-person style?
- Subtitle style: clean white with outline, large readable text, Xiaohongshu-like, yellow emphasis, or minimal?
- Background music: none, light, warm family, slightly emotional, or calm daily-life?
- Rhythm: slow and lived-in, medium, or fast short-video pace?
- Ending: include interaction question or not?

## Output Shape Before Generation

When responding to a rough script, use this structure:

1. 成片理解
2. 我建议的默认方案
3. 需要你选择的细节
4. Pexels 素材关键词草案
5. 脚本版本选择, if rewriting helps
6. 等你确认后再生成

Keep the response short enough for the user to answer easily. Do not ask for API keys unless the generation step reports missing credentials.

## Common Mistakes

| Mistake | Better behavior |
|---|---|
| Immediately generating from a pasted口播文案 | First confirm creative details and material keywords |
| Asking the user to fill a long form | Offer smart defaults and compact choices |
| Hiding Pexels search assumptions | Show keyword candidates before generation |
| Rewriting the user’s tone too aggressively | Offer original-preserved and light-polish versions |
| Treating “do a video” as approval to run | Wait for explicit generation confirmation |
