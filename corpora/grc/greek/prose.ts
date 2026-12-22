// Builds a prose collection for the Ancient Greek reader: the books of Herodotus, Thucydides or Xenophon,
// one work each, or Plutarch's lives. Perseus's Greek is the text, cut into sections; each printed word takes GLAUx's
// annotation of the same word (lib/glaux.ts). Each row is a section of the Greek (cited book.chapter.section in a
// history, chapter.section in a life, by section alone in an essay) beside the same section of the English. In a work
// with paragraph marks, a row that does not open a paragraph of the Greek carries on the one before (Row.continues);
// verse quoted in a section (an oracle) is a stanza of its own. A translator's introduction becomes the work's.
import type { AgdtWord } from "../../../packs/grc/build/agdt";
import { parseTranslation } from "../../../scripts/core/translation";
import { readGlaux, type GlauxWord } from "../../../packs/grc/build/glaux";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { esc } from "../../../scripts/core/html";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../scripts/core/types";
import { formatCite } from "../../../src/lib/cite";
import type { WorkInfo } from "../../../src/sites/types";
import { analysis, cached, countLemma, type CollectionBuild } from "./common";
import { align, crasis, segments, type AlignedWord } from "./lib/glaux";
import { NOTE_MARK, parseEnglish, parseGreek, unmark, type Block, type Section } from "./lib/prose";
import { cut, fixText, textOf, type Part, type Span, type Word } from "./lib/text";

/** A repair to one token: the fields it replaces. */
export interface Patch {
  lemma?: string;
  postag?: string;
}

/**
 * Where the Perseus texts or GLAUx's annotation of them need repair; every entry must be used. An entry by "section
 * word" names every such word of the section, and one by "section word#n" the nth alone ("Plut. De Is. et Os. 13
 * τῶν#2"), as an entry by "section form" names the first such token, and "section form#n" the nth.
 */
export interface ProseAnnotation {
  /** Slips in the Greek, by section ("Hdt. 1.12.3", "Plut. Thes. 1.1"): [as Perseus has it, as printed]. */
  TEXT_FIXES: Readonly<Record<string, readonly (readonly [string, string])[]>>;
  /** Printed words that GLAUx spells otherwise, by "section word": GLAUx's form, whose token annotates the word. */
  VARIANTS: Readonly<Record<string, string>>;
  /**
   * Tokens to repair, by "section word": one patch per token of the printed word (null: the token is fine). A word that
   * GLAUx breaks in pieces (νο + μίζων, at a page break) takes a single patch, and its pieces are read as one token.
   * No patches: the word is what a lacuna left of one (Schenkl's ἐ̣ … π̣ῃς), and takes no annotation.
   */
  TAG_PATCHES: Readonly<Record<string, readonly (Patch | null)[]>>;
  /** Lemmas no dictionary knows, by GLAUx's lemma: the lemma the dictionaries know. Applied to every token. */
  LEMMA_FIXES: Readonly<Record<string, string>>;
  /** Lemmas that no dictionary lists, with the reason. */
  NO_ENTRY: Readonly<Record<string, string>>;
  /** Printed words GLAUx leaves out, by "section word": their lemma and tag, given here. */
  MISSING: Readonly<Record<string, Required<Patch>>>;
  /** GLAUx tokens that stand for no printed word, by "section form": why. */
  EXTRA: Readonly<Record<string, string>>;
  /** Sections the English numbers otherwise, by the Greek's citation ("Hdt. 6.11.3"): the English's number. */
  SECTION_NUMBERS: Readonly<Record<string, string>>;
  /**
   * Greek sections whose English does not open where the translation marks it, or is not marked, by the Greek's
   * citation: the words that open it, in the English of the section before, of its own or of the one after.
   */
  ENGLISH_SPLITS: Readonly<Record<string, string>>;
  /** English sections that the Greek prints as part of the one before, by the English's citation: why. */
  ENGLISH_JOINS: Readonly<Record<string, string>>;
  /** GLAUx's sections that the Greek does not print here, by citation of the section or its chapter: why. */
  SKIPPED: Readonly<Record<string, string>>;
  /** Where the sections join: sections of the English that the Greek lacks, each a row without Greek: why. */
  ENGLISH_ONLY?: Readonly<Record<string, string>>;
}

/** A work of a prose collection: what the site lists, and where its text lies. */
export interface ProseWork {
  info: WorkInfo;
  /**
   * Cache files: the Greek, the English (or the pages of one translation, in order: Oldfather's Diodorus), GLAUx.
   * Several works may share them.
   */
  files: { greek: string; english: string | readonly string[]; glaux: string };
  /**
   * The book of the Greek and English files that holds the work (<div subtype="book">, by its n): Herodotus's "1",
   * Plutarch's "Agis". None when the files hold this work alone. A work cited by book, chapter and section (three
   * citation levels) opens its row ids with the book, and takes GLAUx's tokens of that book alone; so does a book that
   * the edition divides into sections without chapters, cited by book and section (Josephus's: lib/prose.ts numbers
   * its chapter as the book), and a book of a single chapter cited by section alone (Arrian's preface to Epictetus),
   * whose row ids are its sections.
   */
  book?: string;
  /**
   * The passages of the book that the work prints, when it prints only some: the row ids of each passage's first and
   * last sections ("1.73", "1.105"). The English and GLAUx's tokens of the other sections are left out.
   */
  excerpts?: readonly (readonly [string, string])[];
}

export interface ProseCollection {
  /** The collection's id, its cache directory. */
  id: string;
  /** The translator, for the build's log. */
  translator: string;
  /** Key prefix of the translator's notes, e.g. "go". */
  noteKey: string;
  /**
   * Reads the English of a work's book from the texts of its English files, in order; by default Perseus's TEI, one
   * file (lib/prose.ts parseEnglish).
   */
  parseEnglish?: (texts: readonly string[], book: string | undefined, what: string) => Section<string>[];
  /** Mends the Greek file's markup before it is read. */
  mendGreek?: (xml: string) => string;
  /**
   * The English does not mark every section of the Greek (Paton's Polybius, Chinnock's Arrian): a section it does not
   * mark shares the row of the one before in its chapter, and the sections are paired by number, not by their order.
   */
  joinUnmarked?: true;
  /**
   * The reader's own English (Markdown, scripts/core/translation.ts) by row id, for the rows the translator leaves
   * without any, or in part: the paragraph "{translator}" stands for his.
   */
  own?: string;
  /** The works, in the order the collection's site lists them. */
  works: readonly ProseWork[];
  annotation: ProseAnnotation;
}

/** What a section may print besides its words: punctuation, quotation marks, an ellipsis, the editor's brackets and cruxes. */
const PUNCTUATION = /[ ,.;·:!?—–'’‘“”«»()…〈〉†-]/gu;

/** Reads each of a collection's cached files once. */
function reader(collection: ProseCollection): (file: string) => Promise<string> {
  const files = new Map<string, Promise<string>>();
  return (file) => {
    if (!files.has(file)) files.set(file, cached(collection.id)(file));
    return files.get(file)!;
  };
}

/** GLAUx's lemmas, with the repairs of annotation.ts; the Wiktionary extract's lemmas. */
export async function proseLemmas(collection: ProseCollection): Promise<Set<string>> {
  const { LEMMA_FIXES, TAG_PATCHES } = collection.annotation;
  const out = new Set<string>([...Object.values(LEMMA_FIXES),
    ...Object.values(TAG_PATCHES).flat().flatMap((patch) => (patch?.lemma ? [patch.lemma] : []))]);
  for (const file of new Set(collection.works.map((work) => work.files.glaux))) {
    for (const { lemma } of readGlaux(await cached(collection.id)(file))) if (lemma) out.add(LEMMA_FIXES[lemma] ?? lemma);
  }
  return out;
}

/** A section's Greek: its blocks, each prose text or verse lines in parts. */
type Cut = Block<Part[]>;

export async function buildProse(collection: ProseCollection): Promise<CollectionBuild> {
  const { annotation } = collection;
  const { TEXT_FIXES, VARIANTS, TAG_PATCHES, LEMMA_FIXES, NO_ENTRY, MISSING, EXTRA, SECTION_NUMBERS, ENGLISH_SPLITS, ENGLISH_JOINS, SKIPPED } = annotation;
  const read = reader(collection);
  const glaux = new Map<string, GlauxWord[]>();
  const tokensOf = async (file: string): Promise<GlauxWord[]> => {
    if (!glaux.has(file)) glaux.set(file, readGlaux(await read(file)));
    return glaux.get(file)!;
  };
  const used = {
    text: new Set<string>(), variants: new Set<string>(), patches: new Set<string>(), fixes: new Set<string>(),
    missing: new Set<string>(), extra: new Set<string>(), sections: new Set<string>(), splits: new Set<string>(),
    joins: new Set<string>(), skipped: new Set<string>(), englishOnly: new Set<string>(),
  };
  const counts = { tokens: 0, words: 0, divided: 0, crasis: 0, broken: 0, patched: 0, garbled: 0, notes: 0, verse: 0, deleted: 0 };
  const lemmaTokens = new Map<string, number>();
  const works: Work[] = [];
  const own = new Map(collection.own
    ? parseTranslation(await Bun.file(collection.own).text(), `${collection.id} (own English)`).rows.map((row) => [row.id, row])
    : []);

  for (const { info, files, book, excerpts } of collection.works) {
    const levels = info.levels.length;
    /** A section's row id: book (when cited by book), chapter and section; or the section alone. */
    const rowId = (chapter: string, section: string): string =>
      (levels === 3 ? `${book}.${chapter}.${section}` : levels === 2 ? `${chapter}.${section}` : section);
    const citeOf = (id: string): string => formatCite(info, id);
    const xml = await read(files.greek);
    const edition = parseGreek(collection.mendGreek?.(xml) ?? xml, book, `${info.abbr} (Greek)`);
    const byBook = book !== undefined && (levels !== 2 || edition.every((section) => section.chapter === book));
    if (levels === 3 && book === undefined) throw new Error(`${info.slug}: cited by book, but names no book`);
    const kept = excerpts && excerpted(edition.map((section) => rowId(section.chapter, section.section)), excerpts, info.slug);
    const greek = kept ? edition.filter((section) => kept.has(rowId(section.chapter, section.section))) : edition;
    const texts = await Promise.all([files.english].flat().map(read));
    const parsed = collection.parseEnglish
      ? collection.parseEnglish(texts, book, `${info.abbr} (English)`)
      : parseEnglish(texts.join(""), book, `${info.abbr} (English)`);
    // A section of the English that the Greek lacks, the translator's introduction (Babbitt's), introduces the work.
    const intro = parsed.find((section) => section.section === "intro");
    const translation = intro ? parsed.filter((section) => section !== intro) : parsed;
    const pair = collection.joinUnmarked ? joinEnglish : pairEnglish;
    const paired = pair(kept ? translation.filter((section) => kept.has(rowId(section.chapter, section.section))) : translation,
      greek, (s) => citeOf(rowId(s.chapter, s.section)), annotation, used);
    const tokens = (await tokensOf(files.glaux)).filter((token) => {
      if (byBook && !token.line.startsWith(`${book}.`)) return false;
      if (kept && !kept.has(token.line)) return false; // GLAUx cites a section as its row id
      const skip = [citeOf(token.line), citeOf(token.line.slice(0, token.line.lastIndexOf(".")))].find((at) => at in SKIPPED);
      if (skip) used.skipped.add(skip);
      return !skip;
    });

    // 1. The text, repaired and cut into words; the words joined to GLAUx's tokens.
    const words: Word[] = [];
    const cuts = greek.map((section): Cut[] => {
      const at = citeOf(rowId(section.chapter, section.section));
      const fixes = [...TEXT_FIXES[at] ?? []];
      const piece = (spans: Span[]): Part[] => {
        const text = textOf(spans);
        for (let f = fixes.length - 1; f >= 0; f--) {
          if (!text.chars.join("").includes(fixes[f]![0])) continue;
          fixText(text, fixes[f]![0], fixes[f]![1], at);
          fixes.splice(f, 1);
          used.text.add(at);
        }
        return cut(text, at, words, PUNCTUATION);
      };
      const out = section.blocks.map((block): Cut => (block.kind === "prose"
        ? { kind: "prose", text: piece(block.text) }
        : { kind: "verse", lines: block.lines.map(piece) }));
      if (fixes.length) throw new Error(`${at}: TEXT_FIXES not found: ${fixes.map(([from]) => from).join(", ")}`);
      return out;
    });
    // The nth of its kind in its section: the printed word, for the keys of one of several (ProseAnnotation).
    const nth: number[] = [];
    const seen = new Map<string, number>();
    for (const { at, surface } of words) {
      const key = `${at} ${surface}`;
      seen.set(key, (seen.get(key) ?? 0) + 1);
      nth.push(seen.get(key)!);
    }
    const keyOf = (entries: Readonly<Record<string, unknown>>, w: number): string => {
      const key = `${words[w]!.at} ${words[w]!.surface}`;
      return `${key}#${nth[w]}` in entries ? `${key}#${nth[w]}` : key;
    };
    const seenTokens = new Map<string, number>();
    const aligned = align(words, tokens, {
      variant: (_at, _surface, token, w) => {
        const key = keyOf(VARIANTS, w);
        if (VARIANTS[key] !== token.form) return false;
        used.variants.add(key);
        return true;
      },
      missing: (at, surface, w) => {
        const key = keyOf(MISSING, w);
        const given = MISSING[key];
        if (!given) return undefined;
        used.missing.add(key);
        return { at: "given", form: surface, lemma: given.lemma, postag: given.postag, relation: "", line: at };
      },
      extra: (token) => { // tokens come in order, each once
        const form = `${citeOf(token.line)} ${token.form}`;
        const n = (seenTokens.get(form) ?? 0) + 1;
        seenTokens.set(form, n);
        const key = `${form}#${n}` in EXTRA ? `${form}#${n}` : n === 1 && form in EXTRA ? form : undefined;
        if (key) used.extra.add(key);
        return key !== undefined;
      },
    });

    // 2. The tokens of each word, repaired where GLAUx is incomplete or wrong.
    const repaired = aligned.map(({ surface, tokens: given }, w): AgdtWord[] => {
      if (words[w]!.deleted) counts.deleted++;
      if (!given.length) return [];
      const key = keyOf(TAG_PATCHES, w);
      const patches = TAG_PATCHES[key];
      if (patches?.length === 0) {
        used.patches.add(key);
        return [];
      }
      // GLAUx marks its own divisions of a word: the later tokens open with a hyphen (οὐ + -δʼ), or the first closes with one (a crasis).
      const divided = given.slice(1).every((token) => token.form.startsWith("-")) || given.some(crasis);
      const broken = given.length > 1 && !divided;
      if (broken && patches?.length !== 1) throw new Error(`${key}: GLAUx breaks the word (${given.map((t) => t.form).join(" ")}) and no patch joins it`);
      const tokens = broken ? [{ ...given[0]!, form: surface }] : given;
      if (patches) {
        if (patches.length !== tokens.length) throw new Error(`${key}: ${patches.length} patches for ${tokens.length} tokens`);
        used.patches.add(key);
      }
      counts.words++;
      if (broken) counts.broken++;
      if (tokens.length > 1) counts.divided++;
      if (tokens.some(crasis)) counts.crasis++;
      return tokens.map((token, k): AgdtWord => {
        const patch = patches?.[k];
        if (patch) counts.patched++;
        const patched = { ...token, ...patch };
        if (untagged(patched)) throw new Error(`${key}: ${token.form} (GLAUx ${token.at}) has no lemma or tag and no patch`);
        if (garbled(patched)) {
          counts.garbled++;
          patched.lemma = surface;
        }
        const lemma = LEMMA_FIXES[patched.lemma] ?? patched.lemma;
        if (patched.lemma in LEMMA_FIXES) used.fixes.add(patched.lemma);
        counts.tokens++;
        countLemma(lemmaTokens, lemma);
        return { at: patched.at, form: patched.form, lemma, postag: patched.postag, relation: patched.relation };
      });
    });

    // 3. Analyses, pieces and rows: a row per section, or per run of sections the English does not divide.
    const table = new AnalysisTable();
    const piece = (part: Part): Piece => {
      if (typeof part === "string") return part;
      const tokens = repaired[part]!;
      if (!tokens.length) return words[part]!.surface; // deleted by the editor, and not annotated
      const parts = tokens.length > 1 ? segments(words[part]!.surface, aligned[part]!.tokens) : [undefined];
      const ids = tokens.map((token, k) => table.add(analysis(token, parts[k])));
      return words[part]!.supplied ? [words[part]!.surface, ids, 1] : [words[part]!.surface, ids];
    };
    const notes: Record<string, string> = {};
    const citeIn = (s: { chapter: string; section: string }) => (s.chapter ? `${s.chapter}.${s.section}` : s.section);
    /** The units of a section of the Greek, labelled with its number where it shares its row. */
    const sourceOf = (s: number, labelled: boolean): SourceUnit[] => {
      const section = greek[s]!;
      const cite = citeIn(section);
      const source = cuts[s]!.map((block, b): SourceUnit => {
        const unit: SourceUnit = block.kind === "prose"
          ? { key: `g-${cite}-${b}`, kind: "prose", lines: [block.text.map(piece)] }
          : { key: `g-${cite}-${b}`, kind: "stanza", lines: block.lines.map((line) => line.map(piece)) };
        if (block.kind === "verse") counts.verse++;
        return {
          ...unit,
          ...(b === 0 && labelled ? { label: section.section } : {}),
          ...(b === 0 && section.speaker ? { speaker: section.speaker } : {}),
        };
      });
      // A chapter's title, which GLAUx does not annotate, heads its first row.
      if (section.heading) source.unshift({ key: `g-${cite}-h`, kind: "head", lines: [[section.heading]] });
      return source;
    };
    const rows = paired.map(({ greek: held, english: other }): Row => {
      const [first, ...more] = held.map((s) => greek[s]!);
      const of = first ?? other!;
      const cite = citeIn(of);
      const source = held.flatMap((s) => sourceOf(s, more.length > 0));
      const keys = (other?.notes ?? []).map((note, k) => {
        const key = `${collection.noteKey}-${cite}-${k + 1}`;
        notes[key] = note;
        return key;
      });
      counts.notes += keys.length;
      let translation = (other?.blocks ?? []).map((block, b): TextUnit => {
        const unit: TextUnit = block.kind === "prose"
          ? { key: `${collection.noteKey}-${cite}-${b}`, kind: "prose", lines: [unmark(block.text)] }
          : { key: `${collection.noteKey}-${cite}-${b}`, kind: "stanza", lines: block.lines.map(unmark) };
        return {
          ...unit,
          ...(b === 0 && first?.speaker && other!.speaker ? { speaker: other!.speaker } : {}),
          ...(b === other!.blocks.length - 1 && keys.length ? { notes: keys } : {}),
        };
      });
      if (other?.heading) translation.unshift({ key: `${collection.noteKey}-${cite}-h`, kind: "head", lines: [other.heading] });
      const id = rowId(of.chapter, of.section);
      const mine = own.get(id);
      if (mine) {
        own.delete(id);
        const at = mine.paragraphs.findIndex((p) => p.text === "{translator}");
        if ((at >= 0) !== translation.length > 0) {
          throw new Error(`${citeOf(id)}: the reader's own English ${at >= 0 ? "names" : "replaces"} a translation the row ${at >= 0 ? "lacks" : "has"}`);
        }
        const added = mine.paragraphs.map(({ text }, p): TextUnit => ({ key: `own-${cite}-${p}`, kind: "prose", lines: [text] }));
        translation = at < 0 ? added : [...added.slice(0, at), ...translation, ...added.slice(at + 1)];
      } else if (held.length && !translation.length) throw new Error(`${citeOf(id)}: no English`);
      const continues = info.paragraphMarks && first && !first.paragraph;
      return {
        id, sides: { grc: source, en: translation },
        ...(continues ? { continues: true } : {}),
        ...(more.length ? { holds: more.map((section) => rowId(section.chapter, section.section)) } : {}),
      };
    });
    works.push({ slug: info.slug, rows, analyses: table.list, notes, ...(intro ? { intro: introOf(intro) } : {}) });
  }

  const unused = (what: string, keys: readonly string[], seen: ReadonlySet<string>) => {
    const missing = keys.filter((key) => !seen.has(key));
    if (missing.length) throw new Error(`${collection.id}: ${what} not used: ${missing.join(", ")}`);
  };
  unused("TEXT_FIXES", Object.keys(TEXT_FIXES), used.text);
  unused("VARIANTS", Object.keys(VARIANTS), used.variants);
  unused("TAG_PATCHES", Object.keys(TAG_PATCHES), used.patches);
  unused("LEMMA_FIXES", Object.keys(LEMMA_FIXES), used.fixes);
  unused("MISSING", Object.keys(MISSING), used.missing);
  unused("EXTRA", Object.keys(EXTRA), used.extra);
  unused("SECTION_NUMBERS", Object.keys(SECTION_NUMBERS), used.sections);
  unused("ENGLISH_SPLITS", Object.keys(ENGLISH_SPLITS), used.splits);
  unused("ENGLISH_JOINS", Object.keys(ENGLISH_JOINS), used.joins);
  unused("SKIPPED", Object.keys(SKIPPED), used.skipped);
  unused("the reader's own English", [...own.keys()], new Set());
  unused("ENGLISH_ONLY", Object.keys(annotation.ENGLISH_ONLY ?? {}), used.englishOnly);
  return {
    works, lemmaTokens, noEntry: NO_ENTRY,
    summary: [`  ${works.length} works, ${works.reduce((n, w) => n + w.rows.length, 0)} sections, ${counts.verse} passages of verse; ` +
      `tokens: ${counts.tokens} in ${counts.words} printed words (${counts.divided} divided by GLAUx, ${counts.crasis} of them crases; ` +
      `${counts.broken} broken by GLAUx and joined), ` +
      `${counts.patched} patched, ${counts.garbled} names lemmatized by their printed form, ${counts.deleted} deleted by the editor; ` +
      `${collection.translator}'s notes: ${counts.notes}`],
  };
}

/**
 * A name whose lemma GLAUx garbled: it spelt the name's English transliteration in Greek letters (σολψγεια for
 * Σολύγεια, τηεριμενες for Θηριμένης). Such a lemma has no accent or breathing, which no name's lemma lacks; the word
 * then takes its printed form as lemma.
 */
export const garbled = (token: AgdtWord): boolean => /^\p{Lu}/u.test(token.form) && !/[\u0300\u0301\u0313\u0314\u0342]/u.test(token.lemma.normalize("NFD"));

/** True when the token has no usable lemma or part of speech. */
export const untagged = (token: AgdtWord): boolean => !token.lemma || token.postag[0] === "-" || token.postag[0] === "x";

/** The row ids of the sections in the excerpts, each a passage from its first section to its last, in the edition's order. */
function excerpted(ids: readonly string[], excerpts: readonly (readonly [string, string])[], what: string): Set<string> {
  const kept = new Set<string>();
  for (const [first, last] of excerpts) {
    const from = ids.indexOf(first);
    const to = ids.indexOf(last);
    if (from < 0 || to < from) throw new Error(`${what}: no passage ${first}–${last} in the edition`);
    for (const id of ids.slice(from, to + 1)) kept.add(id);
  }
  return kept;
}

/** A row: the Greek sections it holds, by their places in the edition, and their English. */
interface Paired {
  greek: number[];
  english?: Section<string>;
}

interface Used {
  sections: Set<string>;
  splits: Set<string>;
  joins: Set<string>;
  englishOnly: Set<string>;
}

/** The English, each section that the Greek prints as part of the one before joined to it (ENGLISH_JOINS). */
function joinedEnglish(english: readonly Section<string>[], citeOf: (section: Section<string>) => string,
  joins: ProseAnnotation["ENGLISH_JOINS"], used: Used): Section<string>[] {
  const sections: Section<string>[] = [];
  for (const e of english) {
    const at = citeOf(e);
    if (!(at in joins)) {
      sections.push(e);
      continue;
    }
    used.joins.add(at);
    sections.at(-1)!.blocks.push(...e.blocks);
    sections.at(-1)!.notes.push(...e.notes);
  }
  return sections;
}

/** The number the English gives a section of the Greek. */
const englishNumber = (g: Section<Span[]>, at: string, numbers: ProseAnnotation["SECTION_NUMBERS"]): string =>
  numbers[at] ?? (g.section === "0" ? "pr" : g.section);

/** A paragraph's or passage's blocks followed by more, their prose run on unless the second opens a paragraph. */
function runOn(a: readonly Block<string>[], b: readonly Block<string>[], paragraph: boolean): Block<string>[] {
  const [last, first] = [a.at(-1), b[0]];
  if (paragraph || last?.kind !== "prose" || first?.kind !== "prose") return [...a, ...b];
  return [...a.slice(0, -1), { kind: "prose", text: `${last.text} ${first.text}` }, ...b.slice(1)];
}

/**
 * A section of the English cut before the words `opening` (in verse, they open a line: Long's Epictetus quotes verse
 * whose lines are sections of the Greek), its notes with their marks; none when the section does not have the words.
 */
function cutAt(section: Section<string> | undefined, opening: string) {
  const b = section?.blocks.findIndex((block) => (block.kind === "prose"
    ? block.text.includes(opening)
    : block.lines.some((line) => line.startsWith(opening)))) ?? -1;
  const block = section?.blocks[b];
  if (!section || !block) return undefined;
  const head: Block<string>[] = section.blocks.slice(0, b);
  let first: Block<string> = block;
  if (block.kind === "prose") {
    // A quotation or parenthesis that opens just before the words goes with them.
    const at = block.text.indexOf(opening);
    const i = at - /[“‘(]*$/u.exec(block.text.slice(0, at))![0].length;
    if (i > 0) head.push({ kind: "prose", text: block.text.slice(0, i).trimEnd() });
    first = { kind: "prose", text: block.text.slice(i) };
  } else {
    const l = block.lines.findIndex((line) => line.startsWith(opening));
    if (l > 0) head.push({ kind: "verse", lines: block.lines.slice(0, l) });
    first = { kind: "verse", lines: block.lines.slice(l) };
  }
  const marks = head.flatMap((h) => (h.kind === "prose" ? [h.text] : h.lines)).join("").split(NOTE_MARK).length - 1;
  return { head, tail: [first, ...section.blocks.slice(b + 1)], headNotes: section.notes.slice(0, marks), tailNotes: section.notes.slice(marks) };
}

/**
 * Moves the boundaries between the English's sections to where ENGLISH_SPLITS says a Greek section's English opens:
 * the words are found in the section before (what follows them is this section's, ahead of its own), in its own (what
 * stands before them is the section before's) or in the one after (likewise, and they are its own no longer).
 */
function recut(sections: Section<string>[], greek: readonly Section<Span[]>[],
  citeOf: (section: { chapter: string; section: string }) => string,
  { SECTION_NUMBERS: numbers, ENGLISH_SPLITS: splits }: ProseAnnotation, used: Used): Section<string>[] {
  // A number SECTION_NUMBERS gives to one Greek section is not another's, though that other bears it in the Greek.
  const claimed = new Set(greek.flatMap((g) => {
    const number = numbers[citeOf(g)];
    return number ? [`${g.chapter}.${number}`] : [];
  }));
  const numbered = new Map(sections.map((e) => [`${e.chapter}.${e.section}`, e]));
  const made = new Map<Section<Span[]>, Section<string>>();
  const englishOf = (g: Section<Span[]>) => {
    const at = citeOf(g);
    const key = `${g.chapter}.${englishNumber(g, at, numbers)}`;
    return made.get(g) ?? (!(at in numbers) && claimed.has(key) ? undefined : numbered.get(key));
  };
  greek.forEach((g, s) => {
    const at = citeOf(g);
    if (!(at in splits)) return;
    const opening = splits[at]!;
    used.splits.add(at);
    let own = englishOf(g);
    const previous = own ? sections[sections.indexOf(own) - 1] : s > 0 ? englishOf(greek[s - 1]!) : undefined;
    if (!previous) throw new Error(`${at}: ENGLISH_SPLITS, but the section before has no English`);
    const before: Section<string> = previous;
    if (!own) {
      own = { chapter: g.chapter, section: englishNumber(g, at, numbers), paragraph: false, blocks: [], notes: [] };
      made.set(g, own);
      sections.splice(sections.indexOf(before) + 1, 0, own);
    }
    let cut = cutAt(before, opening);
    if (cut) {
      if (!cut.head.length) throw new Error(`${at}: "${opening}" opens the English of the section before`);
      own.blocks = runOn(cut.tail, own.blocks, own.paragraph);
      own.notes = [...cut.tailNotes, ...own.notes];
      before.blocks = cut.head;
      before.notes = cut.headNotes;
      return;
    }
    const after = sections[sections.indexOf(own) + 1];
    cut = cutAt(own, opening);
    if (cut?.head.length) {
      before.blocks = runOn(before.blocks, cut.head, own.paragraph);
      before.notes.push(...cut.headNotes);
      own.blocks = cut.tail;
      own.notes = cut.tailNotes;
      return;
    }
    cut = cutAt(after, opening);
    if (!cut) throw new Error(`${at}: "${opening}" is not in the English of the section before, its own or the one after`);
    before.blocks = runOn(runOn(before.blocks, own.blocks, own.paragraph), cut.head, after!.paragraph);
    before.notes.push(...own.notes, ...cut.headNotes);
    own.blocks = cut.tail;
    own.notes = cut.tailNotes;
    after!.blocks = [];
    after!.notes = [];
  });
  return sections;
}

/**
 * The rows of a translation that marks some of the Greek's sections (ProseCollection.joinUnmarked): a row opens at each
 * section it marks, and at a chapter's first section, and holds the Greek up to the next. A section is found by its
 * number, wherever the translator put it (Paton's order in Polybius 8). A chapter he leaves out is a row without
 * English, and a section of his that the Greek lacks a row without Greek (ENGLISH_ONLY), after the one that precedes it
 * in the English.
 */
function joinEnglish(english: readonly Section<string>[], greek: readonly Section<Span[]>[],
  citeOf: (section: { chapter: string; section: string }) => string, annotation: ProseAnnotation, used: Used): Paired[] {
  const { SECTION_NUMBERS: numbers, ENGLISH_ONLY: only = {} } = annotation;
  const sections = recut(joinedEnglish(english, citeOf, annotation.ENGLISH_JOINS, used), greek, citeOf, annotation, used)
    .filter((e) => e.blocks.length);
  const byNumber = new Map<string, Section<string>>();
  for (const e of sections) {
    const key = `${e.chapter}.${e.section}`;
    if (byNumber.has(key)) throw new Error(`${citeOf(e)}: the English has it twice`);
    byNumber.set(key, e);
  }

  const rows: Paired[] = [];
  const rowOf = new Map<Section<string>, Paired>();
  let chapter: string | undefined;
  let row: Paired | undefined;
  greek.forEach((g, s) => {
    const at = citeOf(g);
    const want = numbers[at] ?? g.section;
    if (at in numbers) used.sections.add(at);
    const e = byNumber.get(`${g.chapter}.${want}`);
    if (e) byNumber.delete(`${g.chapter}.${want}`);
    if (g.chapter !== chapter || !row) {
      chapter = g.chapter;
      rows.push(row = { greek: [s], english: e });
    } else if (e && row.english) rows.push(row = { greek: [s], english: e });
    else {
      row.greek.push(s);
      row.english ??= e;
    }
    if (e) rowOf.set(e, row);
  });
  // What is left of the English, the Greek lacks: each such section after the row of the English before it.
  let before: Paired | undefined;
  for (const e of sections) {
    const paired = rowOf.get(e);
    if (paired) {
      before = paired;
      continue;
    }
    const at = citeOf(e);
    if (!(at in only)) throw new Error(`${at}: the Greek lacks it`);
    used.englishOnly.add(at);
    const alone: Paired = { greek: [], english: e };
    rows.splice(before ? rows.indexOf(before) + 1 : 0, 0, alone);
    before = alone;
  }
  return rows;
}

/**
 * The English sections in the Greek's order: the same chapters and sections, numbered alike but for those listed in
 * SECTION_NUMBERS (and Herodotus's preface, which the English numbers "pr" and the Greek "0"). An English section the
 * Greek prints as part of the one before is joined to it (ENGLISH_JOINS), and the boundaries it marks elsewhere than
 * the Greek are moved (ENGLISH_SPLITS).
 */
function pairEnglish(english: readonly Section<string>[], greek: readonly Section<Span[]>[],
  citeOf: (section: { chapter: string; section: string }) => string, annotation: ProseAnnotation, used: Used): Paired[] {
  const { SECTION_NUMBERS: numbers } = annotation;
  const sections = recut(joinedEnglish(english, citeOf, annotation.ENGLISH_JOINS, used), greek, citeOf, annotation, used);
  const paired: Section<string>[] = [];
  let next = 0;
  for (const g of greek) {
    const at = citeOf(g);
    const e = sections[next++];
    const want = englishNumber(g, at, numbers);
    if (at in numbers) used.sections.add(at);
    if (!e) throw new Error(`${at}: the English ends after ${sections.length} sections`);
    if (e.chapter !== g.chapter || e.section !== want) throw new Error(`${at}: the English has ${e.chapter}.${e.section} here`);
    if (!e.blocks.length) throw new Error(`${at}: no English`);
    paired.push(e);
  }
  const extra = sections[next];
  if (extra) throw new Error(`${citeOf(greek.at(-1)!)}: the English goes on to ${extra.chapter}.${extra.section}`);
  return paired.map((e, s) => ({ greek: [s], english: e }));
}

/**
 * A translator's introduction as the work's (Work.intro): its paragraphs in HTML, each mark of a note a superscript
 * number, then its notes, numbered alike.
 */
function introOf(intro: Section<string>): string[] {
  let n = 0;
  const paragraphs = intro.blocks.flatMap((block) => (block.kind === "prose" ? [block.text] : block.lines))
    .map((text) => esc(text).replace(new RegExp(`\\s*${NOTE_MARK}\\s*`, "gu"), () => `<sup>${++n}</sup> `)
      .replace(/<\/sup> ([,.;:!?”’)])/gu, "</sup>$1").trim());
  if (n !== intro.notes.length) throw new Error(`introduction: ${n} marks for ${intro.notes.length} notes`);
  return [...paragraphs, ...intro.notes.map((note, k) => `<sup>${k + 1}</sup> ${note}`)];
}
