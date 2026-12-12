import { expect, test } from "bun:test";
import { normalizeBeowulf, readGlossary } from "./beowulf-glossary";

const occurrence = (id: string, lemma: string, head: string, form = "") =>
  `<w id="${id}"><p><a name="head"><b>${lemma}</b></a>, ${head}, <i class="def">definition</i>;
   ${form} <a class="query" id="link">location</a> (note: ds.) <a href="#other">related</a></p></w>`;

test("aligns marked Slade surfaces without using the alignment key as a lemma", () => {
  expect(normalizeBeowulf("Saé-Géatas")).toBe("sægeatas");
  expect(normalizeBeowulf("Ða\u0301")).toBe("þa");
  expect(normalizeBeowulf("7")).toBe("ond");
});

test("extracts nominal grammar despite malformed HTML and preserves a named compound", () => {
  const glossary = readGlossary(
    occurrence("1:Gar-Dena", "Dene", "m.", '<b>Gar-Dena</b>, <font color=purple>gp.</font>'),
  );
  expect(glossary.get("1:gardena")).toEqual([{ lemma: "Gārdene", morph: "PROPN Case=Gen|Gender=Masc|Number=Plur" }]);
});

test("keeps identical source occurrences and treats missing grammar as unresolved", () => {
  const conjunction = occurrence("3:7", "ond", "conj.");
  const unmapped: string[] = [];
  const glossary = readGlossary(
    conjunction + occurrence("3:ond", "ond", "conj.") + occurrence("4:7", "ond", "conj.") +
      occurrence("4:ond", "ond", "not a grammatical label"),
    (id) => unmapped.push(id),
  );
  expect(glossary.get("3:ond")).toEqual([{ lemma: "and", morph: "CCONJ" }, { lemma: "and", morph: "CCONJ" }]);
  expect(glossary.has("4:ond")).toBe(false);
  expect(unmapped).toEqual(["4:ond"]);
});

test("distinguishes noun and preposition headwords that share unmarked spelling", () => {
  const glossary = readGlossary(
    occurrence("10:ofer", "ofer", "prep., <i>with acc.</i>") + occurrence("1371:ofre", "ofer", "m.", "ds."),
  );
  expect(glossary.get("10:ofer")).toEqual([{ lemma: "ofer", morph: "ADP" }]);
  expect(glossary.get("1371:ofre")?.[0]?.lemma).toBe("ōfer");
});

test("preserves attested plural dictionary headwords", () => {
  const glossary = readGlossary(
    occurrence("1:geardagum", "geardagas", "m.", "dp.") + occurrence("205:Geata", "Geatas", "m.", "gp."),
  );
  expect(glossary.get("1:geardagum")?.[0]?.lemma).toBe("gēardagas");
  expect(glossary.get("205:geata")?.[0]?.lemma).toBe("Gēatas");
});
