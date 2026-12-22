import { readGlaux, type GlauxWord } from "../../../../packs/grc/build/glaux";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Piece, Row, SourceUnit, Work } from "../../../../scripts/core/types";
import { analysis, cached, countLemma, type CollectionBuild } from "../common";
import { align, segments } from "../lib/glaux";
import { lineRange, outlined } from "../lib/outline";
import { cut, textOf, type Word } from "../lib/text";
import { LEMMA_FIXES, NO_ENTRY, TOKEN_FIXES } from "./annotation";
import { HEADINGS } from "./headings";
import { parseEnglish, parseGreek } from "./perseus";
import { POEMS } from "./sources";

const read = cached("hesiod");
const PUNCTUATION = /[ ,.;·:!?—†]/gu;

/**
 * Evelyn-White's English of Theogony 929a–t stands at the lines his prose numbers (929a, e, j, o and t). The Greek has a
 * row for each line, so each line between takes its clause, which begins with these words.
 */
const THEOGONY_LINES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "929a": { "929b": "And because of this strife", "929c": "without union with Zeus", "929d": "who excelled all" },
  "929e": { "929f": "apart from Hera", "929g": "deceiving Metis", "929h": "But he seized her", "929i": "for fear that" },
  "929j": {
    "929k": "swallow her down", "929l": "and the father of men", "929m": "by way of his head", "929n": "And she remained",
  },
  "929o": { "929p": "who was wiser", "929q": "There the goddess", "929r": "all the deathless", "929s": "she who made" },
};

export async function lemmas(): Promise<Set<string>> {
  return new Set((await build()).lemmaTokens.keys());
}

export async function build(): Promise<CollectionBuild> {
  const works: Work[] = [];
  const summary: string[] = [];
  const lemmaTokens = new Map<string, number>();
  const unused = new Set(Object.keys(TOKEN_FIXES));
  for (const { slug, tlg, verses } of POEMS) {
    const greek = parseGreek(await read(`${tlg}-grc.xml`), tlg === "002");
    const cardStarts = new Set(greek.cards);
    const breaks = new Set(greek.rows.map((row) => row.id).filter((id) => !cardStarts.has(id)));
    const english = parseEnglish(await read(`${tlg}-eng.xml`), greek.cards, breaks);
    // Perseus puts the English card boundary for Theog. 304 two verses late, after the description of Echidna.
    if (tlg === "001") {
      const earlier = english.get("270")!.paragraphs;
      const later = english.get("304")!.paragraphs;
      const moved = "and she keeps guard in Arima beneath the earth, grim Echidna, a nymph who dies not nor grows old all her days.";
      const paragraph = earlier.at(-1)!;
      if (!paragraph.endsWith(moved)) throw new Error("Theogony 304: English card boundary changed");
      earlier[earlier.length - 1] = paragraph.slice(0, -moved.length).trimEnd();
      later.unshift(moved);
      for (const [block, lines] of Object.entries(THEOGONY_LINES)) {
        const whole = english.get(block)!;
        const [text, ...rest] = whole.paragraphs;
        let end = text!.length;
        for (const [row, opening] of Object.entries(lines).reverse()) {
          const start = text!.lastIndexOf(opening, end - 1);
          if (start <= 0 || rest.length) throw new Error(`Theogony ${row}: English of ${block} changed`);
          english.set(row, { paragraphs: [text!.slice(start, end).trim()], notes: [] });
          end = start;
        }
        whole.paragraphs = [text!.slice(0, end).trim()];
      }
      // The note of 929o's block, on what the goddess received, belongs to the line that says so.
      english.get("929q")!.notes.push(...english.get("929o")!.notes.splice(0));
    }

    const tokens = new Map<string, GlauxWord[]>();
    for (const token of readGlaux(await read(`${tlg}-glaux.xml`))) {
      if (!/\p{L}/u.test(token.form)) continue;
      const key = `${tlg}:${token.line} ${token.form}`;
      const patch = TOKEN_FIXES[key];
      if (patch && !unused.delete(key)) throw new Error(`Hesiod: repeated token repair ${key}`);
      const tagged = patch ? { ...token, ...patch } : token;
      tagged.lemma = LEMMA_FIXES[tagged.lemma] ?? tagged.lemma;
      if (!tagged.lemma || tagged.postag === "---------") throw new Error(`${slug} ${token.line}: missing analysis of ${tagged.form}`);
      const line = tokens.get(token.line);
      if (line) line.push(tagged);
      else tokens.set(token.line, [tagged]);
    }

    const table = new AnalysisTable();
    const notes: Record<string, string> = {};
    let verseCount = 0;
    const rows: Row[] = greek.rows.map(({ id, verses }): Row => {
      const grc: SourceUnit[] = [];
      let unit: SourceUnit | undefined;
      for (const { n, spans, paragraph, gap } of verses) {
        verseCount++;
        const at = `${slug} ${n}`;
        const words: Word[] = [];
        const parts = cut(textOf(spans), at, words, PUNCTUATION);
        const aligned = align(words, tokens.get(n) ?? [], { variant: () => false });
        tokens.delete(n);
        const pieces = parts.map((part): Piece => {
          if (typeof part === "string") return part;
          const word = words[part]!;
          const { tokens } = aligned[part]!;
          if (!tokens.length) return word.surface;
          const sections = tokens.length > 1 ? segments(word.surface, tokens) : undefined;
          const ids = tokens.map((token, i) => {
            countLemma(lemmaTokens, token.lemma);
            return table.add(analysis(token, sections?.[i]));
          });
          return word.supplied ? [word.surface, ids, 1] : [word.surface, ids];
        });
        const number = Number(n);
        if (gap) grc.push({ key: `gap-${n}`, kind: "stanza", lines: [[gap]] });
        if (!unit || paragraph || gap || unit.firstLine === undefined || unit.firstLine + unit.lines.length !== number) {
          unit = { key: `grc-${n}`, kind: "stanza", ...(Number.isNaN(number) ? { label: n } : { firstLine: number }), lines: [] };
          grc.push(unit);
        }
        unit.lines.push(pieces);
      }
      const translation = english.get(id);
      if (!translation) return { id, sides: { grc, en: [] } }; // English spans several lettered verses.
      const keys = translation.notes.map((note, i) => {
        const key = `ew-${id}-${i + 1}`;
        notes[key] = note;
        return key;
      });
      return { id, sides: { grc, en: [{ key: `en-${id}`, kind: "prose", lines: translation.paragraphs, ...(keys.length ? { notes: keys } : {}) }] } };
    });
    if (tokens.size) throw new Error(`${slug}: GLAUx has verses outside the Greek text: ${[...tokens.keys()].join(", ")}`);
    if (verseCount !== verses) throw new Error(`${slug}: read ${verseCount} of ${verses} Greek verses`);
    works.push({ slug, rows, analyses: table.list, notes });
    summary.push(`  ${slug}: ${verseCount} verses; ${Object.keys(notes).length} of Evelyn-White's notes`);
  }
  if (unused.size) throw new Error(`Hesiod: unused token repairs: ${[...unused].join(", ")}`);
  return { works: outlined(works, HEADINGS, lineRange), lemmaTokens, noEntry: NO_ENTRY, summary };
}
