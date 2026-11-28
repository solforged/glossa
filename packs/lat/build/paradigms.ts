// Latin inflection tables from the Wiktionary extract (wiktionary.ts), joined with the forms LASLA attests in the text.
// Cell keys are packs/lat/paradigm.ts's. A verb's table gathers the declensions of its participles and gerundive from
// their own entries, and an adjective's the declensions of its comparative and superlative.
import type { Analysis } from "../../../scripts/core/types";
import { morphCells, paradigmKind, type LatinParadigm as Paradigm, type ParadigmKind } from "../paradigm";
import { fold } from "../spelling";
import type { WiktEntry } from "./wiktionary";

/**
 * A table one Wiktionary entry gives. A "participle" entry declines like an adjective (its cells are "pos|…"): it
 * serves participial adjectives (apertus) and is merged into its verb's table.
 */
export interface Candidate {
  word: string;
  kind: ParadigmKind | "participle";
  cells: Paradigm["cells"];
  /** The degree of an adjective's or participle's own declension: pos, cmp or sup. */
  degree?: string;
}

const CASE: Record<string, string> = {
  nominative: "n", genitive: "g", dative: "d", accusative: "a", ablative: "b", vocative: "v", locative: "l",
};
const GENDER: Record<string, string> = { masculine: "m", feminine: "f", neuter: "n" };
const PERSON: Record<string, string> = { "first-person": "1", "second-person": "2", "third-person": "3" };
/** Forms of sum that write out the perfect passive system ("ruptus + present active indicative of sum"). */
const SUM: Record<string, readonly [string, string, readonly string[]]> = {
  "present active indicative": ["perf", "ind", ["sum", "es", "est", "sumus", "estis", "sunt"]],
  "imperfect active indicative": ["plup", "ind", ["eram", "erās", "erat", "erāmus", "erātis", "erant"]],
  "future active indicative": ["futp", "ind", ["erō", "eris", "erit", "erimus", "eritis", "erunt"]],
  "present active subjunctive": ["perf", "sub", ["sim", "sīs", "sit", "sīmus", "sītis", "sint"]],
  "imperfect active subjunctive": ["plup", "sub", ["essem", "essēs", "esset", "essēmus", "essētis", "essent"]],
};
const PERSONS = ["1sg", "2sg", "3sg", "1pl", "2pl", "3pl"] as const;

function addForm(cells: Paradigm["cells"], key: string, value: string): void {
  const form = value.trim().normalize("NFC");
  if (!form || form === "-") return;
  const forms = cells[key] ??= [];
  if (!forms.includes(form)) forms.push(form);
}

const pick = (tags: readonly string[], table: Record<string, string>): string[] =>
  tags.flatMap((tag) => (table[tag] ? [table[tag]] : []));

/** Nominal cells of a declension form: a form without number or gender tags stands for every number or gender. */
function nominalCodes(tags: readonly string[], genders: boolean): string[] {
  const cases = pick(tags, CASE);
  if (!cases.length) return [];
  const numbers = [tags.includes("singular") ? "s" : "", tags.includes("plural") ? "p" : ""].filter(Boolean);
  const gs = genders ? pick(tags, GENDER) : [""];
  return cases.flatMap((c) => (numbers.length ? numbers : ["s", "p"])
    .flatMap((n) => (gs.length ? gs : ["m", "f", "n"]).map((g) => `${c}${n}${g}`)));
}

/** The participle a conjugation form names: ppres, pperf, pfut or gdv. */
function participleMode(tags: readonly string[]): string | undefined {
  if (tags.includes("present")) return "ppres";
  if (tags.includes("perfect")) return "pperf";
  if (tags.includes("future")) return tags.includes("passive") ? "gdv" : "pfut";
  return undefined;
}

/** A conjugation form's cells (several for the written-out perfect passive), or [] for forms the table leaves out. */
function verbCells(form: string, tags: readonly string[]): [string, string][] {
  // Archaic sigmatic futures and aorists (rupsō, rupsim) and the potential infinitives have no row.
  if (tags.some((tag) => tag === "sigmatic" || tag === "aorist" || tag === "potential")) return [];
  const has = (tag: string) => tags.includes(tag);
  const voice = has("passive") ? "pass" : "act";
  if (has("gerund")) return pick(tags, CASE).map((c) => [`ger|${c}`, form]);
  if (has("supine")) return pick(tags, CASE).map((c) => [`sup|${c}`, form]);
  if (has("participle")) {
    if (has("future") && has("perfect")) return [];
    const mode = participleMode(tags);
    return mode ? [[`part|${mode}`, form]] : [];
  }
  if (has("infinitive")) {
    if (has("future") && has("perfect")) return [];
    return [[`${voice}|inf_${has("perfect") ? "perf" : has("future") ? "fut" : "pres"}`, form]];
  }
  const compound = /^(\S+) \+ (.+) of sum$/u.exec(form);
  if (compound) {
    const [, participle, auxiliary] = compound;
    const sum = SUM[auxiliary!];
    if (!sum || !participle!.endsWith("us")) return [];
    const plural = `${participle!.slice(0, -2)}ī`;
    return PERSONS.map((person, i) =>
      [`${voice}|${sum[0]}_${sum[1]}_${person}`, `${person.endsWith("sg") ? participle : plural} ${sum[2][i]}`]);
  }
  const mood = has("indicative") ? "ind" : has("subjunctive") ? "sub" : has("imperative") ? "imp" : "";
  const tense = has("future") ? (has("perfect") ? "futp" : "fut") : has("pluperfect") ? "plup" : has("perfect") ? "perf"
    : has("imperfect") ? "impf" : has("present") ? "pres" : "";
  const persons = pick(tags, PERSON);
  const numbers = [has("singular") ? "sg" : "", has("plural") ? "pl" : ""].filter(Boolean);
  if (!mood || !tense || !persons.length || !numbers.length) return [];
  return persons.flatMap((p) => numbers.map((n): [string, string] => [`${voice}|${tense}_${mood}_${p}${n}`, form]));
}

/** The table one entry gives, or undefined when it has none the reader uses. */
export function extract(entry: WiktEntry): Candidate | undefined {
  const cells: Paradigm["cells"] = {};
  let kind: Candidate["kind"];
  let degree: string | undefined;
  // Participle entries often do not say which participle they decline; the verb's table names it.
  if (entry.pos === "verb" && entry.tags.includes("participle")) {
    degree = "pos";
    kind = "participle";
    for (const { form, tags } of entry.forms) for (const code of nominalCodes(tags, true)) addForm(cells, `pos|${code}`, form);
  } else if (entry.pos === "verb") {
    kind = "verb";
    for (const { form, tags } of entry.forms) for (const [key, value] of verbCells(form, tags)) addForm(cells, key, value);
  } else if (entry.pos === "noun" || entry.pos === "name") {
    kind = "noun";
    for (const { form, tags } of entry.forms) for (const code of nominalCodes(tags, false)) addForm(cells, `|${code}`, form);
  } else {
    // Personal pronouns (ego, suī) decline without gender: their forms name no gender, or all three.
    const genders = entry.forms.map(({ tags }) => pick(tags, GENDER).length);
    const personal = entry.pos === "pron" && genders.every((count) => count === 0 || count === 3);
    kind = personal ? "noun" : "adj";
    // Wiktionary tags summus both comparative and superlative ("superior").
    const own = entry.tags.includes("superlative") ? "sup" : entry.tags.includes("comparative") ? "cmp" : "pos";
    if (!personal) degree = own;
    for (const { form, tags } of entry.forms) {
      for (const code of nominalCodes(tags, !personal)) addForm(cells, personal ? `|${code}` : `${own}|${code}`, form);
    }
  }
  if (!Object.keys(cells).length) return undefined;
  return degree ? { word: entry.word, kind, cells, degree } : { word: entry.word, kind, cells };
}

/**
 * Another entry's declension merged into a table under `mode`: a verb's participles, an adjective's comparison. The
 * entry's own degree is ignored, as Wiktionary does not always tag it (plūrimus, the superlative of multus).
 */
function mergeNamed(target: Paradigm["cells"], source: Candidate | undefined, mode: string): void {
  for (const [key, forms] of Object.entries(source?.cells ?? {})) {
    for (const form of forms) addForm(target, `${mode}|${key.slice(key.indexOf("|") + 1)}`, form);
  }
}

const modes = (cells: object): Set<string> => new Set(Object.keys(cells).map((key) => key.slice(0, key.indexOf("|"))));

/** Collects the lemmas the text uses and the forms LASLA attests for them. */
export class ParadigmBuilder {
  private readonly readings = new Map<string, Map<ParadigmKind, Paradigm["attested"]>>();

  use([lemma, morph]: Analysis): void {
    const kind = paradigmKind(morph);
    if (!kind) return;
    let kinds = this.readings.get(lemma);
    if (!kinds) this.readings.set(lemma, kinds = new Map());
    if (!kinds.has(kind)) kinds.set(kind, {});
  }

  /** The text's word and its analyses; only LASLA's own analyses ("e") attest a form. */
  attest(surface: string, analyses: readonly Analysis[]): void {
    for (const [lemma, morph, source, word] of analyses) {
      if (source !== "e") continue;
      const kind = paradigmKind(morph);
      const attested = kind && this.readings.get(lemma)?.get(kind);
      if (!attested) continue;
      // Capitals at the start of a line or sentence are not part of a common word's form.
      const own = word ?? surface;
      const form = /^\p{Lu}/u.test(lemma) ? own : own.toLowerCase();
      for (const cell of new Set(morphCells(morph))) {
        const forms = attested[cell] ??= {};
        forms[form] = (forms[form] ?? 0) + 1;
      }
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
    /** The declension of a named form: its participle entry, else an adjective entry (apertus, plūrimus). */
    const declension = (form: string): Candidate | undefined => {
      const found = byKey.get(fold(form)) ?? [];
      return found.find((c) => c.kind === "participle") ?? found.find((c) => c.kind === "adj");
    };
    const heads = new Map(entries.filter((entry) => entry.head).map((entry) => [entry.word, entry.head!]));
    // Merged into copies, so that every merge reads the named entry's own table.
    const tables = new Map([...byKey].map(([key, candidates]) => [key, candidates.map((candidate): Candidate => {
      const cells = structuredClone(candidate.cells);
      if (candidate.kind === "verb") {
        for (const [key, forms] of Object.entries(candidate.cells)) {
          if (key.startsWith("part|")) mergeNamed(cells, declension(forms[0]!), key.slice(5));
        }
      } else if (candidate.kind === "adj" && candidate.cells["pos|nsm"]) {
        // Every form the head line names (superus: suprēmus and summus).
        for (const { form, tags } of heads.get(candidate.word) ?? []) {
          const degree = tags.includes("comparative") ? "cmp" : "sup";
          if (degree !== candidate.degree) mergeNamed(cells, declension(form), degree);
        }
      }
      return { ...candidate, cells };
    })]));
    const out: Paradigm[] = [];
    for (const [lemma, kinds] of this.readings) for (const [kind, attested] of kinds) {
      // A common noun's table is not a name's, nor the other way round (Amor, amor).
      const proper = /^\p{Lu}/u.test(lemma);
      const candidates = (tables.get(fold(lemma)) ?? []).filter((c) => (c.kind === kind
        || kind === "adj" && c.kind === "participle") && (kind !== "noun" || /^\p{Lu}/u.test(c.word) === proper));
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
      if (best && kind === "adj") {
        // LASLA and Wiktionary can disagree on a word's degree (prīmus a superlative, propior a positive): when the
        // degree the text uses most is one the table lacks, the entry's own declension is filed under it.
        const counts = new Map<string, number>();
        for (const [cell, forms] of Object.entries(attested)) {
          const mode = cell.slice(0, cell.indexOf("|"));
          counts.set(mode, (counts.get(mode) ?? 0) + Object.values(forms).reduce((a, b) => a + b, 0));
        }
        const main = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
        const own = best.degree;
        if (own && main && !modes(best.cells).has(main)) {
          best = { ...best, cells: Object.fromEntries(Object.entries(best.cells).map(([key, forms]) =>
            [key.startsWith(`${own}|`) ? `${main}${key.slice(own.length)}` : key, forms])) };
        }
      }
      if (best) out.push({ lemma, kind, cells: best.cells, attested, source: "wiktionary" });
      else if (Object.keys(attested).length >= 2) out.push({ lemma, kind, cells: {}, attested, source: "edition" });
    }
    return out;
  }
}
