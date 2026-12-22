// Shorey and Laing's Latin (Perseus) is the text; each printed word takes LASLA's annotation of the same word
// (alignment.ts, packs/lat/build/annotate.ts). Rows are the Latin stanzas, beside the same lines of Conington's
// English, which keeps the Latin's line count in all but two of the odes he translated; those two, like a stichic ode,
// are one row. The odes he left out are beside the reader's own English (odes.en.md), line for line. The Ars Poetica is
// built from Perseus's Latin and LASLA beside the reader's own English (lib/translated.ts), a paragraph per row.
import { join } from "node:path";
import { alignWords, type PrintedWord } from "../../../../packs/lat/build/align";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { laslaWords, readLasla, repairLasla, type LaslaToken, type LaslaWord } from "../../../../packs/lat/build/lasla";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { parseTranslation } from "../../../../scripts/core/translation";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { cached, type CollectionBuild } from "../common";
import { buildTranslated, fixMisprints, perseusDivisions } from "../lib/translated";
import { MISCOUNTED, READINGS } from "./alignment";
import { parseOdes, type Poem } from "./lib/perseus";
import { horace, UNTRANSLATED } from "./site";
import { ARS_LASLA, ARS_LATIN, BOOKS, laslaFile } from "./sources";

const read = cached("horace");

async function readOdes(): Promise<string[]> {
  const odes: string[] = [];
  for (let book = 1; book <= BOOKS; book++) odes.push(repairLasla(await read(laslaFile(book))).source);
  return odes;
}

/** Slips in Perseus's transcription of Conington: [as it has them, as printed]. Each is found once. */
const CONINGTON_SLIPS: readonly (readonly [string, string])[] = [
  ["agony te see", "agony to see"],
  ["snowwhite shoulders", "snow-white shoulders"],
  ["a friendiy tree", "a friendly tree"],
  ["are flnish'd", "are finish'd"],
  ["nor dreamd of", "nor dream'd of"],
  ["up ihe galley", "up the galley"],
  ["where tbe land-lock'd", "where the land-lock'd"],
  ["thou caust rivers", "thou canst rivers"],
  ["FiIl'd with", "Fill'd with"],
  ["of returuing spring", "of returning spring"],
];

async function readConington(): Promise<string> {
  return CONINGTON_SLIPS.reduce((text, [typed, meant]) => {
    if (!text.includes(typed)) throw new Error(`Conington no longer has "${typed}"; remove the repair`);
    return text.replace(typed, meant);
  }, await read("conington.xml"));
}

/** LASLA cites the Ars Poetica by line alone ("Versus_333"), read as book 1 of a book of lines. */
const arsSource = async (): Promise<string> =>
  repairLasla((await read(ARS_LASLA)).replace(/CitationHierarchy=Versus_/gu, "CitationHierarchy=Liber_1,Versus_")).source;

export async function words(): Promise<LaslaWord[]> {
  return [...(await readOdes()).flatMap(laslaWords), ...laslaWords(await arsSource())];
}

/** Perseus's misprints in the Ars Poetica, by line: its text and the edition's. */
const ARS_FIXES: Readonly<Record<string, readonly [string, string]>> = { "439": ["mulius", "melius"] };

/** The Ars Poetica: Perseus prints it without a division, so the whole poem is one passage, cited by line. */
async function buildArs(annotator: LatinAnnotator): Promise<{ work: Work; summary: string }> {
  const source = await arsSource();
  const xml = (await read(ARS_LATIN)).replace(/(<div[^>]*type="edition"[^>]*>)/u, '$1<div type="textpart" subtype="poem" n="1">');
  const [poem, ...rest] = perseusDivisions(xml, "poem");
  if (!poem || rest.length) throw new Error("Ars Poetica: Perseus's file is not one poem");
  const fixed = new Set<string>();
  const lines = fixMisprints("", poem.lines, ARS_FIXES, fixed);
  if (fixed.size !== Object.keys(ARS_FIXES).length) throw new Error("Ars Poetica: a misprint fix was not made");
  const tokens = readLasla(source).flatMap((line) => line.tokens);
  const info = horace.works.find((work) => work.slug === "ars-poetica")!;
  return buildTranslated({
    info, passages: [{ prefix: "", lines, tokens }], laslaSource: source,
    english: join(import.meta.dir, "ars-poetica.en.md"), noteKey: "tr",
  }, annotator);
}

/** A line's parts: the text between words, and each word's letters with its index into the ode's words. */
type LinePart = string | readonly [string, number];

/**
 * An ode's lines as parts, and its printed words. A line ending in a word broken by a hyphen (u-) carries it on into the
 * next line's first word (xorius): both parts are the one word (uxorius), cited at the line it starts on.
 */
function lineParts(poem: Poem): { parts: LinePart[][]; words: PrintedWord[] } {
  const words: PrintedWord[] = [];
  let broken = false;
  const parts = poem.stanzas.flatMap((stanza) => stanza.lines).map((line) => {
    const out: LinePart[] = [];
    for (const part of line.text.split(/(\p{L}+)/u).filter(Boolean)) {
      if (!/^\p{L}/u.test(part)) {
        out.push(part);
        continue;
      }
      if (broken) words.at(-1)!.surface += part;
      else words.push({ surface: part, cite: `${poem.book}.${poem.n}.${line.n}` });
      broken = false;
      out.push([part, words.length - 1]);
    }
    broken = /\p{L}-$/u.test(line.text);
    return out;
  });
  if (broken) throw new Error(`Odes ${poem.book}.${poem.n} ends in a broken word`);
  return { parts, words };
}

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  // LASLA's tokens per ode, in order.
  const laslaTokens = new Map<string, LaslaToken[]>();
  for (const line of (await readOdes()).flatMap(readLasla)) {
    const key = `${line.book}.${line.poem}`;
    laslaTokens.set(key, [...laslaTokens.get(key) ?? [], ...line.tokens]);
  }

  const latinOdes = parseOdes(await read("shorey-laing.xml"));
  const english = new Map(parseOdes(await readConington()).map((poem) => [`${poem.book}.${poem.n}`, poem]));
  const translated = latinOdes.filter((poem) => english.has(`${poem.book}.${poem.n}`)).map((poem) => `${poem.book}.${poem.n}`);
  if (english.size !== translated.length || latinOdes.length - translated.length !== UNTRANSLATED.size ||
    translated.some((key) => UNTRANSLATED.has(key))) {
    throw new Error(`Conington's odes differ from the Latin's, less ${[...UNTRANSLATED].join(", ")}`);
  }

  // The reader's own English of the odes Conington left out: a row's verse lines, by row id.
  const own = new Map(parseTranslation(await Bun.file(join(import.meta.dir, "odes.en.md")).text(), "Odes (English)")
    .rows.map((row) => [row.id, row.paragraphs.map((line) => line.text)]));
  const ownUnit = (id: string, latin: SourceUnit): TextUnit => {
    const lines = own.get(id);
    if (lines?.length !== latin.lines.length) {
      throw new Error(`Odes ${id}: the reader's English has ${lines?.length ?? "no"} lines, the Latin ${latin.lines.length}`);
    }
    own.delete(id);
    return { key: `tr-${latin.firstLine}`, kind: "stanza", lines };
  };

  const used = new Set<string>();
  const works: Work[] = [];
  let stanzaRows = 0;
  let broken = 0;
  for (const poem of latinOdes) {
    const key = `${poem.book}.${poem.n}`;
    const { parts, words } = lineParts(poem);
    const aligned = alignWords(`Odes ${key}`, words, laslaTokens.get(key) ?? [], READINGS, used);
    const table = new AnalysisTable();
    const ids = aligned.map((word) => annotator.wordIds(word, table));
    const analyses = table.list;
    broken += parts.flat().filter((part) => typeof part !== "string").length - words.length;
    const lines = parts.map((line) => line.map((part): Piece => (typeof part === "string" ? part : [part[0], ids[part[1]]!])));

    const translation = english.get(key);
    const latinStanzas = poem.stanzas.map((stanza): SourceUnit => {
      const first = stanza.lines[0]!.n;
      return { key: `sl-${first}`, kind: "stanza", firstLine: first, lines: lines.slice(first - 1, first - 1 + stanza.lines.length) };
    });
    const englishLines = translation?.stanzas.flatMap((stanza) => stanza.lines) ?? [];
    const speakers = new Map(translation?.stanzas.filter((s) => s.speaker).map((s) => [s.lines[0]!.n, s.speaker!]) ?? []);
    // Conington keeps the Latin's line count, so each Latin stanza has its lines of his, in all but two odes.
    if (translation && MISCOUNTED.has(key) === (englishLines.length === lines.length)) {
      throw new Error(`Odes ${key}: Conington has ${englishLines.length} lines, the Latin ${lines.length}; update MISCOUNTED`);
    }
    const stanzaByStanza = poem.stanzas.length > 1 && !MISCOUNTED.has(key);
    const rows: Row[] = stanzaByStanza
      ? latinStanzas.map((unit): Row => {
        const first = unit.firstLine!;
        const speaker = speakers.get(first);
        const en: TextUnit = !translation ? ownUnit(`${key}.${first}`, unit) : {
          key: `co-${first}`, kind: "stanza",
          lines: englishLines.slice(first - 1, first - 1 + unit.lines.length).map((line) => line.text),
          ...(speaker ? { speaker } : {}),
        };
        return { id: `${key}.${first}`, sides: { la: [unit], en: [en] } };
      })
      : [{
        id: `${key}.1`,
        sides: {
          la: latinStanzas,
          en: translation?.stanzas.map((stanza): TextUnit => ({
            key: `co-${stanza.lines[0]!.n}`, kind: "stanza", lines: stanza.lines.map((line) => line.text),
          })) ?? latinStanzas.map((unit) => ownUnit(`${key}.1`, unit)),
        },
      }];
    if (stanzaByStanza) stanzaRows += rows.length;
    if (speakers.size && !stanzaByStanza) throw new Error(`Odes ${key}: Conington's speakers need the Latin's stanzas`);
    const work: Work = { slug: `odes-${poem.book}-${poem.n}`, rows, analyses, notes: {} };
    works.push(work);
  }
  if (own.size) throw new Error(`Odes: the reader's English opens rows the odes Conington left out do not have: ${[...own.keys()].join(", ")}`);
  const unused = Object.keys(READINGS).filter((k) => !used.has(k));
  if (unused.length) throw new Error(`READINGS not found in the text: ${unused.join(", ")}`);

  const lineCount = latinOdes.reduce((n, poem) => n + poem.stanzas.reduce((m, stanza) => m + stanza.lines.length, 0), 0);
  const ars = await buildArs(annotator);
  works.push(ars.work);
  return { works, summary: [
    ars.summary,
    `odes: ${latinOdes.length}, ${lineCount} lines; rows: ${stanzaRows} stanzas, ` +
      `${works.reduce((n, w) => n + w.rows.length, 0) - stanzaRows} whole odes; words broken across lines: ${broken}`,
  ] };
}
