// Builds Anna Komnene's Alexiad for the Ancient Greek reader (corpora/grc/greek/build.ts). First1KGreek's transcription of
// Reifferscheid's text is the Greek (lib/first1k.ts), its OCR slips repaired (annotation.ts) and cut into words; each
// word takes the analysis that tools/tag.ts keeps in data/<slug>.conllu, checked word for word against the text. Each
// row is a chapter, beside Dawes's English of it (lib/dawes.ts).
import { join } from "node:path";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { sha256 } from "../../../../scripts/core/pins";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { formatCite } from "../../../../src/lib/cite";
import type { WorkInfo } from "../../../../src/sites/types";
import { analysis, cached, countLemma, type CollectionBuild } from "../common";
import { outlined } from "../lib/outline";
import { cut, textOf, type Part, type Span, type Word } from "../lib/text";
import { ANNOTATION } from "./annotation";
import { HEADINGS } from "./headings";
import { parseDawes } from "./lib/dawes";
import { parseFirst1K } from "./lib/first1k";
import { anna } from "./site";
import { BOOKS, CONLLU_SHA, englishFile, GREEK_FILE, type BookId } from "./sources";

const read = cached("anna");
const { TEXT_FIXES, TAG_PATCHES, LEMMA_FIXES, NO_ENTRY, ENGLISH_FIXES } = ANNOTATION;

export interface AnnaWork {
  info: WorkInfo;
  /** The work's book in the First1K file. */
  book: BookId;
}
export const WORKS: readonly AnnaWork[] = anna.works.map((info, i) => ({ info, book: BOOKS[i]!.book }));

/** A work's annotation, as tools/tag.ts writes it. */
export const conlluFile = (slug: string): string => join(import.meta.dir, "data", `${slug}.conllu`);

/** What a chapter may print besides its words: punctuation, quotation marks, the editor's cruxes, and the sign before
 * a numeral's thousands (͵ϛφπθʹ, 6589). */
const PUNCTUATION = /[ ,.;·:!?—–'’‘“”«»()…†͵-]/gu;

/** The repairs of annotation.ts the build used, which must be all of them. */
const used = { text: new Set<string>(), patches: new Set<string>(), fixes: new Set<string>(), english: new Set<string>() };

/** Paragraphs with each repair made: [from, to], `from` occurring once in them. */
function repair(paragraphs: readonly string[], fixes: readonly (readonly [string, string])[], at: string): string[] {
  let text = paragraphs.join("\n");
  for (const [from, to] of fixes) {
    const i = text.indexOf(from);
    if (i < 0 || text.indexOf(from, i + 1) >= 0) throw new Error(`${at}: "${from}" is not in the text once`);
    text = text.slice(0, i) + to + text.slice(i + from.length);
  }
  return text.split("\n");
}

export interface GreekChapter {
  /** The row id: the chapter's number in the prologue, book.chapter in a book. */
  id: string;
  /** Its citation, "Alex. 1.3". */
  at: string;
  /** Each paragraph, in parts. */
  paragraphs: Part[][];
  words: Word[];
}

/**
 * A work's Greek, chapter by chapter: First1K's text with the OCR's slips repaired (TEXT_FIXES), the words the editor
 * deletes ([…]) marked, cut into words. Throws, listing them all, on what the OCR left that Reifferscheid does not print:
 * a character no Greek text has, a word with Latin letters, a capital inside or no vowel, an initial vowel without
 * its breathing.
 */
export async function readGreek({ info, book }: AnnaWork): Promise<GreekChapter[]> {
  const problems: string[] = [];
  const chapters = parseFirst1K(await read(GREEK_FILE), book).map(({ n, paragraphs }): GreekChapter => {
    const id = book === "praef" ? n : `${book}.${n}`;
    const at = formatCite(info, id);
    const words: Word[] = [];
    let fixed: string[] = [];
    try {
      fixed = repair(paragraphs, TEXT_FIXES[at] ?? [], at);
      if (at in TEXT_FIXES) used.text.add(at);
    } catch (error) {
      problems.push((error as Error).message);
    }
    const parts = fixed.map((paragraph): Part[] => {
      const spans: Span[] = [];
      let deleted = false;
      for (const piece of paragraph.split(/([[\]])/u)) {
        if (piece === "[" || piece === "]") {
          if (deleted === (piece === "[")) problems.push(`${at}: unmatched ${piece}`);
          deleted = piece === "[";
        } else if (piece) {
          spans.push({ text: piece, kind: deleted ? "deleted" : "text" });
        }
      }
      if (deleted) problems.push(`${at}: unclosed [`);
      try {
        return cut(textOf(spans), at, words, PUNCTUATION);
      } catch (error) {
        problems.push((error as Error).message);
        return [];
      }
    });
    for (const { surface } of words) {
      const why = misread(surface);
      if (why) problems.push(`${at}: ${surface} (${why})`);
    }
    return { id, at, paragraphs: parts, words };
  });
  if (problems.length) throw new Error(`${info.abbr}: the text needs repair (annotation.ts TEXT_FIXES):\n${problems.join("\n")}`);
  return chapters;
}

/** Why a printed word cannot be as Reifferscheid prints it, if it cannot. */
function misread(word: string): string | undefined {
  if (/^\p{Script=Greek}+ʹ$/u.test(word)) return undefined; // a numeral, ϛφπθʹ
  if (/^[αεηιουω]$/u.test(word)) return undefined; // a letter named, τοῦ υ φωνήεντος
  if (!/^[\p{Script=Greek}\p{M}ʼ]+$/u.test(word)) return "not Greek letters";
  if (/^\p{M}/u.test(word)) return "a mark before the first letter";
  const decomposed = word.normalize("NFD");
  const letters = decomposed.replace(/[\p{M}ʼ]/gu, "");
  if (/.\p{Lu}/u.test(letters)) return "a capital inside";
  if (!/[αεηιουω]/iu.test(letters) && !word.endsWith("ʼ")) return "no vowel";
  const opening = decomposed.match(/^[αεηιουωΑΕΗΙΟΥΩ\p{M}]+/u)?.[0];
  if (opening && !/[\u0313\u0314]/u.test(opening)) return "no breathing";
  // A breathing stands on the opening vowels, on an opening rho, or (a crasis's coronis) on the vowels after the first
  // consonant or after προ (προὐβάλλετο).
  const breathed = decomposed.match(/^(?:[αεηιουωΑΕΗΙΟΥΩ\p{M}]+|[ρΡ]\p{M}*|[κτθχΚΤΘΧ][αεηιουω\p{M}]+)/u)?.[0] ?? "";
  if (/[\u0313\u0314]/u.test(decomposed.slice(breathed.length).replace(/(?<=προ)υ\u0313/u, "υ"))) return "a breathing inside";
  if (/ς\p{L}|σ$/u.test(letters)) return "the wrong sigma";
  if (/[εοΕΟ]\p{M}*\u0342/u.test(decomposed)) return "a circumflex on ε or ο";
  return undefined;
}

/** A work's English, chapter by chapter, as paragraphs: Dawes divides it as the Greek is divided. */
async function readEnglish({ info, book }: AnnaWork, greek: readonly GreekChapter[]): Promise<string[][]> {
  const english = parseDawes(await read(englishFile(book)), `${info.abbr} (English)`);
  if (english.length !== greek.length) throw new Error(`${info.abbr}: ${english.length} chapters of English for ${greek.length} of Greek`);
  return greek.map(({ id, at }, c) => {
    const { n, paragraphs } = english[c]!;
    // The Preface's first chapter has no numeral.
    if (n !== id.split(".").at(-1) && !(n === "" && c === 0)) throw new Error(`${at}: the English has chapter ${n} here`);
    if (!paragraphs.length) throw new Error(`${at}: no English`);
    if (!(at in ENGLISH_FIXES)) return paragraphs;
    used.english.add(at);
    return repair(paragraphs, ENGLISH_FIXES[at]!, `${at} (English)`);
  });
}

interface Token {
  /** The sentence and token, for messages. */
  at: string;
  form: string;
  lemma: string;
  /** The nine-position AGDT tag. */
  postag: string;
}

/** A work's annotation (data/<slug>.conllu), checked against its pin, by chapter row id. */
async function readConllu(slug: string): Promise<Map<string, Token[]>> {
  const file = Bun.file(conlluFile(slug));
  if (!await file.exists()) throw new Error(`data/${slug}.conllu is missing: run bun corpora/grc/greek/anna/tools/tag.ts`);
  const text = await file.text();
  const sha = sha256(text);
  if (sha !== CONLLU_SHA[slug]) throw new Error(`data/${slug}.conllu: SHA-256 ${sha}, expected ${CONLLU_SHA[slug] ?? "none"} (sources.ts CONLLU_SHA)`);
  const chapters = new Map<string, Token[]>();
  let sentence = "";
  for (const line of text.split("\n")) {
    const id = line.match(/^# sent_id = (.+)$/u)?.[1];
    if (id) {
      sentence = id;
      const chapter = id.slice(0, id.lastIndexOf("-"));
      if (!chapters.has(chapter)) chapters.set(chapter, []);
    } else if (line && !line.startsWith("#")) {
      const [n, form, lemma, , postag] = line.split("\t");
      chapters.get(sentence.slice(0, sentence.lastIndexOf("-")))!.push({ at: `${slug} ${sentence}:${n}`, form: form!, lemma: lemma!, postag: postag! });
    }
  }
  return chapters;
}

/** The annotation's lemmas, with the repairs of annotation.ts; the Wiktionary extract's lemmas. */
export async function lemmas(): Promise<Set<string>> {
  const out = new Set<string>([...Object.values(LEMMA_FIXES), ...Object.values(TAG_PATCHES).flatMap((patch) => (patch.lemma ? [patch.lemma] : []))]);
  for (const { info } of WORKS) {
    for (const tokens of (await readConllu(info.slug)).values()) for (const { lemma } of tokens) out.add(LEMMA_FIXES[lemma] ?? lemma);
  }
  return out;
}

export async function build(): Promise<CollectionBuild> {
  const lemmaTokens = new Map<string, number>();
  const works: Work[] = [];
  const counts = { tokens: 0, patched: 0, deleted: 0 };
  for (const work of WORKS) {
    const { slug } = work.info;
    const greek = await readGreek(work);
    const english = await readEnglish(work, greek);
    const annotation = await readConllu(slug);
    const table = new AnalysisTable();
    const rows = greek.map(({ id, at, paragraphs, words }, c): Row => {
      const tokens = annotation.get(id) ?? [];
      if (tokens.length !== words.length || tokens.some((token, w) => token.form !== words[w]!.surface)) {
        throw new Error(`${at}: data/${slug}.conllu does not annotate the text as it now is; run bun corpora/grc/greek/anna/tools/tag.ts`);
      }
      const ids = words.map((word, w) => {
        const key = `${at} ${word.surface}`;
        const patch = TAG_PATCHES[key];
        if (patch) {
          used.patches.add(key);
          counts.patched++;
        }
        const token = { ...tokens[w]!, ...patch };
        if (!token.lemma || "-xu".includes(token.postag[0]!)) throw new Error(`${key}: ${token.at} has no lemma or part of speech, and no patch`);
        const lemma = LEMMA_FIXES[token.lemma] ?? token.lemma;
        if (token.lemma in LEMMA_FIXES) used.fixes.add(token.lemma);
        if (word.deleted) counts.deleted++;
        counts.tokens++;
        countLemma(lemmaTokens, lemma);
        return table.add(analysis({ ...token, lemma, relation: "" }));
      });
      const piece = (part: Part): Piece => {
        if (typeof part === "string") return part;
        const { surface, supplied } = words[part]!;
        return supplied ? [surface, [ids[part]!], 1] : [surface, [ids[part]!]];
      };
      const grc = paragraphs.map((parts, b): SourceUnit => ({ key: `g-${id}-${b}`, kind: "prose", lines: [parts.map(piece)] }));
      const en = english[c]!.map((text, b): TextUnit => ({ key: `da-${id}-${b}`, kind: "prose", lines: [text] }));
      return { id, sides: { grc, en } };
    });
    works.push({ slug, rows, analyses: table.list, notes: {} });
  }

  const unused = (what: string, keys: readonly string[], seen: ReadonlySet<string>) => {
    const missing = keys.filter((key) => !seen.has(key));
    if (missing.length) throw new Error(`anna: ${what} not used: ${missing.join(", ")}`);
  };
  unused("TEXT_FIXES", Object.keys(TEXT_FIXES), used.text);
  unused("TAG_PATCHES", Object.keys(TAG_PATCHES), used.patches);
  unused("LEMMA_FIXES", Object.keys(LEMMA_FIXES), used.fixes);
  unused("ENGLISH_FIXES", Object.keys(ENGLISH_FIXES), used.english);
  return {
    works: outlined(works, HEADINGS, (_work, cite) => cite.slice(cite.lastIndexOf(".") + 1)), lemmaTokens, noEntry: NO_ENTRY,
    summary: [`  ${works.length} works, ${works.reduce((n, w) => n + w.rows.length, 0)} chapters; tokens: ${counts.tokens}, ` +
      `${counts.patched} patched, ${counts.deleted} deleted by the editor`],
  };
}
