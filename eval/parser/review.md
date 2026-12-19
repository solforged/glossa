# Blind review of the parser pilot

Send each reviewer only their language’s worksheet and the cited edition, not `pilot.json`, the word panel or the scorer’s output. The worksheet contains text and locations, not suggested answers. Use spreadsheet import with UTF-8 and text columns so citations like `1.10` retain the final zero.

From the repository root, make the three tab-separated worksheets with `jq`:

```sh
mkdir -p .cache/parser-review
for reader in latin sanskrit muqaddimah; do
  jq -r --arg r "$reader" '
    (["work", "cite", "unit", "line", "word", "surface", "context", "parts", "evidence or uncertainty"] | @tsv),
    (.[] | select(.reader == $r) | . as $p | (.words | map(.surface) | join(" ")) as $context |
      .words | to_entries[] | [$p.work, $p.cite, $p.unit, $p.line, .key, .value.surface, $context, "", ""] | @tsv)
  ' eval/parser/pilot.json > ".cache/parser-review/$reader.tsv"
done
```

## What to return

1. Record your name or agreed reviewer ID, edition and date. `word`, `unit` and `line` count from zero; the context is the sampled stretch, not necessarily the whole sentence. Consult the cited passage before deciding an ambiguous form.
2. In `parts`, give the grammatical words in reading order. For each, note the headword, part of speech and features you can defend. Distinguish two parts from two acceptable readings of one part. Mark uncertain judgements instead of filling them from the reader.
3. State your citation-form policy: Latin vowel length, Sanskrit stem vs. dictionary form, or Arabic vocalization and clitics. Distinguish spelling conventions from genuinely different lexemes. Add a grammar or dictionary reference where the distinction affects the answer.

## After the independent pass

Compare the signed worksheet with the pilot labels *before* looking at parser output. Record each disputed location, reviewer decision and reason; keep unresolved cases visible. Apply agreed changes to a separate reviewed fixture, credit its reviewers and run `bun scripts/eval-parser.ts <reviewed-fixture>`. Do not describe unchanged, unreviewed labels as expert judgements. Freeze a second, unseen sample before tuning on this one.
