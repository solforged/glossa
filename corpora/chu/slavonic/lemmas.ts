// The lemma the reader shows for the treebank's: without PROIEL's homograph number (ꙗко#1), with the Cyrillic е where
// the treebank typed a Latin e (четꙑрe), and capitalized for a name (исоусъ → Исоусъ), as Wiktionary spells names.
export function lemmaOf(lemma: string, upos: string): string {
  const shown = lemma.replace(/#\d+$/u, "").replace(/e/gu, "е");
  return upos === "PROPN" ? shown.charAt(0).toUpperCase() + shown.slice(1) : shown;
}
