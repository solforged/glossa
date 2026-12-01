// Builds The Doctrine of the Mean for the Classical Chinese reader (corpora/lzh/chinese/build.ts)
// as a Kyoto + Legge work (corpora/lzh/chinese/legge.ts).
import type { LemmaState } from "../../../../packs/lzh/build/state";
import { buildLegge } from "../legge";
import { KYOTO_DOC, LEGGE_FILE } from "./sources";

export const build = (state: LemmaState) =>
  buildLegge("zhongyong", [{ slug: "zhongyong", kyotoDoc: KYOTO_DOC, legge: LEGGE_FILE, keyStem: "" }], state);
