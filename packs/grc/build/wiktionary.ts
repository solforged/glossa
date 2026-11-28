// Wiktionary's Ancient Greek inflection tables, from kaikki.org's extract of the English Wiktionary (one JSON object
// per entry and part of speech, 400 MB). The reader's build does not read the dump: it reads an extract kept in the
// repository (corpora/greek/data/wiktionary.jsonl), which `extractWiktionary` makes by streaming the dump twice: for
// the entries spelt like a lemma of the text, then for the participles their verb tables name, whose declensions are
// entries of their own.
//
// kaikki writes each of an entry's tables as a "table-tags" row naming it ("Epic declension-2", "Attic imperfect",
// "contracted present") followed by its forms. The extract keeps those rows, and only the Epic and Attic tables: the
// reader shows those two (Ionic, Doric, Koine … are left out). Romanizations, which kaikki lists among the forms
// untagged, are left out too.
import { formatEntries, parseEntries, scanKaikki, sortEntries } from "../../../scripts/core/kaikki";
import { fold } from "../spelling";

export interface WiktForm {
  form: string;
  tags: string[];
}

export interface WiktEntry {
  word: string;
  pos: string;
  /** Tags every sense has, e.g. ["comparative"], ["participle"]. */
  tags: string[];
  /** Each kept table's "table-tags" row, then its forms. */
  forms: WiktForm[];
}

interface RawEntry {
  word?: string;
  pos?: string;
  senses?: { tags?: string[] }[];
  forms?: { form: string; tags?: string[]; source?: string }[];
}

const POS = new Set(["noun", "name", "adj", "verb", "pron", "det", "num", "article", "participle"]);
const OTHER = /\b(?:Ionic|Doric|Koine|Aeolic|Laconian|Lesbian|Boeotian|Arcadocypriot|Cretan|Thessalian|Lyric|Tragic)/u;

/** The dialect of a table from its label: "epic", "attic" (the default table), or undefined for one the reader leaves out. */
export function dialectOf(label: string): "epic" | "attic" | undefined {
  if (/\bEpic\b/u.test(label)) return "epic";
  return OTHER.test(label) && !/\bAttic\b/u.test(label) ? undefined : "attic";
}

/** The fields the reader uses, or undefined for an entry without an Epic or Attic table. */
export function trimEntry(raw: RawEntry): WiktEntry | undefined {
  if (!raw.word || !raw.pos || !POS.has(raw.pos)) return undefined;
  const forms: WiktForm[] = [];
  let keep = false;
  for (const form of raw.forms ?? []) {
    const tags = form.tags ?? [];
    if (!form.source || tags.includes("inflection-template") || tags.includes("class")) continue;
    if (tags.includes("table-tags")) {
      keep = dialectOf(form.form) !== undefined;
      if (keep) forms.push({ form: form.form, tags: ["table-tags"] });
    } else if (keep && /\p{Script=Greek}/u.test(form.form)) forms.push({ form: form.form, tags }); // not romanizations
  }
  if (!forms.some(({ tags }) => !tags.includes("table-tags"))) return undefined;
  const senses = raw.senses ?? [];
  const tags = senses.length ? (senses[0]!.tags ?? []).filter((tag) => senses.every((sense) => sense.tags?.includes(tag))) : [];
  return { word: raw.word, pos: raw.pos, tags: [...new Set(tags)].sort(), forms };
}

/** The participles a verb's tables name (their masculine nominative), whose declensions are entries of their own. */
export const namedForms = (entry: WiktEntry): string[] => entry.pos !== "verb" ? [] : entry.forms
  .filter(({ tags }) => tags.includes("participle") && tags.includes("masculine")).map(({ form }) => form);

/** The extract for these lemmas, sorted by word. */
export async function extractWiktionary(dumpPath: string, lemmas: Iterable<string>): Promise<WiktEntry[]> {
  const keys = new Set([...lemmas].map(fold));
  const entries: WiktEntry[] = [];
  for await (const raw of scanKaikki<RawEntry>(dumpPath, "Ancient Greek", fold, keys)) {
    const entry = trimEntry(raw);
    if (entry) entries.push(entry);
  }
  const named = new Set(entries.flatMap(namedForms).map(fold).filter((key) => !keys.has(key)));
  for await (const raw of scanKaikki<RawEntry>(dumpPath, "Ancient Greek", fold, named)) {
    const entry = trimEntry(raw);
    if (entry && entry.pos !== "noun" && entry.pos !== "name") entries.push(entry);
  }
  return sortEntries(entries);
}

export const formatExtract = (entries: readonly WiktEntry[]): string => formatEntries(entries);
export const parseExtract = (text: string): WiktEntry[] => parseEntries<WiktEntry>(text);
