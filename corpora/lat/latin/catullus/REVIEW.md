# Catullus, *Carmina*: review notes

The Latin is Elmer Truesdell Merrill's text (Ginn, 1893), as Perseus transcribes it (`phi0472.phi001.perseus-lat2`). The build corrects eleven misprints of the transcription, each checked against the line's sense and LASLA's reading. They are listed in `TEXT_FIXES` in [build.ts](build.ts), for example 45.17 *Arnor* for *Amor* and 64.135 *immernor* for *immemor*. Lost lines are shown as "…" and Merrill's daggers (†) are kept.

Merrill's numbering is kept: 2 runs on into 2b, and 14a, 58b and 68a are poems of their own. LASLA (`Catul`) numbers some of these differently. [build.ts](build.ts) maps them in `LASLA_POEMS`, and its poem 117 is left out because Merrill does not print it. In all, 97.8% of the 12,904 words are annotated, and 241 LASLA tokens have no printed word.

The English in [carmina.en.md](carmina.en.md) is a new AI-assisted prose draft. It has 157 rows: one per poem, with the long poems (61–68a) split into rows of 10 to 50 lines. **No reader of Latin has reviewed it yet.**

Eight translators drafted it. Four reviewers then checked every row against the Latin, and one editor read the whole book for consistency. The review pass fixed, for example, 29.14 *ducenties* (twenty million sesterces, not two hundred million), 59 (Rufa is the wife, Rufulus the man), 64.150 (she let her brother the Minotaur die), 64.300 *unigenam* ("your own sister", not "twin") and 68a.79 *nepos* (grandson).

## Conventions

- Catullus is translated as plainly as he wrote, and his obscenities are not softened or embroidered. Each verb keeps one rendering throughout: *futuere* is "fuck", *irrumare* "mouth-fuck", *pedicare* "fuck in the arse" and *mentula* "cock".
- *cinaedus* is "queen" and *pathicus* "pathic". Both choices are open to debate.
- Names stay as he gives them. Notes identify people only where the poem depends on it, for example Mamurra in 29, 41, 43 and 57, Calvus in 14 and 53, and Caesar in 29, 54, 57 and 93.
- Poem 62 has no speaker labels in the Latin. The draft assigns the stanzas to the youths and the maidens in the usual way, with the youths singing the vine (49–58) and the final stanza (59–66).
- Attis in 63 is "he" up to the self-castration at 63.5 and "she" after it, as the Latin's feminine endings require. At 63.89 the Latin slips back to *ille demens*; the draft keeps "she".

## Check first

1. **Cruxes rendered by sense**: 25.5, 29.23, 54, 55.9–11, 64.109, 64.263, 66.54 and 66.59, 67.12 and 67.32, 68a.117, 110.7. Each has a note, but the senses offered are guesses.
2. **62.59–66**: the speaker of the last stanza, and the maidens' 62.32–38 after the lacuna.
3. **66.54** *elocridicos*: the draft takes it as "the Locrian" and identifies the winged horse as Memnon's brother Zephyrus. Confirm against a commentary.
4. **71.1–6, 111.3–4 and 78.5–6**: who does what to whom is disputed, and the renderings commit to one reading.
5. **52.3**: the draft follows the emendation *peierat* ("swears falsely") and notes it. Merrill prints *perierat*.
6. **28 and 47**: the note dates Piso's governorship of Macedonia to 57–55 BC from memory.

## Recommendations

- The margin numbers lettered lines (2.10a, 68a.101a and the like) by their number alone. Supporting lettered numbers in `SourceUnit.firstLine` is a separate UI change, as for Lucretius.
- A modern text (Mynors's OCT or Thomson) would be better than Merrill once one is available under an open licence. LASLA's lemmatisation already follows a different text in places.
