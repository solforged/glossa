// The lemma the reader shows for the treebank's: without PROIEL's homograph number (wisan#1), and with the asterisk
// that marks a form the texts do not attest before the word, where PROIEL writes it after (magan* → *magan).
export function lemmaOf(lemma: string): string {
  const shown = lemma.replace(/#\d+$/u, "");
  return shown.endsWith("*") ? `*${shown.slice(0, -1).replace(/^\*/u, "")}` : shown;
}
