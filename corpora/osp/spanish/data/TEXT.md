# The Old Spanish text

`pidal.txt` is Ramón Menéndez Pidal's critical text of the Cantar de mio Cid as printed in his *Poema de mio Cid*
(Clásicos Castellanos 24, Madrid: La Lectura, 1913; public domain), transcribed for this reader from the Internet
Archive's scan of the University of Toronto's copy, [poemademiocid00men](https://archive.org/details/poemademiocid00men),
leaves 0127–0364. No digital text of this edition was at hand: the Internet Archive's own OCR (ABBYY) drops accents
and reads ç as £ or (, and the transcriptions online follow other editions.

## Format

A line per item, fields divided by ` | `:

- `C n | title`: a cantar, with the title as Menéndez Pidal heads it.
- `T n | heading`: a laisse (tirada) and his summary of it, in his sentence case; laisse 89 has none (`T 89 |`).
- `label | first hemistich | second hemistich`: a verse, as printed, the gap of the caesura as ` | `. The label is the
  verse's number in his numbering (1–3730); a number with `b` for a verse he adds between two of the manuscript's
  (`16b`); two numbers where one verse stands for two (`1044-1045`); `+` for a verse he restores unnumbered from the
  chronicles.
- `P | text`: a paragraph of the prose he supplies from the *Crónica de veinte reyes* for the two lacunae (laisses 115
  and 149–150).

Braces mark his italics: the letters and words he adds to or corrects in the manuscript (`fe{d}`, `{Pues quel vos
ayrastes,}`), and all of the supplied prose. His circumflex marks a contraction with *aver* (`lâ` = *la ha*, `mê` = *me
he*, `Quês` = *qué es*) and his apostrophe an elided sound (`d’`, `no’ lo` = *nos lo*); both are kept as printed.

## How it was made

The scripts are in `../tools/`; they work in a scratch directory (`CID_WORK`, by default `/tmp/cid`) holding the page
images and the intermediate files, which the repository does not keep.

1. The page images (`pages/<leaf>.jpg`) come from the scan's `poemademiocid00men_jp2.zip`, and the Internet Archive's
   ABBYY OCR of the same pages from `poemademiocid00men_djvu.xml` (as `abbyy.json`, the words of each page).
2. `ocr.swift` runs Apple's Vision OCR over every page (`apple.txt`): reliable letters and accents, but no structure.
3. A vision language model transcribed every page in the reader's format (`transcribe.md`, `llm/<leaf>.txt`): the
   verses with their hemistichs and numbers, headings, prose, italics and quotation marks, but sometimes modernized
   spellings, dropped or split words.
4. `merge.ts` aligns the two transcriptions word by word and takes Apple's letters where they differ, unless the
   ABBYY OCR agrees with the model. Accents alone are decided the same way, but Apple's cedilla and circumflex always
   win. It flags every disagreement it cannot settle (`flags.tsv`).
5. Each flagged word was checked against the page image (`sheet.swift` stacks the lines in question into one image).
   The decisions are kept in `decisions.tsv`: `a` for Apple's reading, `m` for the model's, `=text` for neither.
6. `assemble.ts` joins the pages into `pidal.txt`, numbering the verses between the printed numbers (every fifth)
   and correcting the few readings no automatic choice could get right (`FIXES`, `OVERRIDES`).
7. `assemble.ts` also checks that every number from 1 to 3730 is used once, save five the edition's numbering passes
   over (99, 3663, 3679) or leaves out (1043, 2432). Verses Menéndez Pidal moves to where he thinks they belong keep
   their numbers, so the numbers do not always run in order.
8. `footcheck.ts` checks the numbering against Menéndez Pidal's footnotes, which quote the verse they annotate by its
   number: 457 footnotes agree.

The text has not been proofread against the page line by line; mistakes of the kind no comparison catches, a word
both OCRs and the model misread alike, may remain.
