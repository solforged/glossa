// Wiktionary's Latin inflection tables, from kaikki.org's extract of the English Wiktionary (one JSON object per entry
// per part of speech, 1.25 GB). The reader's build does not read the dump: it reads a small extract kept in the
// cached locally (hosted in R2, fetched to packs/lat/data/wiktionary.jsonl.zst), which `extractWiktionary` makes by streaming the dump twice. The
// first pass keeps the entries spelt like a lemma of the text; the second the entries for the participles, gerundives
// and comparison forms those entries name (rumpō → rumpēns, ruptus, ruptūrus, rumpendus; bonus → melior, optimus),
// whose declensions are pages of their own.
//
// An entry keeps its word, part of speech, the tags every sense shares (comparative, participle …) and its table forms
// (the forms kaikki took from the declension or conjugation template, with their tags), plus the comparison forms of
// its head line. Placeholders ("-") and table metadata are left out.
import { join } from "node:path";
import { parseEntries, scanKaikki, sortEntries } from "../../../scripts/core/kaikki";
import { fold } from "../spelling";
import { readBytes, sha256 } from "../../../scripts/core/pins";

export interface WiktForm {
  form: string;
  tags: string[];
}

export interface WiktEntry {
  word: string;
  pos: string;
  /** Tags every sense has, e.g. ["comparative", "declension-3"]. */
  tags: string[];
  /** Forms from the inflection table. */
  forms: WiktForm[];
  /** Comparative and superlative forms the head line names (bonus: melior, optimus, optumus). */
  head?: WiktForm[];
}

interface RawEntry {
  word?: string;
  pos?: string;
  lang_code?: string;
  senses?: { tags?: string[] }[];
  forms?: { form: string; tags?: string[]; source?: string }[];
}

/** Parts of speech whose entries can carry a table the reader uses. */
const POS = new Set(["noun", "name", "adj", "verb", "pron", "det", "num", "participle"]);
const META = new Set(["table-tags", "inflection-template", "canonical"]);
/** kaikki's sources for forms read from an inflection table; head-line forms have none. */
const TABLE = new Set(["declension", "conjugation", "inflection"]);

/** The fields the reader uses, or undefined for an entry without a table. */
export function trimEntry(raw: RawEntry): WiktEntry | undefined {
  if (!raw.word || !raw.pos || !POS.has(raw.pos) || raw.lang_code !== "la") return undefined;
  const forms: WiktForm[] = [];
  const head: WiktForm[] = [];
  for (const form of raw.forms ?? []) {
    const tags = form.tags ?? [];
    if (!form.form || form.form === "-" || tags.some((tag) => META.has(tag))) continue;
    if (form.source && TABLE.has(form.source)) forms.push({ form: form.form, tags });
    else if (!form.source && (tags.includes("comparative") || tags.includes("superlative"))) {
      head.push({ form: form.form, tags });
    }
  }
  if (!forms.length) return undefined;
  const senses = raw.senses ?? [];
  const tags = senses.length ? (senses[0]!.tags ?? []).filter((tag) => senses.every((sense) => sense.tags?.includes(tag))) : [];
  return { word: raw.word, pos: raw.pos, tags: [...new Set(tags)].sort(), forms, ...(head.length ? { head } : {}) };
}

/** Citation forms an entry's table names whose declensions are entries of their own. */
export function namedForms(entry: WiktEntry): string[] {
  const named = entry.forms.filter(({ tags }) => tags.includes("participle") && !tags.includes("potential")
    && (tags.includes("present") || tags.includes("perfect") || tags.includes("future")));
  return [...named, ...entry.head ?? []].map(({ form }) => form).filter((form) => !form.includes(" "));
}

const isNamedEntry = (entry: WiktEntry) => ["verb", "adj", "participle"].includes(entry.pos);
const namedKeys = (entries: WiktEntry[], direct: Set<string>) =>
  new Set(entries.flatMap(namedForms).map(fold).filter((key) => !direct.has(key)));

/** Select the same two sets as the dump scan, in extract order, without admitting another reader's homographs. */
export function entriesFor(entries: WiktEntry[], lemmas: Iterable<string>): WiktEntry[] {
  const keys = new Set([...lemmas].map(fold));
  const named = namedKeys(entries.filter((entry) => keys.has(fold(entry.word))), keys);
  return entries.filter((entry) => keys.has(fold(entry.word)) || (isNamedEntry(entry) && named.has(fold(entry.word))));
}

/** The extract for these lemmas (any spelling fold() accepts), in dump order within each word. */
export async function extractWiktionary(dumpPath: string, lemmas: Iterable<string>): Promise<WiktEntry[]> {
  const keys = new Set([...lemmas].map(fold));
  const entries: WiktEntry[] = [];
  for await (const raw of scanKaikki<RawEntry>(dumpPath, "Latin", fold, keys)) {
    const entry = trimEntry(raw);
    if (entry) entries.push(entry);
  }
  const named = namedKeys(entries, keys);
  for await (const raw of scanKaikki<RawEntry>(dumpPath, "Latin", fold, named)) {
    const entry = trimEntry(raw);
    if (entry && isNamedEntry(entry)) entries.push(entry);
  }
  return sortEntries(entries);
}

/** Collapse only byte-identical records. Equal headwords can carry different inflection tables. */
export const formatExtract = (entries: readonly WiktEntry[]): string =>
  [...new Set(entries.map((entry) => JSON.stringify(entry)))].join("\n") + "\n";

export const WIKTIONARY = join(import.meta.dir, "..", "data", "wiktionary.jsonl.zst");
/** Pin the JSONL bytes, independently of compression level and encoder version. */
export const WIKTIONARY_SHA = "f1c1b819f00e96c8e1367d29083e95028676f1691b916b54c150df41e577c708";

export async function checkedExtract(): Promise<Uint8Array> {
  const bytes = await readBytes(WIKTIONARY);
  const actual = sha256(bytes);
  if (actual !== WIKTIONARY_SHA) throw new Error(`${WIKTIONARY}: SHA-256 ${actual}, expected ${WIKTIONARY_SHA}`);
  return bytes;
}

export async function readWiktionary(lemmas: Iterable<string>): Promise<WiktEntry[]> {
  return entriesFor(parseEntries<WiktEntry>(new TextDecoder().decode(await checkedExtract())), lemmas);
}
