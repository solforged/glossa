// Downloads the Italian Classics reader's pinned sources into .cache/sources/italian, each collection's under its id
// (<collection>/sources.ts, machiavelli/discorsi-sources.ts), checks every download's SHA-256 and leaves what the
// builds read: the Commedia's treebank sentences in reading order, the Gutenberg texts, Toynbee's OCR text, Liber
// Liber's text of the Arte della guerra decoded to UTF-8, and for each collection the Wiktionary entries its
// annotation's lemmas need. Thomson's Discourses are downloaded and checked against their pin too, though the build
// reads the vendored English. The Machiavelli CoNLL-U, Farneworth's English and the Discorsi's vendored files are
// checked into machiavelli/data and are not fetched; the Discorsi's are checked against data/discorsi/pins.json here.
import { exists, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { looseKey } from "../../../packs/ita/spelling";
import { type RawEntry, redirects, reduceEntry, type WiktEntry } from "../../../packs/ita/build/wiktionary";
import { download, fetchPinned, gutenbergMirrors, stream } from "../../../scripts/core/fetch";
import { sha256 } from "../../../scripts/core/pins";
import { zipMember } from "../../../scripts/core/zip";
import { CACHE } from "./common";
import { DERIVED as DANTE, FILES, MIRRORS, UD_FILES, udUrl } from "./dante/sources";
import { DISCORSI_CACHE, DISCORSI_SOURCE, DISCORSI_UNITS } from "./machiavelli/discorsi-sources";
import { ARTE_DATA, DATA } from "./machiavelli/lib/align";
import { checkDiscorsiData, DISCORSI_DATA } from "./machiavelli/lib/discorsi-text";
import { ARTE_UNITS, DERIVED as MACHIAVELLI, GUTENBERG, LIBERLIBER, PRINCE_UNITS } from "./machiavelli/sources";

/**
 * Wiktionary's Italian entries (CC BY-SA 4.0 and GFDL) as extracted by Wiktextract and published by kaikki.org. The
 * dump is regenerated weekly at a fixed URL (and the post-processed file is to be withdrawn), so the reader uses the
 * Internet Archive's capture of 2025-06-21, which does not change.
 */
const KAIKKI: readonly [url: string, sha: string] = [
  "https://web.archive.org/web/20250621125649id_/https://kaikki.org/dictionary/Italian/kaikki.org-dictionary-Italian.jsonl",
  "f89847fdfa315aa414580be949e2c0c10c77281b3d2c17f66c5e64bacbf69dbf",
];

async function save(collection: string, rel: string, content: Uint8Array | string): Promise<void> {
  await mkdir(join(CACHE, collection), { recursive: true });
  await Bun.write(join(CACHE, collection, rel), content);
  console.log(`fetched italian/${collection}/${rel} (${(typeof content === "string" ? Buffer.byteLength(content) : content.length).toLocaleString()} bytes)`);
}

const isCached = async (collection: string, rel: string): Promise<boolean> => {
  const hit = await exists(join(CACHE, collection, rel));
  if (hit) console.log(`cached  italian/${collection}/${rel}`);
  return hit;
};

const prefixed = <T>(collection: string, pins: Readonly<Record<string, T>>): [string, T][] =>
  Object.entries(pins).map(([rel, pin]) => [join(collection, rel), pin]);

const CANTICHE = ["Inferno", "Purgatorio", "Paradiso"];
const SENT_ID = /^# sent_id = OldItalian_Dante_(Inferno|Purgatorio|Paradiso)-(\d+)$/mu;

/** The sentences of the three treebank files in reading order, which their ids give. */
async function fetchTreebank(): Promise<void> {
  const sentences: { cantica: number; n: number; text: string }[] = [];
  for (const [file, sha] of Object.entries(UD_FILES)) {
    const bytes = await download(udUrl(file), { reader: "italian", sha });
    if (file === "LICENSE.txt") continue;
    for (const block of new TextDecoder().decode(bytes).split(/\n{2,}/u)) {
      if (!block.trim()) continue;
      const id = SENT_ID.exec(block);
      if (!id) throw new Error(`${file}: sentence without a Commedia sent_id: ${block.slice(0, 80)}`);
      sentences.push({ cantica: CANTICHE.indexOf(id[1]!), n: Number(id[2]), text: block.trim() });
    }
  }
  sentences.sort((a, b) => a.cantica - b.cantica || a.n - b.n);
  for (let i = 1; i < sentences.length; i++) {
    const [a, b] = [sentences[i - 1]!, sentences[i]!];
    if (a.cantica === b.cantica && a.n === b.n) throw new Error(`Sentence ${CANTICHE[a.cantica]}-${a.n} occurs twice`);
  }
  await save("dante", DANTE.treebank, sentences.map((s) => s.text).join("\n\n") + "\n");
}

/** Adds the lemmas of CoNLL-U files, as looseKey() gives them, and a verb's pronominal infinitive (accorgere: accorgersi). */
async function addLemmaKeys(keys: Set<string>, files: readonly string[]): Promise<Set<string>> {
  for (const file of files) {
    for (const line of (await Bun.file(file).text()).split("\n")) {
      if (!line || line.startsWith("#")) continue;
      const lemma = line.split("\t")[2] ?? "_";
      if (lemma === "_") continue;
      keys.add(looseKey(lemma));
      if (/[aei]re$/u.test(lemma)) keys.add(looseKey(`${lemma.slice(0, -1)}si`));
    }
  }
  return keys;
}

/** A collection's Wiktionary extract: the entries whose headword has one of the `wanted` loose keys. */
interface Extract {
  collection: string;
  /** Where the extract is saved, and, when it is, the keys it was extracted for (one per line). */
  file: string;
  keysFile?: string;
  wanted: ReadonlySet<string>;
}

/**
 * Streams the dump through the hash once for all the `extracts`. Each keeps the entries whose headword has one of its
 * loose keys, and the entries those name as their standard or base form (two steps: lagrima → lacrima), which the
 * builds follow.
 */
async function fetchWiktionary(extracts: readonly Extract[]): Promise<void> {
  const [url, sha] = KAIKKI;
  const decoder = new TextDecoder();
  const kept = extracts.map(() => new Map<string, WiktEntry[]>());
  /** Every entry by headword, reduced, for the redirect targets. */
  const all = new Map<string, WiktEntry[]>();
  let lines = 0;
  let rest = "";
  const take = (line: string) => {
    if (!line) return;
    lines++;
    const entry = JSON.parse(line) as RawEntry;
    const reduced = reduceEntry(entry);
    (all.get(entry.word) ?? all.set(entry.word, []).get(entry.word)!).push(reduced);
    const key = looseKey(entry.word);
    extracts.forEach(({ wanted }, i) => {
      if (wanted.has(key)) (kept[i]!.get(entry.word) ?? kept[i]!.set(entry.word, []).get(entry.word)!).push(reduced);
    });
  };
  for await (const chunk of stream(url, { reader: "italian", sha })) {
    const parts = (rest + decoder.decode(chunk, { stream: true })).split("\n");
    rest = parts.pop()!;
    for (const line of parts) take(line);
  }
  take(rest + decoder.decode());
  for (const [i, { collection, file, keysFile, wanted }] of extracts.entries()) {
    const entries = kept[i]!;
    let added = 0;
    for (let step = 0; step < 2; step++) {
      const next = new Set<string>();
      for (const list of entries.values()) {
        for (const entry of list) for (const word of redirects(entry)) if (!entries.has(word)) next.add(word);
      }
      for (const word of next) {
        const found = all.get(word);
        if (!found) continue;
        entries.set(word, found);
        added++;
      }
    }
    const out = [...entries.values()].flat();
    console.log(`${collection}: Wiktionary dump: ${lines.toLocaleString()} entries, ${out.length.toLocaleString()} kept (${added} headwords as redirect targets)`);
    await save(collection, file, out.map((entry) => JSON.stringify(entry)).join("\n") + "\n");
    if (keysFile) await save(collection, keysFile, [...wanted].sort().join("\n") + "\n");
  }
}

/** Liber Liber's ZIP, checked against its pin; the text file inside, decoded to UTF-8 and checked again. */
async function fetchLiberLiber(): Promise<string> {
  const zip = await download(LIBERLIBER.url, { reader: "italian", sha: LIBERLIBER.zipSha });
  const text = new TextDecoder(LIBERLIBER.encoding).decode(zipMember(zip, LIBERLIBER.member));
  const actual = sha256(text);
  if (actual !== LIBERLIBER.textSha) throw new Error(`${LIBERLIBER.url}: ${LIBERLIBER.member} decodes to SHA-256 ${actual}, expected ${LIBERLIBER.textSha}`);
  return text;
}

/**
 * The Machiavelli extract is kept while the keys it was made for cover the annotation: a new reviewed annotation that
 * only drops or respells lemmas keeps it; one that adds a lemma fetches again, for the old keys and the new.
 */
async function machiavelliExtract(force: boolean): Promise<Extract | undefined> {
  const wanted = await addLemmaKeys(new Set(), [
    ...PRINCE_UNITS.map((unit) => join(DATA, `${unit}.conllu`)),
    ...ARTE_UNITS.map((unit) => join(ARTE_DATA, "conllu", `${unit}.conllu`)),
    ...DISCORSI_UNITS.map((unit) => join(DISCORSI_DATA, "conllu", `${unit}.conllu`)),
  ]);
  const saved = await exists(join(CACHE, "machiavelli", MACHIAVELLI.wiktionaryKeys)) && await exists(join(CACHE, "machiavelli", MACHIAVELLI.wiktionary))
    ? new Set((await Bun.file(join(CACHE, "machiavelli", MACHIAVELLI.wiktionaryKeys)).text()).split("\n").filter(Boolean))
    : new Set<string>();
  if (!force && saved.size > 0 && [...wanted].every((key) => saved.has(key))) {
    console.log(`cached  italian/machiavelli/${MACHIAVELLI.wiktionary}`);
    return undefined;
  }
  return {
    collection: "machiavelli", file: MACHIAVELLI.wiktionary, keysFile: MACHIAVELLI.wiktionaryKeys,
    wanted: force ? wanted : new Set([...wanted, ...saved]),
  };
}

async function main(): Promise<void> {
  const force = process.argv.includes("--force");
  if (force || !await isCached("dante", DANTE.treebank)) await fetchTreebank();
  await fetchPinned({ reader: "italian", sources: Object.fromEntries(prefixed("dante", FILES)), mirrors: Object.fromEntries(prefixed("dante", MIRRORS)) }, force);

  const { odt, thomson } = DISCORSI_SOURCE;
  await fetchPinned({
    reader: "italian",
    sources: Object.fromEntries(prefixed("machiavelli", { "ricci.txt": GUTENBERG, [DISCORSI_CACHE.odt]: [odt.url, odt.sha], [DISCORSI_CACHE.thomson]: [thomson.url, thomson.sha] })),
    mirrors: gutenbergMirrors,
  }, force);
  if (force || !await isCached("machiavelli", MACHIAVELLI.arteText)) await save("machiavelli", MACHIAVELLI.arteText, await fetchLiberLiber());
  console.log(`checked italian/machiavelli/data/discorsi: ${await checkDiscorsiData()} files match pins.json`);

  const extracts: Extract[] = [];
  if (force || !await isCached("dante", DANTE.wiktionary)) {
    extracts.push({ collection: "dante", file: DANTE.wiktionary, wanted: await addLemmaKeys(new Set(), [join(CACHE, "dante", DANTE.treebank)]) });
  }
  const machiavelli = await machiavelliExtract(force);
  if (machiavelli) extracts.push(machiavelli);
  if (extracts.length) await fetchWiktionary(extracts);
}

if (import.meta.main) void main();
