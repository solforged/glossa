// Looks words up in Steingass, for choosing lemmas while annotating: `bun corpora/shahnameh/tools/lookup.ts <word>…`
// prints each entry whose headword folds like the word (packs/fas/spelling.ts), with its transliteration and the start
// of its definitions. `--full` prints whole entries.
import { join } from "node:path";
import { Steingass } from "../../../../../packs/fas/build/steingass";
import { CACHE } from "../fetch";
import { DERIVED } from "../sources";

const full = process.argv.includes("--full");
const steingass = new Steingass(join(CACHE, DERIVED.steingass));
const plain = (html: string): string => html.replace(/<[^>]*>/gu, "");
for (const word of process.argv.slice(2).filter((arg) => !arg.startsWith("--"))) {
  const entries = steingass.lookup(word);
  if (!entries.length) console.log(`${word}: —`);
  for (const entry of entries) {
    const section = entry.article.sections[0]!;
    const text = plain(section.text ?? "");
    console.log(`${word}: ${entry.head} ${plain(section.grammar ?? "")} — ${full ? text : text.slice(0, 160)}`);
  }
}
