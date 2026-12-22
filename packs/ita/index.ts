import type { LanguagePack } from "../../src/lang/types";
import { DICTIONARIES } from "./dictionaries";
import { GLOSSES } from "./glosses";
import { describeMorph } from "./morph";
import { morphCells, paradigmKind, sameForm } from "./paradigm";
import { fold, searchKey } from "./spelling";
import { paradigmHtml } from "./tables";

export const pack: LanguagePack = {
  code: "it",
  // Dante's Tuscan and Machiavelli's sixteenth-century Florentine share this pack.
  name: "Italian",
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
        const listed = filled.filter((c) => ref.cells[c]!.some((f) => sameForm(form, f)));
        return listed.length ? listed : filled.length ? filled : cells;
      },
      normalizeForm: (_lemma, _kind, surface, seg) => {
        const form = (seg ?? surface).toLowerCase().replace(/[\u2019\u2018\u02bc]/gu, "'");
        if (!/\p{L}/u.test(form)) return null;
        if (seg !== undefined && !searchKey(surface).includes(searchKey(seg))) return null;
        return form;
      },
    },
  },
};
