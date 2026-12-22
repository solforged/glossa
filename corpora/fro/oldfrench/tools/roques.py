"""Writes data/aucassin.txt from the Base de français médiéval's PDF of Aucassin et Nicolette (Roques's text).

Usage: uv run --with pypdf python corpora/fro/oldfrench/tools/roques.py aucassin.pdf
(the PDF: https://txm-bfm.huma-num.fr/txm/pdf/aucassin.pdf)

The output opens with "= " and the title, then has a "# n verse" or "# n prose" line for each section, followed by its
heading where the edition prints one; a tab-separated number and text for each verse; and a line for each paragraph of
prose. The PDF numbers every fifth verse; each of those numbers is checked against the count.
"""
import re
import sys
from pathlib import Path

import pypdf

OUT = Path(__file__).resolve().parent.parent / "data" / "aucassin.txt"
HEADER = re.compile(r"^\s*(Base de français médiéval|txm\.bfm-corpus\.org)")
ROMAN = {"I": 1, "V": 5, "X": 10, "L": 50}
# A paragraph's first line is indented; the lines after it are not.
INDENT = 3


def roman(text: str) -> int:
    values = [ROMAN[c] for c in text]
    return sum(-v if v < max(values[i:]) else v for i, v in enumerate(values))


out: list[str] = []
section, verse, line = 0, False, 0
for page in pypdf.PdfReader(sys.argv[1]).pages[1:]:
    for raw in page.extract_text(extraction_mode="layout").split("\n"):
        if HEADER.match(raw) or not raw.strip():
            continue
        # The manuscript's folios, and the editor's page numbers.
        text = re.sub(r" ?\[\d+\]", "", raw).rstrip()
        if not text.strip():
            continue
        heading = re.match(r"^\s*([IVXL]+)\. (OR (SE CANTE|DIENT).*)$", text)
        if heading:
            if roman(heading[1]) != section + 1:
                raise SystemExit(f"section {heading[1]} after {section}")
            section, verse, line = section + 1, heading[3] == "SE CANTE", 0
            out.append(f"# {section} {'verse' if verse else 'prose'} {' '.join(heading[2].split())}")
            continue
        # The first section, sung, has a number and no heading, under the title.
        if section == 0:
            if text.strip() == "I":
                section, verse = 1, True
                out.append("# 1 verse")
            else:
                out.append(f"= {' '.join(text.split())}")
            continue
        words = " ".join(text.split())
        if verse:
            line += 1
            numbered = re.match(r"^(\d+) (.*)$", words)
            if numbered:
                if int(numbered[1]) != line:
                    raise SystemExit(f"section {section}: verse {numbered[1]} is the {line}th")
                words = numbered[2]
            out.append(f"{line}\t{words}")
        elif len(text) - len(text.lstrip()) >= INDENT or out[-1].startswith("# "):
            out.append(words)
        else:
            out[-1] += f" {words}"

if section != 41:
    raise SystemExit(f"{section} sections")
OUT.write_text("\n".join(out) + "\n")
print(f"wrote {OUT}: {section} sections")
