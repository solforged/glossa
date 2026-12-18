// Builds the Shahnameh edition into generated/shahnameh/. Run `READER=shahnameh bun run fetch` first.
//
// The story of Rostam and Sohrab: a work per Ganjoor section (sh1 … sh21) and a row per line of data/alignment.tsv,
// which pairs a run of couplets with the paragraphs of Warner's English that translate them. A row that names no
// couplet holds English alone: Warner translated an edition with passages Ganjoor's text does not have. The Persian of
// a row is a stanza with a line to each couplet, its hemistichs apart, numbered by the couplet's place in its section:
// row and couplet cite as Soh. 5.12, Ganjoor's section and couplet. A row of English alone is cited after the couplet
// it follows (Soh. 5.30a). Warner's section headings open the English where his sections begin, and his footnotes are
// work notes; his Argument and Note are the first work's introduction.
//
// The Persian is Ganjoor's text, pinned, and every couplet's CoNLL-U (data/conllu, pinned by CONLLU_SHA) must rebuild
// it exactly. The reader shows each couplet's # vocalized, the text with its vowels written in, which must scan as the
// poem's metre (lib/meter.ts). A written word that joins words (بخاک = ب + خاک) is one clickable piece with one
// analysis per word, each with its own form. Every lemma is looked up in Steingass (by spelling, or by lib/aliases.ts
// where the scrape spells the headword otherwise) and in Wiktionary (names only for names); a compound neither has is
// shown by its two parts, when Steingass has both (پراندیشه = پر + اندیشه). The build fails if too few words that are
// not names have an entry.
import { join } from "node:path";
import { pack } from "../../../../packs/fas";
import { Steingass } from "../../../../packs/fas/build/steingass";
import { fold } from "../../../../packs/fas/spelling";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { Wiktionary } from "../../../../scripts/core/wiktionary";
import type { Article, DictHit } from "../../../../src/lib/dict";
import { formatMorph, parseMorph } from "../../../../src/lib/morph";
import { CACHE, DATA, WIKTIONARY } from "./fetch";
import { STEINGASS_ALIASES } from "./lib/aliases";
import { parseSection, type CoupletAnnotation } from "./lib/conllu";
import { coupletText, readCouplets, readTitles } from "./lib/ganjoor";
import { scanCouplet } from "./lib/meter";
import { readPinned } from "../../../../scripts/core/pins";
import { parseWarner, type WarnerParagraph } from "./lib/warner";
import { site } from "./site";
import { CONLLU_SHA, DERIVED, SECTIONS, WIKTIONARY_SHA, type Section } from "./sources";
import { esc } from "../../../../scripts/core/html";

/**
 * Share of the words that are not names whose lemma must have a Steingass or Wiktionary entry: a floor under the
 * measured figure (printed below), which fails a build whose dictionaries were made for other lemmas.
 */
const MIN_COVERAGE = 0.99;

export async function build(): Promise<{
  works: Work[];
  records: Map<string, DictHit>;
  glossFor: (lemma: string, morph: string) => string;
  summary: string[];
}> {
const couplets = await readCouplets(join(CACHE, DERIVED.ganjoor));
const titles = await readTitles(join(CACHE, DERIVED.ganjoor));
const warner = parseWarner(await Bun.file(join(DATA, "warner", "sohrab.txt")).text());

if (site.works.length !== SECTIONS.length) throw new Error(`The site lists ${site.works.length} works for ${SECTIONS.length} sections`);
SECTIONS.forEach((section, i) => {
  if (site.works[i]!.title !== titles.get(section)) {
    throw new Error(`${section}: the site's title ${JSON.stringify(site.works[i]!.title)} is not Ganjoor's ${JSON.stringify(titles.get(section))}`);
  }
});

// ---------------------------------------------------------------- the annotation
const annotated = new Map<number, CoupletAnnotation>();
for (const section of SECTIONS) {
  const file = await readPinned(join(DATA, "conllu", `${section}.conllu`), CONLLU_SHA[section], `data/conllu/${section}.conllu`);
  for (const couplet of parseSection(file, section)) annotated.set(couplet.n, couplet);
}
if (annotated.size !== couplets.length) throw new Error(`${annotated.size} couplets annotated, Ganjoor has ${couplets.length}`);
for (const couplet of couplets) {
  const annotation = annotated.get(couplet.n);
  if (annotation?.where !== `${couplet.section}.${couplet.k}` || annotation.text !== coupletText(couplet)) {
    throw new Error(`Couplet ${couplet.n} (${couplet.section}.${couplet.k}): the CoNLL-U has ${annotation?.where} ${JSON.stringify(annotation?.text)}`);
  }
  if (annotation.vocalized === undefined) throw new Error(`Couplet ${couplet.n} (${annotation.where}) has no # vocalized`);
  // # metre names a reading the rules of lib/meter.ts cannot scan, and goes once they can.
  const unmetrical = scanCouplet(annotation.vocalized);
  if (annotation.metre === undefined && unmetrical.length) throw new Error(`Couplet ${couplet.n} (${annotation.where}): ${unmetrical.join("; ")}`);
  if (annotation.metre !== undefined && !unmetrical.length) throw new Error(`Couplet ${couplet.n} (${annotation.where}) scans: drop its # metre`);
}

// ---------------------------------------------------------------- the alignment
// A line: the row's first couplet (or "-" for English alone), a tab, and the keys of Warner's paragraphs, in order.
interface AlignedRow {
  couplets: typeof couplets;
  paragraphs: WarnerParagraph[];
}
const paragraphs = new Map(warner.sections.flatMap((section) => section.paragraphs.map((p) => [p.key, p] as const)));
const lines = (await Bun.file(join(DATA, "alignment.tsv")).text()).trimEnd().split("\n").map((line, i) => {
  const [first, keys, extra] = line.split("\t");
  if (!first || !keys || extra !== undefined || !/^(?:-|[1-9]\d*)$/u.test(first)) throw new Error(`alignment.tsv line ${i + 1}: ${JSON.stringify(line)}`);
  return { first: first === "-" ? undefined : Number(first), keys: keys.split(" ") };
});
const keyOrder = lines.flatMap((line) => line.keys);
if (keyOrder.join() !== [...paragraphs.keys()].join()) throw new Error("alignment.tsv does not list each of Warner's paragraphs once, in order");
const starts = lines.flatMap((line) => line.first === undefined ? [] : [line.first]);
if (starts[0] !== 1 || starts.some((n, i) => i && n <= starts[i - 1]!) || starts.at(-1)! > couplets.length) {
  throw new Error("alignment.tsv's couplets do not rise from 1 within the story");
}
const aligned: AlignedRow[] = lines.map((line) => {
  const next = starts.find((n) => n > (line.first ?? Infinity)) ?? couplets.length + 1;
  const run = line.first === undefined ? [] : couplets.slice(line.first - 1, next - 1);
  if (new Set(run.map((couplet) => couplet.section)).size > 1) throw new Error(`alignment.tsv: the row of couplet ${line.first} crosses a section`);
  return { couplets: run, paragraphs: line.keys.map((key) => paragraphs.get(key)!) };
});

// ---------------------------------------------------------------- rows
const labelled = new Set<string>();
/** Lemma → its word classes and its words. */
const lemmas = new Map<string, { classes: Set<string>; tokens: number }>();
/** A lemma without its zero-width non-joiners → the lemma. */
const spellings = new Map<string, string>();
let written = 0;
let multiword = 0;

/** A couplet as pieces: its written words, and the spaces, marks and hemistich break " ... " between them. */
function pieces(annotation: CoupletAnnotation, table: AnalysisTable): Piece[] {
  const out: Piece[] = [];
  const text = (s: string) => {
    if (typeof out.at(-1) === "string") out[out.length - 1] += s;
    else out.push(s);
  };
  annotation.surfaces.forEach((surface, i) => {
    if (i && annotation.surfaces[i - 1]!.spaceAfter) text(" ");
    if (!surface.words.length) return text(surface.vocalized!);
    written++;
    if (surface.words.length > 1) multiword++;
    out.push([surface.vocalized!, surface.words.map((word) => {
      const morph = formatMorph(parseMorph(word.feats ? `${word.upos} ${word.feats}` : word.upos));
      if (!labelled.has(morph)) {
        pack.describeMorph(morph); // Throws on any word class, feature or value without an English label.
        labelled.add(morph);
      }
      const entry = lemmas.get(word.lemma) ?? { classes: new Set<string>(), tokens: 0 };
      entry.classes.add(word.upos);
      entry.tokens++;
      lemmas.set(word.lemma, entry);
      // One word, one spelling: a lemma written once with a joiner and once without would split its lexicon entry.
      const plain = word.lemma.replace(/\u200c/gu, "");
      if ((spellings.get(plain) ?? word.lemma) !== word.lemma) throw new Error(`Couplet ${annotation.n}: the lemma ${word.lemma} is spelt ${spellings.get(plain)} elsewhere`);
      spellings.set(plain, word.lemma);
      return table.add(surface.words.length > 1 ? [word.lemma, morph, "e", word.vocalized!] : [word.lemma, morph, "e"]);
    })]);
  });
  const shown = out.map((piece) => (typeof piece === "string" ? piece : piece[0])).join("");
  if (shown !== annotation.vocalized) throw new Error(`Couplet ${annotation.n}: the pieces rebuild ${JSON.stringify(shown)}`);
  return out;
}

const works: Work[] = SECTIONS.map((section: Section, s) => {
  const table = new AnalysisTable();
  const notes: Record<string, string> = {};
  const rows: Row[] = [];
  // The citation of the last couplet so far, and the letters of the rows of English alone after it: 5.30a, 5.30b.
  let after = "";
  let letter = 0;
  for (const [r, row] of aligned.entries()) {
    // A row of English alone belongs to the section of the couplets before it.
    const owner = row.couplets[0]?.section ?? aligned.slice(0, r).findLast((before) => before.couplets.length)!.couplets[0]!.section;
    if (owner !== section) continue;
    const en: TextUnit[] = row.paragraphs.flatMap((paragraph) => {
      const warnerSection = warner.sections[paragraph.section - 1]!;
      const head: TextUnit[] = warnerSection.paragraphs[0] === paragraph ? [{ key: `h${paragraph.section}`, kind: "head", label: `§ ${paragraph.section}`, lines: [warnerSection.title] }] : [];
      for (const key of paragraph.notes) notes[`n${key}`] = `<p>${esc(warner.notes.get(key)!)}</p>`;
      return [...head, {
        key: `en${paragraph.key}`, kind: "stanza", stichic: true, lines: paragraph.lines,
        ...(paragraph.notes.length ? { notes: paragraph.notes.map((key) => `n${key}`) } : {}),
      } satisfies TextUnit];
    });
    if (!row.couplets.length) {
      if (!after) throw new Error(`${section}: a row of English alone before its first couplet`);
      rows.push({ id: `${after}${String.fromCharCode(97 + letter++)}`, sides: { fa: [], en } });
      continue;
    }
    after = `${s + 1}.${row.couplets.at(-1)!.k}`;
    letter = 0;
    const first = row.couplets[0]!;
    const fa: SourceUnit = {
      key: `fa${first.n}`, kind: "stanza", hemistichs: true, firstLine: first.k,
      lines: row.couplets.map((couplet) => pieces(annotated.get(couplet.n)!, table)),
    };
    rows.push({ id: `${s + 1}.${first.k}`, sides: { fa: [fa], en } });
  }
  const intro = s ? undefined : introduction();
  return { slug: site.works[s]!.slug, rows, analyses: table.list, notes, ...(intro ? { intro } : {}) };
});

/** Warner's Argument and Note as paragraphs, his footnotes numbered and set after the paragraph that marks them. */
function introduction(): string[] {
  let n = 0;
  return warner.intro.flatMap(({ heading, paragraphs }) => paragraphs.flatMap((text, i) => {
    const marked: string[] = [];
    const body = esc(text).replace(/\[\^(\d+\.\d+)\]/gu, (_, key: string) => {
      marked.push(`<sup>${++n}</sup> ${esc(warner.notes.get(key)!)}`);
      return `<sup>${n}</sup>`;
    });
    return [`${i ? "" : `<b>${heading}.</b> `}${body}`, ...marked.length ? [`<small>${marked.join(" ")}</small>`] : []];
  }));
}

// ---------------------------------------------------------------- dictionaries
const steingass = new Steingass(join(CACHE, DERIVED.steingass));
const wiktLines = (await readPinned(WIKTIONARY, WIKTIONARY_SHA, "data/wiktionary.jsonl")).split("\n").filter(Boolean);
const isName = (line: string) => (JSON.parse(line) as { pos: string }).pos === "name";
// Wiktionary's names (نامور is also Namur) stand only for names, and its common words for the rest.
const wiktNames = new Wiktionary(wiktLines.filter(isName).join("\n"), { fold, lemmasOnly: true });
const wiktCommon = new Wiktionary(wiktLines.filter((line) => !isName(line)).join("\n"), { fold, lemmasOnly: true });

const usedAliases = new Set<string>();
const plainText = (html: string) => html.replace(/<[^>]+>/gu, "").replace(/&amp;/gu, "&").replace(/&lt;/gu, "<").replace(/&gt;/gu, ">");

/** A lemma's Steingass articles. An aliased entry is shown under the lemma: the scrape's headword may be a typing error. */
function steingassArticles(lemma: string): Article[] {
  if (!Object.hasOwn(STEINGASS_ALIASES, lemma)) return steingass.lookup(lemma).map((entry) => entry.article);
  usedAliases.add(lemma);
  return STEINGASS_ALIASES[lemma]!.map((id) => ({ ...steingass.entry(id).article, head: lemma }));
}

/** Does Steingass have the word, by spelling or alias? */
const inSteingass = (word: string) => Object.hasOwn(STEINGASS_ALIASES, word) || steingass.lookup(word).length > 0;

/**
 * A compound no dictionary has, as two words Steingass has: split at its zero-width non-joiner when that gives two,
 * else where most parts are lemmas of the story, then where the shorter part is longest (پر + شتاب, not پرش + تاب;
 * شمشیر + گیر, not شم + شیرگیر), each part of two letters at least.
 */
function compoundParts(lemma: string): [string, string] | undefined {
  const halves = lemma.split("\u200c");
  if (halves.length === 2 && halves.every(inSteingass)) return [halves[0]!, halves[1]!];
  const plain = halves.join("");
  let best: [string, string] | undefined;
  let bestScore = 0;
  for (let at = 2; at <= plain.length - 2; at++) {
    const parts: [string, string] = [plain.slice(0, at), plain.slice(at)];
    const score = parts.filter((part) => lemmas.has(part)).length * 100 + Math.min(at, plain.length - at);
    if (score > bestScore && parts.every(inSteingass)) [best, bestScore] = [parts, score];
  }
  return best;
}

/** The parts of the compounds shown by their parts, by lemma. */
const compounds = new Map<string, [string, string]>();

/**
 * The lexicon's gloss: Wiktionary's first, from an entry spelt as the lemma when one is (آز "greed" and از "from" share
 * a key), else the start of Steingass's first article. A compound shown by its parts is glossed by naming them
 * (پر + اندیشه): Steingass's first definition of a part is often another homograph's (کوه "A window").
 */
function gloss(lemma: string, name: boolean, upos?: string): string {
  const parts = compounds.get(lemma);
  if (parts) return parts.join(" + ");
  const entries = (name ? wiktNames : wiktCommon).entries(fold(lemma), name, upos);
  const wikt = (entries.find((entry) => entry.head === lemma) ?? entries[0])?.glosses[0];
  return wikt ?? plainText(steingassArticles(lemma)[0]?.sections[0]?.text ?? "").split(/[;—]/u)[0]!.trim();
}

// One record per key (the fold of a lemma), with the entries of every lemma that has it.
const records = new Map<string, DictHit>();
const coverage = { steingass: 0, wikt: 0, parts: 0, none: 0, names: 0 };
const without = new Map<string, number>();
for (const [lemma, { classes, tokens }] of lemmas) {
  const key = fold(lemma);
  const stArticles = steingassArticles(lemma);
  const common = [...classes].some((upos) => upos !== "PROPN");
  const wikt = [...common ? wiktCommon.article(key) ?? [] : [], ...classes.has("PROPN") ? wiktNames.article(key) ?? [] : []];
  const hit: DictHit = records.get(key) ?? { entries: {} };
  for (const [id, articles] of [["steingass", stArticles], ["wikt", wikt]] as const) {
    const have = new Set((hit.entries[id] ?? []).map((article) => JSON.stringify(article)));
    const fresh = articles.filter((article) => !have.has(JSON.stringify(article)));
    if (fresh.length) hit.entries[id] = [...hit.entries[id] ?? [], ...fresh];
  }
  if (Object.keys(hit.entries).length) records.set(key, hit);
  if (!common) {
    coverage.names += tokens;
    continue;
  }
  if (stArticles.length) coverage.steingass += tokens;
  else if (wikt.length) coverage.wikt += tokens;
  else {
    const parts = compoundParts(lemma);
    if (!parts) {
      coverage.none += tokens;
      without.set(lemma, tokens);
      continue;
    }
    compounds.set(lemma, parts);
    records.set(key, { ...hit, parts });
    // Each part needs a record of its own, which the word panel reads for the part's first definition.
    for (const part of parts) {
      const partHit: DictHit = records.get(fold(part)) ?? { entries: {} };
      if (partHit.entries.steingass?.length) continue;
      records.set(fold(part), { ...partHit, entries: { ...partHit.entries, steingass: steingassArticles(part) } });
    }
    coverage.parts += tokens;
  }
}
const unusedAliases = Object.keys(STEINGASS_ALIASES).filter((lemma) => !usedAliases.has(lemma));
if (unusedAliases.length) throw new Error(`STEINGASS_ALIASES that no lemma uses: ${unusedAliases.join(", ")}`);
const counted = coverage.steingass + coverage.wikt + coverage.parts + coverage.none;
const missing = [...without].sort((a, b) => b[1] - a[1]).map(([lemma, n]) => `${lemma} (${n})`);
if (coverage.none > (1 - MIN_COVERAGE) * counted) {
  throw new Error(`${coverage.none} of ${counted} words that are not names have no dictionary entry: ${missing.slice(0, 60).join(", ")}`);
}

const percent = (n: number, of: number) => `${((100 * n) / of).toFixed(2)}%`;
const allRows = works.flatMap((work) => work.rows);
const summary = [
  `rows ${allRows.length} (${allRows.filter((row) => !row.sides.fa!.length).length} of English alone); couplets ${couplets.length}; ` +
    `written words ${written} (${multiword} joining several words); labelled morphologies ${labelled.size}`,
  `words that are not names: ${counted}; Steingass ${coverage.steingass} (${percent(coverage.steingass, counted)}), ` +
    `Wiktionary only ${coverage.wikt}, by their parts only ${coverage.parts}, ` +
    `neither ${coverage.none} (${percent(coverage.none, counted)}): ${missing.slice(0, 40).join(", ")}`,
  `names: ${coverage.names} words; lemmas ${lemmas.size}, with a dictionary record ${records.size}`,
];
return {
  works,
  records,
  glossFor: (lemma, morph) => {
    const upos = parseMorph(morph).upos;
    return gloss(lemma, upos === "PROPN", upos);
  },
  summary,
};
}
