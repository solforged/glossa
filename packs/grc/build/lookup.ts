// Looks up a Greek reader's lemmas in the dictionaries (Autenrieth's Homeric Dictionary for Homer's words, the Middle
// Liddell, the LSJ) and writes each lemma's dictionary record and lexicon gloss: AGDT's lemmas for Homer and GLAUx's
// for the other collections of the Ancient Greek reader (corpora/grc/greek/build.ts), the Tischendorf edition's for the
// New Testament of the Greek Bible reader (corpora/grc/greek-bible/new-testament/build.ts), which brings Dodson's entries
// of its own, and lxx-morph's for its Septuagint (corpora/grc/greek-bible/septuagint/build.ts), some of which the
// dictionaries list under another headword; mergeLookups joins those two collections' lookups.
import { join } from "node:path";
import type { Article, DictHit } from "../../../src/lib/dict";
import { buildGlossary, type GlossaryItem, readGlossaryJsonl } from "../../../scripts/core/glossary";
import { isMeaning } from "../../../src/lib/gloss";
import { abridge } from "../../../scripts/core/abridge";
import { pack as greek } from "../index";
import { looseKey, unaccent } from "../spelling";
import { chooseGloss } from "./gloss";
import { bareKey, HeadwordIndex, ownWord, type Found } from "./headwords";
import { headwordForm, parseAutenrieth, parseLiddell, parseLsj, type LexiconEntry } from "./lexica";
import { esc } from "../../../scripts/core/html";

const LSJ_ENTRIES = 116_497;
/** Longest LSJ article kept, in characters of senses (the LSJ's entry for ἐπί alone is 100 KB). */
const LSJ_LIMIT = 14_000;

export interface LookupOptions {
  /** Every lemma of the reader, with its number of tokens. */
  lemmaTokens: ReadonlyMap<string, number>;
  /** Reads a cached source file by its path under the reader's cache. */
  read: (rel: string) => Promise<string>;
  /** Cache paths: Autenrieth (when the reader has Homeric words), the Middle Liddell, and the LSJ's part n. */
  files: { autenrieth?: string; liddell: string; lsj: (part: number) => string; lsjParts: number };
  /**
   * Homer's lemmas, with their number of tokens in Homer: those (and lemmas spelt like them) are looked up in
   * Autenrieth's Homeric Dictionary, the first, and one mostly Homer's keeps a Homeric gloss (gloss.ts).
   */
  homeric: ReadonlyMap<string, number>;
  /** Lemmas no dictionary lists, with the reason: the lookup throws on any other, and on one that is listed. */
  noEntry: Readonly<Record<string, string>>;
  /** Share of tokens whose lemma must have a dictionary entry. */
  minCoverage: number;
  /**
   * Names may have no entry, unlisted in `noEntry`: they are counted, and left out of the coverage. `true` takes the
   * capitalized lemmas for names, for a reader of many names the dictionaries do not list (Pindar's victors and their
   * kin); a function says which lemmas are names (the Septuagint's Hebrew words, which Rahlfs leaves unaccented).
   */
  names?: true | ((lemma: string) => boolean);
  /**
   * Entries the reader brings for its lemmas, by lemma: articles by dictionary id, shown before the others, and the
   * lexicon's gloss. A lemma with them has an entry.
   */
  own?: ReadonlyMap<string, { entries: Readonly<Record<string, Article[]>>; gloss: string }>;
  /**
   * Headwords to try, in order, for a lemma that no dictionary lists as it stands (the active πορεύω for the deponent
   * πορεύομαι): the lemma has the entries of the first one found, and the word panel says it is listed under it.
   */
  related?: (lemma: string) => readonly string[];
}

export interface Lookups {
  /** Dictionary records keyed like the shards: the fold of the lemma. */
  records: Map<string, DictHit>;
  /** The lexicon's gloss of each lemma with an entry. */
  glosses: Map<string, string>;
  /** Lines for the build's log. */
  summary: string[];
}

interface Lookup {
  found: { id: string; found: Found }[];
  /** The headword the dictionaries list the lemma under, when it differs in accent (τε is listed as τέ) or is related. */
  via?: string;
}

const plain = (html: string): string =>
  html.replace(/<[^>]+>/gu, "").replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/&amp;/gu, "&").replace(/\s+/gu, " ").trim();
/** A gloss that only sends the reader elsewhere ("see μάλα", "= ἕλωρ, Il. 1.4"): what it says and the word it names. */
const REFERENCE = /^((?:see|=|v\.|Sup\. of|Comp\. of|poet\. form of)\s+([\p{Script=Greek}\u0345]+))/u;
/** A NO_ENTRY value that merely states absence from the lexica rather than giving a gloss. */
const BARE_ABSENCE = /^(?:not a headword of the |(?:a|an)\s+[^:“‘"']*?\bneither dictionary lists\b)/iu;

/** Cleans a NO_ENTRY description for display as an editorial gloss, or "" if it carries no definition. */
export function editorialNote(note: string): string {
  const trimmed = note.trim();
  if (!trimmed || BARE_ABSENCE.test(trimmed)) return "";
  return trimmed
    .replace(/:\s+(?:a|an)\s+[^:]*?\b(?:neither dictionary|none of the dictionaries|the LSJ)\b[^]*$/iu, "")
    .replace(/,\s+which\s+(?:neither dictionary|none of the dictionaries|the LSJ)\b[^]*$/iu, "")
    .replace(/:\s*(?:neither dictionary|none of the dictionaries|the LSJ|later than either dictionary)\b[^]*$/iu, "")
    .trim();
}

/**
 * The hand-checked glosses (glossary.jsonl) of frequent words whose dictionary translation is not the word as these
 * readers' texts use it: by lemma. Each stands first in the panel for its classes and is the lemma's gloss.
 */
const GLOSSARY: ReadonlyMap<string, GlossaryItem[]> =
  Map.groupBy(readGlossaryJsonl(join(import.meta.dir, "glossary.jsonl")), (item) => item.head);

export async function lookUpLemmas({
  lemmaTokens, read, files, homeric, noEntry: listed, minCoverage, names, own, related,
}: LookupOptions): Promise<Lookups> {
  const lemmas = [...lemmaTokens.keys()];
  const wantedKeys = new Set(lemmas.flatMap((lemma) => [lemma, ...related?.(lemma) ?? []]).map((word) => bareKey(looseKey(word))));
  const wanted = (key: string) => wantedKeys.has(bareKey(key));
  const homericKeys = new Set([...homeric.keys()].map(looseKey));
  const lsj: LexiconEntry[] = [];
  let lsjTotal = 0;
  for (let part = 1; part <= files.lsjParts; part++) {
    const { entries, total } = parseLsj(await read(files.lsj(part)), wanted);
    lsj.push(...entries);
    lsjTotal += total;
  }
  if (lsjTotal !== LSJ_ENTRIES) throw new Error(`The LSJ has ${lsjTotal} entries, expected ${LSJ_ENTRIES}`);
  const dictionaries = [
    ...files.autenrieth
      ? [{ id: "autenrieth", index: new HeadwordIndex(parseAutenrieth(await read(files.autenrieth), (key) => homericKeys.has(unaccent(key)))) }]
      : [],
    { id: "middle-liddell", index: new HeadwordIndex(parseLiddell(await read(files.liddell), wanted)) },
    { id: "lsj", index: new HeadwordIndex(lsj) },
  ];

  const lookups = new Map<string, Lookup>();
  const accentOnly = new Set<string>();
  const noEntry: string[] = [];
  for (const lemma of lemmas) {
    const search = (word: string) => ownWord(word, dictionaries.flatMap(({ id, index }) => {
      if (id === "autenrieth" && !homericKeys.has(looseKey(lemma))) return [];
      const hit = index.find(word);
      return hit ? [{ id, found: hit }] : [];
    }), dictionaries.map(({ index }) => index));
    let found = search(lemma);
    let elsewhere = false;
    for (const headword of found.length ? [] : related?.(lemma) ?? []) {
      found = search(headword);
      elsewhere = found.length > 0;
      if (elsewhere) break;
    }
    const first = found[0];
    const head = first && (elsewhere || found.every(({ found: hit }) => hit.how === "accent"))
      ? headwordForm(first.found.entries[0]!.article).normalize("NFC")
      : undefined;
    lookups.set(lemma, { found, ...(head && head !== lemma ? { via: head } : {}) });
    if (found.some(({ found: hit }) => hit.how === "accent")) accentOnly.add(lemma);
    if (!found.length && !own?.has(lemma)) noEntry.push(lemma);
  }
  const isName = (lemma: string) => typeof names === "function" ? names(lemma) : names === true && /^\p{Lu}/u.test(lemma);
  const unexplained = noEntry.filter((lemma) => !(lemma in listed) && !isName(lemma));
  if (unexplained.length) throw new Error(`No dictionary entry for ${unexplained.map((l) => `${l} (${lemmaTokens.get(l)})`).join(", ")}`);
  const stale = Object.keys(listed).filter((lemma) => !noEntry.includes(lemma));
  if (stale.length) throw new Error(`NO_ENTRY lemmas that have an entry (or are not in the text): ${stale.join(", ")}`);
  const count = (lemmas: readonly string[]) => lemmas.reduce((n, lemma) => n + lemmaTokens.get(lemma)!, 0);
  const unnamed = noEntry.filter((lemma) => isName(lemma));
  const tokens = count(lemmas) - count(unnamed);
  const coverage = 1 - count(noEntry.filter((lemma) => !isName(lemma))) / tokens;
  if (coverage < minCoverage) throw new Error(`Only ${(100 * coverage).toFixed(2)}% of tokens have a dictionary entry`);

  /**
   * The lexicon's gloss for a lemma: a translation from its entries (gloss.ts); else the opening of the first sense,
   * which for a name is its description; a bare cross-reference gives its target's gloss, or none when the target has
   * none.
   */
  function glossOf(lemma: string, hops = 2): string {
    const found = lookups.get(lemma)?.found ?? [];
    const gloss = chooseGloss(lemma, found, (homeric.get(lemma) ?? 0) > (lemmaTokens.get(lemma) ?? 0) / 2);
    if (gloss) return gloss;
    const opening = plain(found[0]?.found.entries[0]?.article.sections[0]?.senses?.[0]?.gloss ?? "");
    const [, reference, target] = REFERENCE.exec(opening) ?? [];
    const followed = target && hops > 0 && lookups.has(target) ? glossOf(target, hops - 1) : "";
    const text = (reference ?? opening).replace(/[,;:.\s—]+$/u, "");
    return followed || (isMeaning(text) ? text : "");
  }

  const records = new Map<string, DictHit>();
  /** The dictionaries' part of each key's record, which lemmas sharing the key must agree on. */
  const shared = new Map<string, string>();
  const glosses = new Map<string, string>();
  for (const [lemma, { found, via }] of lookups) {
    const mine = own?.get(lemma);
    const note = !found.length && !mine ? editorialNote(listed[lemma] ?? "") : "";
    if (!found.length && !mine && !note) continue;
    const key = greek.fold(lemma);
    const entries: Record<string, Article[]> = {};
    for (const { id, found: hit } of found) {
      entries[id] = hit.entries.map((entry) => id === "lsj" ? abridge(entry.article, LSJ_LIMIT, "the whole entry is in the LSJ at Perseus") : entry.article);
    }
    const record: DictHit = { entries, ...(via ? { via } : {}) };
    // A name and a word that differ only in the capital (Χάρις, χάρις) find the same entries and share the record, with
    // the entries each brings of its own (Dodson's Stephen and crown for Στέφανος and στέφανος).
    if (found.length || mine) {
      const json = JSON.stringify(record);
      if (shared.has(key) && shared.get(key) !== json) throw new Error(`The lemmas ${lemma} and another have the same key ${key}`);
      shared.set(key, json);
    }
    const kept = records.get(key) ?? { ...record, entries: {} };
    const extra: Record<string, Article[]> = {
      ...mine?.entries,
      ...(note ? { editorial: [{ head: lemma, sections: [{ senses: [{ gloss: esc(note) }] }] }] } : {}),
    };
    for (const [id, articles] of Object.entries(extra)) {
      const known = new Set((kept.entries[id] ?? []).map((article) => JSON.stringify(article)));
      kept.entries[id] = [...kept.entries[id] ?? [], ...articles.filter((article) => !known.has(JSON.stringify(article)))];
    }
    records.set(key, { ...kept, entries: { ...kept.entries, ...entries } });
    glosses.set(lemma, mine?.gloss || note || glossOf(lemma));
  }
  for (const lemma of lemmas) {
    const items = GLOSSARY.get(lemma);
    if (!items) continue;
    const key = greek.fold(lemma);
    const hit = records.get(key) ?? { entries: {} };
    const own = buildGlossary(items, greek.fold, "glossary.jsonl").values().next().value!.article;
    records.set(key, { ...hit, entries: { ...hit.entries, glossary: [...hit.entries.glossary ?? [], own] } });
    glosses.set(lemma, items[0]!.gloss);
  }

  const per: Record<string, number> = {};
  for (const mine of own?.values() ?? []) for (const id of Object.keys(mine.entries)) per[id] = (per[id] ?? 0) + 1;
  for (const { id } of dictionaries) per[id] = [...lookups.values()].filter((l) => l.found.some((f) => f.id === id)).length;
  const summary = [
    `lemmas: ${lemmas.length}; with a dictionary entry: ${lemmas.length - noEntry.length} ` +
      `(${(100 * coverage).toFixed(2)}% of tokens${unnamed.length ? " other than names without one" : ""}), ` +
      `${accentOnly.size} of them found by ignoring an accent; without: ${noEntry.filter((l) => !isName(l)).join(" ") || "none"}` +
      (unnamed.length ? `; names without an entry: ${unnamed.length} (${count(unnamed)} tokens)` : ""),
    `lemmas with an entry in: ${Object.entries(per).map(([id, n]) => `${id} ${n}`).join(", ")}; lexicon glosses: ${[...glosses.values()].filter(Boolean).length} of ${glosses.size}`,
  ];
  return { records, glosses, summary };
}

/** The dictionaries lookUpLemmas searches, by id; any other id in a record is articles the reader brought of its own. */
const DICTIONARIES: readonly string[] = ["autenrieth", "middle-liddell", "lsj"];

/**
 * The records and glosses of two lookups of one reader (the Septuagint's and the New Testament's, each under its own
 * policy) as one. A key both have takes the articles the reader brought of its own from both, `first`'s ahead and each
 * article once; and each dictionary's articles from the lookup that found the lemma under its own headword, else from
 * the other with the headword it found them under (`via`), `first` in a tie. A lemma both have takes `first`'s gloss
 * unless it has none.
 */
export function mergeLookups(first: Lookups, second: Lookups): Pick<Lookups, "records" | "glosses"> {
  const records = new Map(first.records);
  const found = (hit: DictHit) => Object.keys(hit.entries).some((id) => DICTIONARIES.includes(id));
  for (const [key, other] of second.records) {
    const mine = first.records.get(key);
    if (!mine || JSON.stringify(mine) === JSON.stringify(other)) {
      records.set(key, mine ?? other);
      continue;
    }
    const entries: Record<string, Article[]> = {};
    for (const hit of [mine, other]) {
      for (const [id, articles] of Object.entries(hit.entries)) {
        if (DICTIONARIES.includes(id)) continue;
        const kept = (entries[id] ??= []);
        const known = new Set(kept.map((article) => JSON.stringify(article)));
        kept.push(...articles.filter((article) => !known.has(JSON.stringify(article))));
      }
    }
    const listed = [mine, other].filter(found);
    const source = listed.find((hit) => !hit.via) ?? listed[0];
    for (const [id, articles] of Object.entries(source?.entries ?? {})) if (DICTIONARIES.includes(id)) entries[id] = articles;
    records.set(key, { entries, ...(source?.via ? { via: source.via } : {}) });
  }
  const glosses = new Map(second.glosses);
  for (const [lemma, gloss] of first.glosses) if (gloss || !glosses.has(lemma)) glosses.set(lemma, gloss);
  return { records, glosses };
}
