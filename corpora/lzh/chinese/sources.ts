// Pinned sources the Classical Chinese reader's collections share: the Unicode Unihan database 18.0.0 (kDefinition,
// kMandarin, kCantonese, variant relations; Unicode Terms of Use). The archive is not pinned, its two members are.
// Each collection pins its own texts (corpora/lzh/chinese/<collection>/sources.ts); the Kyoto University Treebank for
// Classical Chinese, which five of them take their words from, the Wiktionary extract and the Wikisource addresses are
// pinned in packs/lzh/build/sources.ts. Each file is checked against its SHA-256 after download.

export const UNICODE_VERSION = "18.0.0";
const UNIHAN_URL = `https://www.unicode.org/Public/${UNICODE_VERSION}/ucd/Unihan.zip`;

/** Where the build reads Unihan's readings and variants, relative to a reader's cache. */
export const UNIHAN_FILES = { readings: "unihan-readings.txt", variants: "unihan-variants.txt" } as const;

/** The two Unihan files as scripts/core/fetch.ts pins them: archive URL, SHA-256 of the member, member. */
export const SOURCES: Readonly<Record<string, readonly [url: string, sha: string, member: string]>> = {
  [UNIHAN_FILES.readings]: [UNIHAN_URL, "9d39995b5de714e8ce93716ed5d15eaa0792d68e407cdf8a0add2893b8f4150b", "Unihan_Readings.txt"],
  [UNIHAN_FILES.variants]: [UNIHAN_URL, "4ccfd34b08ac7b9c14353f6668ba43e3796d85c4cdce7952b635be16015aafa2", "Unihan_Variants.txt"],
};
