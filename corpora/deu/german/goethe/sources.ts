// Pinned upstream sources for Johann Wolfgang von Goethe's Faust I.
//
// German text: GerDraCor (German Drama Corpus, CC0 1.0), derived from TextGrid Repository (textgrid:11g5q.0,
// CC BY 3.0 DE) after Erich Trunz's Hamburger Ausgabe, Bd. III (Hamburg: Wegner, 1959).
//
// English translation: Bayard Taylor, Faust: A Tragedy by Johann Wolfgang von Goethe, Translated, in the Original
// Metres (1870–1871), public domain, via Project Gutenberg #14591 (14591-0.txt).

export const DRACOR_COMMIT = "8e244a5e8ffdc56d752bdd4c899aa6aeb5bf49af";

export const GOETHE_SOURCES: Readonly<Record<string, readonly [url: string, sha: string]>> = {
  "goethe-faust-1-de.xml": [
    `https://raw.githubusercontent.com/dracor-org/gerdracor/${DRACOR_COMMIT}/tei/goethe-faust-eine-tragoedie.xml`,
    "0ed7b258f4a4494c06f629be4d75595e1642f9ebf52a387e75b074313bf37f73",
  ],
  "goethe-faust-1-taylor.txt": [
    "https://www.gutenberg.org/files/14591/14591-0.txt",
    "840e94c5694ce6b66ad6e2ebd2ffabea845297bc0cd50604d2587b5c6079791b",
  ],
};

export const GOETHE_MIRRORS: Readonly<Record<string, readonly string[]>> = {
  "goethe-faust-1-taylor.txt": [
    "https://gutenberg.pglaf.org/1/4/5/9/14591/14591-0.txt",
    "https://aleph.pglaf.org/1/4/5/9/14591/14591-0.txt",
    "https://mirrors.xmission.com/gutenberg/1/4/5/9/14591/14591-0.txt",
  ],
};

/** SHA-256 of goethe/data/conllu/faust-1.conllu (updated after `bun corpora/deu/german/goethe/tools/tag.ts`). */
export const FAUST1_CONLLU_SHA = "f5cde6f33a232d16911f22fbcee847875a63f5887f37f793dd3470059b6f9a22";
