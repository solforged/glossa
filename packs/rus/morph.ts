// English labels for Modern Russian UD morphology (src/lang/ud.ts), matching UD_Russian-SynTagRus conventions.
// Russian Case=Loc is the prepositional case, and Voice=Mid marks reflexive (-ся/-сь) verbs.
import { udDescriber } from "../../src/lang/ud";

export const describeMorph = udDescriber("Russian", {
  Case: { Loc: "prepositional" },
  Voice: { Mid: "reflexive" },
  NameType: { Prs: "personal name", Com: "" },
  NumForm: { Combi: "written in digits" },
});
