// Pinned sources of the Pali reader. Each file is checked against its SHA-256.
//
// The Pali is the Vipassana Research Institute's romanized Tipiṭaka (Chaṭṭha Saṅgāyana edition), its XML at
// https://github.com/VipassanaTech/tipitaka-xml, at one commit: free for non-commercial use, with attribution. The
// Dhammapada is s0502m.mul.
//
// The English of the Dhammapada is F. Max Müller's (Sacred Books of the East, vol. 10, 1881; public domain), as Project
// Gutenberg prints it (ebook 2017). The English of the titles, and of a verse the Pali text has and Müller lacks, was
// written for this reader, as were the word-by-word annotations in data/*.ann.
// The suttas are the Metta Sutta (Sutta Nipāta 1.8, in s0505m), the First Sermon (SN 56.11, s0305m) and the Fire Sermon
// (SN 35.28, s0304m). Their English, typed from the Internet Archive's scans into data/*.tsv, is V. Fausbøll's
// (thesacredbooksoftheeastvol10_202002), T. W. Rhys Davids's (buddhistsuttas00daviuoft) and Henry Clarke Warren's
// (buddhismintransl00warruoft), all public domain; passages in brackets that the translation lacks were written for
// this reader.
//
// The Digital Pāḷi Dictionary (https://github.com/digitalpalidictionary/dpd-db, CC BY-NC-SA 4.0), at one release: the
// build reads an extract kept in data/; `bun corpora/pli/pali/fetch.ts --dpd` rewrites it from the release's database.
//
// Wiktionary's Pali entries (CC BY-SA 4.0), as extracted by kaikki.org: the build reads an extract kept in data/, pinned
// by WIKTIONARY_SHA; `bun corpora/pli/pali/fetch.ts --kaikki` rewrites it from the current dump.

const VRI = "https://raw.githubusercontent.com/VipassanaTech/tipitaka-xml/2533502004c78a9f937d3d7601977d18a9135e3a/romn/";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [url: string, sha: string]>> = {
  "s0502m.mul.xml": [`${VRI}s0502m.mul.xml`, "17bd8e40331d5a90384459f4c00f4f93c6df84c565f9a276f28c117f6f1f94e8"],
  "s0304m.mul.xml": [`${VRI}s0304m.mul.xml`, "82cb012c7f462a46f1d159577d13a5cabf3a8259c7886660d4fd83beee4f4dbb"],
  "s0305m.mul.xml": [`${VRI}s0305m.mul.xml`, "95300f79a48558b66d54e5e0913b526aeda2be88cc3f3f3fd44542419fbebb78"],
  "s0505m.mul.xml": [`${VRI}s0505m.mul.xml`, "4edf85ef43bf3eda6be00d7b5210db4b493cf4323654345fc20fe493a5ebc7c2"],
  "muller.txt": ["https://www.gutenberg.org/cache/epub/2017/pg2017.txt", "f2d09ebf28af0bf87ae7be7635d485b142e6526cb2cc164ba01c74586ff547bb"],
};

export const DPD = {
  url: "https://github.com/digitalpalidictionary/dpd-db/releases/download/v0.4.20261124/dpd.db.tar.xz",
  sha: "2dc01e40edd32e61a0ce3236169de15e972275aee9fa032b2e40a1076eaaa267",
};

export const KAIKKI_URL = "https://kaikki.org/dictionary/Pali/kaikki.org-dictionary-Pali.jsonl";
export const WIKTIONARY_SHA = "b244b2fa5940a27dd76e81be1e88f8fb418d575da078605c38b815b0d81efb23";
