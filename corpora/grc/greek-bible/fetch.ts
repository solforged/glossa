// Downloads the Greek Bible reader's pinned sources into .cache/sources/greek-bible, each collection's under its id
// (<collection>/sources.ts), and the dictionaries it shares with the Ancient Greek reader into that reader's cache,
// .cache/sources/greek. Each file is checked against its SHA-256. Checks the Wiktionary extract the Ancient Greek
// readers share (packs/grc/data); with --kaikki, rewrites it for the lemmas of all of them (packs/grc/build/wiktionary.ts).
// Exports this reader's lemmas for that rewrite.
import { join } from "node:path";
import { GRC_BIBLE_DICTIONARIES } from "../../../packs/grc/build/sources";
import { keepWiktionary } from "../../../packs/grc/build/wiktionary";
import { fetchPinned, sharedWiktionaryKeys } from "../../../scripts/core/fetch";
import { cached } from "./common";
import { fixWord } from "./septuagint/annotation";
import { BOOKS as OLD_TESTAMENT } from "./septuagint/books";
import { readLxxMorph } from "./septuagint/lib/lxxmorph";
import { lxxMorphFile, SOURCES as SEPTUAGINT } from "./septuagint/sources";
import { BOOKS as NEW_TESTAMENT } from "./new-testament/books";
import { readBook } from "./new-testament/lib/tischendorf";
import { MIRRORS, SOURCES as NEW_TESTAMENT_SOURCES, tischendorfFile } from "./new-testament/sources";

/** The lemmas of both Testaments, for the Ancient Greek readers' shared Wiktionary extract. */
export async function wiktionaryKeys(): Promise<Set<string>> {
  const lemmas = new Set<string>();
  const septuagint = cached("septuagint");
  for (const book of OLD_TESTAMENT) {
    for (const verse of readLxxMorph(await septuagint(lxxMorphFile(book.file)), book.file)) {
      for (const word of verse.words) lemmas.add(fixWord(book.file, verse.ref, word).lemma);
    }
  }
  const newTestament = cached("new-testament");
  for (const book of NEW_TESTAMENT) {
    for (const word of readBook(await newTestament(tischendorfFile(book.file)), book.file)) lemmas.add(word.lemma);
  }
  return lemmas;
}

const prefixed = <T>(collection: string, pins: Readonly<Record<string, T>>): [string, T][] =>
  Object.entries(pins).map(([rel, pin]) => [join(collection, rel), pin]);

/**
 * The downloads and the extract's check or rewrite. Not awaited at the top level: the rewrite imports every Ancient
 * Greek reader's fetch.ts (sharedWiktionaryKeys), this one included, which must have finished evaluating by then.
 */
async function main(): Promise<void> {
  const force = process.argv.includes("--force");
  await fetchPinned({
    reader: "greek-bible",
    sources: Object.fromEntries([...prefixed("septuagint", SEPTUAGINT), ...prefixed("new-testament", NEW_TESTAMENT_SOURCES)]),
    mirrors: Object.fromEntries(prefixed("new-testament", MIRRORS)),
  }, force);
  await fetchPinned({ reader: "greek", sources: GRC_BIBLE_DICTIONARIES }, force);
  await keepWiktionary(() => sharedWiktionaryKeys("grc"), process.argv.includes("--kaikki"), force);
}

if (import.meta.main) void main();
