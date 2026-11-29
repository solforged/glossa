// Pinned sources for the Gothic Bible edition. Each file is checked against its SHA-256 after download.
//
// PROIEL's Gothic Bible (Michael Frotscher, Corinna Scheungraber, Marek Majer and others; PROIEL XML, CC BY-NC-SA 4.0
// by the file's own <license-url>): Streitberg's text (Die gotische Bibel, 1919) as the Wulfila Project (Tom De Herdt,
// Antwerp) digitized it, with every sentence's annotation reviewed. PROIEL's Greek New Testament is read for the lemmas
// of the Greek tokens the Gothic tokens are aligned with. Both use the Syntacticus commit pinned for Codex Marianus,
// which also supplies the King James Version and Dodson's lexicon.
//
// Wiktionary's Gothic entries (CC BY-SA 4.0), as extracted by kaikki.org: the build reads an extract kept in
// data/wiktionary.jsonl, pinned here; `bun corpora/got/gothic/fetch.ts --kaikki` rewrites it from the current dump.
import { MIRRORS as SLAVONIC_MIRRORS, PROIEL_COMMIT, SOURCES as SLAVONIC } from "../../chu/slavonic/sources";

export { PROIEL_COMMIT };
const PROIEL = `https://raw.githubusercontent.com/syntacticus/syntacticus-treebank-data/${PROIEL_COMMIT}/proiel`;

export const KAIKKI_URL = "https://kaikki.org/dictionary/Gothic/kaikki.org-dictionary-Gothic.jsonl";
/** SHA-256 of data/wiktionary.jsonl. */
export const WIKTIONARY_SHA = "7b66eba0856c6c3fa3bdf9c1c14d927ecafe242871e4437cd5c05212a9800262";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  "proiel/gothic-nt.xml": [`${PROIEL}/gothic-nt.xml`, "32ec900ddf6c56d3c55604ed503050ffdbf0ebf2894d37962259d32d5e4ce5fa"],
  "proiel/greek-nt.xml": SLAVONIC["proiel/greek-nt.xml"]!,
  "kjv.txt": SLAVONIC["kjv.txt"]!,
  "dodson.xml": SLAVONIC["dodson.xml"]!,
};

export const MIRRORS: Readonly<Record<string, readonly string[]>> = SLAVONIC_MIRRORS;
