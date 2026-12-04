# Tibullus, *Elegies* 3: review notes

The Latin is J. P. Postgate's Oxford text (1905), as Perseus transcribes it, book 3: twenty poems, 684 lines. LASLA's annotation (`TibEleg3`) is aligned poem by poem with the same build as book 1 ([build.ts](build.ts), now one work per book). The build makes two adjustments:

- Perseus ends the book with Domitius Marsus' epitaph on Tibullus ("dm", four lines). It is not part of the corpus, and LASLA does not annotate it, so the build leaves it out.
- LASLA numbers the line Postgate adds after 3.7.112 as "112a", where Perseus has "112b". The build reads its words with line 112, as it does for Catullus' added lines.

The English in [tibullus-3.en.md](tibullus-3.en.md) is a new AI-assisted prose draft, a poem or a part of a long poem to a row. **No reader of Latin has reviewed it yet.** Five translators drafted it, and reviewers checked every line against the Latin.

## Conventions

- Speech is in quotation marks, closed at the end of each row and reopened in the next: Apollo in 3.4 and the epitaph in 3.2.
- Sulpicia's poems (3.13–3.18) keep her first person, feminine voice.
- Perseus' transcription has two typos, `cacruleo` (3.4.18) and `mauultl` (3.4.58). The reader prints Postgate's *caeruleo* and *mauult* (`TEXT_FIXES` in [build.ts](build.ts)), and the English translates them.
- Postgate transposes lines in 3.10 (printing 16, 21–22, 17–20, 23–26). The English follows his order, and a note says so.
- LASLA's edition differs from Postgate's in places, and 41 of its tokens are not in Postgate's text. 99.0% of the words are annotated.

## Check first

1. **3.13–3.18**: Sulpicia's knotted syntax, especially 3.13 and 3.16.
2. **3.7**: the Panegyric's account of the world's five zones and the Ulysses digression.
3. **3.4**: Apollo's speech in Lygdamus' dream.
4. **3.19–3.20**: whose voice they are in.

## Recommendations

- Book 2 (`TibEleg2`, six elegies, Nemesis and the Ambarvalia) would complete Tibullus. It needs only a line in [sources.ts](sources.ts) and an entry in [site.ts](site.ts).
- For the Sulpicia poems, check against Hallett's work and Fulkerson's commentary on the *Appendix Tibulliana* (Oxford, 2017).
