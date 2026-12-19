# Parser scorecard pilot

Given a generated work and a labelled source line, does the word card’s analysis agree with the label? This pilot checks 136 written words in six passage stretches. The labels in [pilot.json](pilot.json) were drafted by an AI from the displayed text **without seeing the generated analyses**. They have not been adjudicated by language experts. The passages already supply annotations to the build: this tests the resulting reader, not a trained parser on unseen text.

```sh
for reader in latin sanskrit muqaddimah; do
  READER=$reader bun run fetch && READER=$reader bun run data || exit 1
done
bun scripts/eval-parser.ts eval/parser/pilot.json
bun test scripts/eval-parser.test.ts
```

Use `--generated PATH` for a different output directory. The scorer exits nonzero for missing files, bad analysis references or source words that no longer align. Label disagreements are reported, not treated as build failures.

## Passages and baseline

| Printed source and annotation | Written words with all first-choice lemmas correct, in order | First-choice lemma, by grammatical word | POS | Requested features |
|---|---:|---:|---:|---:|
| [Greenough / LASLA](../../corpora/lat/latin/vergil/sources.ts), *Aeneid* 1.1–4 and 1.8–11 | 52/53 | 56/57 | 48/52 | 118/143 |
| [Besant / DCS](../../corpora/san/sanskrit/gita/sources.ts), *Gītā* 1.1–2 and 2.22–23 | 43/46 | 57/60 | 40/47 | 119/129 |
| [OpenITI Shaḥāda/Zakkār / project CoNLL-U](../../corpora/muqaddimah/sources.ts), *Muqaddima*, preface §3 and start of §5 | 27/37 | 39/49 | 34/42 | 56/89 |

These are agreement counts from freshly generated works, not accuracy estimates. Every written word had the expected **number** of parts, including 28 split words. POS and features use one candidate: the first with an accepted lemma. A feature with several possible values gets credit if it includes the expected value. Missing features and abstentions remain in the denominator.

## Adjudicate before fixing the parsers

- Latin *insignem*: the build gives `īnsīgnis`, while the fixture allows `īnsignis` and `insignis`. A macron disagreement is not evidence for a wrong lexeme.
- Sanskrit *kimakurvata*: the expected first lemma is `kim`; DCS gives `ka`. The reference needs a policy on citation forms before this counts as an error.
- Arabic *وفقه*: the fixture accepts `وَفَّقَ` and `وفق`; the build gives `وَفَّق`. Some misses reflect headword vocalization, not word sense. Do not strip all marks to raise agreement: the reader [uses vowels to distinguish lemmas](../../packs/ara/spelling.ts). Other disagreements, such as the headword of *الركائب*, need lexical review.

To add a line, copy its reader, work slug, row citation, side and zero-based unit/line indices. List displayed written words in order; set `prefix: true` only to stop partway through a long line. Within each word, `parts` lists grammatical words in order; `lemmas` within one part lists acceptable alternatives, not compound members. Specify only POS and features the reviewer can defend. Comparison uses Unicode NFC, not search folding.

Use the [blind review worksheets and return instructions](review.md) for independent adjudication, then freeze a second sample before tuning. This pilot does not check translation alignment, dictionary senses, or packed SQLite rows.
