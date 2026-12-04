# Ovid, *Metamorphoses* 11: review notes

The Latin is Hugo Magnus's text (Gotha, 1892), as Perseus transcribes it, the same file as books 6 and 10. LASLA's file for book 11 (`OvMETAM071114`) also holds books 7 and 14. [build.ts](build.ts) takes book 11 from the sentence *carmine dum tali siluas animosque ferarum* up to book 14's *iamque Giganteis iniectam faucibus aetnen* (`BOOK_SPANS`). Of the 5,171 words, 98.7% are annotated.

The English in [metamorphoses-11.en.md](metamorphoses-11.en.md) is a new AI-assisted prose draft with 47 rows, each opening where a sentence begins. **No reader of Latin has reviewed it yet.**

Five translators drafted it, two reviewers checked every line against the Latin, and two auditors read it again. The review fixed 160 (Tmolus looks at Pan, and Pan plays), 121–124 (the golden food), 321 (the Thunderer as forefather, not grandfather), 328 (Ceyx embraces his brother) and 608 (no door in the house of Sleep).

## Conventions

- Magnus brackets 71–72, 293 and 714 as spurious. They are translated in square brackets.
- Speeches within speeches: Ceyx's tale of Daedalion (291–345) is in double quotation marks, reopened at each row, and the speeches inside it are in single quotation marks. The old man's tale of Aesacus (751–795) follows the same pattern.
- *theatrum* at 22 is the arena of a Roman amphitheatre, and a note says so.

## Check first

1. **319–321** *progenitore Tonanti*: whose ancestor Jupiter is.
2. **297** *cura mihi pax est, pacis mihi cura tenendae*: Magnus's doubled text is rendered once.
3. **589–591** *sub nube latentia*: whether it describes the palace or Iris.
4. **752** *substricta crura*: "legs drawn in".
5. **714**: the bracketed line is garbled in Magnus, and the rendering is a guess.

## Recommendations

- Book 14 (Aeneas's wanderings, Pomona and Vertumnus) is in the same LASLA file, and `BOOK_SPANS` can take it from *iamque Giganteis*.
- Book 7 (Medea and Jason, Cephalus and Procris) would need only the `to` sentence that opens book 8.
