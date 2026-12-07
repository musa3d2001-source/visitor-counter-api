#!/usr/bin/env bash
# to-md.sh — convert any document to Markdown for reading (PDF, DOCX, PPTX, XLSX/XLS, CSV, HTML, EPUB, ZIP, images, audio…).
# Uses Microsoft markitdown (installs it on first use), with an Arabic-safe fallback for PDFs.
#
#   tash/_system/tools/to-md.sh <input> [output.md]
#
# - Output defaults to <input>.md next to the input (put client files in the PRIVATE repo or scratch, never in this public repo).
# - PDFs: markitdown (pdfminer) often outputs Arabic as reversed presentation forms (ﺐﻠﻃأ نﻮﻠﺷ instead of شلون أطلب).
#   When that happens this script switches to `pdftotext -layout` (poppler), which keeps logical Arabic order, and strips bidi marks.
set -euo pipefail
in="${1:?usage: to-md.sh <input> [output.md]}"
out="${2:-${in%.*}.md}"
[ -f "$in" ] || { echo "no such file: $in" >&2; exit 1; }

if ! command -v markitdown >/dev/null 2>&1; then
  echo "[to-md] installing markitdown[all]…" >&2
  pip install -q 'markitdown[all]' >&2
fi

markitdown "$in" -o "$out" 2>/dev/null || { echo "[to-md] markitdown failed on $in" >&2; rm -f "$out"; }

ext="$(printf '%s' "${in##*.}" | tr '[:upper:]' '[:lower:]')"
if [ "$ext" = "pdf" ]; then
  # Share of Arabic presentation-form characters (U+FB50–U+FDFF, U+FE70–U+FEFF) among Arabic letters: high = reversed/visual-order output.
  bad=$(python3 - "$out" <<'EOF'
import sys, os
p = sys.argv[1]
t = open(p, encoding='utf-8', errors='ignore').read() if os.path.exists(p) else ''
pres = sum(1 for c in t if 0xFB50 <= ord(c) <= 0xFDFF or 0xFE70 <= ord(c) <= 0xFEFF)
base = sum(1 for c in t if 0x0600 <= ord(c) <= 0x06FF)
print(1 if (not t.strip()) or (pres > 20 and pres > base) else 0)
EOF
)
  if [ "$bad" = "1" ] && command -v pdftotext >/dev/null 2>&1; then
    echo "[to-md] Arabic PDF: markitdown gave reversed text; using pdftotext -layout instead" >&2
    pdftotext -layout -enc UTF-8 "$in" - | python3 -c "import sys,re; t=sys.stdin.read(); t=re.sub('[‎‏‪-‮⁦-⁩]','',t); print(t)" > "$out"
  fi
fi
echo "$out"
