# Lucretius, *De rerum natura* 1: review notes

The Latin is the text Perseus gives for book 1 (`phi0550.phi001.perseus-lat1`). Perseus catalogues it with W. E. Leonard's 1916 translation and names no editor of the Latin. Its 19 supplied words are marked. Deleted lines (769, 873) appear in square brackets, and lost lines (1094–1101) as "…".

LASLA's annotation (`LucrDRN1`) follows its own edition. The build pairs each row's words with LASLA's tokens of the same lines by the cheapest alignment ([lib/translated.ts](../lib/translated.ts)). A word LASLA reads otherwise takes candidate analyses. In all, 97.6% of the 7,266 words are annotated, and 129 LASLA tokens have no printed word.

The English in [de-rerum-natura-1.en.md](de-rerum-natura-1.en.md) is a new AI-assisted prose draft. Each row starts at one of Perseus's 27 paragraphs or at a sentence end within one, giving 69 rows of about 8 to 25 lines. **No reader of Latin has reviewed it yet.**

Four translators drafted it. A second pass checked every row against the Latin and fixed omissions, mistranslations and words that had crossed a row boundary. For example, 1068 *vanus … stolidis* had lost its nominative, 1106–1110 had dropped *omnis* and *reliquiarum*, and 742 had "have flourished" for *debeat … vigescere*.

## Conventions

- Lucretius's terms are kept distinct. *primordia* is "first-beginnings", *corpora prima* "first bodies", *semina rerum* "seeds of things", *elementa* "elements" and *inane* "void". The word "atom" is never used.
- *religio* is "religion", with a note at 62 on its sense of fear-ridden cult. Epicurus is "a man of Greece" (*Graius homo*) and is never named.
- Where a sentence runs past a row's last line, the English breaks there (1.174/1.185).

## Check first

1. **44–49**: The note says these lines recur at 2.646–651 and that many editors bracket them here. Confirm the recurrence and the editors against an apparatus.
2. **271**: The text reads *verberat incita corpus*, but the draft renders Lachmann's *pontum*, "lashes the sea", and says so in a note. Confirm the choice.
3. **873 and 1085–1086**: The notes on the interpolation and the transposition come from memory, not from an apparatus.
4. **1068–1075**: The lines are mutilated and the draft's rendering is partial. Compare Bailey's supplements.
5. **146–148**: *naturae species ratioque* is now "the outward aspect of nature and the reasoned account of it". It is a famous phrase and deserves a deliberate choice.
6. **476–477**: The Trojan horse's *partu*, "night-birth", is deliberately literal and may read oddly.

## Recommendations

- Identify the edition of Perseus's Latin before citing from it. Its line order (15 before 14, 155 after 158) suggests a Munro- or Bailey-type text.
- The margin numbers line 860a as 860. Supporting lettered line numbers in `SourceUnit.firstLine` is a separate UI change.
- Books 2–6 can follow with no new code: add their LASLA files (`LucrDRN2`–`LucrDRN6`) and a translation file for each book.
