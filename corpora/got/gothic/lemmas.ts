// The lemma the reader shows for the treebank's: without PROIEL's homograph number (wisan#1), and with the asterisk
// that marks a form the texts do not attest before the word, where PROIEL writes it after (magan* → *magan).
/** Where the treebank's lemma is a form of the word (azetjam, dative of azeti) or a slip (seiteins for sinteins). */
const CORRECTED: Readonly<Record<string, string>> = {
  _ol_: "bi-faihon", azetjam: "azeti*", Gaumaurjam: "Gaumaurreis*", katile: "katils*", Kaulaussaium: "Kaulaussaius*",
  manaulja: "manauli*", seiteins: "sinteins", "unskaus*": "usskaws*", warai: "wars*",
};

export function lemmaOf(lemma: string): string {
  const bare = lemma.replace(/#\d+$/u, "");
  const shown = CORRECTED[bare] ?? bare;
  return shown.endsWith("*") ? `*${shown.slice(0, -1).replace(/^\*/u, "")}` : shown;
}
