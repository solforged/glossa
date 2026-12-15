# Continuing the Michelet translation

The [reading and editorial guide](README.md) covers the edition, citations and review conventions. This page covers adding English to the reader.

## Publish a division

[volume.ts](volume.ts) defines every printed division of a tome, with its slug and its French book and chapter rubrics. Tomes I–XIX, the whole history from the Celts to the eve of the Revolution in 1789, are fully published. A tome first needs its source and divisions in volume.ts; then, to publish a division:

1. Write `data/<slug>.json`: one `{ "id", "en" }` object per French row, in order, with an optional reader’s `note`. Keep each `[n]` note call in the English, in the same order.
2. Add English for the division’s notes to the tome’s notes file, such as `data/michelet-t2-notes.json`, one block per French block. The build rejects English for notes in divisions that are not yet published.
3. If [volume.ts](volume.ts) gives the division French rubrics, add English rubrics with the same blocks and line breaks to `englishHeadings` in [site.ts](site.ts).
4. Add the division to its tome in [site.ts](site.ts) in print order, with its abbreviation, pages and summary. Give a new book its own group.

## Add a tome

Pin the Gutenberg HTML in `TOMES` in [sources.ts](sources.ts) and run `bun run fetch`. Add its print divisions, French rubrics and note count to `layouts` in [volume.ts](volume.ts). Selectors match the elements, with their page anchors, that open each division. Then add its roman numeral, collection and translated divisions to [site.ts](site.ts), and describe its divisions in [TOMES.md](TOMES.md).

`bun run data` stops if the transcription contains markup the extractor does not recognize, rather than silently dropping text. The 1876 tome numbers do not match Gutenberg’s ten-volume *Moyen Âge* edition (#38243 and following), which is a different edition.

Older transcriptions, such as those of tomes III and IV, differ in encoding, license blocks and endnote markup. Mark them `legacy` in their layout, with their note anchor prefix and the openings of the transcriber’s note. Some 2012 transcriptions, such as tome XII’s, keep the older license blocks but use the newer markup: mark them `licenseInPre`. List any note that a transcription gives no call in `uncalledNotes`, with the division whose first row shows it. The 2007–2009 transcriptions of tomes XIV and XVII–XIX are `legacy` too; tome XVII adds two transcriber’s notes, NT-1 and NT-2, which the rows and notes leave out with their calls.
