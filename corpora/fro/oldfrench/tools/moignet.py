"""Writes data/moignet.txt from the Base de français médiéval's PDF of the Chanson de Roland (Moignet's text).

Usage: uv run --with pypdf python corpora/fro/oldfrench/tools/moignet.py roland.pdf
(the PDF: https://txm-bfm.huma-num.fr/txm/pdf/roland.pdf)

The output has a "# n" line for each laisse, a tab-separated number and text for each verse, and "~" where the edition
prints a row of dots for a lacuna. The PDF numbers every fifth verse; each of those numbers is checked against the count.
"""
import re
import sys
from pathlib import Path

import pypdf

OUT = Path(__file__).resolve().parent.parent / "data" / "moignet.txt"
# The verses after these numbers the edition leaves out: 1659 and 3494 are not printed.
SKIPPED = {1660, 3495}
HEADER = re.compile(r"^(Base de français médiéval|txm\.bfm-corpus\.org)")

out: list[str] = []
laisse = 0
line = 0
for page in pypdf.PdfReader(sys.argv[1]).pages[1:]:
    for raw in page.extract_text().split("\n"):
        # A footnote of the edition ("1. Le mot « mort » est ajouté par l’éditeur…").
        if HEADER.match(raw) or re.match(r"^\d+\. ", raw):
            continue
        # The printed edition's page numbers, and the call of its one footnote ("Que mort 1 l’abat").
        text = re.sub(r"(?<=\w) 1(?= )", "", re.sub(r"\[\d+\]", "", raw)).strip()
        if not text:
            continue
        if re.fullmatch(r"\d+", text):
            if int(text) != laisse + 1:
                raise SystemExit(f"laisse {text} after {laisse}")
            laisse += 1
            out.append(f"# {laisse}")
            continue
        if re.fullmatch(r"(\. ){5,}\.", text):
            out.append("~")
            continue
        label = None
        numbered = re.match(r"^(\d+)(?:-(\d+))? +(.*)$", text)
        if numbered:
            first, last, text = numbered.groups()
            if int(first) == line + 2 and "~" in out[-5:]:
                # This lacuna's row of dots has a number: the verses printed after it move up one.
                for i in range(len(out) - out[::-1].index("~"), len(out)):
                    n, verse = out[i].split("\t", 1)
                    out[i] = f"{int(n) + 1}\t{verse}"
            elif int(first) != line + 1 and int(first) not in SKIPPED:
                raise SystemExit(f"verse {first} after {line}")
            line = int(last or first)
            if last:  # Two verses printed as one.
                label = f"{first}-{last}"
        else:
            line += 1
        out.append(f"{label or line}\t{' '.join(text.split())}")

if (laisse, line) != (291, 4002):
    raise SystemExit(f"{laisse} laisses, {line} verses")
OUT.write_text("\n".join(out) + "\n")
print(f"wrote {OUT}: {laisse} laisses, {line} verses")
