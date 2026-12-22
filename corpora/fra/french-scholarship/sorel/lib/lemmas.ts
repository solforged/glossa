// Lemma and morphology repairs for UDPipe 2 (french-gsd-ud-2.17-251125) on Sorel's French. Fustel de Coulanges's
// reader already repairs the tagger's slips on nineteenth-century literary French and maps older spellings to modern
// Wiktionary headwords; Sorel's text needs those repairs and one more mapping: the 1925 printing
// mostly sets the capital É without its accent (l’Eglise, l’Evangile, l’Ecriture), so a lemma read from such a word
// may lack the accent its headword has.
import { modernKey as fustelModernKey } from "../../fustel/lib/lemmas";

export { normalizeLemma, repairWord } from "../../fustel/lib/lemmas";

/** The Wiktionary key to try first for a folded lemma: Fustel's modern spelling, or the accented é of an initial e. */
export function modernKey(folded: string): string | undefined {
  return fustelModernKey(folded) ?? (folded.startsWith("e") ? `é${folded.slice(1)}` : undefined);
}
