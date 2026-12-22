// Builds the Cantar de mio Cid edition into generated/spanish/. Run `READER=spanish bun run fetch` first.
// A work per cantar and a row per laisse of Rose and Bacon's translation, which runs three of Menéndez Pidal's laisses
// into the one before (lib/rose.ts RUN_IN), so those rows hold two of his. The Old Spanish side gives each laisse
// Menéndez Pidal's heading and its verses, in units of consecutively numbered verses: a verse he adds (16b), joins
// (1044-1045) or restores unnumbered from the chronicles stands alone with its label, and his prose for a lacuna is a
// paragraph. Every word has the lemma and grammar of data/tags.tsv, a lemma the model spells two ways taking one
// spelling (lib/lemmas.ts), and its dictionary record holds Wiktionary's Old Spanish entry for the lemma and its
// Spanish entry for the modern lemma, leading with the poem's sense where lib/lemmas.ts names one.
import { join } from "node:path";
import { pack } from "../../../packs/osp";
import type { Article, DictHit } from "../../../src/lib/dict";
import { formatMorph, parseMorph } from "../../../src/lib/morph";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { buildGlossary, glossFor } from "../../../scripts/core/glossary";
import { identification, nameArticles } from "../../../scripts/core/names";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../scripts/core/types";
import { Wiktionary } from "../../../scripts/core/wiktionary";
import { CACHE, PIDAL, TAGS, WIKTIONARY, WIKTIONARY_ES } from "./fetch";
import { GLOSSARY } from "./lib/glossary";
import { SENSES, spelling, unusedSpellings } from "./lib/lemmas";
import { keyed, lineText, parsePidal, tokenize, type PidalItem, type PidalLaisse } from "./lib/pidal";
import { parseRose } from "./lib/rose";
import { parseTags, type TagPart } from "./lib/tags";
import { NAMES } from "./names";
import { site } from "./site";

/** Share of the words that are not names whose lemma must have a Wiktionary entry, Old Spanish or modern. */
const MIN_COVERAGE = 0.97;

const pidal = parsePidal(await Bun.file(PIDAL).text());
const rose = parseRose(await Bun.file(join(CACHE, "rose.txt")).text());
const tags = parseTags(await Bun.file(TAGS).text());
const lines = keyed(pidal.laisses);
if (pidal.laisses.length !== 152 || pidal.cantares.length !== site.works.length) throw new Error("pidal.txt: not 152 laisses in three cantares");
if (rose.cantares.length !== site.works.length) throw new Error(`Rose and Bacon: ${rose.cantares.length} cantares`);
const unused = [...tags.keys()].filter((key) => !lines.some((line) => line.key === key));
if (unused.length || tags.size !== lines.length) throw new Error(`tags.tsv: ${tags.size} lines for ${lines.length}; unknown ${unused.slice(0, 5).join(", ")}`);
const keyOf = new Map(lines.map((line) => [line.item, line.key]));

interface LemmaEntry {
  lemma: string;
  /** Words written with a capital, and all its words. */
  capitals: number;
  tokens: number;
  /** Its modern lemmas and its word classes, with their counts. */
  modern: Map<string, number>;
  classes: Map<string, number>;
}
/** Lemma → what its words say of it. Lemmas that differ only by an accent (el, él) share a dictionary record. */
const lemmas = new Map<string, LemmaEntry>();
const tally = (counts: Map<string, number>, key: string) => counts.set(key, (counts.get(key) ?? 0) + 1);
const usual = (counts: Map<string, number>) => [...counts].sort((a, b) => b[1] - a[1])[0]![0];
const labelled = new Set<string>();
let words = 0, joined = 0, supplied = 0;

/** A line's pieces: its words with their analyses, the text between them, and " ... " at the caesura. */
function pieces(item: PidalItem, table: AnalysisTable): Piece[] {
  const key = keyOf.get(item)!;
  const analyses = tags.get(key)!;
  const halves = item.kind === "verse" ? item.halves : [item.text];
  const out: Piece[] = [];
  let w = 0;
  const text = (s: string) => {
    if (typeof out.at(-1) === "string") out[out.length - 1] += s;
    else out.push(s);
  };
  halves.forEach((half, h) => {
    if (h) text(" ... ");
    for (const token of tokenize(half)) {
      if (!token.word) {
        text(token.text);
        continue;
      }
      const parts = analyses[w++];
      if (!parts) throw new Error(`${key}: no tags for ${token.text}`);
      words++;
      if (parts.length > 1) joined++;
      const ids = parts.map((part) => table.add(analysis(part, parts.length > 1)));
      if (token.supplied) supplied++;
      out.push(token.supplied ? [token.text, ids, 1] : [token.text, ids]);
    }
  });
  if (w !== analyses.length) throw new Error(`${key}: ${w} words, ${analyses.length} tagged (${lineText(item)})`);
  return out;
}

function analysis(part: TagPart, several: boolean): [string, string, "e"] | [string, string, "e", string] {
  const morph = formatMorph(parseMorph(part.morph));
  if (!labelled.has(morph)) {
    pack.describeMorph(morph); // Throws on any word class, feature or value without an English label.
    labelled.add(morph);
  }
  const upos = parseMorph(morph).upos;
  const lemma = spelling(part.lemma, upos);
  const entry = lemmas.get(lemma) ?? { lemma, capitals: 0, tokens: 0, modern: new Map(), classes: new Map() };
  if (/^\p{Lu}/u.test(lemma)) entry.capitals++;
  entry.tokens++;
  tally(entry.modern, part.modern);
  tally(entry.classes, upos);
  lemmas.set(lemma, entry);
  return several ? [entry.lemma, morph, "e", part.form!] : [entry.lemma, morph, "e"];
}

/** A laisse's units: its heading, then its verses in runs of consecutive numbers, and its paragraphs of prose. */
function laisseUnits(laisse: PidalLaisse, table: AnalysisTable): SourceUnit[] {
  const units: SourceUnit[] = [{ key: `t${laisse.n}`, kind: "head", label: String(laisse.n), lines: laisse.heading ? [[laisse.heading]] : [] }];
  let run: SourceUnit | undefined;
  for (const item of laisse.items) {
    const key = keyOf.get(item)!;
    if (item.kind === "prose") {
      run = undefined;
      units.push({ key: `p${key}`, kind: "prose", lines: [pieces(item, table)] });
      continue;
    }
    const n = /^\d+$/u.test(item.label) ? Number(item.label) : undefined;
    if (n !== undefined && run && run.firstLine! + run.lines.length === n) {
      run.lines.push(pieces(item, table));
      continue;
    }
    const unit: SourceUnit = {
      key: `v${key}`, kind: "stanza", hemistichs: true,
      ...n === undefined ? item.label === "+" ? {} : { label: item.label.replace("-", "–") } : { firstLine: n },
      lines: [pieces(item, table)],
    };
    units.push(unit);
    run = n === undefined ? undefined : unit;
  }
  return units;
}

const laisseOf = new Map(pidal.laisses.map((laisse) => [laisse.n, laisse]));
const works: Work[] = site.works.map((info, c) => {
  const table = new AnalysisTable();
  const notes: Record<string, string> = {};
  const rows: Row[] = rose.laisses.filter((english) => english.cantar === c + 1).map((english, r) => {
    const mine = [english.n, ...english.merged].map((n) => laisseOf.get(n)!);
    if (mine.some((laisse) => laisse.cantar !== c + 1)) throw new Error(`Laisse ${english.n}: Rose and Bacon's cantar is not Menéndez Pidal's`);
    const osp = [
      ...r ? [] : [{ key: `c${c + 1}`, kind: "head" as const, lines: [[pidal.cantares[c]!.title]] }],
      ...mine.flatMap((laisse) => laisseUnits(laisse, table)),
    ];
    const noteKeys = english.notes.map((note, i) => {
      const key = `n${english.n}-${i + 1}`;
      notes[key] = `<p>${typeset(note)}</p>`;
      return key;
    });
    // The translators' notes are on the prose of the lacunae.
    const noted = english.paragraphs.findIndex((paragraph) => paragraph.prose);
    if (noteKeys.length && noted < 0) throw new Error(`Laisse ${english.n}: notes without prose`);
    const en: TextUnit[] = [
      ...r ? [] : [{ key: `h${c + 1}`, kind: "head" as const, lines: [`Cantar ${"I".repeat(c + 1)}: ${rose.cantares[c]!.title}`] }],
      ...english.paragraphs.map((paragraph, p): TextUnit => ({
        key: `en${english.n}-${p + 1}`, ...p ? {} : { label: roman(english.n) },
        ...paragraph.prose ? { kind: "prose" as const } : { kind: "stanza" as const, stichic: true as const },
        lines: paragraph.lines.map(typeset),
        ...p === noted && noteKeys.length ? { notes: noteKeys } : {},
      })),
    ];
    const first = mine[0]!.items.find((item) => item.kind === "verse" && /^\d+$/u.test(item.label));
    if (first?.kind !== "verse") throw new Error(`Laisse ${english.n} has no numbered verse`);
    return { id: `${c + 1}.${first.label}`, sides: { osp, en } };
  });
  return { slug: info.slug, rows, analyses: table.list, notes };
});

const stale = unusedSpellings();
if (stale.length) throw new Error(`lib/lemmas.ts SPELLINGS that no lemma used: ${stale.join(", ")}`);

/** Gutenberg's straight quotation marks as curly ones, an apostrophe as ’. */
function typeset(text: string): string {
  return text.replace(/(^|[\s([—-])"/gu, "$1“").replace(/"/gu, "”")
    .replace(/(^|[\s([—-])'/gu, "$1‘").replace(/'/gu, "’").replace(/--/gu, "—");
}

function roman(n: number): string {
  const digits: [number, string][] = [[100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  for (const [value, letters] of digits) while (n >= value) { out += letters; n -= value; }
  return out;
}

/** An extract with each sense of `SENSES` for `dictionary` moved to the top of its entry, and the entry to the top. */
function leading(jsonl: string, dictionary: "wikt" | "wikt-es"): string {
  const entries = jsonl.split("\n").filter(Boolean).map((line) => JSON.parse(line) as { word: string; senses?: { glosses?: string[] }[] });
  for (const [lemma, [from, word, sense]] of Object.entries(SENSES)) {
    if (from !== dictionary) continue;
    const begins = (s: { glosses?: string[] }) => Boolean(s.glosses?.at(-1)?.startsWith(sense));
    const at = entries.findIndex((entry) => entry.word === word && entry.senses?.some(begins));
    if (at < 0) throw new Error(`lib/lemmas.ts SENSES ${lemma}: no sense "${sense}" of ${word} in ${dictionary}`);
    const [entry] = entries.splice(at, 1);
    entry!.senses = [...entry!.senses!.filter(begins), ...entry!.senses!.filter((s) => !begins(s))];
    entries.unshift(entry!);
  }
  return entries.map((entry) => JSON.stringify(entry)).join("\n");
}

/** A sense that only names another spelling and so says nothing of what the word means. */
const REDIRECT = /^(?:(?:alternative|apocopic|obsolete) (?:form|spelling)|plural) of \S+$/u;

// Dictionary records: the Cantar's glossary (lib/glossary.ts), which the panel and the lexicon read first, Wiktionary's
// Old Spanish entry for the lemma, and the Spanish entry for its usual modern lemma.
// An Old Spanish entry that names another spelling and says what the word means (cort: "apocopic form of corte;
// court") stays; one that only names it gives way to the modern entry. A modern one is a lemma's, or else what there
// is (muy: "apocopic form of mucho; very").
const wikt = new Wiktionary(leading(await Bun.file(WIKTIONARY).text(), "wikt"), { fold: pack.fold });
const spanish = leading(await Bun.file(WIKTIONARY_ES).text(), "wikt-es");
const wiktEs = new Wiktionary(spanish, { fold: pack.fold, lemmasOnly: true });
const wiktEsAll = new Wiktionary(spanish, { fold: pack.fold });
const glossary = buildGlossary(GLOSSARY, pack.fold, `${site.id} glossary`);
const records = new Map<string, DictHit>();
const glosses = new Map<string, string>();
const coverage = { old: 0, modern: 0, glossary: 0, none: 0 };
const without = new Map<string, number>();
for (const [lemma, entry] of lemmas) {
  const { tokens } = entry;
  const key = pack.fold(lemma);
  const name = entry.capitals > tokens / 2;
  const sense = SENSES[lemma];
  const modern = pack.fold(sense?.[0] === "wikt-es" ? sense[1] : usual(entry.modern)), upos = usual(entry.classes);
  const es = wiktEs.has(modern) ? wiktEs : wiktEsAll;
  const now = es.article(modern, name);
  let old = sense?.[0] === "wikt-es" ? undefined : wikt.article(key, name);
  if (now && old?.every((a) => a.sections.every((s) => s.senses!.every((x) => REDIRECT.test(x.gloss!))))) old = undefined;
  const record = records.get(key) ?? { entries: {} };
  const own = glossary.get(key);
  if (own) record.entries.glossary = [own.article];
  if (old) record.entries.wikt ??= old;
  // Two lemmas of one record (el, él) may have two modern words.
  const heads = new Set(record.entries["wikt-es"]?.map((article) => article.head));
  if (now) record.entries["wikt-es"] = [...record.entries["wikt-es"] ?? [], ...now.filter((article) => !heads.has(article.head))];
  if (Object.keys(record.entries).length) records.set(key, record);
  // A name's identification, else the glossary's gloss, else the Old Spanish entry of the word's class, else the modern
  // one, else whatever either has first. A name without a line takes only a name's entry, or the sense lib/lemmas.ts
  // gives it.
  const short = (dictionary: Wiktionary, word: string) =>
    name && !sense && !dictionary.entries(word, name).some((e) => e.pos === "name") ? "" : dictionary.gloss(word, name, upos);
  glosses.set(lemma, Object.hasOwn(NAMES, lemma) ? identification(NAMES[lemma]!)
    : own ? glossFor(own, upos)
    : (old ? short(wikt, key) : "") || (now ? short(es, modern) : ""));
  if (name) continue;
  if (old) coverage.old += tokens;
  else if (now) coverage.modern += tokens;
  else if (own) coverage.glossary += tokens;
  else {
    coverage.none += tokens;
    without.set(`${lemma} (${usual(entry.modern)})`, tokens);
  }
}
for (const [key, articles] of nameArticles(NAMES, works, "osp", pack.fold)) {
  const record = records.get(key) ?? { entries: {} };
  record.entries.names = articles;
  records.set(key, record);
}
const counted = coverage.old + coverage.modern + coverage.glossary + coverage.none;
const missing = [...without].sort((a, b) => b[1] - a[1]).map(([lemma, n]) => `${lemma} ${n}`);
if (coverage.none > (1 - MIN_COVERAGE) * counted) {
  throw new Error(`${coverage.none} of ${counted} words have no dictionary entry: ${missing.slice(0, 60).join(", ")}`);
}

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
for (const work of works) await outputs.writeWork(work);
for (const work of works) console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
await outputs.writeShards("lex", records);
await concordance.write(outputs, (lemma) => glosses.get(lemma) ?? "");

const percent = (n: number) => `${((100 * n) / counted).toFixed(1)}%`;
console.log(`words ${words}, joining several ${joined}, supplied ${supplied}; labelled morphologies ${labelled.size}`);
console.log(`words that are not names ${counted}: Old Spanish Wiktionary ${percent(coverage.old)}, modern only ` +
  `${percent(coverage.modern)}, glossary only ${percent(coverage.glossary)}, neither ${percent(coverage.none)}: ` +
  missing.slice(0, 40).join(", "));
console.log(`lemmas ${lemmas.size}, with a dictionary record ${records.size}; concordance lemmas ${concordance.size}`);
