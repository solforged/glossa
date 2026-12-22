import type { LanguagePack } from "../../src/lang/types";
import { DICTIONARIES } from "./dictionaries";
import { describeMorph } from "./morph";
import { paradigmKind } from "./paradigm";
import { fold, searchKey } from "./spelling";
import { paradigmHtml } from "./tables";

export const pack: LanguagePack = {
  code: "fro",
  name: "Old French",
  fold,
  searchKey,
  describeMorph,
  dictionaries: DICTIONARIES,
  tables: {
    kind: paradigmKind,
    // The treebank's analyses name no cell (paradigm.ts); the table finds the written form itself.
    cells: () => [],
    heading: (kind) => (kind === "verb" ? "Conjugation" : "Declension"),
    html: paradigmHtml,
  },
};
