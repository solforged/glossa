# How Usener's *Götternamen* was made

Hermann Usener, *Götternamen: Versuch einer Lehre von der religiösen Begriffsbildung* (Bonn: Friedrich Cohen, 1896),
the first edition, from the Harvard copy that Google scanned: Internet Archive item
[`gtternamenversu01usengoog`](https://archive.org/details/gtternamenversu01usengoog). The book is in the public domain.
The text covers the whole book: the preface (pp. V–VII), the motto (p. 2) and sections 1–22 (pp. 3–375). [TEXT.md](TEXT.md)
describes the reader's other texts.

1. Page images: `https://archive.org/download/gtternamenversu01usengoog/page/n<leaf>.jpg` (3104 × 4996). Printed page
   *p* is leaf *p* + 15; the preface is leaves 10–12.
2. Four OCRs of each page: the Archive's own of this copy and of a second Harvard copy of 1896
   ([`gtternamenversu00usengoog`](https://archive.org/details/gtternamenversu00usengoog), which lacks p. 227: page *p*
   is leaf *p* + 14 before it, *p* + 13 after), and Apple Vision's (`tools/ocr.swift`) of both. None reads Greek.
3. Every page read against its image, then every Greek or transliterated form read again, letter by letter, on
   enlargements, from the second copy where the first is blurred. Every German word was checked against the four OCRs;
   from section 9 on, every word that two OCRs agree on was also sought in the text.
4. The text keeps the 1896 spelling and punctuation, Usener's lower-case nouns and his accented *éin* among them,
   joining only words hyphenated at line ends. Hyphens of the text (*götter- und heldengestalten*) and of stems cited
   as such (*παν-ϝαϝ-*, *sam-*) are kept.
5. The space the printer set before punctuation is dropped. Italics, letter-spacing and small capitals are not marked;
   small-capital Roman numerals are written as capitals.
6. Usener's single quotes are ‘ ’, his guillemets » «. Digamma is ϝ, a Greek *j* (*κράν-ϳω*) the yot ϳ, the raised stop
   the middle dot · (U+00B7). Edition numbers are superscript digits (*I³*).
7. Long and short marks on single letters are kept, as is the long s of Latvian forms (*Dárſa*). Inscriptions keep the
   capitals, brackets, dots and line strokes of the print (*ἀνει||[μέ]νη*).
8. Lithuanian forms keep the accents and letters of the print, which follows Kurschat's spelling (*ë* for *ie*, *ů* for
   *uo*, *ż* for *ž*). Where the printer spells a name differently in two places, both spellings are kept.
9. A row is the part of a paragraph on one page, cited page.part. A sentence running over a page break stays on the
   page it begins on.
10. Each entry of the lists (the Lithuanian and Latvian gods, pp. 85–109; the saints, pp. 118–121; the elements of
    Greek names, pp. 352–354) is a paragraph of its own. Two-column pages are read left column first.
11. Usener numbers his footnotes through each section. A note's id is its page and its number there (`*` for the
    asterisk note on p. 288); a note that runs onto the next page is joined to its beginning.
12. Sections 8–12 print no heading; theirs take the wording of the table of contents, which also sets the group heading
    *Griechische sondergötter* over sections 9–14.

## What is left out

- The half-title, the dedication to Wilhelm and Karl Dilthey, the table of contents, running heads, page numbers and
  signatures.
- The bars Usener sets over a suffix or a group of letters (*ιδ* and *ιαδ* on p. 11, *της τηρ τωρ* on p. 7): the letters
  are kept, the bar is not.
- The footnote markers in the German: each note is attached to the row that carries its marker, and the English marks
  its place, the first one where the print marks a note twice (p. 167 n. 53, p. 172 n. 1, p. 328 n. 12).
- The number that opens the first paragraph of each section: it goes into the section's heading, whose wording is the
  body's (section 1 prints no number).
- The register, whose entries in brackets are Usener's addenda.

## Misprints corrected

| Page | Print | Text |
| --- | --- | --- |
| 27 n. 78 | *Nilikien* | *Kilikien* |
| 31 | *Indräṇī* (a diaeresis for the macron) | *Indrāṇī* |
| 40 | *γῆν).* (a closing parenthesis without an opening one) | *γῆν.* |
| 40 n. 40 | *Ἐλλήνων* | *Ἑλλήνων* |
| 43 | *ὀλοιῆσι* | *ὀλοιῇσι* |
| 54 n. 16 | *δς* | *ὃς* |
| 57 n. 3 | *εὔδιε* with a breve over the υ in place of breathing and accent | *εὔδιε* |
| 65 | *znr* | *zur* |
| 68 | *zuruckzuführen* | *zurückzuführen* |
| 76 n. 4 | no marker for the note in the text (in either copy) | the English marks it after *Fabius Pictor* |
| 83 n. 16 | *unmitttelbar* | *unmittelbar* |
| 85 | *Sciptores* | *Scriptores* |
| 98 | *s.. Mh 116* | *s. Mh 116* |
| 98 | *u. a ‘du* | *u. a. ‘du* |
| 107 | *warten‘* (an opening quote closing the quotation) | *warten’* |
| 117 | *ihrém* | *ihrem* |
| 127 n. 15 | no marker for the note in the text (in either copy) | the English marks it after *Κουροτρόφου* |
| 142 | *usprünglich* | *ursprünglich* |
| 151 n. 11 | *Ἑπιδαύρου* (a rough breathing) | *Ἐπιδαύρου* |
| 201 | *wenigtens* | *wenigstens* |
| 205 | *Μ,108* | *Μ 108* |
| 206 | *Ἀργέιοι* | *Ἀργεῖοι* |
| 209 | *Κονοούρεῖς* (an acute over the υ besides the circumflex) | *Κονοουρεῖς* |
| 221 | *beipiel* | *beispiel* |
| 227 | *um ihr unverletzbarkeit* | *um ihre unverletzbarkeit* |
| 245 | *ortsnamem* | *ortsnamen* |
| 253 n. 12 | *νθν* | *νῦν* |
| 271 | *tempelu* (a turned n) | *tempeln* |
| 274 | *‘auftrete* (no closing quote) | *‘auftrete’* |
| 281 | *wenigtens* | *wenigstens* |
| 289 | *zehumonatlichen* (a turned n) | *zehnmonatlichen* |
| 309 n. 22 | no marker for the note in the text (in either copy) | the English marks it after *gemessen worden* |
| 316 n. 40 | no marker for the note in the text (in either copy) | the English marks it after *herrscher Indra* |
| 326 | *υίός* (no breathing) | *υἱός* |
| 332 | *‘reine‘* (an opening quote closing the quotation) | *‘reine’* |
| 345 n. 34 | *us.* | *usw.* |
| 352 | *anweudung* (a turned n) | *anwendung* |
| 352 | *Ἀσληπιάδης* | *Ἀσκληπιάδης* |
| 353 | *Διονυσόδοτυς* | *Διονυσόδοτος* |
| 356 | *Das der vorname Mamercus … abgeleitet ist* | *Dass der vorname …* |
| 368 | *uud* (a turned n) | *und* |
| 369 | *unterorduung* (a turned n) | *unterordnung* |
