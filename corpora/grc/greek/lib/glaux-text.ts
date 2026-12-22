// Builds Greek works from GLAUx beside a facing translation. GLAUx's tokens are both the text and its
// annotation, so the two cannot disagree: the printed words are rebuilt from the tokens (οὐ + -δὲ is οὐδὲ; a crasis,
// τα- + τἀληθῆ, is its whole word, analysed as both), punctuation stands between them as printed, and the words the
// editor supplied keep his mark. Each row runs from the citation unit named by the English to the next row's unit
// (Stephanus section, line, etc.). The English is either a Markdown draft or read from the collection's edition.
import { readGlaux, type GlauxWord } from "../../../../packs/grc/build/glaux";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { parseTranslation, type Translation } from "../../../../scripts/core/translation";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { formatCite } from "../../../../src/lib/cite";
import type { WorkInfo } from "../../../../src/sites/types";
import { analysis, cached, countLemma, type CollectionBuild } from "../common";
import { garbled, untagged } from "../prose";
import { crasis, segments } from "./glaux";
import { lineRange, withHeadings, type Headings } from "./outline";

export interface GlauxTextWork {
  info: WorkInfo;
  /** GLAUx's file of the work, under the collection's cache. */
  glaux: string;
  /** A Markdown file by path, or a translation read against the selected Greek tokens. */
  english: string | ((tokens: readonly GlauxWord[]) => Promise<Translation>);
  /** GLAUx's tokens of this work, when its file holds more than the work. */
  select?: (token: GlauxWord) => boolean;
  /** Verse: each of GLAUx's lines is a printed line, numbered by it. */
  verse?: true;
  /** GLAUx's markers are the edition's lacunae, printed as "…" (packs/grc/build/glaux.ts readGlaux). */
  lacunae?: true;
  /** Square brackets in GLAUx's original forms mark letters the editor restored, printed as supplied (readGlaux). */
  restored?: true;
  /**
   * The work's contents where its rows are not its divisions (a play's prologue, parodos, …), each on the line a part
   * begins at; a row must open there.
   */
  parts?: Headings;
}

export interface GlauxTextCollection {
  /** The collection's id, its cache directory. */
  id: string;
  /** Prefix of the English's unit and note keys. */
  noteKey: string;
  works: readonly GlauxTextWork[];
  /** Restore the edition's readings before book selection and both passes over its annotation. */
  repairText?: (file: string, tokens: GlauxWord[]) => void;
  /** Lemmas no dictionary knows, by GLAUx's lemma: the lemma the dictionaries know. Every entry must be used. */
  LEMMA_FIXES: Readonly<Record<string, string>>;
  /** Lemmas that no dictionary lists, with the reason. */
  NO_ENTRY: Readonly<Record<string, string>>;
  /**
   * Tokens of the transcription that are no word of the edition (Perseus's σχήματος, ματος for the σχήματος of
   * [Longin.] Subl. 16.2), by GLAUx's "sentence.word" id: the token's form. They are left out. Every entry must be used.
   */
  SLIPS?: Readonly<Record<string, string>>;
  /**
   * GLAUx's tags that give a word the wrong part of speech (ἄθεος as a pronoun, Pers. 808), by GLAUx's "sentence.word"
   * id: [GLAUx's tag, the right one]. Every entry must be used.
   */
  TAG_FIXES?: Readonly<Record<string, readonly [string, string]>>;
  /** GLAUx's speaker labels that misspell the edition's (παις β for Παῖς β), by label: the edition's. Every entry must be used. */
  SPEAKERS?: Readonly<Record<string, string>>;
}

/** What the text prints: a word, made of one token or more, or punctuation. */
type Item =
  | { kind: "word"; surface: string; tokens: GlauxWord[]; line: string; speaker?: string; supplied: boolean }
  | { kind: "mark"; text: string; line: string; speaker?: string };

/** Marks printed close against the word before them, and those against the word after. */
const CLOSING = /^[,.·;:!?)\]”’»…]$/u;
const OPENING = /^[([“‘«]$/u;

/**
 * The text's words and punctuation, in order. GLAUx writes the elision mark as ’ and a quotation mark as ", which
 * opens and closes by turns; the reader prints ʼ (as Perseus does) and “ ”.
 */
export function itemsOf(tokens: readonly GlauxWord[]): Item[] {
  const items: Item[] = [];
  let quoted = false;
  for (let t = 0; t < tokens.length; t++) {
    const token = tokens[t]!;
    let form = token.form.replace(/[’']/gu, "ʼ");
    // In reported dialogue (especially Parmenides) the question mark can cling to the first word of the reply.
    if (form.startsWith(";") && form.length > 1) {
      items.push({ kind: "mark", text: ";", line: token.line, speaker: items.at(-1)?.speaker });
      form = form.slice(1);
    }
    if (!/\p{L}/u.test(form)) {
      const text = form === "\"" ? ((quoted = !quoted) ? "“" : "”") : form;
      items.push({ kind: "mark", text, line: token.line, ...(token.speaker ? { speaker: token.speaker } : {}) });
      continue;
    }
    const last = items.at(-1);
    if (form.startsWith("-") && last?.kind === "word") { // οὐ + -δὲ
      last.surface += form.slice(1);
      last.tokens.push(token);
      last.supplied ||= Boolean(token.supplied);
      continue;
    }
    const whole = tokens[t + 1];
    if (crasis(token) && whole && /\p{L}/u.test(whole.form)) { // τα- + τἀληθῆ
      items.push({
        kind: "word", surface: whole.form.replace(/[’']/gu, "ʼ"), tokens: [token, whole], line: token.line,
        ...(token.speaker ? { speaker: token.speaker } : {}), supplied: Boolean(token.supplied || whole.supplied),
      });
      t++;
      continue;
    }
    items.push({ kind: "word", surface: form, tokens: [token], line: token.line, ...(token.speaker ? { speaker: token.speaker } : {}), supplied: Boolean(token.supplied) });
  }
  return items;
}

/** The space, if any, printed between two items. */
function gap(before: Item, after: Item): string {
  if (after.kind === "mark" && (CLOSING.test(after.text) || after.text === "—")) return "";
  if (before.kind === "mark" && (OPENING.test(before.text) || before.text === "—")) return "";
  return " ";
}

/** Consecutive books can share one large XML file (Plato's Laws). Parse it just once. */
async function* texts(collection: GlauxTextCollection) {
  const read = cached(collection.id);
  let previous: GlauxTextWork | undefined;
  let tokens: GlauxWord[] = [];
  for (const work of collection.works) {
    if (previous?.glaux !== work.glaux || previous.lacunae !== work.lacunae || previous.restored !== work.restored) {
      tokens = readGlaux(await read(work.glaux), work);
      collection.repairText?.(work.glaux, tokens);
    }
    previous = work;
    yield { work, tokens };
  }
}

/** GLAUx's lemmas, with the repairs of LEMMA_FIXES; the Wiktionary extract's lemmas. */
export async function glauxTextLemmas(collection: GlauxTextCollection): Promise<Set<string>> {
  const out = new Set(Object.values(collection.LEMMA_FIXES));
  for await (const { work, tokens } of texts(collection)) {
    for (const token of tokens) {
      if (token.lemma && (!work.select || work.select(token))) out.add(collection.LEMMA_FIXES[token.lemma] ?? token.lemma);
    }
  }
  return out;
}

export async function buildGlauxText(collection: GlauxTextCollection): Promise<CollectionBuild> {
  const { LEMMA_FIXES, NO_ENTRY, SLIPS = {}, SPEAKERS = {}, TAG_FIXES = {}, noteKey } = collection;
  const usedFixes = new Set<string>();
  const usedSlips = new Set<string>();
  const usedTags = new Set<string>();
  const usedSpeakers = new Set<string>();
  const lemmaTokens = new Map<string, number>();
  const counts = { tokens: 0, words: 0, divided: 0, unanalysed: 0, garbled: 0, notes: 0 };
  const works: Work[] = [];
  for await (const { work, tokens: all } of texts(collection)) {
    const { info } = work;
    const tokens = all.filter((token) => {
      if (work.select && !work.select(token)) return false;
      if (SLIPS[token.at] === undefined) return true;
      if (SLIPS[token.at] !== token.form) throw new Error(`${info.abbr}: GLAUx ${token.at} is ${token.form}, not the slip ${SLIPS[token.at]}`);
      usedSlips.add(token.at);
      return false;
    }).map((token) => {
      const fix = TAG_FIXES[token.at];
      if (!fix) return token;
      if (token.postag !== fix[0]) throw new Error(`${info.abbr}: GLAUx tags ${token.at} ${token.postag}, not ${fix[0]}`);
      usedTags.add(token.at);
      return { ...token, postag: fix[1] };
    });
    const english = typeof work.english === "string"
      ? parseTranslation(await Bun.file(work.english).text(), `${info.abbr} (English)`)
      : await work.english(tokens);
    const items = itemsOf(tokens);

    // Each row takes the items from the unit its heading names to the next heading's.
    const runs: Item[][] = english.rows.map(() => []);
    let r = -1;
    for (const item of items) {
      if (english.rows[r + 1]?.id === item.line) r++;
      if (r < 0) throw new Error(`${info.abbr}: the text opens at ${item.line}, before the English's first row (${english.rows[0]?.id})`);
      runs[r]!.push(item);
    }
    if (r !== english.rows.length - 1) throw new Error(`${formatCite(info, english.rows[r + 1]!.id)}: GLAUx has no such unit, or not here`);

    const table = new AnalysisTable();
    const notes: Record<string, string> = {};
    const piece = (item: Item): Piece => {
      if (item.kind === "mark") return item.text;
      counts.words++;
      // A crasis (κα- + κοὐ, and -δὲ after it in κοὐδὲ) gives both its words the crasis as written; a part after it, its own letters.
      const parts = item.tokens.length === 1 ? [undefined]
        : item.tokens.some(crasis) ? item.tokens.map((token, k) => (k < 2 ? item.tokens[1]! : token).form.replace(/^-/u, "").replace(/[’']/gu, "ʼ"))
        : segments(item.surface, item.tokens);
      if (item.tokens.length > 1) counts.divided++;
      const ids: number[] = [];
      item.tokens.forEach((token, k) => {
        if (untagged(token)) return;
        const lemma0 = garbled(token) ? (counts.garbled++, token.form) : token.lemma;
        const lemma = LEMMA_FIXES[lemma0] ?? lemma0;
        if (lemma0 in LEMMA_FIXES) usedFixes.add(lemma0);
        counts.tokens++;
        countLemma(lemmaTokens, lemma);
        ids.push(table.add(analysis({ ...token, lemma }, parts[k])));
      });
      if (!ids.length) {
        counts.unanalysed++;
        return item.surface;
      }
      return item.supplied ? [item.surface, ids, 1] : [item.surface, ids];
    };
    const line = (run: readonly Item[]): Piece[] => {
      const out: Piece[] = [];
      run.forEach((item, i) => {
        if (i > 0) {
          const space = gap(run[i - 1]!, item);
          if (space) out.push(space);
        }
        out.push(piece(item));
      });
      // Adjacent plain pieces join, as a printed text's would.
      return out.reduce<Piece[]>((joined, p) => {
        if (typeof p === "string" && typeof joined.at(-1) === "string") joined[joined.length - 1] += p;
        else joined.push(p);
        return joined;
      }, []);
    };
    // The speaker of the turn before, across rows: a unit opening another's turn names its speaker.
    let speaking: string | undefined;
    const rows = english.rows.map(({ id, paragraphs, notes: rowNotes }, i): Row => {
      // The row's lines (verse) or passage (prose), divided where the speaker changes, even within a line.
      const parts: { n: string; speaker?: string; items: Item[] }[] = [];
      for (const item of runs[i]!) {
        const speaker = item.speaker !== undefined && item.speaker in SPEAKERS ? (usedSpeakers.add(item.speaker), SPEAKERS[item.speaker]!) : item.speaker;
        const last = parts.at(-1);
        if (last && last.speaker === speaker && (!work.verse || last.n === item.line)) last.items.push(item);
        else parts.push({ n: item.line, ...(speaker ? { speaker } : {}), items: [item] });
      }
      const grc: SourceUnit[] = [];
      for (const { n, speaker, items } of parts) {
        const turn = speaker !== undefined && speaker !== speaking;
        if (speaker !== undefined) speaking = speaker;
        const unit = grc.at(-1);
        // GLAUx numbers a collection's lines "poem.line"; the margin counts the line.
        const number = Number(n.slice(n.indexOf(".") + 1));
        // A verse unit is a run of consecutively numbered lines of one turn, so that the margin numbers them.
        if (work.verse && unit && !turn && unit.firstLine !== undefined && number === unit.firstLine + unit.lines.length) {
          unit.lines.push(line(items));
          continue;
        }
        grc.push({
          key: `g-${id}-${grc.length}`, kind: work.verse ? "stanza" : "prose", lines: [line(items)],
          ...(work.verse && Number.isInteger(number) ? { firstLine: number } : {}),
          ...(turn ? { speaker: speaker! } : {}),
        });
      }
      const keys = rowNotes.map((note, k) => {
        const key = `${noteKey}-${id}-n${k + 1}`;
        notes[key] = note;
        return key;
      });
      counts.notes += keys.length;
      const en = paragraphs.map(({ text, speaker }, b): TextUnit => ({
        key: `${noteKey}-${id}-${b}`, kind: "prose", lines: [text], ...(speaker ? { speaker } : {}),
        ...(b === paragraphs.length - 1 && keys.length ? { notes: keys } : {}),
      }));
      return { id, sides: { grc, en } };
    });
    const built: Work = { slug: info.slug, rows, analyses: table.list, notes, ...(english.intro.length ? { intro: english.intro } : {}) };
    // A part of a play is numbered by its lines, a turn of prose by the section it opens at.
    works.push(work.parts ? withHeadings(built, work.parts, work.verse ? lineRange : (_work, cite) => cite) : built);
  }
  const unused = Object.keys(LEMMA_FIXES).filter((lemma) => !usedFixes.has(lemma));
  if (unused.length) throw new Error(`${collection.id}: LEMMA_FIXES not used: ${unused.join(", ")}`);
  const unusedSlips = Object.keys(SLIPS).filter((at) => !usedSlips.has(at));
  if (unusedSlips.length) throw new Error(`${collection.id}: SLIPS not used: ${unusedSlips.join(", ")}`);
  const unusedTags = Object.keys(TAG_FIXES).filter((at) => !usedTags.has(at));
  if (unusedTags.length) throw new Error(`${collection.id}: TAG_FIXES not used: ${unusedTags.join(", ")}`);
  const unusedSpeakers = Object.keys(SPEAKERS).filter((speaker) => !usedSpeakers.has(speaker));
  if (unusedSpeakers.length) throw new Error(`${collection.id}: SPEAKERS not used: ${unusedSpeakers.join(", ")}`);
  return {
    works, lemmaTokens, noEntry: NO_ENTRY,
    summary: [`  ${works.length} works, ${works.reduce((n, w) => n + w.rows.length, 0)} rows; tokens: ${counts.tokens} in ` +
      `${counts.words} printed words (${counts.divided} divided by GLAUx), ${counts.unanalysed} words without analysis, ` +
      `${counts.garbled} names lemmatized by their printed form; translator's notes: ${counts.notes}`],
  };
}
