# Ovid, *Metamorphoses* 7: review notes

The Latin is Hugo Magnus's text (Gotha, 1892), as Perseus transcribes it, the same file as books 6, 10 and 11. LASLA's file for book 7 (`OvMETAM071114`) also holds books 11 and 14. [build.ts](build.ts) takes book 7 from its first sentence, *iamque fretum Minyae Pagasaea puppe secabant*, up to book 11's *carmine dum tali siluas animosque ferarum* (`BOOK_SPANS`). The book has 865 lines. Perseus misprints *redituraque* at 664 as "redituraqua", and `TEXT_FIXES` restores it.

The English in [metamorphoses-7.en.md](metamorphoses-7.en.md) is a new AI-assisted prose draft with 43 rows, each opening where a sentence begins. **No reader of Latin has reviewed it yet.** Of the 5,570 words, 98.6% are annotated. Six translators drafted it, three reviewers checked every line against the Latin, and two auditors read it again. The review fixed:

- 69–71 (what Medea would take Jason in exchange for);
- 359–360 (the bullock his son had stolen);
- 394 (the Colchian woman's poisons);
- 480 (Minos's grief as a father);
- 665–666 (who came to whom);
- 694–695 (Procris, sister of Orithyia).

## Conventions

- Names are given as each line has them: Aeetias, Aesonides, Triformis and Nereius. A note explains each the first time.
- Speeches within the narrative are in quotation marks, reopened at each row: Medea's monologue (11–71) and her spell (192–219), Aeacus' story of the plague (518–660) and Cephalus' story (690–862). Speeches within those speeches are in single quotes.
- Lines Magnus brackets as doubtful (145, 762) are translated, and a note says so.

## Check first

1. **9–13**: Medea's *nisi hoc est … quod amare vocatur*.
2. **126–127**: the earth-born warriors "fitted within by their proper numbers" (*per suos numeros*).
3. **361–362, 384–389**: the stations of Medea's flight, with their obscure myths.
4. **576, 609**: *locus est in crimine parvus*, *indotata*.
5. **771–772, 836**: Laelaps' name, and *victorque per herbas*.

## Recommendations

- LASLA's same file holds book 14, Aeneas' wanderings, Circe and Pomona and Vertumnus, which could follow with one line in `BOOK_SPANS`. LASLA has also annotated book 9 (in `OvMETAM0910`). Books 1–5, 8, 12–13 and 15 are not in LASLA, and these would need another annotator.
- Bömer's commentary on books 6–7 (1976) would settle most of the doubts above.
