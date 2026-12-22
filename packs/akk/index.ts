import type { LanguagePack } from "../../src/lang/types";
import { DICTIONARIES } from "./dictionaries";
import { describeMorph, explainForm } from "./morph";
import { fold, searchKey } from "./spelling";

export const pack: LanguagePack = {
  code: "akk",
  name: "Akkadian",
  fold,
  searchKey,
  describeMorph,
  explainForm,
  dictionaries: DICTIONARIES,
  // The line is normalized Akkadian, which reads as a language; the sign-by-sign spelling and the cuneiform of each
  // word stand above it when asked for.
  readingAid: {
    label: "Writing",
    modes: [{ id: "off", label: "Off" }, { id: "translit", label: "Spelling" }, { id: "signs", label: "Cuneiform" }],
  },
};
