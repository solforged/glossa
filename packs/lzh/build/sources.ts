// Pinned sources every Classical Chinese reader shares: the Kyoto University Treebank for Classical Chinese, and the
// Wikisource and kaikki.org addresses the texts and Wiktionary entries come from. Each file is
// checked against its SHA-256 after download (scripts/core/fetch.ts fetchPinned; packs/lzh/build/fetch.ts).
//
// Kyoto University Treebank for Classical Chinese, as released in UD_Classical_Chinese-Kyoto (Universal Dependencies
// v2.18, commit below): lemma, UPOS, XPOS, features, English gloss and dependency relation for every token, spread over
// the treebank's train, dev and test files. The repository's README metadata says "PD" while its LICENSE.txt says
// CC BY-SA 4.0; the readers follow the licence file. The underlying text is Kanripo (CHANT).
//
//
// Wiktionary's Chinese entries (CC BY-SA 4.0 and GFDL) as extracted by Wiktextract and published by kaikki.org, reduced
// to the headwords and characters of every Chinese text (packs/lzh/data/wiktionary.jsonl). kaikki.org republishes its
// dump weekly, so the dump is not pinned, the extract is: `fetch --kaikki` rewrites it and prints the new hash.
import { join } from "node:path";

export const KYOTO_COMMIT = "59ee9e05a0ad55514e03b443411e69f45af64b7e";

/** Treebank file → SHA-256 of the file at KYOTO_COMMIT. */
export const KYOTO_FILES: Readonly<Record<string, string>> = {
  "lzh_kyoto-ud-train.conllu": "ce1202b74d176440a8a94d959e7ccd22496de49c80ca70bcda283bbc49191b68",
  "lzh_kyoto-ud-dev.conllu": "b67614202e30006f9cada1abccbd8f04371f50bd9821791db4c3932a3fd6b3a7",
  "lzh_kyoto-ud-test.conllu": "e492ba5f5054ee560c33197e1681a5c18c3f21adff7dca82be3ed4af09cbf1e5",
  "LICENSE.txt": "899b1804a12ebc090b96339614eede1b64b686721b650a71430b55b5235f7f79",
};
export const kyotoUrl = (file: string): string =>
  `https://raw.githubusercontent.com/UniversalDependencies/UD_Classical_Chinese-Kyoto/${KYOTO_COMMIT}/${file}`;

export const KAIKKI_CHINESE_URL = "https://kaikki.org/dictionary/Chinese/kaikki.org-dictionary-Chinese.jsonl";

/** A page of Chinese Wikisource at an exact revision, as wikitext. */
export const wikisourceRawUrl = (revid: number): string =>
  `https://zh.wikisource.org/w/index.php?oldid=${revid}&action=raw`;

/** A page of English Wikisource at an exact revision, as wikitext. */
export const enWikisourceRawUrl = (revid: number): string =>
  `https://en.wikisource.org/w/index.php?oldid=${revid}&action=raw`;

/** The Chinese Wiktionary extract kept in the repository, and its SHA-256. */
export const WIKTIONARY = join(import.meta.dir, "..", "data", "wiktionary.jsonl");
export const WIKTIONARY_SHA = "1e3834a9de1edfac24b7cea568adf6302f11f393f281e0b62857f09b38bf652b";
