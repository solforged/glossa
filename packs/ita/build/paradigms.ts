// Italian inflection tables from Wiktionary's entries (the readers' Wiktionary extract, wiktionary.ts), joined with
// the forms the annotation attests in the texts. Cell keys are packs/ita/paradigm.ts's.
//
// A verb's table is Wiktionary's conjugation, archaic and poetic forms included, after the standard ones. Nouns and
// adjectives have no table on Wiktionary, only a head line ("buono (feminine buona, masculine plural buoni, …)"), which
// kaikki gives as forms; an article's small declension is a table. Two things are declined here by rule, as
// Italian always declines them: the past participle (dato, data, dati, date) and the absolute superlative
// (grandissimo), which Wiktionary names in one form only.
//
// Wiktionary marks the stress of a conjugated form (dàvano, diédi); the reader writes Italian as printed, so an accent
// stays only on a final vowel (darò, dà).
import type { Analysis, Work } from "../../../scripts/core/types";
import { morphCells, paradigmKind, sameForm, type ItalianParadigm as Paradigm, type ParadigmKind } from "../paradigm";
import { fold, looseKey } from "../spelling";
import type { Wiktionary, WiktEntry, WiktForm } from "./wiktionary";

/** A table one Wiktionary entry gives. */
export interface Candidate {
  word: string;
  kind: ParadigmKind;
  cells: Paradigm["cells"];
}

/** Without the stress marks Wiktionary adds inside a word: dàvano → davano, but darò stays. */
export const unstressed = (form: string): string =>
  form.normalize("NFD").replace(/([aeiou])[\u0300\u0301](?=\p{L})/giu, "$1").normalize("NFC");

/** The four forms of a word declined like buono, from its masculine singular: gender m f, number s p. */
const declineO = (form: string): [code: string, form: string][] =>
  form.endsWith("o") ? [["ms", form], ["fs", `${form.slice(0, -1)}a`], ["mp", `${form.slice(0, -1)}i`], ["fp", `${form.slice(0, -1)}e`]] : [];

function addForm(cells: Paradigm["cells"], key: string, value: string): void {
  // "lo (l')": a form and its elided form before a vowel.
  for (const part of value.replace(/[()]/gu, " ").split(/\s+/u)) {
    const form = unstressed(part.trim());
    if (!form || form === "-" || form === "—") continue;
    const forms = cells[key] ??= [];
    if (!forms.includes(form)) forms.push(form);
  }
}

const PERSON: Record<string, string> = { "first-person": "1", "second-person": "2", "third-person": "3" };
const NUMBER: Record<string, string> = { singular: "s", plural: "p" };

/** The tense block of a conjugation form's tags (paradigm.ts), or undefined for a form the tables do not show. */
function tenseOf(has: (tag: string) => boolean): string | undefined {
  if (has("imperative")) return has("negative") ? undefined : "imp";
  if (has("conditional")) return "cnd";
  if (has("subjunctive")) return has("imperfect") ? "subimpf" : has("present") ? "subpres" : undefined;
  if (has("historic")) return "hist";
  if (has("imperfect")) return "impf";
  if (has("future")) return "fut";
  return has("indicative") && has("present") ? "pres" : undefined;
}

function verbCells(forms: readonly WiktForm[], cells: Paradigm["cells"]): void {
  for (const { form, tags = [], source } of forms) {
    if (source !== "conjugation" || tags.includes("error-unrecognized-form")) continue;
    const has = (tag: string) => tags.includes(tag);
    if (has("infinitive")) addForm(cells, "|inf", form);
    else if (has("gerund")) addForm(cells, "|ger", form);
    else if (has("auxiliary")) addForm(cells, "|aux", form);
    else if (has("participle")) {
      if (has("present")) addForm(cells, "|ppres", form);
      else if (has("past")) for (const [code, declined] of declineO(unstressed(form))) addForm(cells, `|pp${code}`, declined);
    } else {
      const tense = tenseOf(has);
      // The formal imperative is a third person addressed to the second (second-person-semantically).
      const persons = has("formal") ? ["3"] : tags.flatMap((tag) => (PERSON[tag] ? [PERSON[tag]] : []));
      const numbers = tags.flatMap((tag) => (NUMBER[tag] ? [NUMBER[tag]] : []));
      if (!tense || persons.length !== 1 || numbers.length !== 1) continue;
      addForm(cells, `${tense}|${persons[0]}${numbers[0]}`, form);
    }
  }
}

/** Head-line forms that name another word than an inflected form of this one. */
const OTHER_WORD = new Set(["alternative", "diminutive", "augmentative", "pejorative", "derogatory", "endearing",
  "comparative", "superlative", "abbreviation", "apocopic", "enclitic", "possessive", "by-personal-gender"]);

function nominalCells(entry: WiktEntry, kind: "noun" | "adj", cells: Paradigm["cells"]): void {
  const table = (entry.forms ?? []).filter((form) => form.source === "inflection");
  if (table.length) {
    for (const { form, tags = [] } of table) {
      const genders = tags.includes("feminine") ? ["f"] : tags.includes("masculine") ? ["m"] : ["m", "f"];
      const number = tags.includes("plural") ? "p" : "s";
      for (const gender of genders) addForm(cells, `|${gender}${number}`, form);
    }
    return;
  }
  const head = (entry.forms ?? []).filter(({ source, tags = [] }) => !source && !tags.some((tag) => OTHER_WORD.has(tag)));
  const invariable = /\(invariable\b|\binvariable\)/u.test(entry.head);
  const tagged = (wanted: string) => head.filter(({ tags = [] }) => tags.filter((tag) => tag in NUMBER || tag === "feminine" || tag === "masculine").join(" ") === wanted);
  // kaikki leaves out the forms of some head lines (grande "plural grandi", braccio "plural (in most meanings)
  // braccia"), which are read from the line itself.
  const plural = tagged("plural").map((f) => f.form);
  if (!head.length) plural.push(...(/\(plural (?:\([^)]*\) )?(\p{L}+)/u.exec(entry.head)?.slice(1) ?? []));
  if (kind === "noun") {
    addForm(cells, "|s", entry.word);
    // A plural tagged with a gender is the noun's own (braccia f), unless the noun has a feminine (abate: badessa,
    // whose plural is badesse).
    const counterpart = head.some(({ tags = [] }) => tags.join() === "feminine");
    const gendered = head.filter(({ tags = [] }) => tags.includes("plural") && tags.length > 1 && !(counterpart && tags.includes("feminine")));
    for (const form of [...plural, ...gendered.map((f) => f.form)]) if (form !== "invariable") addForm(cells, "|p", form);
    if (invariable && !cells["|p"]) addForm(cells, "|p", entry.word);
    return;
  }
  const feminine = tagged("feminine").map((f) => f.form);
  const two = invariable || !feminine.length;
  addForm(cells, "|ms", entry.word);
  for (const form of two ? [entry.word] : feminine) addForm(cells, "|fs", form);
  for (const [gender, wanted] of [["m", "masculine plural"], ["f", "feminine plural"]] as const) {
    const forms = invariable ? [entry.word] : [...tagged(wanted).map((f) => f.form), ...plural];
    for (const form of forms) addForm(cells, `|${gender}p`, form);
  }
}

/** The kind of table an entry of this part of speech gives. */
const KIND: Readonly<Record<string, ParadigmKind>> = {
  verb: "verb", noun: "noun", adj: "adj", det: "adj", pron: "adj", article: "adj", num: "adj",
};

/** The table one entry gives, or undefined when it has none the reader uses. */
export function extract(entry: WiktEntry): Candidate | undefined {
  const kind = KIND[entry.pos];
  if (!kind) return undefined;
  const cells: Paradigm["cells"] = {};
  if (kind === "verb") verbCells(entry.forms ?? [], cells);
  else nominalCells(entry, kind, cells);
  if (kind === "adj") {
    // The absolute superlative the head line names (grandissimo), declined like buono.
    const superlative = (entry.forms ?? []).find(({ form, tags = [], source }) => !source && tags.includes("superlative") && form.endsWith("issimo"))?.form
      ?? /\bsuperlative (\p{L}+issimo)\b/u.exec(entry.head)?.[1];
    for (const [code, form] of superlative ? declineO(unstressed(superlative)) : []) addForm(cells, `sup|${code}`, form);
  }
  // A verb or adjective entry without a table (a page of another spelling) gives none; a noun has at least its word.
  const filled = Object.keys(cells).filter((key) => key !== "|aux" && key !== "|s" && key !== "|ms");
  return filled.length ? { word: entry.word, kind, cells } : undefined;
}

/**
 * The forms attested in each cell. A reading the annotation leaves open (no gender) is counted in the cells of `table`
 * that list the form, else in those the table has, else in all.
 */
function attestedCells(readings: ReadonlyMap<string, number>, table: Paradigm["cells"]): Paradigm["attested"] {
  const attested: Paradigm["attested"] = {};
  for (const [reading, count] of readings) {
    const [cells, form] = reading.split("\t") as [string, string];
    const all = cells.split(" ");
    const filled = all.filter((cell) => table[cell]?.length);
    const listed = filled.filter((cell) => table[cell]!.some((f) => sameForm(form, f)));
    for (const cell of listed.length ? listed : filled.length ? filled : all) {
      const forms = attested[cell] ??= {};
      forms[form] = (forms[form] ?? 0) + count;
    }
  }
  return attested;
}

/** Collects the lemmas the texts use and the forms the annotation attests for them. */
export class ParadigmBuilder {
  /** Lemma → kind → `${cells}\t${form}` → count. */
  private readonly readings = new Map<string, Map<ParadigmKind, Map<string, number>>>();
  /** Lemma → kind → a word class the annotation gives it, for the Wiktionary lookup. */
  private readonly classes = new Map<string, Map<ParadigmKind, string>>();

  use([lemma, morph]: Analysis): void {
    const kind = paradigmKind(morph);
    if (!kind) return;
    let kinds = this.readings.get(lemma);
    if (!kinds) this.readings.set(lemma, kinds = new Map());
    if (!kinds.has(kind)) kinds.set(kind, new Map());
    const classes = this.classes.get(lemma) ?? this.classes.set(lemma, new Map()).get(lemma)!;
    if (!classes.has(kind)) classes.set(kind, morph.split(" ")[0]!);
  }

  /** The text's word and its analyses; only the annotation's own analyses ("e") attest a form. */
  attest(surface: string, analyses: readonly Analysis[]): void {
    for (const [lemma, morph, source, word] of analyses) {
      if (source !== "e") continue;
      const kind = paradigmKind(morph);
      const readings = kind && this.readings.get(lemma)?.get(kind);
      const cells = [...new Set(morphCells(morph))];
      const form = (word ?? surface).toLowerCase().replace(/[\u2019\u2018\u02bc]/gu, "'");
      // A bare apostrophe is the article of de' or a' (di + i), which spells no form of its own; a word the written
      // token does not contain is the treebank's normalization (èvvi: essere + vi), not the text's form.
      if (!readings || !cells.length || !/\p{L}/u.test(form)) continue;
      if (word !== undefined && !looseKey(surface).includes(looseKey(word))) continue;
      const reading = `${cells.join(" ")}\t${form}`;
      readings.set(reading, (readings.get(reading) ?? 0) + 1);
    }
  }

  /** Tables for the lemmas used, from the reader's Wiktionary entries. */
  build(wiktionary: Wiktionary): Paradigm[] {
    const out: Paradigm[] = [];
    for (const [lemma, kinds] of this.readings) for (const [kind, readings] of kinds) {
      const attested = attestedCells(readings, {});
      const candidates = wiktionary.entries(lemma, this.classes.get(lemma)!.get(kind)!)
        .map(extract).filter((c): c is Candidate => c?.kind === kind);
      // The entry whose table holds most of the attested forms; then the larger table.
      let best: Candidate | undefined;
      let bestScore = -1;
      for (const candidate of candidates) {
        let score = 0;
        for (const [cell, forms] of Object.entries(attested)) {
          for (const form of Object.keys(forms)) if (candidate.cells[cell]?.some((f) => sameForm(form, f))) score++;
        }
        if (score > bestScore || (score === bestScore && Object.keys(candidate.cells).length > Object.keys(best!.cells).length)) {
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

/** A reader's tables by fold(lemma), for its `para` shards, and how many came from Wiktionary and from the texts alone. */
export function readerTables(works: readonly Work[], wiktionary: Wiktionary): { tables: Map<string, Paradigm[]>; counts: Record<Paradigm["source"], number> } {
  const builder = new ParadigmBuilder();
  for (const work of works) {
    for (const analysis of work.analyses) builder.use(analysis);
    for (const row of work.rows) for (const units of Object.values(row.sides)) for (const unit of units) {
      for (const line of unit.lines) if (Array.isArray(line)) for (const piece of line) {
        if (typeof piece !== "string") builder.attest(piece[0], piece[1].map((id) => work.analyses[id]!));
      }
    }
  }
  const tables = new Map<string, Paradigm[]>();
  const counts = { wiktionary: 0, edition: 0 };
  for (const paradigm of builder.build(wiktionary)) {
    const key = fold(paradigm.lemma);
    tables.set(key, [...tables.get(key) ?? [], paradigm]);
    counts[paradigm.source]++;
  }
  return { tables, counts };
}
