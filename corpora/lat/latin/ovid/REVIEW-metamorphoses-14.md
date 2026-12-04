# Ovid, *Metamorphoses* 14: review notes

The Latin is Hugo Magnus's text (Gotha, 1892), as Perseus transcribes it. It is the same file as the other books. LASLA's file `OvMETAM071114` holds books 7, 11 and 14. [build.ts](build.ts) takes book 14 from its first sentence, *iamque Giganteis iniectam faucibus aetnen*, to the end of the file (`BOOK_SPANS`). The book has 851 lines.

At 739–740 Magnus prints two lines of a variant version in square brackets, numbered 739 again and 740. The reader shows them as he prints them. Of the 5,538 words, 98.3% are annotated.

The English in [metamorphoses-14.en.md](metamorphoses-14.en.md) is a new AI-assisted prose draft, each row opening where a sentence begins. **No reader of Latin has reviewed it yet.** Six translators drafted it, and three reviewers checked every line against the Latin. The review fixed:

- 163–164 ("Why does a foreign ship carry a Greek?");
- 294–296 (Ulysses thrusts Circe back);
- 468–469 (Ajax's crime against Cassandra);
- 612 (Alba the king);
- 691–692 (Vertumnus pleads through the old woman's mouth);
- 739 (the door betrays the deed).

## Conventions

- The stories within the story are in quotation marks, closed at the end of each row and reopened in the next:
  - the Sibyl's;
  - Achaemenides';
  - Macareus' (223–440);
  - Diomedes' (464–511);
  - Vertumnus' (663–764).
- The story told inside another is in single quotes, and speeches within that are in double quotes: the maid's story of Picus and Canens inside Macareus', and the story of Iphis and Anaxarete inside Vertumnus'.
- Lines Magnus brackets (385, 723 and the variant at 739–740) are not translated in the English. A note gives their sense.

## Check first

1. **320–325, 334**: the likeness of Picus the maid points to, and the puzzling "Ionian" Janus.
2. **468–469** *a virgine virgine rapta*.
3. **564–568**: the ships and the stone, and *quodque deorum est instar*.
4. **657, 725**: *tanto potentior*, *gemina luce*.
5. **772**: *proximus … miles iniusti Amuli*.

## Recommendations

- LASLA's annotation of book 9 (in `OvMETAM0910`, up to *inde per inmensum*) is the last book of the Metamorphoses that LASLA covers and the library lacks. It needs only a `BOOK_SPANS` line with `to`.
- Myers's commentary on book 14 (Cambridge, 2009) would settle most of the doubts above.
