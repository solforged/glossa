// English labels for Old Church Slavonic morphology (src/lang/ud.ts), as scripts/core/proiel-morph.ts derives it
// from the PROIEL treebank's tags. PROIEL's weak and strong adjectives are Old Church Slavonic's long (definite,
// добрꙑи) and short (добръ) forms; its subjunctive is the conditional (би, бисте). Tense=Res is the resultative
// participle in -лъ, which forms the perfect with бꙑти.
import { udDescriber } from "../../src/lang/ud";

export const describeMorph = udDescriber("Old Church Slavonic", {
  Strength: { Weak: "long", Strong: "short" },
  Mood: { Sub: "conditional" },
});
