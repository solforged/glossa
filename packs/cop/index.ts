import type { LanguagePack } from "../../src/lang/types";
import { DICTIONARIES } from "./dictionaries";
import { describeMorph } from "./morph";
import { transliterate } from "./script";
import { fold, searchKey } from "./spelling";

export const pack: LanguagePack = {
  code: "cop",
  name: "Coptic",
  fold,
  searchKey,
  describeMorph,
  dictionaries: DICTIONARIES,
  readingAid: {
    label: "Reading",
    modes: [{ id: "off", label: "Plain" }, { id: "translit", label: "Translit" }],
    transliterate,
  },
};
