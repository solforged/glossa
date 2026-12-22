// Annotates the reader's Latin into data/<slug>.conllu.gz, the files the build reads. Run `READER=latin-prose bun run
// fetch` and clone CIRCSE/LASLA at LASLA_COMMIT into .cache/sources/latin-prose/LASLA first.
// Usage: bun corpora/lat/latin-prose/tools/tag.ts [slug-prefix …]   (every work by default)
//
// Each row's words, enclitics divided as LASLA divides them, go to UDPipe 2 (MODEL, the LINDAT service; answers are
// kept in the cache by their input), and each takes the reading of its form in LASLA's 1.8 million words that agrees
// best with UDPipe's (lexicon.ts); forms LASLA lacks take the Vulgate's readings, then UDPipe's own. Late spellings
// (adpraehendunt, inquid) are read as the classical ones. corrections.tsv then fixes what the tagger gets wrong:
// "form<TAB>lemma<TAB>UPOS[<TAB>feats]" (feats "=" keeps the tagger's), for every occurrence, or in one row when the
// form is written "rowid/form" (with the slug: "livy-1:1.4.2/form"). lemmas.tsv then gives one lemma to words the
// tagger splits among several.
import { existsSync } from "node:fs";
import { mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fold } from "../../../../packs/lat/spelling";
import { retryAfterMs } from "../../../../scripts/core/fetch";
import { readText, sha256 } from "../../../../scripts/core/pins";
import { Wiktionary } from "../../../../scripts/core/wiktionary";
import { WIKTIONARY } from "../../vulgate/fetch";
import { CACHE, DATA, texts } from "../edition";
import { formatFeats, Lexicon, parseFeats, type Reading } from "./lexicon";

const MODEL = "latin-evalatin24-240520";
const API = "https://lindat.mff.cuni.cz/services/udpipe/api/process";
/** Words in a request to UDPipe at most, unless one sentence has more. */
const CHUNK = 4000;
const ANSWERS = join(CACHE, "udpipe");

const ENCLITIC = /^(\p{L}{2,}?)(que|ne|ue|ve)$/iu;
/** Praenomina and other abbreviations LASLA writes with their stop. */
const INITIALS = /^(?:A|C|Cn|D|K|L|M|M'|Mam|N|P|Q|S|Ser|Sex|Sp|T|Ti|Ap)$/u;

/** A written token and the words it joins. */
export interface Token {
  form: string;
  spaceAfter: boolean;
  words: string[];
}

export function tokenize(text: string, lexicon: Lexicon, enclitics: ReadonlySet<string>): Token[] {
  const raw = [...text.matchAll(/M'(?=\.)|\p{L}[\p{L}\p{M}]*|\d+|[^\s\p{L}\d]/gu)].map((m) => ({ form: m[0], at: m.index }));
  const out: Token[] = [];
  for (let i = 0; i < raw.length; i++) {
    let { form, at } = raw[i]!;
    if (INITIALS.test(form) && raw[i + 1]?.form === "." && raw[i + 1]!.at === at + form.length) {
      form += ".";
      i++;
    }
    const spaceAfter = /\s/u.test(text[at + form.length] ?? "");
    out.push({ form, spaceAfter, words: split(form, lexicon, enclitics) });
  }
  return out;
}

/** The words of a written form: itself, or a word and its enclitic. */
function split(form: string, lexicon: Lexicon, enclitics: ReadonlySet<string>): string[] {
  if (!/^\p{L}/u.test(form)) return /^\p{N}/u.test(form) || /^\p{P}|^\p{S}/u.test(form) ? [] : [form];
  const match = ENCLITIC.exec(form);
  if (!match) return [form];
  const [, stem, enclitic] = match as unknown as [string, string, string];
  if (lexicon.isJoined(form) || enclitics.has(form)) return [stem, enclitic];
  // An unknown word before -que is the common case (and of a name, usually); -ne and -ue only before a known one.
  if (!lexicon.has(form) && lexicon.has(stem)) return [stem, enclitic];
  if (!lexicon.has(form) && enclitic.toLowerCase() === "que" && /^\p{Lu}/u.test(stem)) return [stem, enclitic];
  return [form];
}

/** Spellings of late and medieval Latin and the classical ones they stand for, tried one and two at a time. */
const LATE: readonly (readonly [RegExp, string])[] = [
  [/e/gu, "ae"], [/ae/gu, "e"], [/oe/gu, "e"], [/e/gu, "i"], [/i/gu, "e"], [/o/gu, "u"], [/u/gu, "o"], [/^inp/gu, "imp"],
  [/^inm/gu, "imm"], [/^inl/gu, "ill"], [/^inr/gu, "irr"], [/^conp/gu, "comp"], [/^conm/gu, "comm"], [/^conl/gu, "coll"],
  [/^conr/gu, "corr"], [/^adp/gu, "app"], [/^adf/gu, "aff"], [/^adg/gu, "agg"], [/^adc/gu, "acc"], [/^adl/gu, "all"],
  [/^ads/gu, "ass"], [/^adt/gu, "att"], [/^subp/gu, "supp"], [/^subm/gu, "summ"], [/d$/gu, "t"], [/t$/gu, "d"], [/ci/gu, "ti"],
  [/ti/gu, "ci"], [/^h/gu, ""], [/^(?=[aeiou])/gu, "h"], [/ph/gu, "f"], [/y/gu, "i"], [/i/gu, "y"], [/(\p{L})\1/gu, "$1"],
  [/(?<=[aeiou])([clmnprst])(?=[aeiou])/gu, "$1$1"], [/^ex(?=[aeiou])/gu, "exs"], [/mpn/gu, "mn"], [/nqu/gu, "mqu"], [/(?<=e)c(?=l)/gu, "cc"], [/^ex(?=[aeiou])/gu, "exh"],
];

/** Every spelling one rule away from the word. */
function variants(word: string, rules: readonly (readonly [RegExp, string])[]): string[] {
  const out: string[] = [];
  for (const [pattern, to] of rules) {
    for (const match of word.matchAll(pattern)) {
      // Put in by hand: a pattern with a lookaround does not match its own match alone.
      const changed = word.slice(0, match.index) + to.replace("$1$1", `${match[1]}${match[1]}`).replace("$1", match[1] ?? "") +
        word.slice(match.index + match[0].length);
      if (changed !== word) out.push(changed);
    }
    const all = word.replace(pattern, to);
    if (all !== word) out.push(all);
  }
  return out;
}

/** The classical form LASLA has for a late one it lacks, or the form. */
export function classical(form: string, lexicon: Lexicon): string {
  const lower = fold(form);
  if (lexicon.has(lower)) return form;
  const best = (candidates: string[]) => candidates.filter((c) => lexicon.has(c)).sort((a, b) => lexicon.count(b) - lexicon.count(a))[0];
  const first = variants(lower, LATE);
  return best(first) ?? (lower.length > 5 ? best(first.flatMap((word) => variants(word, LATE))) : undefined) ?? form;
}

/** Spellings of a lemma the dictionary lists otherwise: unassimilated prefixes within it, temto, tyfus, decemuirus. */
const HEADWORD: readonly (readonly [RegExp, string])[] = [
  [/nm/gu, "mm"], [/np/gu, "mp"], [/nl/gu, "ll"], [/nr/gu, "rr"], [/dp/gu, "pp"], [/df/gu, "ff"], [/mt/gu, "mpt"],
  [/f/gu, "ph"], [/uirus$/gu, "uir"], [/a$/gu, "us"], [/er$/gu, "rus"],
];

/** A deponent verb the tagger gives an active lemma, and the reverse. */
const VOICES: readonly (readonly [RegExp, string])[] = [[/o$/gu, "or"], [/or$/gu, "o"]];

/** The dictionary's spelling of a lemma it does not list, one or two spelling rules away, or the lemma. */
function listed(lemma: string, upos: string, headwords: ReadonlySet<string>): string {
  const lower = fold(lemma);
  if (upos === "PROPN" || headwords.has(lower)) return lemma;
  const rules = upos === "VERB" ? [...LATE, ...HEADWORD, ...VOICES] : [...LATE, ...HEADWORD];
  const first = variants(lower, rules);
  return first.find((c) => headwords.has(c)) ??
    (lower.length > 5 ? first.flatMap((word) => variants(word, rules)).find((c) => headwords.has(c)) : undefined) ?? lemma;
}

/** The headwords of Lewis and Short and of the Vulgate's Wiktionary extract. */
async function dictionary(): Promise<Set<string>> {
  const out = new Set<string>();
  const lewis = await Bun.file(join(CACHE, "..", "latin", "lewis-short.xml")).text();
  for (const match of lewis.matchAll(/<entryFree[^>]*\bkey="([^"]+?)\d*"/gu)) out.add(fold(match[1]!));
  const wiktionary = new Wiktionary(await readText(WIKTIONARY), { fold, lemmasOnly: true });
  for (const line of (await readText(WIKTIONARY)).split("\n")) {
    const word = line && fold((JSON.parse(line) as { word: string }).word);
    if (word && wiktionary.has(word)) out.add(word);
  }
  return out;
}

async function udpipe(vertical: string): Promise<string> {
  const file = join(ANSWERS, `${sha256(`${MODEL}\n${vertical}`)}.conllu`);
  if (existsSync(file)) return Bun.file(file).text();
  const body = new URLSearchParams({ model: MODEL, input: "vertical", tagger: "", data: vertical });
  let failure: unknown;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const response = await fetch(API, { method: "POST", body, signal: AbortSignal.timeout(180_000) });
      if (!response.ok) {
        await Bun.sleep(retryAfterMs(response.headers.get("retry-after"), attempt * 2000));
        throw new Error(`UDPipe HTTP ${response.status}`);
      }
      const { result } = (await response.json()) as { result: string };
      await Bun.write(file, result);
      return result;
    } catch (error) {
      failure = error;
      await Bun.sleep(attempt * 2000);
    }
  }
  throw failure;
}

interface Row {
  work: string;
  id: string;
  text: string;
  tokens: Token[];
}

/** UDPipe's [lemma, UPOS, FEATS] of every word of the rows, in order. */
async function tag(rows: readonly Row[], lookup: (word: string) => string): Promise<[string, string, string][]> {
  const sentences: string[][] = [];
  for (const row of rows) {
    let sentence: string[] = [];
    for (const token of row.tokens) {
      if (!token.words.length) {
        sentence.push(token.form);
        if (/^[.?!;:]$/u.test(token.form)) {
          sentences.push(sentence);
          sentence = [];
        }
      } else sentence.push(...token.words.map(lookup));
    }
    if (sentence.length) sentences.push(sentence);
  }
  const chunks: string[][][] = [];
  let size = CHUNK;
  for (const sentence of sentences) {
    if (size + sentence.length > CHUNK) {
      chunks.push([]);
      size = 0;
    }
    chunks.at(-1)!.push(sentence);
    size += sentence.length;
  }
  const out: [string, string, string][] = [];
  for (const [i, chunk] of chunks.entries()) {
    const result = await udpipe(chunk.map((s) => s.join("\n")).join("\n\n"));
    if (i % 10 === 0) console.log(`  chunk ${i + 1} of ${chunks.length}`);
    for (const line of result.split("\n")) {
      if (!/^\d+\t/u.test(line)) continue;
      const [, form, lemma, upos, , feats] = line.split("\t") as string[];
      // Punctuation the tokens carry themselves.
      if (/^[\p{L}\p{M}'.]+$/u.test(form!) && /\p{L}/u.test(form!)) out.push([lemma!, upos!, feats!]);
    }
  }
  return out;
}

export async function lexiconFrom(lasla: string, without?: string): Promise<Lexicon> {
  const lexicon = new Lexicon();
  for (const name of (await readdir(join(lasla, "conllup"))).sort()) {
    if (without && name.includes(without)) continue;
    lexicon.addConllu(await Bun.file(join(lasla, "conllup", name)).text(), "LASLAVariant");
  }
  return lexicon;
}

interface Correction {
  lemma: string;
  upos: string;
  feats: string;
}

async function corrections(): Promise<Map<string, Correction>> {
  const out = new Map<string, Correction>();
  for (const line of (await Bun.file(join(import.meta.dir, "corrections.tsv")).text()).split("\n")) {
    if (!line || line.startsWith("#")) continue;
    const [form, lemma, upos, feats = "="] = line.split("\t") as [string, string, string, string?];
    if (!upos || out.has(form)) throw new Error(`corrections.tsv: bad or repeated line "${line}"`);
    out.set(form, { lemma, upos, feats });
  }
  return out;
}

/** The lemma and word class lemmas.tsv gives in place of the tagger's, by "lemma<TAB>UPOS" or "lemma<TAB>*". */
async function renames(): Promise<Map<string, { lemma: string; upos: string }>> {
  const out = new Map<string, { lemma: string; upos: string }>();
  for (const line of (await Bun.file(join(import.meta.dir, "lemmas.tsv")).text()).split("\n")) {
    if (!line || line.startsWith("#")) continue;
    const [from, was, lemma, upos] = line.split("\t") as [string, string, string, string];
    if (!upos || out.has(`${from}\t${was}`)) throw new Error(`lemmas.tsv: bad or repeated line "${line}"`);
    out.set(`${from}\t${was}`, { lemma, upos });
  }
  return out;
}

if (import.meta.main) {
  const only = process.argv.slice(2);
  const lexicon = await lexiconFrom(join(CACHE, "LASLA"));
  const headwords = await dictionary();
  // The Vulgate's words, for forms classical Latin lacks (PROIEL's and UDPipe's reading, the reader's Vulgate).
  const vulgate = join(import.meta.dir, "..", "..", "vulgate", "data", "clementine");
  const classicalForms = lexicon.keys();
  for (const name of (await readdir(vulgate)).sort()) {
    const text = new TextDecoder().decode(Bun.gunzipSync(await Bun.file(join(vulgate, name)).bytes()));
    lexicon.addConllu(text, "LASLAVariant", classicalForms);
  }
  const fixes = await corrections();
  const renamed = await renames();
  const enclitics = new Set((await Bun.file(join(import.meta.dir, "enclitics.txt")).text()).split("\n").filter((line) => line && !line.startsWith("#")));
  const unused = new Set(fixes.keys());
  await mkdir(ANSWERS, { recursive: true });
  await mkdir(DATA, { recursive: true });
  for (const work of await texts()) {
    if (only.length && !only.some((prefix) => work.slug.startsWith(prefix))) continue;
    console.log(work.slug);
    const rows: Row[] = work.passages.map((p) => ({ work: work.slug, id: p.id, text: p.la, tokens: tokenize(p.la, lexicon, enclitics) }));
    const late = work.slug.startsWith("histories-");
    const lookup = (word: string) => (late ? classical(word, lexicon) : word);
    const tagged = await tag(rows, lookup);
    let next = 0;
    const out: string[] = [`# newdoc id = ${work.slug}`];
    for (const row of rows) {
      out.push(`# newpar id = ${row.id}`, `# sent_id = ${row.id}`, `# text = ${row.text}`);
      let n = 0;
      for (const token of row.tokens) {
        const misc = token.spaceAfter ? [] : ["SpaceAfter=No"];
        if (!token.words.length) {
          out.push([++n, token.form, "_", /^\p{N}/u.test(token.form) ? "X" : "PUNCT", "_", "_", "_", "_", "_", misc.join("|") || "_"].join("\t"));
          continue;
        }
        const words = token.words.map((word) => {
          const t = tagged[next++];
          if (!t) throw new Error(`${row.id}: UDPipe's words run out`);
          const [lemma, upos, feats] = t;
          const seen = lookup(word);
          const fix = [`${work.slug}:${row.id}/${word}`, word].find((key) => fixes.has(key));
          let reading: Reading;
          if (fix) {
            unused.delete(fix);
            const to = fixes.get(fix)!;
            const given = to.feats === "=" ? undefined : parseFeats(to.feats);
            const found = lexicon.resolve(seen, { lemma: to.lemma, upos: to.upos, feats: given ?? parseFeats(feats) },
              (r) => fold(r.lemma) === fold(to.lemma) && r.upos === to.upos);
            reading = given ? { ...found, feats: given } : found;
          } else reading = lexicon.resolve(seen, { lemma, upos, feats: parseFeats(feats) });
          const same = renamed.get(`${reading.lemma}\t${reading.upos}`) ?? renamed.get(`${reading.lemma}\t*`);
          if (same) {
            const name = same.upos === "PROPN" ? "N" : reading.variant === "N" ? "" : reading.variant;
            reading = { ...reading, ...same, variant: name };
          } else reading = { ...reading, lemma: listed(reading.lemma, reading.upos, headwords) };
          return { word, reading, respelled: seen !== word };
        });
        const line = (id: number | string, form: string, r: Reading | undefined, extra: string[]) =>
          [id, form, r?.lemma ?? "_", r?.upos ?? "_", "_", r ? formatFeats(r.feats) : "_", "_", "_", "_",
            [...extra, ...(r?.variant ? [`LASLAVariant=${r.variant}`] : [])].join("|") || "_"].join("\t");
        const extra = (w: (typeof words)[number]) => (w.respelled ? ["Respelled=Yes"] : []);
        if (words.length === 1) {
          out.push(line(++n, token.form, words[0]!.reading, [...misc, ...extra(words[0]!)]));
        } else {
          out.push(line(`${n + 1}-${n + words.length}`, token.form, undefined, misc));
          for (const w of words) out.push(line(++n, w.word, w.reading, extra(w)));
        }
      }
      out.push("");
    }
    if (next !== tagged.length) throw new Error(`${work.slug}: UDPipe gave ${tagged.length} words for ${next}`);
    await Bun.write(join(DATA, `${work.slug}.conllu.gz`), Bun.gzipSync(new TextEncoder().encode(out.join("\n")), { level: 9 }));
  }
  if (!only.length && unused.size) console.log(`unused corrections: ${[...unused].join(", ")}`);
}
