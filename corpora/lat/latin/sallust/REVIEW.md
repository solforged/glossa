# Sallust, *Bellum Catilinae*: review notes

The Latin is Axel W. Ahlberg's text (Leipzig, 1919), as Perseus transcribes it (`phi0631.phi001.perseus-lat3`). Perseus marks Ahlberg's sections and the start of chapter 54 with milestones rather than divisions, so [build.ts](build.ts) turns each milestone into a division before reading it. Of the 10,677 words, 98.2% are annotated. 157 LASLA tokens have no printed word, and 23 words are the editor's supplements.

The English in [catiline.en.md](catiline.en.md) is a new AI-assisted prose draft with 76 rows. Each chapter has a row, the long speeches (20, 51, 52, 58) are divided where the argument turns, and 53 is divided where the digression begins. **No reader of Latin has reviewed it yet.**

Six translators drafted it, three reviewers checked every section against the Latin, and two auditors read it again. The review fixed 26.2 (*illi* is Cicero, not Catiline), 4.2 (*partibus*, the factions of the state), 37.9 (the children of men proscribed by Sulla) and 59.3 (*omnis* goes with *lectos et evocatos*). It also corrected dates in the notes, for example 30.1, which is 27 October.

## Conventions

- Recurring moral words keep one rendering each. *virtus* is "virtue", or "courage" in battle, *ambitio* is "ambition" and *avaritia* is "greed". *patres conscripti* is "Conscripted Fathers". Historic infinitives become plain past verbs.
- Every paragraph of a speech or letter opens with a quotation mark, and the quotation marks reopen at each new row.
- Notes identify people and institutions once. Dates are given only where they are secure.

## Check first

1. **31.9–32.1**: Perseus's chapter 32 begins mid-sentence (*incendium meum ruina restinguam*). The English splits Catiline's outburst at the same place.
2. **22.2**: Ahlberg brackets a corrupt word before *fecisse*. The English gives only the sense.
3. **53.5** *effeta parentum vi*: rendered "worn out by childbearing". This is a crux.
4. **61.6** *iuxta … pepercerant*: the irony (equally unsparing of themselves and of the enemy) may read the wrong way round in English.
5. **52.30**: Sallust names Torquatus *Aulus*. The note gives the usual Titus Manlius Imperiosus Torquatus.
6. **42.3**: Sallust puts C. Murena in *Gallia citerior*. The note does not reconcile this with Cicero.

## Recommendations

- The 157 LASLA tokens without a printed word mostly reflect differences between LASLA's text and Ahlberg's. A `TEXT_FIXES` list (as for Catullus) would show which are misprints.
- Reynolds's OCT (1991) is the modern text to prefer when an open-licence edition becomes available.
- The *Jugurtha* has a LASLA file (`SalJugur`) and is in the same Perseus edition, so it can reuse this build.
