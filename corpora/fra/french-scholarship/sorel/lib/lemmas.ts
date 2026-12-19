// Lemma and morphology repairs for UDPipe 2 (french-gsd-ud-2.17-251125) on Sorel's French. Fustel de Coulanges's
// reader already repairs the tagger's slips on nineteenth-century literary French and maps older spellings to modern
// Wiktionary headwords; Sorel's text needs those repairs, a few of its own, and one more mapping: the 1925 printing
// mostly sets the capital É without its accent (l’Eglise, l’Evangile, l’Ecriture), so a lemma read from such a word
// may lack the accent its headword has.
import type { Token } from "../../../../../scripts/core/conllu";
import type { Repaired } from "../../../../../scripts/core/udpipe-reader";
import { modernKey as fustelModernKey, normalizeLemma as fustelNormalize, repairWord as fustelRepair } from "../../fustel/lib/lemmas";

/** UDPipe French-GSD lemma → corrected French lemma, for slips on Sorel's text. */
const LEMMA_REPAIRS: Readonly<Record<string, string>> = {
  doucx: "doux",
};

export function normalizeLemma(lemma: string, form: string): string {
  const repaired = fustelNormalize(lemma, form);
  return LEMMA_REPAIRS[repaired] ?? repaired;
}

export function repairWord(word: Token): Repaired {
  const repaired = fustelRepair(word);
  return { ...repaired, lemma: LEMMA_REPAIRS[repaired.lemma] ?? repaired.lemma };
}

/** The Wiktionary key to try first for a folded lemma: Fustel's modern spelling, or the accented é of an initial e. */
export function modernKey(folded: string): string | undefined {
  return fustelModernKey(folded) ?? (folded.startsWith("e") ? `é${folded.slice(1)}` : undefined);
}
