// The cells of an entry's table in Wiktionary's Old French as kaikki.org extracts it: verbs' forms come from
// conjugation templates, tagged with mood, tense, person and number; nouns' from their headword line, tagged with case
// and number.
import type { Paradigm } from "../../../src/lib/paradigm";
import type { ParadigmKind } from "../paradigm";

export interface FormEntry {
  word: string;
  pos: string;
  forms?: { form: string; tags?: string[]; source?: string }[];
}

const PERSON: Readonly<Record<string, string>> = { "first-person": "1", "second-person": "2", "third-person": "3" };
const TENSE: Readonly<Record<string, string>> = { present: "pres", imperfect: "impf", preterite: "pret", future: "fut" };

/** The cell a conjugation form's tags name. */
function verbCell(tags: readonly string[]): string | undefined {
  const has = (tag: string) => tags.includes(tag);
  if (has("multiword-construction") || has("table-tags") || has("inflection-template")) return undefined;
  if (has("infinitive")) return "inf";
  if (has("gerund")) return "ger";
  if (has("participle")) return has("past") ? "part_past" : "part_pres";
  const person = tags.map((tag) => PERSON[tag]).find(Boolean);
  const number = has("plural") ? "p" : has("singular") ? "s" : undefined;
  if (!person || !number) return undefined;
  if (has("imperative")) return `imp_${person}${number}`;
  if (has("conditional")) return `cond_${person}${number}`;
  const tense = Object.entries(TENSE).find(([tag]) => has(tag))?.[1];
  if (!tense) return undefined;
  return `${has("subjunctive") ? "sub" : "ind"}_${tense}_${person}${number}`;
}

function nounCell(tags: readonly string[]): string | undefined {
  const c = tags.includes("oblique") ? "o" : tags.includes("nominative") || tags.includes("subjective") ? "n" : undefined;
  const number = tags.includes("plural") ? "p" : tags.includes("singular") ? "s" : undefined;
  return c && number ? `${c}${number}` : undefined;
}

/** The table `entry` gives for `lemma`, the headword the reader shows; undefined when it lists no forms. */
export function paradigm(entry: FormEntry, lemma: string): Paradigm | undefined {
  const kind: ParadigmKind | undefined = entry.pos === "noun" ? "noun" : entry.pos === "verb" ? "verb" : undefined;
  if (!kind) return undefined;
  const cells: Record<string, string[]> = {};
  const add = (cell: string, form: string) => {
    const forms = cells[cell] ??= [];
    if (!forms.includes(form)) forms.push(form);
  };
  for (const { form, tags = [], source } of entry.forms ?? []) {
    // "-" is an empty cell; a dot under a letter marks a sound the spelling may drop.
    if (form === "-" || form.includes(" ") || form.includes("\u0323") || form.normalize("NFD").includes("\u0323")) continue;
    if (kind === "verb" && source !== "conjugation") continue;
    const cell = kind === "verb" ? verbCell(tags) : nounCell(tags);
    if (cell) add(cell, form);
  }
  if (!Object.keys(cells).length) return undefined;
  // The headword is the oblique singular, which the headword line does not repeat.
  if (kind === "noun") cells.os = [entry.word, ...cells.os?.filter((form) => form !== entry.word) ?? []];
  return { lemma, kind, cells, attested: {}, source: "wiktionary" };
}
