# Tacitus, *Germania*: review notes

The Latin is Henry Furneaux's text (*Cornelii Taciti Opera Minora*, Oxford, 1900), as Perseus transcribes it (`phi1351.phi002.perseus-lat2`). It has 46 chapters in 187 sections. Furneaux's paragraphs, which Perseus marks by indenting a section's first line, are kept as paragraphs of the Latin.

LASLA's annotation (`TacGerma`) follows its own edition. Each chapter is aligned as a whole to LASLA's tokens of the same chapter ([lib/translated.ts](../lib/translated.ts), with `prose: true`). In all, 98.5% of the 5,513 words are annotated, and 78 LASLA tokens have no printed word.

The English in [germania.en.md](germania.en.md) is a new AI-assisted translation, with one row per chapter. **No reader of Latin has reviewed it yet.** Five translators drafted it, three reviewers checked every sentence against the Latin, and one editor read the whole for consistency.

The review pass fixed, for example, 2.3 *conditores* (Mannus's three sons are the founders, he the origin), 7.1 (kings chosen for birth, war leaders for valour), 15.1 (little time in hunting, more in idleness), 37.5 *etiam Caesari* (Varus's legions taken "even from Caesar") and 40.1 (the priestess is drawn by cows, not the priest).

## Conventions

- *princeps/principes* are "chief/chiefs", *comites/comitatus* "companions/retinue", *civitas* "tribe", *pagus* "district" and *dux* "war leader". *framea* stays untranslated, with a note at 6.1.
- Tribal and place names keep their Latin forms (Chatti, Suebi, Boihaemum, the Hercynian forest).
- Furneaux's readings are translated as printed, even where later editors emend. Notes flag 3.1 *baritum*, 8.3 *Auriniam* (often emended to *Albrunam*) and 26.1 *in vices*.

## Check first

1. **17.2** *maculis pellibusque*: is it a hendiadys or two things? The note's "seals or other sea creatures" is the common view, but it is unchecked.
2. **26.1**: the land-tenure sentence (*agri … in vices occupantur … mox inter se secundum dignationem partiuntur*) is famously disputed. The draft takes one line on it.
3. **33.2** *urgentibus imperii fatis*: the draft says "with the fates of the empire pressing hard". The note gives the usual readings, and the choice deserves a deliberate decision.
4. **43.4** *Alcis*: the draft keeps the printed form and calls it plural.
5. **37.1–2**: the dates (113 BC, Trajan's second consulship in AD 98) and the inverted name *Scaurus Aurelius* are explained from memory.

## Recommendations

- The *Agricola* is now in the reader too: see [REVIEW-agricola.md](REVIEW-agricola.md).
- The same `prose: true` path suits other LASLA prose with Perseus chapters and sections, such as Sallust's *Catiline* and Caesar's *Gallic War*.
