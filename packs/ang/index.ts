import type { LanguagePack } from "../../src/lang/types";
import { DICTIONARIES } from "./dictionaries";
import { describeMorph } from "./morph";
import { morphCells, paradigmKind } from "./paradigm";
import { fold, searchKey } from "./spelling";
import { paradigmHtml } from "./tables";

export const pack: LanguagePack = {
  code: "ang",
  name: "Old English",
  fold,
  searchKey,
  describeMorph,
  dictionaries: DICTIONARIES,
  tables: {
    kind: paradigmKind,
    cells: morphCells,
    heading: (kind) => (kind === "verb" ? "Conjugation" : "Declension"),
    html: paradigmHtml,
  },
};
