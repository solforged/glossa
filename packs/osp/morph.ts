// English labels for Old Spanish morphology: UD's word classes and features (src/lang/ud.ts) as the Cid's tagging
// gives them (corpora/osp/spanish/data/ANNOTATION.md). Spanish grammar names two tenses its own way: Tense=Past is the
// preterite (fabló), Tense=Pqp the old pluperfect indicative in -ra (pararan, 'had arranged'). The future subjunctive
// (fuéredes) is Mood=Sub with Tense=Fut, the conditional (podrié) Mood=Cnd; the gerund (llorando) is VerbForm=Ger,
// as in the UD Spanish treebanks.
import type { MorphLabel } from "../../src/lang/types";
import { udDescriber } from "../../src/lang/ud";
import { parseMorph } from "../../src/lib/morph";

const finite = udDescriber("Old Spanish", { Tense: { Past: "preterite", Pqp: "pluperfect" }, VerbForm: { Ger: "gerund" } });
// A participle's Tense=Past is the past participle's, not the preterite's.
const participle = udDescriber("Old Spanish");

export const describeMorph = (morph: string): MorphLabel =>
  (parseMorph(morph).feats.VerbForm?.includes("Part") ? participle : finite)(morph);
