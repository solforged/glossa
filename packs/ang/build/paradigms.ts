// Old English inflection tables from Wiktionary's entries as kaikki.org extracts them (the reader's pinned
// wiktionary.jsonl), joined with the forms ISWOC attests in the texts. Cell keys are packs/ang/paradigm.ts's.
//
// kaikki keeps each of an entry's tables as a run of forms after a "table-tags" row naming it ("strong", "weak",
// "irregular"), and its tags for verbs are partly the table's headers: a participle is tagged "imperative present",
// and nothing marks the subjunctive. The subjunctive rows follow the indicative's, starting with the first singular
// that names no person, so a plural is indicative before that row and subjunctive after it.
import type { Analysis } from "../../../scripts/core/types";
import { morphCells, paradigmKind, type OldEnglishParadigm as Paradigm, type ParadigmKind } from "../paradigm";
import { fold } from "../spelling";

interface RawForm {
  form: string;
  tags?: string[];
  source?: string;
}

interface RawEntry {
  word: string;
  pos: string;
  senses?: { tags?: string[]; alt_of?: { word: string }[] }[];
  forms?: RawForm[];
}

/** A table one Wiktionary entry gives. */
export interface Candidate {
  word: string;
  kind: ParadigmKind;
  cells: Paradigm["cells"];
}

const CASE: Record<string, string> = {
  nominative: "n", accusative: "a", genitive: "g", dative: "d", instrumental: "i",
};
const GENDER: Record<string, string> = { masculine: "m", feminine: "f", neuter: "n" };
const NUMBER: Record<string, string> = { singular: "s", plural: "p", dual: "d" };
const PERSON: Record<string, string> = { "first-person": "1", "second-person": "2", "third-person": "3" };

/** Without the dots over c and g that Wiktionary writes (ċ, ġ), as the reader prints Old English. */
const undot = (text: string): string => text.normalize("NFD").replace(/\u0307/gu, "").normalize("NFC");

function addForm(cells: Paradigm["cells"], key: string, value: string): void {
  const form = undot(value.trim());
  if (!form || form === "-") return;
  const forms = cells[key] ??= [];
  if (!forms.includes(form)) forms.push(form);
}

const pick = (tags: readonly string[], table: Record<string, string>): string[] =>
  tags.flatMap((tag) => (table[tag] ? [table[tag]] : []));

/** An entry's tables: the forms after each "table-tags" row, with the row's label. */
function tables(entry: RawEntry): { label: string; forms: RawForm[] }[] {
  const out: { label: string; forms: RawForm[] }[] = [];
  for (const form of entry.forms ?? []) {
    if (!form.source) continue;
    const tags = form.tags ?? [];
    if (tags.includes("table-tags")) out.push({ label: form.form, forms: [] });
    else if (!tags.includes("inflection-template") && !tags.includes("class")) out.at(-1)?.forms.push(form);
  }
  return out;
}

/** Nominal codes of a declension form; a form without number or gender tags stands for every number or gender. */
function nominalCodes(tags: readonly string[]): string[] {
  const numbers = pick(tags, NUMBER);
  const genders = pick(tags, GENDER);
  return pick(tags, CASE).flatMap((c) => (numbers.length ? numbers : ["s", "p"])
    .flatMap((n) => (genders.length ? genders : ["m", "f", "n"]).map((g) => `${c}${n}${g}`)));
}

function verbCells(table: { forms: RawForm[] }, cells: Paradigm["cells"]): void {
  let subjunctive = false;
  for (const { form, tags = [] } of table.forms) {
    const has = (tag: string) => tags.includes(tag);
    const tense = has("past") ? "past" : "pres";
    const number = has("plural") ? "pl" : has("singular") ? "sg" : "";
    const persons = pick(tags, PERSON);
    if (has("infinitive")) addForm(cells, "|inf", form);
    else if (has("imperative")) addForm(cells, number ? `|imp_${number}` : `|part_${tense}`, form);
    else if (persons.length && number === "sg") for (const p of persons) addForm(cells, `|${tense}_ind_${p}sg`, form);
    else if (number === "sg") {
      subjunctive = true;
      addForm(cells, `|${tense}_sub_sg`, form);
    } else if (number === "pl") addForm(cells, `|${tense}_${subjunctive ? "sub" : "ind"}_pl`, form);
  }
}

/** The table one entry gives, or undefined when it has none the reader uses. */
export function extract(entry: RawEntry): Candidate | undefined {
  const cells: Paradigm["cells"] = {};
  const groups = tables(entry);
  let kind: ParadigmKind;
  if (entry.pos === "verb") {
    kind = "verb";
    for (const table of groups) verbCells(table, cells);
  } else if (entry.pos === "noun" || entry.pos === "name") {
    kind = "noun";
    for (const { forms } of groups) for (const { form, tags = [] } of forms) {
      const numbers = pick(tags, NUMBER);
      for (const c of pick(tags, CASE)) for (const n of numbers.length ? numbers : ["s", "p"]) addForm(cells, `|${c}${n}`, form);
    }
  } else if (groups.some(({ forms }) => forms.some(({ tags }) => tags?.includes("personal")))) {
    kind = "personal";
    for (const { forms } of groups) for (const { form, tags = [] } of forms) {
      const genders = pick(tags, GENDER);
      for (const p of pick(tags, PERSON)) for (const c of pick(tags, CASE)) for (const n of pick(tags, NUMBER)) {
        for (const g of p === "3" && n === "s" ? genders : [""]) addForm(cells, `|${p}${c}${n}${g}`, form);
      }
    }
  } else if (["adj", "det", "pron", "num"].includes(entry.pos)) {
    kind = "adj";
    const senses = entry.senses ?? [];
    // A comparative's page says so in its form-of sense (māra: "comparative of micel").
    const tagged = (tag: string) => senses.some((sense) => sense.tags?.includes(tag));
    const degree = tagged("comparative") ? "cmp" : tagged("superlative") ? "sup" : "";
    for (const { label, forms } of groups) {
      const strength = label === "weak" ? "wk" : "str";
      const mode = degree === "cmp" ? "cmp" : degree === "sup" ? `sup_${strength}` : strength;
      for (const { form, tags = [] } of forms) for (const code of nominalCodes(tags)) addForm(cells, `${mode}|${code}`, form);
    }
  } else return undefined;
  return Object.keys(cells).length ? { word: entry.word, kind, cells } : undefined;
}

/** The comparison forms an adjective's head line names (gōd: betera, sēlra, betest …). */
function comparison(entry: RawEntry): [form: string, degree: "cmp" | "sup"][] {
  return (entry.forms ?? []).flatMap(({ form, tags = [], source }): [string, "cmp" | "sup"][] =>
    source || form.includes(" ") ? [] : tags.includes("comparative") ? [[form, "cmp"]]
      : tags.includes("superlative") ? [[form, "sup"]] : []);
}

/** The entries an entry without a table is an alternative form of (eal: eall; clypian: clipian). */
const alternatives = (entry: RawEntry): string[] =>
  tables(entry).length ? [] : (entry.senses ?? []).flatMap((sense) => sense.alt_of?.map(({ word }) => word) ?? []);

/** Table kinds an entry of this part of speech can give. */
const KINDS: Record<string, readonly ParadigmKind[]> = { verb: ["verb"], noun: ["noun"], name: ["noun"] };

/** The entries of the dump whose word folds to one of `keys`. */
function entries(jsonl: string, keys: ReadonlySet<string>): RawEntry[] {
  const out: RawEntry[] = [];
  for (const line of jsonl.split("\n")) {
    const word = /"word": "((?:[^"\\]|\\.)*)", "lang": "Old English"/u.exec(line)?.[1];
    if (word !== undefined && keys.has(fold(JSON.parse(`"${word}"`) as string))) out.push(JSON.parse(line) as RawEntry);
  }
  return out;
}

/**
 * The forms attested in each cell. A reading ISWOC leaves open (a gender or strength it does not give) is counted in
 * the cells of `table` that list the form, else in those the table has (se has no weak declension), else in all.
 */
function attestedCells(readings: ReadonlyMap<string, number>, table: Paradigm["cells"]): Paradigm["attested"] {
  const attested: Paradigm["attested"] = {};
  for (const [reading, count] of readings) {
    const [cells, form] = reading.split("\t") as [string, string];
    const all = cells.split(" ");
    const filled = all.filter((cell) => table[cell]?.length);
    const listed = filled.filter((cell) => table[cell]!.some((f) => fold(f) === fold(form)));
    for (const cell of listed.length ? listed : filled.length ? filled : all) {
      const forms = attested[cell] ??= {};
      forms[form] = (forms[form] ?? 0) + count;
    }
  }
  return attested;
}

/** Collects the lemmas the texts use and the forms ISWOC attests for them. */
export class ParadigmBuilder {
  /** Lemma → kind → `${cells}\t${form}` → count. */
  private readonly readings = new Map<string, Map<ParadigmKind, Map<string, number>>>();

  use([lemma, morph]: Analysis): void {
    const kind = paradigmKind(morph);
    if (!kind) return;
    let kinds = this.readings.get(lemma);
    if (!kinds) this.readings.set(lemma, kinds = new Map());
    if (!kinds.has(kind)) kinds.set(kind, new Map());
  }

  /** The text's word and its analyses; only ISWOC's own analyses ("e") attest a form. */
  attest(surface: string, analyses: readonly Analysis[]): void {
    for (const [lemma, morph, source, word] of analyses) {
      if (source !== "e") continue;
      const kind = paradigmKind(morph);
      const readings = kind && this.readings.get(lemma)?.get(kind);
      const cells = [...new Set(morphCells(morph))];
      if (!readings || !cells.length) continue;
      const own = word ?? surface;
      const form = /^\p{Lu}/u.test(lemma) && kind === "noun" ? own : own.toLowerCase();
      const reading = `${cells.join(" ")}\t${form}`;
      readings.set(reading, (readings.get(reading) ?? 0) + 1);
    }
  }

  /** Tables for the lemmas used, from the reader's Wiktionary dump. */
  build(jsonl: string): Paradigm[] {
    const lemmaEntries = entries(jsonl, new Set([...this.readings.keys()].map(fold)));
    const named = [
      ...lemmaEntries.filter((entry) => entry.pos === "adj").flatMap(comparison).map(([form]) => form),
      ...lemmaEntries.flatMap(alternatives),
    ];
    const namedEntries = entries(jsonl, new Set(named.map(fold)));
    const byKey = new Map<string, Candidate[]>();
    for (const entry of [...lemmaEntries, ...namedEntries]) {
      const candidate = extract(entry);
      if (!candidate) continue;
      const key = fold(candidate.word);
      byKey.set(key, [...byKey.get(key) ?? [], candidate]);
    }
    // An adjective's comparative and superlative are declined on their own pages (betera, betest), which Wiktionary
    // does not always tag as such: a page's strong and weak tables are read as the degree's. Merged from a snapshot,
    // so that a merged table is never merged again.
    const own = new Map([...byKey.values()].flat().map((c) => [c, structuredClone(c.cells)]));
    for (const entry of lemmaEntries) {
      const target = byKey.get(fold(entry.word))?.find((c) => c.kind === "adj");
      if (!target || entry.pos !== "adj") continue;
      for (const [form, degree] of comparison(entry)) {
        const source = byKey.get(fold(form))?.find((c) => c.kind === "adj");
        for (const [key, forms] of Object.entries(source ? own.get(source)! : {})) {
          const [mode, code] = key.split("|") as [string, string];
          const into = degree === "cmp" ? "cmp" : `sup_${mode.endsWith("wk") ? "wk" : "str"}`;
          for (const f of forms) addForm(target.cells, `${into}|${code}`, f);
        }
      }
    }
    // A spelling whose page only points to another (eal) takes that page's table, for the same part of speech.
    for (const entry of lemmaEntries) {
      const kinds = KINDS[entry.pos] ?? ["adj", "personal"];
      const found = alternatives(entry).flatMap((word) => byKey.get(fold(word)) ?? []).filter((c) => kinds.includes(c.kind));
      const key = fold(entry.word);
      if (found.length) byKey.set(key, [...byKey.get(key) ?? [], ...found]);
    }
    const out: Paradigm[] = [];
    for (const [lemma, kinds] of this.readings) for (const [kind, readings] of kinds) {
      const attested = attestedCells(readings, {});
      // A common noun's table is not a name's, nor the other way round.
      const proper = /^\p{Lu}/u.test(lemma);
      const candidates = (byKey.get(fold(lemma)) ?? [])
        .filter((c) => c.kind === kind && (kind !== "noun" || /^\p{Lu}/u.test(c.word) === proper));
      let best: Candidate | undefined;
      let bestScore = -1;
      for (const candidate of candidates) {
        let score = 0;
        for (const [cell, forms] of Object.entries(attested)) {
          const expected = new Set(candidate.cells[cell]?.map(fold));
          for (const form of Object.keys(forms)) if (expected.has(fold(form))) score++;
        }
        if (score > bestScore || score === bestScore
          && Object.keys(candidate.cells).length > Object.keys(best!.cells).length) {
          best = candidate;
          bestScore = score;
        }
      }
      if (best) out.push({ lemma, kind, cells: best.cells, attested: attestedCells(readings, best.cells), source: "wiktionary" });
      else if (Object.keys(attested).length >= 2) out.push({ lemma, kind, cells: {}, attested, source: "edition" });
    }
    return out;
  }
}
