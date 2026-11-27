// English labels for Gothic morphology (src/lang/ud.ts), as scripts/core/proiel-morph.ts derives it from the PROIEL
// treebank's tags. PROIEL tags the participle of the past (gabaurans) as perfect; Gothic grammars call it past.
import { udDescriber } from "../../src/lang/ud";

export const describeMorph = udDescriber("Gothic", { Tense: { Perf: "past" } });
