import type { LanguagePack } from "../../src/lang/types";
import { DICTIONARIES } from "./dictionaries";
import { explainGreekForm } from "./explain";
import { describeMorph } from "./morph";
import { EPIC, morphCells, paradigmKind, sameForm } from "./paradigm";
import { fold, searchKey } from "./spelling";
import { paradigmHtml, paradigmSliceHtml } from "./tables";

const EPIC_COLLECTIONS = new Set(["homer", "hesiod", "hymns"]);

export const pack: LanguagePack = {
  code: "grc",
  name: "Ancient Greek",
  fold,
  searchKey,
  describeMorph,
  explainForm: explainGreekForm,
  dictionaries: DICTIONARIES,
  tables: {
    kind: paradigmKind,
    cells: morphCells,
    heading: (kind) => (kind === "verb" ? "Conjugation" : "Declension"),
    html: paradigmHtml,
    sliceHtml: paradigmSliceHtml,
    dialect: (collectionId) => (collectionId && EPIC_COLLECTIONS.has(collectionId) ? "epic" : "attic"),
    attestation: {
      disambiguate: (cells, form, ref) => {
        const formsOf = (c: string) => [...(ref.cells[c] ?? []), ...(ref.cells[EPIC + c] ?? [])];
        const filled = cells.filter((c) => formsOf(c).length > 0);
        const listed = filled.filter((c) => formsOf(c).some((f) => sameForm(f, form)));
        return listed.length ? listed : filled.length ? filled : cells;
      },
    },
  },
};
