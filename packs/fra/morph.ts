// English labels for Modern French UD morphology (src/lang/ud.ts), matching UD_French-GSD conventions.
import { udDescriber } from "../../src/lang/ud";

export const describeMorph = udDescriber("French", {
  PronType: { Exc: "exclamative", Prs: "personal" },
});
