// Lemma and morphology repairs for UDPipe 2 (french-gsd-ud-2.17-251125) on Michelet's French. Fustel de Coulanges's
// reader already repairs the tagger's slips on nineteenth-century literary French and maps older spellings to modern
// Wiktionary headwords; Michelet's narrative past tenses make it invent more lemmas, which data/lemmas.tsv
// (tools/lemmas.ts) maps back to words.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pack } from "../../../packs/fra";
import type { Token } from "../../../scripts/core/conllu";
import type { Repaired } from "../../../scripts/core/udpipe-reader";
import { modernKey as fustelModernKey, repairWord as fustelRepair } from "../french-scholarship/fustel/lib/lemmas";

/** "lemma⇥form" → the word it is. */
const REPAIRS = new Map(readFileSync(join(import.meta.dir, "data", "lemmas.tsv"), "utf8").split("\n").filter(Boolean)
  .map((line) => {
    const [lemma, form, to] = line.split("\t") as [string, string, string];
    return [`${lemma}\t${form}`, to] as const;
  }));

export function repairWord(word: Token): Repaired {
  const repaired = fustelRepair(word);
  const lemma = REPAIRS.get(`${repaired.lemma}\t${pack.fold(word.form)}`);
  return lemma ? { ...repaired, lemma } : repaired;
}

/**
 * The Wiktionary key to try first for a folded lemma, when the author's spelling is not the modern one: Fustel's, and
 * the grave that has since replaced the acute of siége, piége and desséchement.
 */
export function modernKey(folded: string): string | undefined {
  const key = fustelModernKey(folded) ?? folded.replace(/é(?=ges?$|chement)/u, "è");
  return key === folded ? undefined : key;
}
