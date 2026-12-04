# Ovid, *Metamorphoses* 9: review notes

The Latin is Hugo Magnus's text (Gotha, 1892), as Perseus transcribes it. It is the same file as the other books. LASLA's file `OvMETAM0910` holds books 9 and 10, and book 10 was already in the reader. [build.ts](build.ts) takes book 9 from its first sentence, *quae gemitus truncaeque deo Neptunius heros*, up to the first sentence of book 10, *inde per inmensum croceo uelatus amictu* (`BOOK_SPANS`).

The book has 797 lines. Magnus brackets one line, 729, and the English gives its sense in a note. Of the 5,237 words, 99.3% are annotated. LASLA has 36 tokens that are not in Magnus's text, where its edition reads differently.

The English in [metamorphoses-9.en.md](metamorphoses-9.en.md) is a new AI-assisted prose draft in 37 rows, each opening where a sentence begins. **No reader of Latin has reviewed it yet.** Six translators drafted it, and six reviewers checked every line against the Latin. The review fixed, among others:

- 14 (Hercules offers Jupiter as father-in-law);
- 23 (the father Hercules boasts of);
- 288–289 (Jupiter as "author of the hidden weight");
- 413–416 (Callirhoe's prayer; Hebe);
- 577–579 (Caunus' outburst);
- 616–629 (Byblis' second soliloquy).

## Conventions

- The stories within the story are in quotation marks, reopened at the start of each paragraph and row and closed at the end of each row:
  - Achelous tells of his fight with Hercules (4–88);
  - Alcmena tells of Hercules' birth and Galanthis (281–323);
  - Iole tells of her sister Dryope (326–393).
- Byblis' soliloquies and Iphis' are quoted the same way.
- Speech inside a story is in single quotes, and a quotation inside that speech is in double quotes (Dryope's "My mother is hidden in this trunk", 379).

## Check first

1. **74**: *domitamque reclusi*, rendered "having mastered her, I shut her away". The sense of *reclusi* is disputed.
2. **286**: *sidere signum*, rendered with "the sun".
3. **530–563**: Byblis' letter is one row, because no sentence begins at a line between 545 and 563.
4. **762–763**: *qui ducat abest*. The pun on *ducere uxorem* is explained in a note.

## Recommendations

- Book 8 (Daedalus and Icarus, the Calydonian boar, Baucis and Philemon, Erysichthon) would link book 7 to books 9–10. LASLA's file of book 8 needs pinning in [sources.ts](sources.ts).
- To check the draft, compare it with A. D. Melville's translation (Oxford World's Classics) and Bömer's commentary.
