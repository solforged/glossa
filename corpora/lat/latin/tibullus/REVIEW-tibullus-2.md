# Tibullus, *Elegies* 2: review notes

The Latin is J. P. Postgate's Oxford text (1905), as Perseus transcribes it, book 2: six poems, 431 lines. LASLA's annotation (`TibEleg2`, pinned in [sources.ts](sources.ts)) is aligned poem by poem, with the same build as books 1 and 3 ([build.ts](build.ts)). With this book the reader has all of the Tibullan corpus. Of its 2,742 words, 99.3% are annotated.

Two build changes came with this book:

- **Misprints.** Perseus misprints two words of book 2, `rurba` (2.1.85) and `fomlam` (2.4.35), and two of book 3. The build now corrects them to Postgate's readings (`TEXT_FIXES`), so the Latin shown is *turba* and *formam*.
- **Lettered lines.** Postgate prints three extra lines after 2.3.14, numbered 14a–c, and LASLA numbers them the same way. As with 3.7.112a, the build reads their words with line 14, which is harmless because each poem is aligned as a whole.

Postgate marks two gaps in 2.3, at 14a and 75. The English ends 14a with an ellipsis and renders 75 as one.

The English in [tibullus-2.en.md](tibullus-2.en.md) is a new AI-assisted prose draft, a poem or part of a long poem to a row. **No reader of Latin has reviewed it yet.** Five translators drafted it, and five reviewers checked every line against the Latin. The reviewers fixed:

- 2.1.34 (Messalla's glory);
- 2.1.63–64 (the spindle);
- 2.1.83–84;
- 2.3.43–46 (the mole that shuts in the sea);
- 2.5.85–86 (the treading of the grapes).

## Check first

1. **2.2.21**: *haec ueniat, Natalis, auis*. The draft reads *auis* as "under good omens". It can also be taken as "to the grandparents", and many editors emend the line.
2. **2.5.39–64**: the Sibyl's prophecy to Aeneas, and the list of Sibyls at 2.5.67–70.
3. **2.6.28**: the unnamed "goddess", either Hope or Nemesis.
4. **2.6.36**: *illius ut uerbis*, the dead sister speaking through the lover.

## Recommendations

- Propertius' second book (LASLA has Propertius in full) would continue the elegists. Ovid's *Amores* would complete the set.
- To check the draft, compare it with Murgatroyd's commentary on book 2 (Oxford, 1994) and Guy Lee's translation.
