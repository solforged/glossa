// Wiktionary's Ancient Greek inflection tables, from kaikki.org's extract of the English Wiktionary (one JSON object
// per entry and part of speech, 400 MB). The reader's build does not read the dump: it reads an extract kept in the
// repository (hosted in R2 and cached at packs/grc/data/wiktionary.jsonl.zst, shared by every Ancient Greek reader), which `extractWiktionary`
// makes by streaming the dump twice: for the entries spelt like a lemma of any reader's text, then for the participles
// their verb tables name, whose declensions are entries of their own.
//
// kaikki writes each of an entry's tables as a "table-tags" row naming it ("Epic declension-2", "Attic imperfect",
// "contracted present") followed by its forms. The extract keeps those rows, and only the Epic and Attic tables: the
// reader shows those two (Ionic, Doric, Koine … are left out). Romanizations, which kaikki lists among the forms
// untagged, are left out too.
import { exists, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { downloadToFile, fetchR2Blobs, kaikkiDump } from "../../../scripts/core/fetch";
import { formatEntries, parseEntries, scanKaikki, sortEntries } from "../../../scripts/core/kaikki";
import { readPinned, sha256, SOURCE_ZSTD_LEVEL } from "../../../scripts/core/pins";
import { fold } from "../spelling";

/** kaikki.org's dump of the English Wiktionary's Ancient Greek entries. */
export const KAIKKI_URL = "https://kaikki.org/dictionary/Ancient%20Greek/kaikki.org-dictionary-AncientGreek.jsonl";

/** The Wiktionary extract cached locally (hosted in R2, zstd-compressed): the tables of every reader's lemmas run to 88 MB of JSON lines. */
export const WIKTIONARY = join(import.meta.dir, "..", "data", "wiktionary.jsonl.zst");
/** SHA-256 of the text of the extract, not of the compressed blob. */
export const WIKTIONARY_SHA = "9dfc9dd21aef8299ae133cdbe4c1b27937bd1f46d4dd812e669f3701903ec814";

export const readWiktionary = (): Promise<string> =>
  readPinned(WIKTIONARY, WIKTIONARY_SHA, "packs/grc/data/wiktionary.jsonl.zst");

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

/**
 * With `rewrite`, streams kaikki's current dump into the cache (`kaikkiDump`; not pinned: kaikki republishes it weekly)
 * and rewrites the extract from it for `keys`, the lemmas of every Ancient Greek reader (`sharedWiktionaryKeys("grc")`
 * in scripts/core/fetch.ts). Otherwise checks the extract against its pin.
 */
export async function keepWiktionary(keys: () => Promise<Iterable<string>>, rewrite: boolean, force: boolean): Promise<void> {
  if (!rewrite) {
    await fetchR2Blobs({ reader: "grc", dir: join(WIKTIONARY, ".."), files: { "wiktionary.jsonl.zst": WIKTIONARY_SHA }, force });
    return;
  }
  const dump = kaikkiDump("Ancient Greek");
  if (force || !await exists(dump)) {
    const size = await downloadToFile(dump, KAIKKI_URL, { reader: "greek" });
    console.log(`fetched ${dump} (${size.toLocaleString()} bytes)`);
  }
  const text = formatExtract(await extractWiktionary(dump, await keys()));
  const compressed = Bun.zstdCompressSync(new TextEncoder().encode(text), { level: SOURCE_ZSTD_LEVEL });
  await mkdir(join(WIKTIONARY, ".."), { recursive: true });
  await Bun.write(WIKTIONARY, compressed);
  const sha = sha256(text);
  console.log(`wrote packs/grc/data/wiktionary.jsonl.zst (${Buffer.byteLength(text).toLocaleString()} bytes, ` +
    `${compressed.length.toLocaleString()} zstd), SHA-256 of the text ${sha}`);
  if (sha !== WIKTIONARY_SHA) console.log("the extract changed: set WIKTIONARY_SHA in packs/grc/build/wiktionary.ts and run `bun run publish:sources`");
}
