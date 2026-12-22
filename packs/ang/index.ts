import type { LanguagePack } from "../../src/lang/types";
import { DICTIONARIES } from "./dictionaries";
import { GLOSSES } from "./glosses";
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
  glosses: GLOSSES,
  tables: {
    kind: paradigmKind,
    cells: morphCells,
    heading: (kind) => (kind === "verb" ? "Conjugation" : "Declension"),
    html: paradigmHtml,
    attestation: {
      disambiguate: (cells, form, ref) => {
        const filled = cells.filter((c) => (ref.cells[c]?.length ?? 0) > 0);
        const listed = filled.filter((c) => ref.cells[c]!.some((f) => fold(f) === fold(form)));
        return listed.length ? listed : filled.length ? filled : cells;
      },
      normalizeForm: (lemma, kind, surface, seg) => {
        const own = seg ?? surface;
        return /^\p{Lu}/u.test(lemma) && kind === "noun" ? own : own.toLowerCase();
      },
    },
  },
};
