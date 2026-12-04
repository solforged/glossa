// Pinned sources for the Vulgate edition. Each file is checked against its SHA-256 after download.
//
// PROIEL's Vulgate New Testament (Dag Haug and others; PROIEL XML, CC BY-NC-SA 4.0 by the file's own <license-url>):
// the Bible Foundation and On-Line Book Initiative's electronic Vulgate as Perseus published it, without punctuation,
// with every sentence's annotation reviewed. PROIEL's Greek New Testament is read for the lemmas of the Greek tokens
// the Latin tokens are aligned with. Both as Syntacticus republishes them, at the Codex Marianus edition's commit;
// Dodson's lexicon is that reader's file and pin.
//
// eBible.org's Douay-Rheims (the American edition of 1899 of Challoner's revision, public domain) and Clementine
// Vulgate (public domain), a verse to a line. eBible regenerates its zip archives, so the hash pins the text file in
// each (scripts/core/fetch.ts), and the build stops if eBible changes the text.
//
// Wiktionary's Latin entries (CC BY-SA 4.0), as extracted by kaikki.org: the build reads an extract kept in
// data/wiktionary.jsonl, pinned here; `bun corpora/lat/vulgate/fetch.ts --kaikki` rewrites it from the current dump.
//
// The Clementine verses the treebank lacks, the whole Old Testament among them, are tagged once by UDPipe
// (tools/tag.ts, model below), whose output the service marks CC BY-NC-SA, and kept gzipped in data/clementine/,
// pinned here.
//
// The Old Testament's alignment with the Septuagint (tools/septuagint.ts), made once from lxx-morph's analysis of
// Rahlfs's Septuagint (Seth Kushniryk, CC BY 4.0) as the Greek Bible reader's Septuagint corrects it, with the glosses
// of its Greek lemmas from the Middle Liddell (CC BY-SA 4.0) and the LSJ: kept gzipped in data/septuagint.json.gz,
// pinned here.
//
// The Old Testament's alignment with the Hebrew (tools/hebrew.ts), made once from the Westminster Leningrad Codex
// (public domain) with the Open Scriptures Hebrew Bible's lemmas (CC BY 4.0), as the Hebrew Bible edition reads them, and the
// glosses of its lemmas from Brown–Driver–Briggs or else the lexical index (public domain; the Open Scriptures Hebrew
// Lexicon's encoding, CC BY 4.0): kept gzipped in data/hebrew.json.gz, pinned here.
import { PROIEL_COMMIT, SOURCES as SLAVONIC } from "../../chu/slavonic/sources";

export { PROIEL_COMMIT };
const PROIEL = `https://raw.githubusercontent.com/syntacticus/syntacticus-treebank-data/${PROIEL_COMMIT}/proiel`;

export const DOUAY = "douay-rheims.txt";
export const CLEMENTINE = "clementine.txt";
export const MODEL = "latin-proiel-ud-2.17-251125";

export const KAIKKI_URL = "https://kaikki.org/dictionary/Latin/kaikki.org-dictionary-Latin.jsonl";
/** SHA-256 of data/wiktionary.jsonl. */
export const WIKTIONARY_SHA = "6cd1ba8cd2e2d0acc6edf5f55a2debacf02095dc2a2abfdf6324d85f1b1e2a05";
/** SHA-256 of the CoNLL-U of data/clementine/, unzipped and joined in the order of the files' names. */
export const CLEMENTINE_SHA = "2132afecfe6884f45fb4fc97c6c8d289b14e3c9417ac092c3036958eda924f1b";
/** SHA-256 of data/septuagint.json.gz, unzipped. */
export const SEPTUAGINT_SHA = "f75c0d9189d352d184d45d3eb5335db2421a326b562f99912f10a1bbb5b5e078";
/** SHA-256 of data/hebrew.json.gz, unzipped. */
export const HEBREW_SHA = "26275176c12163ef0a3edd0eff434c4a4500b625a6b0f9004aa62327d9961dba";

/** Cache path → [URL, SHA-256] or [zip URL, SHA-256 of the member, member]. */
export const SOURCES: Readonly<Record<string, readonly [url: string, sha: string, member?: string]>> = {
  "proiel/latin-nt.xml": [`${PROIEL}/latin-nt.xml`, "8622b5af6c6e0effc86e64a43a859b959437c305b40fcab32fc93576e5ebe07d"],
  "proiel/greek-nt.xml": SLAVONIC["proiel/greek-nt.xml"]!,
  "dodson.xml": SLAVONIC["dodson.xml"]!,
  [DOUAY]: [
    "https://ebible.org/Scriptures/engDRA_vpl.zip", "f2d88fa8f8c5bf4939f6eba25ff406b6c196e8e3b8e9c0f029e57b2082300dc0",
    "engDRA_vpl.txt",
  ],
  [CLEMENTINE]: [
    "https://ebible.org/Scriptures/latVUC_vpl.zip", "41de172765e2209386d273d352695df54dc2ac85a8ce522fd807f52f6e3fc398",
    "latVUC_vpl.txt",
  ],
};
