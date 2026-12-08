---
name: markitdown
description: Convert documents to Markdown so they can be read and quoted — PDF, Word (.docx), PowerPoint (.pptx), Excel (.xlsx/.xls), CSV, HTML, EPUB, ZIP of these, images (metadata/EXIF) and audio (metadata). Use whenever the owner or a client sends a file to read, audit, summarise, translate or rebuild (a client deck, a price list, a brief, a student's assignment sheet), before writing anything based on it. Arabic-safe: falls back to pdftotext for Arabic PDFs.
---

# markitdown — read any document as Markdown

Tool: Microsoft **markitdown** (MIT, `pip install 'markitdown[all]'`, CLI `markitdown`). Installed on 7 Dec 2026 at the owner's request («ثبت اداة ومهارة markitdown نحتاجها بعدين»).
The container is reset from time to time, so **never assume it is installed**: the helper below installs it on first use (about a minute).

## Use the helper (preferred)

```bash
tash/_system/tools/to-md.sh <input-file> [output.md]     # run from the repo root; prints the output path
```

- Installs `markitdown[all]` if missing.
- For **PDFs** it checks the result: markitdown's PDF engine (pdfminer) often outputs Arabic **reversed, in isolated presentation forms** (`ﺐﻠﻃأ نﻮﻠﺷ` instead of `شلون أطلب`). If so, it switches to `pdftotext -layout` (poppler), which keeps logical Arabic order, and strips the bidi control marks.
- Then **Read** the `.md` output.

Direct CLI, when you need it: `markitdown file.pptx -o out.md` · `markitdown file.pdf > out.md` · Python: `from markitdown import MarkItDown; MarkItDown().convert('file.docx').text_content`.

## What it is good at (tested 7 Dec 2026)

| Input | Result |
|---|---|
| .docx | headings → `#`, paragraphs, tables; Arabic perfect |
| .pptx | one block per slide (`<!-- Slide number: N -->`), titles, body text, tables, speaker notes; Arabic perfect. Text only: look at slide images for layout |
| .xlsx / .csv | one Markdown table per sheet; Arabic perfect |
| .pdf (Latin) | good text; tables approximate |
| .pdf (Arabic) | use the helper (pdftotext fallback). Even then, PDFs exported from design apps can swap letters at ligatures (seen: «المرشوع» for المشروع, «اقرتحوا» for اقترحوا, «عّبوا» for عبّوا). Check any quote against a rendered page image before using it |
| .html, .epub, .zip | text of each item |
| images / audio | metadata only here. No OCR or captions (needs an LLM client, not configured). For text in images look at the image yourself; for Arabic speech use faster-whisper (see `tash/MEMORY.md` §10) |

## Rules for TASH work

- **Client and student files are private.** Convert them in the scratchpad or inside the private repo `musa3d2001-source/tash-work` (clone `/home/user/tash-work`), never inside the public `visitor-counter-api` tree, and never commit the converted text to the public repo.
- The Markdown is for reading. Facts from a client's file count as the client's claims; quote numbers exactly and say where they came from.
- For decks/PDFs where layout matters, also render page images (`pdftoppm -r 80 -png file.pdf out`) and look at them: markitdown drops design, images and charts.
