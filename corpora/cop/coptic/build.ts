// Builds the Coptic reader into generated/coptic/. Run `READER=coptic bun run fetch` first.
// Thomas is a row per saying, Mark a row per verse of Horner's English. A word of the page is a written group; its
// analyses are its parts, in Coptic Scriptorium's annotation.
import { join } from "node:path";
import { pack } from "../../../packs/cop";
import { kelliaArticles, parseKellia } from "../../../packs/cop/build/kellia";
import { TAGS } from "../../../packs/cop/morph";
import { briefGlossFor } from "../../../src/lib/entry-html";
import type { Article, DictHit } from "../../../src/lib/dict";
import { formatMorph, parseMorph } from "../../../src/lib/morph";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { buildGlossary, type GlossaryItem } from "../../../scripts/core/glossary";
import { esc } from "../../../scripts/core/html";
import { nameArticles } from "../../../scripts/core/names";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import { mergeStrings } from "../../../scripts/core/udpipe-reader";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../scripts/core/types";
import { Wiktionary } from "../../../scripts/core/wiktionary";
import { CACHE, DATA, MARK, WIKTIONARY } from "./fetch";
import { parseConllu, parseTt, type Features, type Group, type Part } from "./lib/tt";
import { NAMES } from "./names";
import { site } from "./site";

/** Verses of Horner's numbering that the Bohairic text lacks; its files mark them "...". */
const ABSENT: Readonly<Record<string, string>> = { "9.45": "9:44", "9.47": "9:46" };
const POS: Readonly<Record<string, string>> = {
  NOUN: "noun", PROPN: "name", VERB: "verb", AUX: "auxiliary", PRON: "pronoun", DET: "article", ADP: "preposition",
  ADV: "adverb", ADJ: "adjective", CCONJ: "conjunction", SCONJ: "conjunction", PART: "particle", NUM: "numeral",
  INTJ: "interjection", X: "word",
};

/**
 * Words the edition fuses from a particle and its pronoun ("ⲉⲣϣⲁⲛ_ⲛⲧⲟϥ") are shown under the particle and classed as
 * it is, not as the pronoun.
 */
const FUSED: Readonly<Record<string, string>> = {
  ACOND_PPERS: "AUX", ACONJ_PPERS: "AUX", AOPT_PPERS: "AUX", ACOND: "AUX", PREP_PPERO: "ADP", IMOD_PPERO: "ADV",
};

/** The words of a text, each with the CoNLL-U features of its part. */
interface Word extends Group {
  parts: (Part & Features)[];
}

async function words(rel: string, chapter: string): Promise<Word[]> {
  const groups = parseTt(await Bun.file(join(CACHE, `${rel}.tt`)).text(), chapter);
  const features = parseConllu(await Bun.file(join(CACHE, `${rel}.conllu`)).text());
  let i = 0;
  const out = groups.map((group) => ({
    ...group,
    parts: group.parts.map((part) => {
      const f = features[i++];
      if (f?.lemma !== part.lemma) throw new Error(`${rel}: CoNLL-U differs from the TT at ${part.form}`);
      return { ...part, ...f };
    }),
  }));
  if (i !== features.length) throw new Error(`${rel}: ${features.length - i} CoNLL-U words beyond the TT's`);
  return out;
}

/** How often each lemma is used with each class, and in which dialects (the lexicon's letters). */
const lemmas = new Map<string, { lemma: string; upos: Map<string, number>; dialects: Set<string>; name: boolean }>();
const labelled = new Set<string>();

function pieces(groups: readonly Word[], table: AnalysisTable, dialects: readonly string[]): Piece[] {
  const out: Piece[] = [];
  for (const group of groups) {
    if (out.length && !group.parts.every((p) => p.upos === "PUNCT")) out.push(" ");
    // A lacuna too long to read has no word; a dot inside a word is part of its writing.
    const parts = group.parts.filter((p) => p.upos !== "PUNCT" && p.tag !== "UNKNOWN");
    if (!parts.length) {
      out.push(group.form);
      continue;
    }
    out.push([group.form, parts.map((part) => {
      // A few lemmas keep the text's strokes or its divider, which would count them apart.
      const [lemma, fused] = part.lemma.normalize("NFD").replace(/[\p{M}\u2CFF/]/gu, "").split("_") as [string, string?];
      const upos = fused === undefined ? part.upos : FUSED[part.tag];
      if (!upos) throw new Error(`Unexpected fused word ${part.form} (${part.tag})`);
      const feats = parseMorph(`${upos} ${part.feats}`).feats;
      // The pronoun's person, number and gender stay as the subject's.
      if (fused !== undefined) delete feats.PronType;
      if (Object.hasOwn(TAGS, part.tag)) feats.Tag = [part.tag];
      const morph = formatMorph({ upos, feats });
      if (!labelled.has(morph)) {
        pack.describeMorph(morph);
        labelled.add(morph);
      }
      const key = pack.fold(lemma);
      let known = lemmas.get(key);
      if (!known) lemmas.set(key, known = { lemma, upos: new Map(), dialects: new Set(), name: true });
      known.upos.set(upos, (known.upos.get(upos) ?? 0) + 1);
      known.name &&= upos === "PROPN";
      for (const dialect of dialects) known.dialects.add(dialect);
      return table.add(parts.length > 1 ? [lemma, morph, "e", part.form] : [lemma, morph, "e"]);
    })]);
  }
  return mergeStrings(out);
}

/** A tab-separated data file's rows. */
const tsv = async (name: string): Promise<string[][]> =>
  (await Bun.file(join(DATA, name)).text()).split("\n").filter(Boolean).map((line) => line.split("\t"));

async function thomas(): Promise<Work> {
  const groups = await words("thomas", "0");
  const bySaying = Map.groupBy(groups, (g) => g.chapter);
  const table = new AnalysisTable();
  const rows: Row[] = [];
  const notes: Record<string, string> = {};
  const english = await tsv("thomas.tsv");
  const title = english.pop()!;
  if (title[0] !== "title") throw new Error("thomas.tsv ends without the title");
  for (const [id, text, note] of english) {
    const chapter = id === "pr" ? "0" : id!;
    const saying = bySaying.get(chapter);
    if (!saying) throw new Error(`Thomas has no saying ${id}`);
    bySaying.delete(chapter);
    const unit: TextUnit = { key: `en-${id}`, kind: "prose", lines: [text!] };
    if (note) {
      unit.notes = [`thomas-${id}`];
      notes[`thomas-${id}`] = `<p>${esc(note)}</p>`;
    }
    rows.push({ id: id!, sides: { cop: [{ key: `cop-${id}`, kind: "prose", lines: [pieces(saying, table, ["S", "L"])] }], en: [unit] } });
  }
  // The title stands after the last saying, as the codex writes it.
  const subtitle = bySaying.get("subtitle");
  bySaying.delete("subtitle");
  if (!subtitle || bySaying.size) throw new Error(`Thomas sayings without English: ${[...bySaying.keys()].join(", ")}`);
  const last = rows.at(-1)!;
  (last.sides.cop as SourceUnit[]).push({ key: "cop-title", kind: "head", lines: [pieces(subtitle, table, ["S", "L"])] });
  (last.sides.en as TextUnit[]).push({ key: "en-title", kind: "head", lines: [title[1]!] });
  return { slug: "thomas", rows, analyses: table.list, notes };
}

async function mark(): Promise<Work> {
  const verses = new Map<string, Word[]>();
  for (const rel of MARK) {
    const name = rel.replace(/\.tt$/u, "");
    for (const [verse, groups] of Map.groupBy(await words(name, String(Number(name.slice(-2)))), (g) => `${g.chapter}.${g.verse}`)) {
      // An absent verse is written "...".
      if (groups.some((g) => g.parts.some((p) => p.upos !== "PUNCT"))) verses.set(verse, groups);
    }
  }
  const table = new AnalysisTable();
  const rows: Row[] = [];
  for (const [id, text] of await tsv("horner-mark.tsv")) {
    const groups = verses.get(id!);
    if (!groups) throw new Error(`The Coptic has no Mark ${id}`);
    verses.delete(id!);
    const en: TextUnit[] = [{ key: `en-${id}`, kind: "prose", lines: [text!] }];
    const absent = ABSENT[id!];
    if (absent) en.unshift({ key: `en-${id}-absent`, kind: "head", lines: [`The Coptic has no verse ${absent}.`] });
    rows.push({ id: id!, sides: { cop: [{ key: `cop-${id}`, kind: "prose", lines: [pieces(groups, table, ["B"])] }], en } });
  }
  if (verses.size) throw new Error(`Mark verses without English: ${[...verses.keys()].join(", ")}`);
  return { slug: "mark", rows, analyses: table.list, notes: {} };
}

const works = [await thomas(), await mark()];

const items: GlossaryItem[] = (await tsv("glossary.tsv")).map(([lemma, upos, gloss]) => {
  const pos = POS[upos!];
  if (!pos || !gloss) throw new Error(`glossary.tsv: bad line for ${lemma}`);
  return { head: lemma!, pos, gloss, classes: [upos!] };
});
const unused = items.filter(({ head, classes }) => !lemmas.get(pack.fold(head))?.upos.has(classes![0]!));
if (unused.length) throw new Error(`glossary.tsv glosses readings no word has: ${unused.map((i) => `${i.head} ${i.classes}`).join(", ")}`);
const glossary = buildGlossary(items, pack.fold, "coptic glossary");

const lexicon = parseKellia(await Bun.file(join(CACHE, "lexicon.xml")).text(), await Bun.file(join(CACHE, "bohairic.tab")).text());
const wiktText = await Bun.file(WIKTIONARY).text();
// Entries with their own senses first, then whole entries, forms of other words included.
const wikt = new Wiktionary(wiktText, { fold: pack.fold, lemmasOnly: true });
const wiktForms = new Wiktionary(wiktText, { fold: pack.fold });

/** At most this many of the lexicon's entries for a lemma, so that a homograph's classes each show one. */
const LEXICON_ENTRIES = 5;

/** The lexicon's entries for each class the lemma is used with, the commonest class's best first. */
function lexiconArticles(lemma: string, upos: Map<string, number>, dialects: ReadonlySet<string>): Article[] {
  const byClass = [...upos].sort((a, b) => b[1] - a[1]).map(([c]) => kelliaArticles(lexicon, lemma, new Set([c]), dialects));
  const out = new Set<Article>();
  for (let rank = 0; out.size < LEXICON_ENTRIES && byClass.some((articles) => rank < articles.length); rank++) {
    for (const articles of byClass) {
      const article = articles[rank];
      if (article && out.size < LEXICON_ENTRIES) out.add(article);
    }
  }
  return [...out];
}

const records = new Map<string, DictHit>();
const coverage = { glossary: 0, lexicon: 0, none: 0 };
const without: [string, number][] = [];
let tokens = 0;
for (const [key, { lemma, upos, dialects, name }] of lemmas) {
  const entries: Record<string, Article[]> = {};
  const glossHit = glossary.get(key);
  if (glossHit) entries.glossary = [glossHit.article];
  const found = lexiconArticles(lemma, upos, dialects);
  if (found.length) entries.cdo = found;
  const article = wikt.article(key, name) ?? wiktForms.article(key, name);
  if (article) entries.wikt = article;
  if (Object.keys(entries).length) records.set(key, { entries });
  if (name) continue;
  const count = [...upos.values()].reduce((sum, n) => sum + n, 0);
  tokens += count;
  if (found.length || article) coverage.lexicon += count;
  else if (glossHit) coverage.glossary += count;
  else {
    coverage.none += count;
    without.push([lemma, count]);
  }
}
// A written group's analyses are its parts, so a name after its article or preposition counts.
for (const [key, articles] of nameArticles(NAMES, works, "cop", pack.fold, undefined, undefined, true)) {
  records.set(key, { entries: { names: articles, ...records.get(key)?.entries } });
}
without.sort((a, b) => b[1] - a[1]);
const missing = without.slice(0, 30).map(([lemma, n]) => `${lemma} (${n})`).join(", ");
if (coverage.none > 0.02 * tokens) throw new Error(`${coverage.none} of ${tokens} words have no dictionary entry: ${missing}`);

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
for (const work of works) await outputs.writeWork(work);
for (const work of works) console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
await outputs.writeShards("lex", records);
await concordance.write(outputs, (lemma, morph) => briefGlossFor(pack, records.get(pack.fold(lemma)), { lemma, morph }));

console.log(`words that are not names: ${tokens}; with a dictionary entry ${coverage.lexicon} ` +
  `(${((100 * coverage.lexicon) / tokens).toFixed(2)}%), glossary only ${coverage.glossary}, neither ${coverage.none}: ${missing}`);
console.log(`lemmas ${lemmas.size}, dictionary records ${records.size}, labelled morphologies ${labelled.size}`);
