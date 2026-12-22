import type { LanguagePack } from "../../src/lang/types";
import { DICTIONARIES } from "./dictionaries";
import { describeMorph, explainForm } from "./morph";
import { fold, searchKey } from "./spelling";

export const pack: LanguagePack = {
  code: "egy-Latn",
  name: "Egyptian",
  fold,
  searchKey,
  describeMorph,
  explainForm,
  dictionaries: DICTIONARIES,
  // The text is the transliteration, which has every word; the hieroglyphs above it lack what the editor restored.
  readingAid: {
    label: "Writing",
    modes: [{ id: "off", label: "Transliteration" }, { id: "translit", label: "Hieroglyphs" }],
    defaultMode: "translit",
  },
};
