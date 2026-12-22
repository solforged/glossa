# Reading and revising Michelet

Jules Michelet, *Histoire de France*, nouvelle édition, revue et augmentée (Paris: Librairie internationale, A. Lacroix & Cie, 1876), in nineteen tomes; the title pages of tomes XII–XVIII are dated 1877. Each tome is a separate Project Gutenberg transcription, and the title pages give the date and imprint:

| Tome | Project Gutenberg | Printed divisions | Notes | Translated |
|---|---|---|---|---|
| I | [#47969](https://www.gutenberg.org/files/47969/47969-h/47969-h.htm) | 15 divisions, 1,004 rows | 318 | complete |
| II | [#43321](https://www.gutenberg.org/files/43321/43321-h/43321-h.htm) | 10 divisions, 796 rows | 515 | complete |
| III | [#20415](https://www.gutenberg.org/files/20415/20415-h/20415-h.htm) | 8 divisions, 701 rows | 390 | complete |
| IV | [#22552](https://www.gutenberg.org/files/22552/22552-h/22552-h.htm) | 9 divisions, 805 rows | 452 | complete |
| V | [#41967](https://www.gutenberg.org/files/41967/41967-h/41967-h.htm) | 10 divisions, 863 rows | 451 | complete |
| VI | [#42186](https://www.gutenberg.org/files/42186/42186-h/42186-h.htm) | 10 divisions, 880 rows | 568 | complete |
| VII | [#42694](https://www.gutenberg.org/files/42694/42694-h/42694-h.htm) | 11 divisions, 737 rows | 491 | complete |
| VIII | [#43311](https://www.gutenberg.org/files/43311/43311-h/43311-h.htm) | 14 divisions, 969 rows | 456 | complete |
| IX | [#42662](https://www.gutenberg.org/files/42662/42662-h/42662-h.htm) | 34 divisions, 1,438 rows | 33 | complete |
| X | [#42141](https://www.gutenberg.org/files/42141/42141-h/42141-h.htm) | 25 divisions, 1,843 rows | 31 | complete |
| XI | [#42744](https://www.gutenberg.org/files/42744/42744-h/42744-h.htm) | 29 divisions, 1,766 rows | 0 | complete |
| XII | [#39335](https://www.gutenberg.org/files/39335/39335-h/39335-h.htm) | 29 divisions, 1,625 rows | 15 | complete |
| XIII | [#39876](https://www.gutenberg.org/files/39876/39876-h/39876-h.htm) | 27 divisions, 1,531 rows | 5 | complete |
| XIV | [#30602](https://www.gutenberg.org/files/30602/30602-h/30602-h.htm) | 29 divisions, 1,379 rows | 31 | complete |
| XV | [#39877](https://www.gutenberg.org/files/39877/39877-h/39877-h.htm) | 32 divisions, 1,195 rows | 0 | complete |
| XVI | [#40189](https://www.gutenberg.org/files/40189/40189-h/40189-h.htm) | 23 divisions, 1,158 rows | 4 | complete |
| XVII | [#29332](https://www.gutenberg.org/files/29332/29332-h/29332-h.htm) | 28 divisions, 1,371 rows | 10 | complete |
| XVIII | [#26859](https://www.gutenberg.org/files/26859/26859-h/26859-h.htm) | 24 divisions, 1,452 rows | 45 | complete |
| XIX | [#24490](https://www.gutenberg.org/files/24490/24490-h/24490-h.htm) | 26 divisions, 1,646 rows | 22 | complete |

The HTML files match the SHA-256 hashes in [sources.ts](sources.ts). We have not collated them against images of the printings.

[What each tome contains](TOMES.md) lists its divisions and what its transcription changed.

## Read and cite

From the repository root:

```sh
bun install --frozen-lockfile
export READER=french-history
bun run fetch
bun run data
bun run pack french-history
bun run dev
```

Each tome is a collection. Read the English beside the French in the **Parallel** layout, and switch divisions with **Contents**. Cite by division and local row number, not printed page: `Mich. I Préf. 9` opens `#/french-history/read/michelet-t1-preface-1869?cite=9`, `Mich. II.2.3 1` opens `#/french-history/read/michelet-t2-l2-c3?cite=1`, and `Mich. II.3 1` opens `#/french-history/read/michelet-t2-l3?cite=1`.

Every French word opens its lemma, grammar and Wiktionary entry. UDPipe 2 tagged them ([tools/tag.ts](tools/tag.ts), one paragraph per printed line, the tags pinned by SHA-256 in [sources.ts](sources.ts)) and no one has checked them word by word. Numbers in figures and the note calls are not words. Tome I’s preface ¶¶1–9 and “Celtes et Ibères” ¶¶1–3 also carry hand-written notes on what words mean there ([words.ts](words.ts)). Search covers both languages throughout the translated text. Use **n** after the English to open a note. Michelet’s numbered notes have French and English, including continuations and tables. Reader’s notes are labelled separately.

To add a later tome, follow [Continuing the Michelet translation](CONTINUING.md).

## Review and revise

The English for tome I has had a second AI-assisted comparison against the pinned French: 1,004 rows, ten book and chapter rubrics, and 392 blocks in the 318 notes. Corrections included the placement of note calls, quoted speakers and the distinction between *les Gaules* (territory) and *les Gaulois* (people). Neither the translation nor the word help has had independent human review. A change to the French rows needs their tome tagged again: `bun corpora/fra/french-history/tools/tag.ts N`, then pin the SHA-256 it prints, run `bun corpora/fra/french-history/tools/lemmas.ts` (the lemmas the tagger made up, in [data/lemmas.tsv](data/lemmas.tsv)) and `bun run fetch --kaikki` (the French Wiktionary extract the French readers share).

Each translated division of tomes II–XIX has had one AI-assisted check against the pinned French; from tome IV, a further agent also rechecks about a tenth of the checked parts. The review records, [REVIEW.md](REVIEW.md) for tome II and `REVIEW-tome-N.md` from tome III on, such as [tome V’s](REVIEW-tome-5.md), list the corrections and doubtful readings.

When reviewing a passage, compare clauses, negations, quotations, citations and changes of speaker. Keep doubtful readings for collation rather than silently correcting them.

- **Voice:** France is *she*. Keep “July” and explain 1830 in a note. *Sources primitives* are “original sources”; *résurrection* is “resurrection.” Listen for the turn from solemnity to wit at the end of preface ¶9.
- **Historical distance:** distinguish Michelet’s *Galls* from *Gaulois* (“Gauls”). Keep his *race* and explain his categories outside his prose. Translate ancient authorities as he quotes them in French; retain the Greek or Latin when he gives it.
- **Names:** use the forms already in the English: Louis the Pious, Lothair, Charles the Bald, Northmen (*Northmans*), Carolingians (*Carlovingiens*), Austrasia, Germania (*Germanie*) beside Germany (*Allemagne*).
- **Editing:** change the matching [row](data/) or note block (`data/michelet-tN-notes.json`), not its slug, ID or number. English rubrics in [site.ts](site.ts) match French in [volume.ts](volume.ts).
- **Checking:** rerun `bun run data`, `bun test corpora/fra/french-history` and `bun run pack french-history`. Revisit a citation, a gloss and a continued note in the app. Record the witness, reviewer, ranges and unresolved readings before marking a range reviewed.
