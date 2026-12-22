// Builds a reader of New Testament books from a PROIEL treebank (the Gothic Bible, the Codex Marianus, the Vulgate), one
// work per book and one row per verse of an English translation (the King James Version, the Douay-Rheims). Each
// reader's build gives it its texts, its language's tag rules and lemmas, and the places where the treebank numbers its
// verses otherwise than the English. Every word's dictionary record holds Wiktionary's entries and the Greek it
// translates (packs/grc/build/equivalents.ts), and in a supplement aligned with parallel texts (the Vulgate's Old
// Testament, with the Hebrew and the Septuagint) the words of each that its words are aligned with.
//
// Rows: the English verses of each chapter the treebank has, from the first verse it has to the last. A verse the
// treebank lacks takes the supplement's, when the reader has one (the Vulgate edition's Clementine verses), and a book
// the treebank lacks altogether (the Vulgate's Old Testament) is the supplement's alone. Otherwise a
// gap in the manuscript inside that range of up to SHORT_GAP verses shows the English alone, and a longer one (a lost
// leaf) is left out; the build stops unless the gaps are the ones `lacunae` lists. Between a book's first row and its
// last, a line over the translation of the next row says which verses have none. A treebank verse is the row of the
// English verse it translates: `renumber` moves one the treebank numbers otherwise (Jagić's John 1:39 is the King James
// 1:38), an English verse in `joined` stands in the row of the verse before it, whose treebank verse translates both,
// and a treebank verse in `partial`, which holds only part of its row's verse, gives way to the supplement's.
import type { Article, DictHit } from "../../src/lib/dict";
import type { LanguagePack } from "../../src/lang/types";
import { parseMorph } from "../../src/lib/morph";
import type { ReaderSite } from "../../src/sites/types";
import { DodsonLexicon, GreekEquivalents, greekNtLemmas } from "../../packs/grc/build/equivalents";
import { AnalysisTable } from "./analyses";
import { buildGlossary, glossFor as glossaryGloss, type GlossaryEntry, type GlossaryItem } from "./glossary";
import { identification, nameArticles } from "./names";
import { Concordance, Outputs, statsLine } from "./outputs";
import { parseProiel, proielPieces, type ProielText, type ProielToken } from "./proiel";
import { proielMorph, type ProielRules } from "./proiel-morph";
import type { Analysis, Piece, Row, SourceUnit, TextUnit, Work } from "./types";
import type { Wiktionary } from "./wiktionary";

export interface BibleBook {
  slug: string;
  /** PROIEL's code of the book, which starts its citations: "MATT". */
  code: string;
  /** The work's introduction (HTML paragraphs). */
  intro: string[];
}

/** A verse of the English translation. */
export interface EnglishVerse {
  chapter: number;
  verse: number;
  text: string;
}

/**
 * A word of a supplement verse: its form within the written token, its lemma as the treebank writes it, its morphology,
 * and the lemma of the word aligned with it in each of the supplement's parallel texts, by the text's id, if any.
 */
export interface SupplementWord {
  form: string;
  lemma: string;
  morph: string;
  parallels?: Readonly<Record<string, string>>;
}

/** A written token of a supplement verse: its words, none for punctuation. */
export interface SupplementToken {
  form: string;
  spaceAfter: boolean;
  words: readonly SupplementWord[];
}

export interface BibleReader {
  site: ReaderSite;
  pack: LanguagePack;
  books: readonly BibleBook[];
  /** The source text's side id in the site's `sides`. */
  side: string;
  /** Reads a cached source file. */
  read: (rel: string) => Promise<string>;
  /** Cache paths of the treebank, PROIEL's Greek New Testament and Dodson's Greek lexicon. */
  files: { treebank: string; greek: string; dodson: string };
  /** The English: a book's verses by its code, and the prefix of the keys of their units ("kjv"). */
  english: { key: string; verses: (code: string) => readonly EnglishVerse[] };
  /** The English of the treebank's incipits and explicits, by book code: a line for each. */
  headings?: Readonly<Record<string, { Incipit?: readonly string[]; Explicit?: readonly string[] }>>;
  rules: ProielRules;
  /** The lemma as the reader shows it, from the treebank's. */
  lemma: (lemma: string, upos: string) => string;
  wiktionary: Wiktionary;
  /** Who and what the frequent names are, by lemma as shown (the reader's names.ts). */
  names?: Readonly<Record<string, string>>;
  /** The least count of a name that needs a line in `names` (scripts/core/names.ts). */
  minNameTokens?: number;
  /** Hand-checked glosses by lemma as shown: each stands in the word panel ahead of the dictionaries, and is its gloss. */
  glossary?: readonly GlossaryItem[];
  /** Treebank citation → English row id ("JOHN 1.39" → "1.38"). */
  renumber: Readonly<Record<string, string>>;
  /** English verses ("MATT 7.4") shown in the row of the verse before, whose treebank or supplement verse has both. */
  joined: readonly string[];
  /** Per book code, the verses the treebank lacks inside the rows: "18.14", or a run of a chapter, "6.31–52". */
  lacunae: Readonly<Record<string, readonly string[]>>;
  /** Treebank verses ("MATT 17.14") that hold only part of their row's verse; the row takes the supplement's. */
  partial?: readonly string[];
  /** Verses the treebank lacks, from another annotated source. */
  supplement?: {
    /** A book's verses by row id ("1.4"), each its written tokens. */
    verses: (code: string) => ReadonlyMap<string, readonly SupplementToken[]>;
    /** A paragraph for the introduction of a book some of whose verses it supplies, given them as runs ("1.4–9"). */
    note: (verses: readonly string[]) => string;
    /**
     * The texts its words are aligned with (SupplementWord.parallels), in the order their glosses stand in for a
     * lemma's: each the id of the dictionary that lists, for each lemma, the lemmas of the text its words are aligned
     * with, and the gloss of each such lemma.
     */
    parallels?: readonly { id: string; glosses: ReadonlyMap<string, string> }[];
  };
  /** Share of the tokens that are not names or foreign words whose lemma must have a Wiktionary entry or an aligned word. */
  minCoverage: number;
}

/** Verse ids as runs: 6.31, 6.32 … 6.52 → "6.31–52". */
function runs(ids: readonly string[]): string[] {
  const out: string[] = [];
  let start: [number, number] | undefined;
  let last: [number, number] | undefined;
  const flush = () => {
    if (start && last) out.push(start[1] === last[1] ? `${start[0]}.${start[1]}` : `${start[0]}.${start[1]}–${last[1]}`);
  };
  for (const id of ids) {
    const [c, v] = id.split(".").map(Number) as [number, number];
    if (last && c === last[0] && v === last[1] + 1) last = [c, v];
    else {
      flush();
      start = last = [c, v];
    }
  }
  flush();
  return out;
}

/**
 * A passage of the translation to divide into its verses anew: from the row of verse `from`, each further row's English
 * begins with the words listed for it, which must follow one another in the passage.
 */
export interface Passage {
  code: string;
  chapter: number;
  from: number;
  openings: readonly string[];
}

/** A book's verses with its passages of `passages` cut into rows anew. Throws on words a passage does not have. */
export function recut<V extends EnglishVerse>(code: string, verses: readonly V[], passages: readonly Passage[]): V[] {
  const out = [...verses];
  for (const { chapter, from, openings } of passages.filter((passage) => passage.code === code)) {
    const first = out.findIndex((verse) => verse.chapter === chapter && verse.verse === from);
    const passage = out.slice(first, first + openings.length + 1);
    if (first < 0 || passage.at(-1)?.chapter !== chapter) throw new Error(`recut: ${code} has no ${chapter}:${from} on`);
    const text = passage.map((verse) => verse.text).join(" ");
    const cuts = [0];
    for (const opening of openings) {
      const at = text.indexOf(opening, cuts.at(-1)! + 1);
      if (at < 0) throw new Error(`recut: ${code} ${chapter}:${from} on has no "${opening}" in its place`);
      cuts.push(at);
    }
    passage.forEach((verse, i) => {
      out[first + i] = { ...verse, text: text.slice(cuts[i], cuts[i + 1]).trim() };
    });
  }
  return out;
}

/** The longest gap in the manuscript whose verses show the English alone; longer ones are left out. */
const SHORT_GAP = 3;

const verseId = (verse: EnglishVerse) => `${verse.chapter}.${verse.verse}`;
const order = (id: string) => id.split(".").map(Number) as [number, number];

/**
 * Says at their place which verses the manuscripts have lost: each run of English verses with no row, between the first
 * row and the last, is named in a heading over the translation of the row that follows. A run too short to be a lost
 * leaf (at a chapter's start or end) is only said to be lacking. A joined verse stands in another's row, and a text
 * that begins or ends part way needs no line there.
 */
export function markLosses(rows: readonly Row[], english: readonly EnglishVerse[], joined: (id: string) => boolean): void {
  const byId = new Map(rows.map((row) => [row.id, row]));
  let lost: EnglishVerse[] = [];
  let begun = false;
  for (const verse of english) {
    const id = verseId(verse);
    const row = byId.get(id);
    if (row) {
      const first = lost[0];
      const last = lost.at(-1);
      if (begun && first && last) {
        const from = `${first.chapter}:${first.verse}`;
        const to = first.chapter === last.chapter ? `${last.verse}` : `${last.chapter}:${last.verse}`;
        const line = lost.length > SHORT_GAP ? `Verses ${from}–${to} are lost.`
          : `The manuscript lacks ${first === last ? `verse ${from}` : `verses ${from}–${to}`}.`;
        (row.sides.en as TextUnit[]).unshift({ key: `lost-${verseId(first)}`, kind: "head", lines: [line] });
      }
      begun = true;
      lost = [];
    } else if (!joined(id)) lost.push(verse);
  }
}

/** A book's treebank tokens: by the row they stand in, in runs of a treebank sentence, and its incipit and explicit. */
export interface TreebankBook {
  rows: Map<string, ProielToken[][]>;
  heads: Record<string, ProielToken[][]>;
}

/**
 * Every token by book and row (its verse, or the verse `renumber` moves it to), or as the book's incipit or explicit,
 * leaving out the verses in `partial`; with the citations the treebank has. A verse is one line: the treebank's
 * sentences are an editor's division, and what it prints between them (". ") shows them.
 */
export function treebankBooks(text: ProielText, renumber: Readonly<Record<string, string>>, partial: readonly string[] = []):
  { books: Map<string, TreebankBook>; citations: Set<string> } {
  const books = new Map<string, TreebankBook>();
  const citations = new Set<string>();
  for (const division of text.divisions) {
    for (const sentence of division.sentences) {
      for (let start = 0; start < sentence.tokens.length;) {
        const cite = sentence.tokens[start]!.citation;
        let end = start;
        while (sentence.tokens[end]?.citation === cite) end++;
        const chunk = sentence.tokens.slice(start, end);
        start = end;
        citations.add(cite);
        const [, code, rest] = /^(\w+) (.+)$/u.exec(cite) ?? [];
        if (!code || !rest) throw new Error(`Unexpected citation ${cite}`);
        const book = books.get(code) ?? { rows: new Map<string, ProielToken[][]>(), heads: {} as Record<string, ProielToken[][]> };
        books.set(code, book);
        const head = /^(Incipit|Explicit)\.0$/u.exec(rest)?.[1];
        if (head) {
          (book.heads[head] ??= []).push(chunk);
          continue;
        }
        if (!/^\d+\.\d+$/u.test(rest)) throw new Error(`Unexpected citation ${cite}`);
        if (partial.includes(cite)) continue;
        const id = renumber[cite] ?? rest;
        book.rows.set(id, [...book.rows.get(id) ?? [], chunk]);
      }
    }
  }
  return { books, citations };
}

export async function buildBibleReader(config: BibleReader): Promise<void> {
  const { site, pack, side, rules } = config;
  const text = parseProiel(await config.read(config.files.treebank));
  if (text.repairs.length) throw new Error(`Tokens with a space in their form: ${text.repairs.join(", ")}`);
  const greekLemmas = greekNtLemmas(await config.read(config.files.greek));
  const greek = new GreekEquivalents();
  /** For each parallel text of the supplement, the lemmas its words are aligned with. */
  const parallels = (config.supplement?.parallels ?? []).map((parallel) => ({
    ...parallel, equivalents: new GreekEquivalents(), gloss: (lemma: string) => parallel.glosses.get(lemma),
  }));

  const labelled = new Set<string>();
  const counts = { joined: 0, names: 0, foreign: 0 };
  /** Lemma key → [lemma shown, is a name, tokens]. */
  const lemmas = new Map<string, { lemma: string; name: boolean; tokens: number }>();
  const usedJoined = new Set<string>();

  /** A word's analysis, counted for the lemma's dictionary record. */
  function analysis(lemma: string, morph: string, segment?: string): Analysis {
    const upos = parseMorph(morph).upos;
    const key = pack.fold(lemma);
    if (upos === "PROPN") counts.names++;
    if (upos === "X") counts.foreign++;
    const entry = lemmas.get(key) ?? { lemma, name: upos === "PROPN", tokens: 0 };
    entry.tokens++;
    lemmas.set(key, entry);
    return segment === undefined ? [lemma, morph, "e"] : [lemma, morph, "e", segment];
  }
  const label = (morph: string) => {
    if (!labelled.has(morph)) {
      pack.describeMorph(morph); // Throws on any word class, feature or value without an English label.
      labelled.add(morph);
    }
  };
  function tokenAnalysis(token: ProielToken, segment?: string): Analysis {
    const morph = proielMorph(token, rules);
    label(morph);
    const lemma = config.lemma(token.lemma, parseMorph(morph).upos);
    greek.add(pack.fold(lemma), token.alignment === undefined ? undefined : greekLemmas.get(token.alignment));
    return analysis(lemma, morph, segment);
  }

  const partial = config.partial ?? [];
  const { books, citations } = treebankBooks(text, config.renumber, partial);
  const strayBooks = [...books.keys()].filter((code) => !config.books.some((book) => book.code === code));
  if (strayBooks.length) throw new Error(`The treebank has books the reader does not list: ${strayBooks.join(", ")}`);
  const unused = [
    ...Object.keys(config.renumber).filter((cite) => !citations.has(cite)),
    ...partial.filter((cite) => !citations.has(cite)),
  ];
  if (unused.length) throw new Error(`Renumbered or partial verses the treebank does not have: ${unused.join(", ")}`);
  /** Rows the verses in `partial` would stand in, which the supplement must fill. */
  const partialRows = new Set(partial.map((cite) => {
    const [code] = cite.split(" ");
    return `${code} ${config.renumber[cite] ?? cite.slice(code!.length + 1)}`;
  }));

  const works: Work[] = [];
  const missingAll: string[] = [];
  let left = 0;
  let suppliedAll = 0;
  for (const book of config.books) {
    const extra = config.supplement?.verses(book.code) ?? new Map<string, readonly SupplementToken[]>();
    const inTreebank = books.get(book.code);
    if (!inTreebank && !extra.size) throw new Error(`The treebank has no ${book.code}`);
    const found: TreebankBook = inTreebank ?? { rows: new Map(), heads: {} };
    const analyses = new AnalysisTable();
    const pieces = (tokens: readonly ProielToken[]): Piece[] =>
      proielPieces(tokens, (token, segment) => analyses.add(tokenAnalysis(token, segment)), counts);
    /** A supplement verse's pieces: each word with its analyses, punctuation and spaces as text between them. */
    const supplied = (tokens: readonly SupplementToken[]): Piece[] => {
      const out: Piece[] = [];
      const between = (s: string) => {
        const last = out.at(-1);
        if (typeof last === "string") out[out.length - 1] = last + s;
        else out.push(s);
      };
      tokens.forEach((token, i) => {
        if (!token.words.length) between(token.form);
        else {
          if (token.words.length > 1) counts.joined++;
          out.push([token.form, token.words.map((word) => {
            label(word.morph);
            const lemma = config.lemma(word.lemma, parseMorph(word.morph).upos);
            for (const parallel of parallels) parallel.equivalents.add(pack.fold(lemma), word.parallels?.[parallel.id]);
            return analyses.add(analysis(lemma, word.morph, token.words.length > 1 ? word.form : undefined));
          })]);
        }
        if (token.spaceAfter && i < tokens.length - 1) between(" ");
      });
      return out;
    };
    const english = config.english.verses(book.code);
    const verseIds = new Set(english.map(verseId));
    const strays = [...found.rows.keys(), ...extra.keys()].filter((id) => !verseIds.has(id));
    if (strays.length) throw new Error(`${book.code} verses without an English verse: ${strays.join(", ")}`);

    // The range of each chapter the treebank or the supplement has.
    const range = new Map<number, [number, number]>();
    for (const id of [...found.rows.keys(), ...extra.keys()]) {
      const [c, v] = order(id);
      const [lo, hi] = range.get(c) ?? [v, v];
      range.set(c, [Math.min(lo, v), Math.max(hi, v)]);
    }
    const rows: Row[] = [];
    const missing: string[] = [];
    const fromSupplement: string[] = [];
    for (const verse of english) {
      const id = verseId(verse);
      const unit: TextUnit = { key: `${config.english.key}-${verse.chapter}-${verse.verse}`, kind: "prose", lines: [verse.text] };
      if (config.joined.includes(`${book.code} ${id}`)) {
        usedJoined.add(`${book.code} ${id}`);
        const before = rows.at(-1);
        if (!before || found.rows.has(id) || extra.has(id)) throw new Error(`${book.code} ${id} is joined to the verse before but stands alone`);
        (before.sides.en as TextUnit[]).push(unit);
        continue;
      }
      const [lo, hi] = range.get(verse.chapter) ?? [Infinity, -Infinity];
      if (verse.verse < lo || verse.verse > hi) continue;
      const lines = found.rows.get(id);
      const supplement = extra.get(id);
      if (lines && supplement) throw new Error(`${book.code} ${id} is in the treebank and in the supplement`);
      if (partialRows.has(`${book.code} ${id}`) && !supplement) throw new Error(`${book.code} ${id} has a partial treebank verse but no supplement`);
      const key = `${book.code.toLowerCase()}-${verse.chapter}-${verse.verse}`;
      let source: SourceUnit[] = [];
      if (lines) source = [{ key, kind: "prose", lines: [pieces(lines.flat())] }];
      else if (supplement) {
        source = [{ key, kind: "prose", lines: [supplied(supplement)] }];
        fromSupplement.push(id);
      } else missing.push(id);
      rows.push({ id, sides: { [side]: source, en: [unit] } });
    }
    if (fromSupplement.length !== extra.size) {
      throw new Error(`${book.code}: the supplement has ${extra.size} verses, ${fromSupplement.length} are rows of their own`);
    }
    suppliedAll += fromSupplement.length;
    // The incipit heads the first row, the explicit closes the last.
    const head = (which: string): SourceUnit[] => (found.heads[which] ?? []).map((lines, i) => ({
      key: `${book.code.toLowerCase()}-${which.toLowerCase()}-${i + 1}`, kind: "head", lines: [pieces(lines)],
    }));
    const first = rows[0];
    const last = rows.at(-1);
    if (!first || !last) throw new Error(`${book.code} has no rows`);
    first.sides[side] = [...head("Incipit"), ...first.sides[side] as SourceUnit[]];
    last.sides[side] = [...last.sides[side] as SourceUnit[], ...head("Explicit")];
    if (config.headings) {
      const translated = (which: "Incipit" | "Explicit"): TextUnit[] => {
        const lines = config.headings?.[book.code]?.[which] ?? [];
        const count = found.heads[which]?.length ?? 0;
        if (lines.length !== count) throw new Error(`${book.code} has ${count} lines of ${which}, ${lines.length} translated`);
        return lines.map((line, i) => ({ key: `${book.code.toLowerCase()}-${which.toLowerCase()}-${i + 1}`, kind: "head", lines: [line] }));
      };
      first.sides.en = [...translated("Incipit"), ...first.sides.en as TextUnit[]];
      last.sides.en = [...last.sides.en as TextUnit[], ...translated("Explicit")];
    }

    // Leave out the rows of long gaps.
    const gaps = new Set<string>();
    for (let i = 0; i < rows.length;) {
      let end = i;
      while (end < rows.length && !rows[end]!.sides[side]!.length) end++;
      if (end - i > SHORT_GAP) for (const row of rows.slice(i, end)) gaps.add(row.id);
      i = Math.max(end, i + 1);
    }
    rows.splice(0, rows.length, ...rows.filter((row) => !gaps.has(row.id)));
    left += gaps.size;
    markLosses(rows, english, (id) => config.joined.includes(`${book.code} ${id}`));

    const expected = config.lacunae[book.code] ?? [];
    if (runs(missing).join() !== expected.join()) {
      throw new Error(`${book.code} lacks ${runs(missing).join(", ") || "no verse"}; lacunae lists ${expected.join(", ") || "none"}`);
    }
    missingAll.push(...missing.map((id) => `${book.code} ${id}`));
    // A book the treebank has names its supplement's verses; the introduction of one it lacks says where its text is from.
    const intro = inTreebank && fromSupplement.length && config.supplement
      ? [...book.intro, config.supplement.note(runs(fromSupplement))]
      : book.intro;
    works.push({ slug: book.slug, rows, analyses: analyses.list, notes: {}, intro });
  }
  if (works.map((work) => work.slug).join() !== site.works.map((work) => work.slug).join()) {
    throw new Error("The site lists other works than the books");
  }
  const unusedJoined = config.joined.filter((cite) => !usedJoined.has(cite));
  if (unusedJoined.length) throw new Error(`Joined verses that no verse used: ${unusedJoined.join(", ")}`);

  // Dictionary records: Wiktionary's entries, the Greek each lemma translates and the words of the parallel texts.
  const dodson = new DodsonLexicon(await config.read(config.files.dodson));
  const dodsonGloss = (lemma: string) => dodson.gloss(lemma);
  const records = new Map<string, DictHit>();
  const coverage = { wikt: 0, greek: 0, none: 0, wiktLemmas: 0 };
  const without: string[] = [];
  for (const [key, { lemma, name, tokens }] of lemmas) {
    const entries: Record<string, Article[]> = {};
    const wikt = config.wiktionary.article(key, name);
    const equivalents = greek.articles(key, dodsonGloss);
    let aligned = false;
    if (wikt) entries.wikt = wikt;
    if (equivalents) entries.greek = equivalents;
    for (const parallel of parallels) {
      const articles = parallel.equivalents.articles(key, parallel.gloss);
      if (articles) [entries[parallel.id], aligned] = [articles, true];
    }
    if (Object.keys(entries).length) records.set(key, { entries });
    if (name) continue;
    if (wikt) {
      coverage.wikt += tokens;
      coverage.wiktLemmas++;
    } else if (equivalents || aligned) coverage.greek += tokens;
    else {
      coverage.none += tokens;
      without.push(`${lemma} (${tokens})`);
    }
  }
  const names = config.names ?? {};
  if (config.names) {
    for (const [key, articles] of nameArticles(config.names, works, config.side, pack.fold, config.minNameTokens)) {
      records.set(key, { entries: { names: articles, ...records.get(key)?.entries } });
    }
  }
  const own = new Map<string, GlossaryEntry>();
  for (const [head, items] of Map.groupBy(config.glossary ?? [], (item) => item.head)) {
    const used = works.filter((work) => work.analyses.some(([lemma]) => lemma === head));
    if (!used.length) continue;
    const entry = buildGlossary(items, pack.fold).values().next().value!;
    own.set(head, entry);
    // An article for some word classes is shown only in the works that use its lemma (entry-html).
    const article = items.some((item) => item.classes) ? { ...entry.article, works: used.map((work) => work.slug) } : entry.article;
    const key = pack.fold(head);
    const entries = records.get(key)?.entries;
    records.set(key, { entries: { ...entries, glossary: [...entries?.glossary ?? [], article] } });
  }
  const words = coverage.wikt + coverage.greek + coverage.none;
  if (coverage.none > (1 - config.minCoverage) * words) {
    throw new Error(`${coverage.none} of ${words} words have neither a Wiktionary entry nor an aligned word: ${without.join(", ")}`);
  }
  const glossFor = (lemma: string, morph: string): string => {
    const key = pack.fold(lemma);
    const upos = parseMorph(morph).upos;
    if (upos === "PROPN" && Object.hasOwn(names, lemma)) return identification(names[lemma]!);
    const checked = own.get(lemma);
    if (checked) return glossaryGloss(checked, upos);
    return config.wiktionary.gloss(key, upos === "PROPN", upos) || greek.gloss(key, dodsonGloss) ||
      parallels.map((parallel) => parallel.equivalents.gloss(key, parallel.gloss)).find(Boolean) || "";
  };

  const outputs = new Outputs(site.id);
  await outputs.reset();
  const concordance = new Concordance(site.sides);
  for (const work of works) await outputs.writeWork(work);
  for (const work of works) console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
  await outputs.writeShards("lex", records);
  await concordance.write(outputs, glossFor);

  const percent = (n: number, of: number) => `${((100 * n) / of).toFixed(2)}%`;
  console.log(`words that are not names: ${words}; with a Wiktionary entry ${coverage.wikt} (${percent(coverage.wikt, words)}, ` +
    `${coverage.wiktLemmas} lemmas), with only aligned words ${coverage.greek}, with neither ${coverage.none}` +
    `${without.length ? ` (${without.slice(0, 12).join(", ")}${without.length > 12 ? " …" : ""})` : ""}; ` +
    `names ${counts.names}, foreign words ${counts.foreign}; written forms of several words: ${counts.joined}`);
  console.log(`tokens aligned with the Greek: ${greek.aligned} of ${greek.tokens} (${percent(greek.aligned, greek.tokens)}); ` +
    `Greek lemmas shown: ${greek.greekLemmas().size}, glossed by Dodson: ${[...greek.greekLemmas()].filter((l) => dodson.gloss(l)).length}`);
  for (const { id, equivalents, gloss } of parallels) {
    const shown = [...equivalents.greekLemmas()];
    console.log(`words of the supplement aligned with ${id}: ${equivalents.aligned} of ${equivalents.tokens} ` +
      `(${percent(equivalents.aligned, equivalents.tokens)}); lemmas shown: ${shown.length}, glossed: ` +
      `${shown.filter((l) => gloss(l)).length}`);
  }
  console.log(`labelled morphologies: ${labelled.size}; lemmas with a dictionary record: ${records.size} of ${lemmas.size}; ` +
    `concordance lemmas: ${concordance.size}; verses the treebank lacks inside its chapters: ${missingAll.length}, ` +
    `of them left out in gaps of more than ${SHORT_GAP}: ${left}` +
    `${config.supplement ? `; verses from the supplement: ${suppliedAll}` : ""}`);
}
