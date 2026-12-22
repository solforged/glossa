import type { LanguagePack } from "../../src/lang/types";
import { DICTIONARIES, suffixEntry } from "./dictionaries";
import { GLOSSES } from "./glosses";
import { describeMorph } from "./morph";
import { morphCells, paradigmKind } from "./paradigm";
import { fold, searchKey } from "./spelling";
import { paradigmHtml } from "./tables";

export const pack: LanguagePack = {
  code: "non",
  name: "Old Norse",
  fold,
  searchKey,
  describeMorph,
  dictionaries: DICTIONARIES,
  glosses: GLOSSES,
  dictionaryEntry: suffixEntry,
  tables: {
    kind: paradigmKind,
    cells: morphCells,
    heading: (kind) => (kind === "verb" ? "Conjugation" : "Declension"),
    html: paradigmHtml,
    attestation: {
      skip: (morph, seg) => seg === "" || (seg === undefined && morph.includes("Clitic=Yes")),
      // Proper names map definite tags onto plain indefinite cells.
      mapCells: (cells, lemma, kind) => (kind === "noun" && /^\p{Lu}/u.test(lemma)
        ? [...new Set(cells.map((c) => (/^\|[nadg][sp]d$/.test(c) ? `${c.slice(0, -1)}i` : c)))]
        : cells),
      dedupePerToken: true,
      sharedKind: "personal",
    },
  },
};
