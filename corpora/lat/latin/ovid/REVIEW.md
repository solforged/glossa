# Ovid, *Metamorphoses* 6: review notes

The Latin is Hugo Magnus's text (Gotha, 1892), as Perseus transcribes it (`phi0959.phi006.perseus-lat2`). LASLA's file of book 6 (`OvMETAM06`) cites no line numbers, so [build.ts](build.ts) aligns the whole book to LASLA at once and cites each LASLA word by its sentence. Of the 4,672 words, 99.1% are annotated, and 24 LASLA tokens have no printed word in Magnus.

The English in [metamorphoses-6.en.md](metamorphoses-6.en.md) is a new AI-assisted prose draft. It has 36 rows, one per episode or speech, each opening where a sentence begins. **No reader of Latin has reviewed it yet.**

Five translators drafted it, two reviewers checked every line against the Latin, and two auditors read it again. The review fixed 271 (Amphion is the children's father, not Niobe's), 185 (*nescio quo* qualifies Coeus, not Latona), 294 (*nisi postquam*), 382–384 (Marsyas is the one defeated) and 420 (*spectantur ab Isthmo* is passive).

## Conventions

- Names follow the line: Minerva is also Pallas and Tritonia, Apollo is also Phoebus, and Latona is "the Titaness" where the Latin says *Titania*.
- Magnus brackets 282 and 294 as doubtful. Both are translated in square brackets, with a note.
- The notes identify each scene on the two tapestries (70–128). Where Ovid leaves a figure unnamed, the note says so rather than guessing. One example is the Aeolian maiden at 116.
- The Latin does not say which sister becomes the nightingale and which the swallow (667–674). The English follows it, and a note gives both traditions.

## Check first

1. **116–117**: Neptune disguised as Enipeus. The note names Iphimedia, mother of the Aloidae, following Ovid's *Aloidas*. Homer gives this disguise to Tyro.
2. **335** *Palladis arbore palmae*: rendered as two trees, the palm and Pallas's olive. Some read it as the palm alone.
3. **538** *hostis mihi debita Procne*: rendered "Procne must now be my enemy". Also check *paelex* ("rival") at 537 and 606.
4. **682** *Boreae Tereus Thracesque nocebant*: rendered "stood in Boreas's way". The note's explanation (Tereus's crime counted against the Thracian Boreas) is the translator's own.
5. **264–265** *motus erat, cum iam revocabile telum non fuit*: "was moved, but the arrow could no longer be called back" flattens the *cum* clause.
6. **681**: Procris is addressed in the vocative mid-sentence. This is faithful, but it may confuse readers.

## Recommendations

- The 24 LASLA tokens without a printed word should be listed and compared with Magnus. Some may be places where LASLA's text differs from his, which a `TEXT_FIXES` table (as for Catullus) would make visible.
- Tarrant's OCT (2004) is the modern text to prefer when an open-licence edition becomes available.
- Later books can reuse this build unchanged except for the book number. The usual next choices are book 1 (creation, flood, Apollo and Daphne), book 8 (Daedalus, Baucis and Philemon) and book 10 (Orpheus, Pygmalion).
