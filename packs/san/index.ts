import type { LanguagePack } from "../../src/lang/types";
import { DICTIONARIES } from "./dictionaries";
import { GLOSSES } from "./glosses";
import { describeMorph } from "./morph";
import { iastToDevanagari } from "./script";
import { fold, searchContext, searchKey } from "./spelling";

export const pack: LanguagePack = {
  code: "sa-Latn",
  name: "Sanskrit",
  fold,
  searchKey,
  searchContext,
  describeMorph,
  dictionaries: DICTIONARIES,
  glosses: GLOSSES,
  scriptLabel: "IAST",
  scripts: [{ id: "deva", label: "देवनागरी", tag: "sa-Deva", convert: iastToDevanagari }],
  defaultScript: "deva",
};
