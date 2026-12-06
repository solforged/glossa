// Builds the Consolation of Philosophy, one work per book. The text is the transcription's (edition.ts); each word
// takes the hand-checked annotation of data/conllu/, whose sentences rebuild the text character for character. A
// meter is one row, its lines numbered; a prose's rows group its Latin sentences and I. T.'s English sentences as
// data/rows/ gives them, so a row may begin inside a paragraph (Row.continues) or, where one English sentence
// renders the end of a paragraph and the start of the next (a Greek quotation set apart), hold two.
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import type { LaslaWord } from "../../../../packs/lat/build/lasla";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { cached, type CollectionBuild } from "../common";
import { editConsolation, type EditedSection } from "./edition";
import { readConllu, type Sentence, type Token } from "../lib/conllu";
import { boethius } from "./site";
import { ANNOTATION_SHA, GUTENBERG } from "./sources";

const DATA = join(import.meta.dir, "data");

/** Each section's paragraphs of annotated sentences, by section ("1.m1"), checked against the pin. */
async function annotation(): Promise<Map<string, Sentence[][]>> {
  const dir = join(DATA, "conllu");
  const files = (await readdir(dir)).filter((name) => name.endsWith(".conllu")).sort();
  const texts = await Promise.all(files.map((name) => Bun.file(join(dir, name)).text()));
  const hasher = new Bun.CryptoHasher("sha256");
  for (const text of texts) hasher.update(text);
  if (hasher.digest("hex") !== ANNOTATION_SHA) throw new Error("data/conllu/ does not match ANNOTATION_SHA in sources.ts");
  return new Map(files.map((name, i) => [name.slice(0, -".conllu".length), readConllu(texts[i]!)]));
}

export async function words(): Promise<LaslaWord[]> {
  const out: LaslaWord[] = [];
  for (const paragraphs of (await annotation()).values()) {
    for (const paragraph of paragraphs) for (const sentence of paragraph) for (const token of sentence.tokens) out.push(...token.words);
  }
  return out;
}

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  const sections = editConsolation(await cached("boethius")(GUTENBERG));
  const annotated = await annotation();
  if (sections.length !== annotated.size || sections.some((s) => !annotated.has(s.id))) throw new Error("The text and data/conllu/ have other sections");
  const works: Work[] = [];
  let tokenCount = 0;
  let wordCount = 0;
  let noteCount = 0;
  for (const info of boethius.works) {
    const book = Number(info.slug.slice(info.slug.lastIndexOf("-") + 1));
    const table = new AnalysisTable();
    const notes: Record<string, string> = {};
    const piece = (token: Token): Piece => {
      if (!token.words.length) return token.form;
      tokenCount++;
      wordCount += token.words.length;
      return [token.form, annotator.wordIds({ surface: token.form, token: { form: token.form, words: token.words }, match: "same" }, table)];
    };
    const rows: Row[] = [];
    for (const section of sections.filter((s) => s.book === book)) {
      const paragraphs = annotated.get(section.id)!;
      Object.assign(notes, section.notes);
      noteCount += Object.keys(section.notes).length;
      rows.push(...(section.kind === "m" ? meter(section, paragraphs, piece) : await prose(section, paragraphs, piece)));
    }
    works.push({ slug: info.slug, rows, analyses: table.list, notes });
  }
  return {
    works,
    summary: [`sections: ${sections.length}; rows: ${works.reduce((n, w) => n + w.rows.length, 0)}; notes: ${noteCount}; ` +
      `tokens: ${tokenCount} (${wordCount} words)`],
  };
}

/** Pieces of a sentence: its tokens, with a space after each that has one. */
function sentencePieces(sentence: Sentence, piece: (token: Token) => Piece): Piece[] {
  return sentence.tokens.flatMap((token, i) =>
    (token.spaceAfter && i < sentence.tokens.length - 1 ? [piece(token), " "] : [piece(token)]));
}

/** A meter: one row, its stanzas with their lines numbered from 1; the tokens are laid on the printed lines. */
function meter(section: EditedSection, paragraphs: Sentence[][], piece: (token: Token) => Piece): Row[] {
  if (paragraphs.length !== 1) throw new Error(`${section.id}: a meter's CoNLL-U has ${paragraphs.length} paragraphs`);
  const tokens = paragraphs[0]!.flatMap((sentence) => sentence.tokens);
  let next = 0;
  let firstLine = 1;
  const la = section.latin.map((stanza, s): SourceUnit => {
    const unit: SourceUnit = {
      key: `la-${s + 1}`,
      kind: "stanza",
      firstLine,
      lines: stanza.map((line) => {
        const pieces: Piece[] = [];
        let at = 0;
        while (at < line.length) {
          if (line[at] === " ") {
            pieces.push(" ");
            at++;
            continue;
          }
          const token = tokens[next++];
          if (!token || !line.startsWith(token.form, at)) throw new Error(`${section.id}: "${line}" at ${at} is not the token ${token?.form}`);
          pieces.push(piece(token));
          at += token.form.length;
        }
        return pieces;
      }),
    };
    firstLine += stanza.length;
    return unit;
  });
  if (next !== tokens.length) throw new Error(`${section.id}: ${tokens.length - next} tokens after the last line`);
  const en = section.english.map((stanza, s): TextUnit => {
    const notes = stanza.flatMap((line) => line.notes);
    return { key: `en-${s + 1}`, kind: "stanza", stichic: true, lines: stanza.map((line) => line.text), ...(notes.length ? { notes } : {}) };
  });
  return [{ id: `${section.id}.1`, sides: { la, en } }];
}

/** A prose: its rows as data/rows/ groups the sentences, each Latin and English paragraph a unit of its own. */
async function prose(section: EditedSection, paragraphs: Sentence[][], piece: (token: Token) => Piece): Promise<Row[]> {
  if (paragraphs.length !== section.latin.length) throw new Error(`${section.id}: ${paragraphs.length} paragraphs in the CoNLL-U, ${section.latin.length} in the text`);
  paragraphs.forEach((paragraph, p) => {
    if (paragraph.map((sentence) => sentence.text).join(" ") !== section.latin[p]![0]) throw new Error(`${section.id}: paragraph ${p + 1} differs from the text`);
  });
  const latin = paragraphs.flatMap((paragraph, p) => paragraph.map((sentence, i) => ({ sentence, p, first: i === 0 })));
  const english = section.english.flatMap((paragraph, p) => paragraph.map((line) => ({ line, p })));
  const plan: [number, number][] = await Bun.file(join(DATA, "rows", `${section.id}.json`)).json();
  let l = 0;
  let e = 0;
  const rows = plan.map(([laCount, enCount], r): Row => {
    if (laCount < 1 || enCount < 1) throw new Error(`${section.id} row ${r + 1}: a row needs a sentence of each language`);
    const la = latin.slice(l, l += laCount);
    const en = english.slice(e, e += enCount);
    const laUnits = [...new Set(la.map((s) => s.p))].map((p): SourceUnit => ({
      key: `la-${p + 1}`,
      kind: "prose",
      lines: la.filter((s) => s.p === p).map((s) => sentencePieces(s.sentence, piece)),
    }));
    const enUnits = [...new Set(en.map((s) => s.p))].map((p): TextUnit => {
      const lines = en.filter((s) => s.p === p).map((s) => s.line);
      const notes = lines.flatMap((line) => line.notes);
      return { key: `en-${p + 1}`, kind: "prose", lines: lines.map((line) => line.text), ...(notes.length ? { notes } : {}) };
    });
    return { id: `${section.id}.${r + 1}`, sides: { la: laUnits, en: enUnits }, ...(la[0]!.first ? {} : { continues: true as const }) };
  });
  if (l !== latin.length || e !== english.length) {
    throw new Error(`${section.id}: data/rows/ covers ${l} of ${latin.length} Latin and ${e} of ${english.length} English sentences`);
  }
  return rows;
}
