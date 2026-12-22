import type { LanguagePack } from "../../src/lang/types";
import { DICTIONARIES } from "./dictionaries";
import { describeMorph } from "./morph";
import { fold, searchContext, searchKey } from "./spelling";

export const pack: LanguagePack = {
  code: "pi",
  name: "Pali",
  fold,
  searchKey,
  searchContext,
  describeMorph,
  dictionaries: DICTIONARIES,
};
