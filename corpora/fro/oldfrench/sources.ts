// Pinned sources for the Old French reader. Each file is checked against its SHA-256.
//
// The text of the Chanson de Roland is Gérard Moignet's (Paris, Bordas, 1972) as the Base de français médiéval
// publishes it, under CC BY-NC-SA 3.0, extracted from its PDF by tools/moignet.py into data/moignet.txt, pinned by
// MOIGNET_SHA.
//
// Lemmas, word classes and the few morphological features are those of UD_Old_French-PROFITEROLE, a treebank of the
// same text. Its LICENSE.txt says CC BY-SA 4.0 and its README CC BY-NC-SA 3.0; the stricter is assumed.
//
// C. K. Scott-Moncrieff's translation, The Song of Roland (1919; public domain), from Project Gutenberg (ebook 391).
//
// Aucassin et Nicolette is Mario Roques's text (Paris, Champion, 1929) as the Base de français médiéval publishes it,
// under the Licence Ouverte, extracted from https://txm-bfm.huma-num.fr/txm/pdf/aucassin.pdf by tools/roques.py into
// data/aucassin.txt, pinned by AUCASSIN_SHA; its lemmas are the treebank's. Andrew Lang's translation (1887; public
// domain) is Project Gutenberg's ebook 1578.
//
// Wiktionary's Old French entries, and its French entries for the lemmas that have none (CC BY-SA 4.0), as extracted by
// kaikki.org: the build reads extracts kept in data/, pinned by their SHAs; `bun corpora/fro/oldfrench/fetch.ts
// --kaikki` rewrites them from the current dumps.

const TREEBANK = "https://raw.githubusercontent.com/UniversalDependencies/UD_Old_French-PROFITEROLE/" +
  "c6f36275c8750634ba6e4dab7bcac0f421ab7fe0/";

export const TREEBANK_FILES = ["dev", "test", "train"].map((part) => `fro_profiterole-ud-${part}.conllu`);

export const KAIKKI_URL = "https://kaikki.org/dictionary/Old%20French/kaikki.org-dictionary-OldFrench.jsonl";
export const KAIKKI_FR_URL = "https://kaikki.org/dictionary/French/kaikki.org-dictionary-French.jsonl";
/** SHA-256 of data/wiktionary.jsonl. */
export const WIKTIONARY_SHA = "424a359d165a32db47cdd49f8ebc3406d5c96e8398f6a059df09c88e32f00184";
/** SHA-256 of data/wiktionary-fr.jsonl. */
export const WIKTIONARY_FR_SHA = "c100972963d016b746a18e44292cd113c7957e4c80cb1cc7b9f8859b43efd38b";
/** SHA-256 of data/moignet.txt. */
export const MOIGNET_SHA = "ef7c2c5c7508d26cfe2f1c03b9053c7fd5b92b2d6e6f98e10fe351e7dfc7072c";

/** SHA-256 of data/aucassin.txt. */
export const AUCASSIN_SHA = "33c75784450dc973e80b0dce0942ce1ea2462f3976c4dcd3269674c894cfa9f0";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [TREEBANK_FILES[0]!]: [TREEBANK + TREEBANK_FILES[0], "b21906a0c4cbb946f02d8baa855dea5db67867fa7ac7c7cea4e1fc43cfcb9fb6"],
  [TREEBANK_FILES[1]!]: [TREEBANK + TREEBANK_FILES[1], "0f55fec2f8c13a32747a9be9b10688e5d0ae8d53a13ab4f381ec459d531e2319"],
  [TREEBANK_FILES[2]!]: [TREEBANK + TREEBANK_FILES[2], "e8dee1e24558ac998c1cc136cafad81883190eb4cb58f3ebdfea101877c2aedc"],
  "scott-moncrieff.txt": ["https://www.gutenberg.org/cache/epub/391/pg391.txt",
    "5d65c011d753c05d38930798f14b1dc8bff037b609757607f3b654c8932d1c57"],
  "lang.txt": ["https://www.gutenberg.org/cache/epub/1578/pg1578.txt",
    "c1fb1a320295df613eb4ee39954cab88314acf8a8f5eeab3464b4bc44c42b291"],
};
