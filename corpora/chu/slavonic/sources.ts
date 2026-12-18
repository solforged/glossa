// Pinned sources for the Codex Marianus edition. Each file is checked against its SHA-256 after download.
//
// PROIEL's Codex Marianus (Hanne Martine Eckhoff, Marek Majer and others; PROIEL XML, CC BY-NC-SA 4.0 by the file's own
// <license-url>): Jagić's Cyrillic transcription of the Glagolitic manuscript (1883), from the Corpus Cyrillo-
// Methodianum Helsingiense, with every sentence's annotation reviewed. PROIEL's Greek New Testament (Tischendorf's
// text, same licence) is read only for the lemmas of the Greek tokens the Marianus's tokens are aligned with. Both as
// Syntacticus republishes them, at the commit the Old English edition's ISWOC files come from.
//
// The King James Version (Project Gutenberg #10) is the Old English edition's file and pin. Jeffrey Dodson's lexicon of
// the Greek New Testament (public domain; CC0 in the Biblical Humanities repository's TEI) glosses the Greek.
//
// Wiktionary's Old Church Slavonic entries (CC BY-SA 4.0), as extracted by kaikki.org: the build reads an extract kept
// in data/wiktionary.jsonl, pinned here; `bun corpora/chu/slavonic/fetch.ts --kaikki` rewrites it from the current dump.
import { ISWOC_COMMIT, MIRRORS as OLD_ENGLISH_MIRRORS, SOURCES as OLD_ENGLISH } from "../../ang/oldenglish/sources";

export const PROIEL_COMMIT = ISWOC_COMMIT;
const PROIEL = `https://raw.githubusercontent.com/syntacticus/syntacticus-treebank-data/${PROIEL_COMMIT}/proiel`;

export const KAIKKI_URL = "https://kaikki.org/dictionary/Old%20Church%20Slavonic/kaikki.org-dictionary-OldChurchSlavonic.jsonl";
/** SHA-256 of data/wiktionary.jsonl. */
export const WIKTIONARY_SHA = "6b14b363318596edff699f2b14d22d1908653e6934691b15d7a9dda014c709d9";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  "proiel/marianus.xml": [`${PROIEL}/marianus.xml`, "be58539cdf9282c12eb5a9d5b4a6de17bc9a4d33e84f74c2c8a4283b0252e65e"],
  "proiel/greek-nt.xml": [`${PROIEL}/greek-nt.xml`, "3e3839a7f1a32efc027eb0d0e525b0527354b1979dd01b85f2f8c5236e2e8cc6"],
  "kjv.txt": OLD_ENGLISH["kjv.txt"]!,
  "dodson.xml": [
    "https://raw.githubusercontent.com/biblicalhumanities/Dodson-Greek-Lexicon/74f70358d4acfaf2f980bf2feb58ab7115cbbcbc/dodson.xml",
    "39c6cb8053ef0adeffac7bbec1d1bc4f96c69424f8e6668f19b4244d3f234639",
  ],
};

export const MIRRORS: Readonly<Record<string, readonly string[]>> = { "kjv.txt": OLD_ENGLISH_MIRRORS["kjv.txt"]! };
