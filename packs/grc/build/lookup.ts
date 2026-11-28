// Looks up the Ancient Greek reader's lemmas in the dictionaries (Autenrieth's Homeric Dictionary for Homer's words, the
// Middle Liddell, the LSJ) and writes each lemma's dictionary record and lexicon gloss: AGDT's lemmas for Homer,
// GLAUx's for the other collections (corpora/greek/build.ts).
import type { Article, DictHit } from "../../../src/lib/dict";
import { abridge } from "../../../scripts/core/abridge";
import { pack as greek } from "../index";
import { looseKey, unaccent } from "../spelling";
import { bareKey, HeadwordIndex, type Found } from "./headwords";
import { headwordForm, parseAutenrieth, parseLiddell, parseLsj, type LexiconEntry } from "./lexica";

const LSJ_ENTRIES = 116_497;
/** Longest LSJ article kept, in characters of senses (the LSJ's entry for ἐπί alone is 100 KB). */
const LSJ_LIMIT = 14_000;

export interface LookupOptions {
  /** Every lemma of the reader, with its number of tokens. */
  lemmaTokens: ReadonlyMap<string, number>;
  /** Reads a cached source file by its path under the reader's cache. */
  read: (rel: string) => Promise<string>;
  /** Cache paths: Autenrieth, the Middle Liddell, and the LSJ's part n. */
  files: { autenrieth: string; liddell: string; lsj: (part: number) => string; lsjParts: number };
  /** Homer's lemmas: those (and lemmas spelt like them) are looked up in Autenrieth's Homeric Dictionary, the first. */
  homeric: ReadonlySet<string>;
  /** Lemmas no dictionary lists, with the reason: the lookup throws on any other, and on one that is listed. */
  noEntry: Readonly<Record<string, string>>;
  /** Share of tokens whose lemma must have a dictionary entry. */
  minCoverage: number;
  /**
   * Names (capitalized lemmas) may have no entry, unlisted in `noEntry`: they are counted, and left out of the coverage.
   * For a reader of many names the dictionaries do not list (Pindar's victors and their kin).
   */
  names?: true;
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
  /** The headword the dictionaries list the lemma under, when it differs in accent (τε is listed as τέ). */
  via?: string;
}

const plain = (html: string): string =>
  html.replace(/<[^>]+>/gu, "").replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/&amp;/gu, "&").replace(/\s+/gu, " ").trim();
/** A gloss that only sends the reader elsewhere ("see μάλα", "= ἕλωρ, Il. 1.4"): what it says and the word it names. */
const REFERENCE = /^((?:see|=|v\.|Sup\. of|Comp\. of|poet\. form of)\s+([\p{Script=Greek}\u0345]+))/u;

export async function lookUpLemmas({ lemmaTokens, read, files, homeric, noEntry: listed, minCoverage, names }: LookupOptions): Promise<Lookups> {
  const lemmas = [...lemmaTokens.keys()];
  const wantedKeys = new Set(lemmas.map((lemma) => bareKey(looseKey(lemma))));
  const wanted = (key: string) => wantedKeys.has(bareKey(key));
  const homericKeys = new Set([...homeric].map(looseKey));
  const lsj: LexiconEntry[] = [];
  let lsjTotal = 0;
  for (let part = 1; part <= files.lsjParts; part++) {
    const { entries, total } = parseLsj(await read(files.lsj(part)), wanted);
    lsj.push(...entries);
    lsjTotal += total;
  }
  if (lsjTotal !== LSJ_ENTRIES) throw new Error(`The LSJ has ${lsjTotal} entries, expected ${LSJ_ENTRIES}`);
  const dictionaries = [
    { id: "autenrieth", index: new HeadwordIndex(parseAutenrieth(await read(files.autenrieth), (key) => homericKeys.has(unaccent(key)))) },
    { id: "middle-liddell", index: new HeadwordIndex(parseLiddell(await read(files.liddell), wanted)) },
    { id: "lsj", index: new HeadwordIndex(lsj) },
  ];

  const lookups = new Map<string, Lookup>();
  const accentOnly = new Set<string>();
  const noEntry: string[] = [];
  for (const lemma of lemmas) {
    const found = dictionaries.flatMap(({ id, index }) => {
      if (id === "autenrieth" && !homericKeys.has(looseKey(lemma))) return [];
      const hit = index.find(lemma);
      return hit ? [{ id, found: hit }] : [];
    });
    const first = found[0];
    const head = first?.found.how === "accent" ? headwordForm(first.found.entries[0]!.article).normalize("NFC") : undefined;
    lookups.set(lemma, { found, ...(head && head !== lemma ? { via: head } : {}) });
    if (found.some(({ found: hit }) => hit.how === "accent")) accentOnly.add(lemma);
    if (!found.length) noEntry.push(lemma);
  }
  const isName = (lemma: string) => names === true && /^\p{Lu}/u.test(lemma);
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
   * The lexicon's gloss for a lemma: the first italic (the translation) in the first article that has one; else the
   * opening of the first sense, which for a name is its description; a bare cross-reference gives its target's gloss.
   */
  function glossOf(lemma: string, hops = 2): string {
    const senses = (lookups.get(lemma)?.found ?? []).flatMap(({ found }) => found.entries)
      .flatMap((entry) => entry.article.sections.flatMap((section) => section.senses ?? []));
    for (const sense of senses) {
      const italic = /<i>([^<]+)<\/i>/u.exec(sense.gloss)?.[1];
      if (italic) return plain(italic).replace(/[,;:.\s—]+$/u, "");
    }
    const opening = plain(senses[0]?.gloss ?? "");
    const [, reference, target] = REFERENCE.exec(opening) ?? [];
    const followed = target && hops > 0 && lookups.has(target) ? glossOf(target, hops - 1) : "";
    return followed || (reference ?? opening).replace(/[,;:.\s—]+$/u, "");
  }

  const records = new Map<string, DictHit>();
  const glosses = new Map<string, string>();
  for (const [lemma, { found, via }] of lookups) {
    if (!found.length) continue;
    const key = greek.fold(lemma);
    const entries: Record<string, Article[]> = {};
    for (const { id, found: hit } of found) {
      entries[id] = hit.entries.map((entry) => id === "lsj" ? abridge(entry.article, LSJ_LIMIT, "the whole entry is in the LSJ at Perseus") : entry.article);
    }
    const record: DictHit = { entries, ...(via ? { via } : {}) };
    // A name and a word that differ only in the capital (Χάρις, χάρις) find the same entries and share the record.
    const other = records.get(key);
    if (other && JSON.stringify(other) !== JSON.stringify(record)) throw new Error(`The lemmas ${lemma} and another have the same key ${key}`);
    records.set(key, record);
    glosses.set(lemma, glossOf(lemma));
  }

  const per = Object.fromEntries(dictionaries.map(({ id }) => [id, [...lookups.values()].filter((l) => l.found.some((f) => f.id === id)).length]));
  const summary = [
    `lemmas: ${lemmas.length}; with a dictionary entry: ${lemmas.length - noEntry.length} ` +
      `(${(100 * coverage).toFixed(2)}% of tokens${unnamed.length ? " other than names without one" : ""}), ` +
      `${accentOnly.size} of them found by ignoring an accent; without: ${noEntry.filter((l) => !isName(l)).join(" ") || "none"}` +
      (unnamed.length ? `; names without an entry: ${unnamed.length} (${count(unnamed)} tokens)` : ""),
    `lemmas with an entry in: ${Object.entries(per).map(([id, n]) => `${id} ${n}`).join(", ")}; lexicon glosses: ${[...glosses.values()].filter(Boolean).length} of ${glosses.size}`,
  ];
  return { records, glosses, summary };
}
