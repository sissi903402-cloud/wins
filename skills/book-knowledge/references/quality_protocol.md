# Parsing quality protocol

`quality-repair` is a staging-only workflow. It never edits source ebooks or formal parsed data.

- `pass`: at least two high/medium-confidence real chapters, usable text, and (for PDFs) at least 50% text-page coverage.
- `review`: text is usable but structural units are uncertain, including fallback-only segmentation or a single real chapter.
- `repair_required`: image-only/nearly textless PDF, material replacement/control characters, or other unusable extraction.
- `unsupported`: no local parser is available for the source format.

Fallback units use `FC###`, `unit_type=fallback_chunk`, and `synthetic=true`; they must never be presented as real chapters. Duplicate paragraph ratios are automated warning signals, not proof of duplicated meaning. OCR and format conversion must produce derived copies and preserve the original ebook.
