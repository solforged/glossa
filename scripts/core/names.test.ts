import { expect, test } from "bun:test";
import { pack } from "../../packs/got";
import { briefGlossFor, dictionaryHtmlFor } from "../../src/lib/entry-html";
import { nameArticles } from "./names";
import type { Work } from "./types";

test("a name's quick gloss is its identification, and its entry the whole line", () => {
  const work: Work = {
    slug: "mark", notes: {}, analyses: [["Paitrus", "PROPN Case=Nom", "e"]],
    rows: [{ id: "1.1", sides: { got: [{ key: "v1", kind: "prose", lines: [[["Paitrus", [0]]]] }] } }],
  };
  const lines = [
    ["Pupil of St. Paul, a helper. He is sent on errands (Got. Mk 1.1).", "Pupil of St. Paul, a helper"],
    ["Peter (Cephas), the fisherman (Got. Mk 1.1).", "Peter (Cephas), the fisherman"],
  ] as const;
  for (const [line, brief] of lines) {
    const entries = { names: nameArticles({ Paitrus: line }, [work], "got", pack.fold).get(pack.fold("Paitrus"))! };
    const options = { lemma: "Paitrus", morph: "PROPN Case=Nom" };
    expect(briefGlossFor(pack, { entries }, options)).toBe(brief);
    expect(dictionaryHtmlFor(pack, { entries }, options).replace(/<[^>]+>/g, "")).toContain(line);
  }
});
