# Caesar, *De bello Gallico* 1: review notes

The Latin is T. Rice Holmes's text (Oxford, 1914), as Perseus transcribes it (`phi0448.phi001.perseus-lat2`). The Perseus file holds all eight books and writes its divisions in a form `perseusDivisions` does not read, so [build.ts](build.ts) normalizes them and takes book 1.

LASLA cites book 1 by book, chapter and section, and the build drops the book so that each chapter aligns as Sallust's do. Of the 8,172 words, 98.2% are annotated. 126 LASLA tokens have no printed word, and 7 words are Holmes's supplements.

The English in [gallic-war-1.en.md](gallic-war-1.en.md) is a new AI-assisted prose draft, one row per chapter. **No reader of Latin has reviewed it yet.**

Six translators drafted it, three reviewers checked every section against the Latin, and two auditors read it again. The review fixed referents in the indirect speech (20.2, 31.14, 47.3), 1.3 (three parallel reasons), 8.4 (rafts for some, fords for others), 11.3 (an omitted "at the same time as the Aedui") and 18.7 (half-sisters, plural).

## Conventions

- Caesar's third person and his indirect speech are kept. Distances stay in Roman miles, paces and feet.
- Words Holmes prints in square brackets, as probably spurious, are translated in square brackets, for example 1.5–7 and [Alduas] at 38.2.
- Roman dates are converted where certain (28 March, 13 April). *civitas* is "state" and *legatus* is "envoy" or "legate" by context.

## Check first

1. **23.3** *superioribus locis occupatis*: taken as the Romans' position, which is the usual reading.
2. **44.9**: which war of the Allobroges is meant. The note says "probably the revolt of 61 BC".
3. **52.1** *testes suae quisque virtutis*: who witnesses whose courage.
4. **29.2** *[Quarum omnium rerum] summa*: the bracketed phrase reads awkwardly in English.
5. **10.3** *magnis itineribus*: "forced marches", where "long marches" is also possible.

## Recommendations

- LASLA has all seven of Caesar's books (`CaesBG1`–`CaesBG7`), and Perseus's file has them all. Book 7, Vercingetorix and Alesia, is the natural next one. The build would need only a book parameter.
- The 126 LASLA tokens without a printed word should be compared with Holmes's text, as for Sallust.
