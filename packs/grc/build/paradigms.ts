// Ancient Greek inflection tables from the Wiktionary extract (wiktionary.ts), joined with the forms AGDT attests in
// the text. Cell keys are packs/grc/paradigm.ts's: an entry's Attic tables fill the bare keys, its Epic tables the
// "epic:" keys. A verb's table gathers the declensions of its participles from their own entries.
import type { Analysis } from "../../../scripts/core/types";
import {
  EPIC, morphCells, paradigmKind, sameForm, type GreekParadigm as Paradigm, type ParadigmKind,
} from "../paradigm";
import { fold } from "../spelling";
import { dialectOf, type WiktEntry, type WiktForm } from "./wiktionary";

/** A table one Wiktionary entry gives. A "participle" entry declines like an adjective ("pos|…" cells). */
export interface Candidate {
  word: string;
  kind: ParadigmKind | "participle";
  cells: Paradigm["cells"];
}

const CASE: Record<string, string> = { nominative: "n", genitive: "g", dative: "d", accusative: "a", vocative: "v" };
const GENDER: Record<string, string> = { masculine: "m", feminine: "f", neuter: "n" };
const NUMBER: Record<string, string> = { singular: "s", dual: "d", plural: "p" };
const PERSON: Record<string, string> = { "first-person": "1", "second-person": "2", "third-person": "3" };
const MOOD: Record<string, string> = { indicative: "ind", subjunctive: "sub", optative: "opt", imperative: "imp" };
const TENSE: Record<string, string> = {
  "future perfect": "futp", pluperfect: "plup", imperfect: "impf", present: "pres", future: "fut", aorist: "aor",
  perfect: "perf",
};
const TENSE_NAME = new RegExp(`\\b(${Object.keys(TENSE).join("|")})\\b`, "u");

/** A table's form as forms: Wiktionary marks a movable nu "ἐστῐ́(ν)" and a rare form "ἔγωγε‡". */
function addForm(cells: Paradigm["cells"], key: string, value: string): void {
  const form = value.replace(/‡/gu, "").trim().normalize("NFC");
  if (!form || form === "-") return;
  const forms = cells[key] ??= [];
  const optional = /^(.*)\(ν\)$/u.exec(form);
  for (const each of optional ? [optional[1]!, `${optional[1]}ν`] : [form]) if (!forms.includes(each)) forms.push(each);
}

const pick = (tags: readonly string[], table: Record<string, string>): string[] =>
  tags.flatMap((tag) => (table[tag] ? [table[tag]] : []));

/** An entry's tables: each "table-tags" row's dialect and label, with its forms. */
function tables(entry: WiktEntry): { prefix: string; label: string; forms: WiktForm[] }[] {
  const out: { prefix: string; label: string; forms: WiktForm[] }[] = [];
  for (const form of entry.forms) {
    if (form.tags.includes("table-tags")) out.push({ prefix: dialectOf(form.form) === "epic" ? EPIC : "", label: form.form, forms: [] });
    else out.at(-1)?.forms.push(form);
  }
  return out;
}

/** A declension form without the article some of Wiktionary's tables print before it (αἱ κάμηλοι). */
const withoutArticle = (form: string): string => form.slice(form.lastIndexOf(" ") + 1);

/** Nominal codes of a declension form; a form without number or gender tags stands for each. */
function nominalCodes(tags: readonly string[], genders: boolean): string[] {
  const numbers = pick(tags, NUMBER);
  const gs = genders ? pick(tags, GENDER) : [""];
  return pick(tags, CASE).flatMap((c) => (numbers.length ? numbers : ["s", "p"])
    .flatMap((n) => (gs.length ? gs : ["m", "f", "n"]).map((g) => `${c}${n}${g}`)));
}

/** A conjugation form's cell in a table of `tense`, or undefined for a form the reader's table has no row for. */
function verbKey(tense: string, tags: readonly string[]): string | undefined {
  const has = (tag: string) => tags.includes(tag);
  // A deponent's present-system table names no voice: its forms are the middle-passive's.
  const voice = has("active") ? "act" : has("middle") && has("passive") ? "mp" : has("middle") ? "mid"
    : has("passive") ? "pass" : "mp";
  if (has("infinitive")) return `${voice}|${tense}_inf`;
  if (has("participle")) {
    const gender = pick(tags, GENDER);
    return gender.length === 1 ? `${voice}|${tense}_part_${gender[0]}` : undefined;
  }
  const mood = pick(tags, MOOD)[0];
  const person = pick(tags, PERSON)[0];
  const number = { s: "sg", d: "du", p: "pl" }[pick(tags, NUMBER)[0] ?? ""];
  return mood && person && number ? `${voice}|${tense}_${mood}_${person}${number}` : undefined;
}

/** The table one entry gives, or undefined when it has none the reader uses. */
export function extract(entry: WiktEntry): Candidate | undefined {
  const cells: Paradigm["cells"] = {};
  const groups = tables(entry);
  let kind: Candidate["kind"];
  if (entry.pos === "verb" && !entry.tags.includes("participle")) {
    kind = "verb";
    for (const { prefix, label, forms } of groups) {
      const tense = TENSE[TENSE_NAME.exec(label)?.[1] ?? ""];
      if (!tense) continue;
      for (const { form, tags } of forms) {
        const key = verbKey(tense, tags);
        if (key) addForm(cells, prefix + key, form);
      }
    }
  } else if (entry.pos === "noun" || entry.pos === "name") {
    kind = "noun";
    for (const { prefix, forms } of groups) {
      for (const { form, tags } of forms) for (const code of nominalCodes(tags, false)) addForm(cells, `${prefix}|${code}`, withoutArticle(form));
    }
  } else {
    // Personal pronouns decline without gender: their forms name no gender, or all three.
    const all = groups.flatMap(({ forms }) => forms);
    const personal = entry.pos === "pron" && all.every(({ tags }) => [0, 3].includes(pick(tags, GENDER).length));
    kind = entry.tags.includes("participle") || entry.pos === "participle" ? "participle" : personal ? "noun" : "adj";
    const degree = personal ? "" : entry.tags.includes("superlative") ? "sup" : entry.tags.includes("comparative") ? "cmp" : "pos";
    for (const { prefix, forms } of groups) {
      for (const { form, tags } of forms) {
        for (const code of nominalCodes(tags, !personal)) addForm(cells, `${prefix}${degree}|${code}`, withoutArticle(form));
      }
    }
  }
  return Object.keys(cells).length ? { word: entry.word, kind, cells } : undefined;
}

/** A key without its dialect prefix, and the prefix. */
const split = (key: string): [prefix: string, key: string] =>
  key.startsWith(EPIC) ? [EPIC, key.slice(EPIC.length)] : ["", key];

/**
 * The forms attested in each cell. A reading AGDT leaves open (a voice, a gender) is counted in the cells of `table`
 * that list the form, else in those the table has, else in all.
 */
function attestedCells(readings: ReadonlyMap<string, number>, table: Paradigm["cells"]): Paradigm["attested"] {
  const attested: Paradigm["attested"] = {};
  const forms = (cell: string) => [...table[cell] ?? [], ...table[EPIC + cell] ?? []];
  for (const [reading, count] of readings) {
    const [cells, form] = reading.split("\t") as [string, string];
    const all = cells.split(" ");
    const filled = all.filter((cell) => forms(cell).length);
    const listed = filled.filter((cell) => forms(cell).some((f) => sameForm(f, form)));
    for (const cell of listed.length ? listed : filled.length ? filled : all) {
      const counts = attested[cell] ??= {};
      counts[form] = (counts[form] ?? 0) + count;
    }
  }
  return attested;
}

/** Collects the lemmas the text uses and the forms AGDT attests for them. */
export class ParadigmBuilder {
  /** Lemma → kind → `${cells}\t${form}` → count. */
  private readonly readings = new Map<string, Map<ParadigmKind, Map<string, number>>>();

  use([lemma, morph]: Analysis): void {
    const kind = paradigmKind(morph, lemma);
    if (!kind) return;
    let kinds = this.readings.get(lemma);
    if (!kinds) this.readings.set(lemma, kinds = new Map());
    if (!kinds.has(kind)) kinds.set(kind, new Map());
  }

  /** The text's word and its analyses; only AGDT's own analyses ("e") attest a form. */
  attest(surface: string, analyses: readonly Analysis[]): void {
    for (const [lemma, morph, source, word] of analyses) {
      if (source !== "e") continue;
      const kind = paradigmKind(morph, lemma);
      const readings = kind && this.readings.get(lemma)?.get(kind);
      const cells = [...new Set(morphCells(morph, lemma))];
      if (!readings || !cells.length) continue;
      const own = word ?? surface;
      const form = /^\p{Lu}/u.test(lemma) ? own : own.toLowerCase();
      const reading = `${cells.join(" ")}\t${form}`;
      readings.set(reading, (readings.get(reading) ?? 0) + 1);
    }
  }

  build(entries: readonly WiktEntry[]): Paradigm[] {
    const byKey = new Map<string, Candidate[]>();
    for (const entry of entries) {
      const candidate = extract(entry);
      if (!candidate) continue;
      const key = fold(candidate.word);
      byKey.set(key, [...byKey.get(key) ?? [], candidate]);
    }
    // A verb's participles decline on their own pages, each dialect's table into the same dialect's cells.
    const declension = (form: string): Candidate | undefined => {
      const found = byKey.get(fold(form)) ?? [];
      return found.find((c) => c.kind === "participle") ?? found.find((c) => c.kind === "adj");
    };
    for (const candidate of [...byKey.values()].flat()) {
      if (candidate.kind !== "verb") continue;
      const merged: Paradigm["cells"] = {};
      for (const [key, forms] of Object.entries(candidate.cells)) {
        const citation = /^(\w+)\|(\w+)_part_m$/u.exec(split(key)[1]);
        if (!citation) continue;
        for (const [sourceKey, sourceForms] of Object.entries(declension(forms[0]!)?.cells ?? {})) {
          const [prefix, bare] = split(sourceKey);
          if (!bare.startsWith("pos|")) continue;
          for (const form of sourceForms) addForm(merged, `${prefix}p_${citation[1]}_${citation[2]}${bare.slice(3)}`, form);
        }
      }
      for (const [key, forms] of Object.entries(merged)) for (const form of forms) addForm(candidate.cells, key, form);
    }
    const out: Paradigm[] = [];
    for (const [lemma, kinds] of this.readings) for (const [kind, readings] of kinds) {
      const proper = /^\p{Lu}/u.test(lemma);
      const candidates = (byKey.get(fold(lemma)) ?? []).filter((c) => (c.kind === kind
        || kind === "adj" && c.kind === "participle") && (kind !== "noun" || /^\p{Lu}/u.test(c.word) === proper));
      const attested = attestedCells(readings, {});
      let best: Candidate | undefined;
      let bestScore = -1;
      for (const candidate of candidates) {
        let score = 0;
        for (const [cell, forms] of Object.entries(attested)) {
          const expected = [...candidate.cells[cell] ?? [], ...candidate.cells[EPIC + cell] ?? []];
          for (const form of Object.keys(forms)) if (expected.some((f) => sameForm(f, form))) score++;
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
