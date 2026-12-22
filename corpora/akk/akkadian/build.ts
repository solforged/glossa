// Builds the Akkadian reader into generated/akkadian/: ORACC's sentences with each word's lemma, normalization,
// spelling and cuneiform, cut into the rows of the English in data/en/, and a dictionary of the lemmas from the ORACC
// glossaries and Wiktionary with checked glosses (data/glosses.tsv) where those mislead. Run
// `READER=akkadian bun run fetch` first.
import { join } from "node:path";
import { pack } from "../../../packs/akk";
import { describeMorph } from "../../../packs/akk/morph";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { buildGlossary, type GlossaryItem } from "../../../scripts/core/glossary";
import { esc } from "../../../scripts/core/html";
import { identification, nameArticles } from "../../../scripts/core/names";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import type { Piece, Row, Work } from "../../../scripts/core/types";
import { Wiktionary } from "../../../scripts/core/wiktionary";
import type { Article, ArticleSection, DictHit } from "../../../src/lib/dict";
import { parseMorph } from "../../../src/lib/morph";
import { DATA, letters, readOraccGlossary, readSentences, WIKTIONARY, wiktionaryFold } from "./fetch";
import { isName, morphOf } from "./lib/morph";
import type { Word } from "./lib/oracc";
import { NAMES } from "./names";
import { site } from "./site";
import type { WorkSlug } from "./sources";

const tsv = async (name: string): Promise<string[][]> =>
  (await Bun.file(join(DATA, name)).text()).split("\n").filter(Boolean).map((line) => line.split("\t"));

/** The form codes of data/forms.tsv by "norm cf pos". */
const forms = new Map((await tsv("forms.tsv")).map(([norm, cf, pos, code]) => [`${norm}\t${cf}\t${pos}`, code!]));
/** Checked glosses by "lemma pos", the lemma as shown, for lemmas the glossaries' guide words mislead on. */
const glosses = new Map((await tsv("glosses.tsv")).map(([cf, pos, gloss]) => [`${cf}\t${pos}`, gloss!]));
const oracc = new Map((await readOraccGlossary()).map((entry) => [`${letters(entry.cf)}\t${entry.pos}`, entry]));

/** Readable words ORACC leaves without a lemma, by their transliteration; others are printed as they stand. */
const UNLEMMATIZED: Readonly<Record<string, readonly [norm: string, cf: string, pos: string, gw: string, code: string]>> = {
  "UD.20.KAM": ["ūm 20", "ūmu", "N", "day", "sg.cs"],
  "UD.8.KAM₂": ["ūm 8", "ūmu", "N", "day", "sg.cs"],
  "{na₄}AN.ZA.GUL.ME": ["anzagulmê", "anzagulmû", "N", "a stone", "obl.pl"],
};

/** Names as the reader prints them, where ORACC leaves out the long vowels that tell their parts. */
const SPELLINGS: Readonly<Record<string, string>> = {
  "Sin": "Sîn", "Nabu": "Nabû", "Bel": "Bēl", "Sin-aḫḫe-eriba": "Sîn-aḫḫē-erība", "Iaudaya": "Yaudaya",
  "Kar-Sin-aḫḫe-eriba": "Kār-Sîn-aḫḫē-erība", "Nabu-bel-šumati": "Nabû-bēl-šumāti", "Nabu-naʾid": "Nabû-naʾid",
  "Nabu-šuma-iškun": "Nabû-šuma-iškun", "Aššur-bani-apli": "Aššur-bāni-apli", "Aššur-nadin-šumi": "Aššur-nādin-šumi",
  "Bel-emuranni": "Bēl-ēmuranni", "Ṣilli-Bel": "Ṣilli-Bēl",
};
const spelled = (text: string): string => SPELLINGS[text] ?? text;

/** What a search finds a name by besides its Akkadian, by the lemma as shown: the Bible's and English forms. */
const ALIASES: Readonly<Record<string, string>> = {
  "Sîn-aḫḫē-erība": "Sennacherib", "Ḫazaqi-Yau": "Hezekiah", "Ursalimmu": "Jerusalem", "Yaudayu": "Judah Jew",
  "Ninua": "Nineveh", "Babili": "Babylon", "Aššur-aḫu-iddina": "Esarhaddon", "Aššur-bāni-apli": "Ashurbanipal",
  "Marduk-apla-iddina": "Merodach-baladan", "Amqarruna": "Ekron", "Asdudu": "Ashdod", "Isqaluna": "Ashkelon",
  "Ḫazzat": "Gaza", "Ṣidunu": "Sidon", "Kuraš": "Cyrus", "Kambuziya": "Cambyses", "Nabû-naʾid": "Nabonidus",
  "Muṣur": "Egypt", "Elamtu": "Elam", "Yappu": "Joppa", "Akku": "Acco", "Arba-il": "Arbela", "Gargamiš": "Carchemish",
};

/** Cuneiform signs the font lacks, written with those it has; the last is the sign name ORACC gives no character. */
const SUBSTITUTE: Readonly<Record<string, string>> = {
  "\u{1238C}": "𒈨𒌍", "\u{12399}": "𒌋𒌋", "\u{12397}": "𒀀𒄩", "\u{1238E}": "𒉌𒌓", "\u{1238F}": "𒊩𒌆",
  "\u{12083}": "\u{120EE}", "\u{F0057}": "𒄘𒃼",
};
const drawn = (signs: string): string => [...signs].map((sign) => SUBSTITUTE[sign] ?? sign).join("");

/** Pronouns ORACC tags as independent that point back to what was named ("that"), and are demonstratives. */
const DEMONSTRATIVES: Readonly<Record<string, true>> = { "šâtu": true, "šâtunu": true, "šuāti": true };

const WORD_CLASS: Readonly<Record<string, string>> = {
  NOUN: "noun", PROPN: "name", VERB: "verb", ADJ: "adjective", ADV: "adverb", PRON: "pronoun", DET: "determiner",
  NUM: "numeral", ADP: "preposition", CCONJ: "conjunction", SCONJ: "conjunction", PART: "particle", INTJ: "interjection",
};

// ---------------------------------------------------------------- lemmas

/** Words spelled alike that the glossaries keep apart within one word class. */
const HOMOGRAPHS: Readonly<Record<string, true>> = { "nāru": true, "ṣēnu": true, "zēru": true };
/** The classes of places and peoples, which share a name's entry. */
const PLACES: Readonly<Record<string, true>> = { GN: true, SN: true, EN: true };

/** One class ORACC gives a lemma: its guide word and senses. */
interface Sense {
  cf: string;
  pos: string;
  gw: string;
  count: number;
}

interface Lemma {
  head: string;
  name: boolean;
  senses: Map<string, Sense>;
  count: number;
  /** The lemma as shown: numbered where several share the spelling. */
  shown: string;
}

const lemmas = new Map<string, Lemma>();
/** Adjectives ORACC also lists, used as nouns, as "great one": one word under the adjective. */
const adjectives = new Set<string>();

function lemmaFor(cf: string, pos: string, gw: string): Lemma {
  const name = isName(pos);
  const key = name ? `${cf} ${Object.hasOwn(PLACES, pos) ? "GN" : pos}`
    : Object.hasOwn(HOMOGRAPHS, cf) ? `${cf} ${pos} ${gw}`
    : pos === "REL" ? `${cf} DET`
    : pos === "N" && gw.endsWith(" one") && adjectives.has(cf) ? `${cf} AJ`
    : `${cf} ${pos}`;
  let lemma = lemmas.get(key);
  if (!lemma) lemmas.set(key, lemma = { head: spelled(cf), name, senses: new Map(), count: 0, shown: "" });
  lemma.count++;
  let sense = lemma.senses.get(pos);
  if (!sense) lemma.senses.set(pos, sense = { cf, pos, gw, count: 0 });
  sense.count++;
  return lemma;
}

// ---------------------------------------------------------------- the texts

interface WordToken {
  kind: "word";
  lemma: Lemma;
  norm: string;
  morph: string;
  lost: boolean;
}

/** A word with no lemma (a number, or signs too broken to read) as printed; "…" where nothing can be read. */
interface PlainToken {
  kind: "plain";
  text: string;
  lost: boolean;
}

type Token = WordToken | PlainToken;

interface LineMark {
  kind: "line";
  label: string;
}

const sentences = await readSentences();
for (const { items } of sentences) {
  for (const item of items) if (typeof item !== "string" && item[3] === "AJ") adjectives.add(letters(item[2]));
}

function token(word: Word): Token {
  const [translit, rawNorm, rawCf, rawPos, rawGw, , signs, logo] = word;
  const own = UNLEMMATIZED[translit];
  const [norm, cf, pos, gw] = own ?? [spelled(letters(rawNorm || translit)), letters(rawCf), rawPos, rawGw];
  const lost = !signs;
  if (!cf) {
    if (pos === "n") return { kind: "plain", text: translit.replace(/[\[\]⸢⸣]/gu, ""), lost };
    // A word partly read stands as spelled; one not read at all is a gap.
    return /^[\[\]⸢⸣.x-]*$/u.test(translit) || /(?:^|-)x(?:-|$)/u.test(translit) || /\.\.\./u.test(translit)
      ? { kind: "plain", text: "…", lost: true }
      : { kind: "plain", text: translit, lost };
  }
  const lemma = lemmaFor(cf, pos, gw);
  const code = own ? own[4] : forms.get(`${letters(rawNorm || translit)}\t${cf}\t${pos}`) ?? "";
  const tagged = Object.hasOwn(DEMONSTRATIVES, cf) ? "DP" : pos;
  return { kind: "word", lemma, norm, morph: morphOf(tagged, code, translit, drawn(signs), logo), lost };
}

/** A line's citation: "iii 18" is 3.18, "vi 84A" 6.84a, the cylinder's lines their numbers. */
function cite(label: string): string {
  const [column, line] = label.includes(" ") ? label.split(" ") as [string, string] : [undefined, label];
  if (column === undefined) return line;
  const n = ["i", "ii", "iii", "iv", "v", "vi"].indexOf(column) + 1;
  if (!n) throw new Error(`Unknown column in line ${label}`);
  return `${n}.${line.toLowerCase()}`;
}

const SUPERSCRIPT: Readonly<Record<string, string>> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "A": "ᴬ", "B": "ᴮ",
};
const lineNumber = (label: string): string =>
  [...label.slice(label.indexOf(" ") + 1)].map((c) => SUPERSCRIPT[c]!).join("");

interface DraftRow {
  /** The line its first word stands on. */
  line: string;
  items: (Token | LineMark)[];
  english: string;
}

/** The work's sentences cut at the word each line of data/en/ names ("iii.18:1", the first word of line iii 18). */
async function rows(slug: WorkSlug): Promise<DraftRow[]> {
  const english = new Map((await tsv(`en/${slug}.tsv`)).map(([ref, text]) => [ref!, text!]));
  const out: DraftRow[] = [];
  let marks: LineMark[] = [];
  let line = "";
  let index = 0;
  for (const sentence of sentences) {
    if (sentence.work !== slug) continue;
    for (const item of sentence.items) {
      if (typeof item === "string") {
        line = item;
        index = 0;
        marks.push({ kind: "line", label: item });
        continue;
      }
      index++;
      const ref = `${line.replace(" ", ".")}:${index}`;
      const text = english.get(ref);
      if (text !== undefined) {
        out.push({ line, items: [], english: text });
        english.delete(ref);
      }
      const row = out.at(-1);
      if (!row) throw new Error(`${slug}: no English for its first word (${ref})`);
      row.items.push(...marks, token(item));
      marks = [];
    }
  }
  if (english.size) throw new Error(`${slug}: English for words the text lacks: ${[...english.keys()].join(", ")}`);
  out.at(-1)!.items.push(...marks);
  return out;
}

/** The sections of each work: the row each opens at and its title. */
const SECTIONS: Readonly<Record<WorkSlug, readonly (readonly [row: string, title: string])[]>> = {
  "sennacherib-prism": [
    ["1.1", "The king’s titles"], ["1.10", "Aššur gives him kingship"], ["1.20", "Babylonia and Merodach-baladan"],
    ["1.65", "The Kassites and Ellipi"], ["2.37", "Sidon and Ashkelon"], ["2.73", "Ekron and the battle with Egypt"],
    ["3.18", "Hezekiah and Jerusalem"], ["3.50", "The marshes of Bit-Yakin"], ["3.75", "Mount Nipur and Ukku"],
    ["4.32", "Across the sea against Elam"], ["4.54", "Elam in winter"], ["5.17", "Babylon rebels and calls Elam"],
    ["5.67", "The battle of Halule"], ["6.36", "The palace at Nineveh"], ["6.73", "To kings to come"],
  ],
  "esarhaddon-accession": [
    ["1.1", "The king’s titles"], ["1.8", "Chosen as heir"], ["1.23", "His brothers’ plot"], ["1.38", "In hiding"],
    ["1.53", "News of his father’s death"], ["1.63", "The march on Nineveh"], ["1.74", "The army comes over"],
    ["1.87", "He takes the throne"], ["2.8", "The guilty punished"],
  ],
  "cyrus-cylinder": [
    ["1", "Babylon under Nabonidus"], ["9", "Marduk looks for a king"], ["15", "The march on Babylon"],
    ["20", "I am Cyrus"], ["30", "The gods go home"], ["38", "The walls rebuilt"],
  ],
};

interface Parsed {
  slug: WorkSlug;
  rows: DraftRow[];
}

const parsed: Parsed[] = [];
for (const { slug } of site.works as readonly { slug: WorkSlug }[]) parsed.push({ slug, rows: await rows(slug) });

// Lemmas sharing a spelling are numbered, the commonest first.
const DIGITS = ["¹", "²", "³", "⁴"];
for (const same of Map.groupBy(lemmas.values(), (lemma) => lemma.head).values()) {
  if (same.length === 1) {
    same[0]!.shown = same[0]!.head;
    continue;
  }
  same.sort((a, b) => b.count - a.count || [...a.senses.keys()][0]!.localeCompare([...b.senses.keys()][0]!));
  same.forEach((lemma, i) => lemma.shown = `${lemma.head}${DIGITS[i]!}`);
}

let words = 0;

/** A row's line: words apart by spaces, line numbers against the word that opens the line, lost words in brackets. */
function source(items: readonly (Token | LineMark)[], table: AnalysisTable): Piece[] {
  const out: Piece[] = [];
  let between = "";
  let open = false;
  // Neighbouring gaps read as one.
  const isGap = (item: Token | LineMark | undefined) => item?.kind === "plain" && item.text === "…";
  const read = items.filter((item, i) => !(isGap(item) && isGap(items[i - 1])));
  const tokens = read.filter((item): item is Token => item.kind !== "line");
  let next = 0;
  for (const item of read) {
    if (item.kind === "line") {
      between += ` ${lineNumber(item.label)}`;
      continue;
    }
    const following = tokens[++next];
    if (!between && out.length) between = " ";
    else if (between && out.length === 0) between = between.trimStart();
    if (item.lost && !open) {
      between += "[";
      open = true;
    }
    if (between) out.push(between);
    between = "";
    if (item.kind === "plain") {
      out.push(item.text);
    } else {
      const { lemma, norm, morph, lost } = item;
      const alias = ALIASES[lemma.head];
      const id = table.add(alias ? [lemma.shown, morph, "e", alias] : [lemma.shown, morph, "e"]);
      words++;
      out.push(lost ? [norm, [id], 1] : [norm, [id]]);
    }
    if (open && !following?.lost) {
      out.push("]");
      open = false;
    }
  }
  if (between) out.push(between);
  return out;
}

const works: Work[] = parsed.map(({ slug, rows: drafts }) => {
  const table = new AnalysisTable();
  const begun = new Map<string, number>();
  const built = drafts.map(({ line, items, english }): Row => {
    const base = cite(line);
    const count = begun.get(base) ?? 0;
    begun.set(base, count + 1);
    const id = count ? `${base}${"abcdefghij"[count]}` : base;
    return {
      id,
      sides: {
        akk: [{ key: id, kind: "prose", lines: [source(items, table)] }],
        en: [{ key: id, kind: "prose", lines: [english] }],
      },
    };
  });
  // Lines that open no row are held by the row they begin in, so that their citations find it.
  drafts.forEach(({ items }, i) => {
    const holds = items.flatMap((item) => {
      if (item.kind !== "line" || begun.has(cite(item.label))) return [];
      begun.set(cite(item.label), 0);
      return [cite(item.label)];
    });
    if (holds.length) built[i]!.holds = holds;
  });
  const outline = SECTIONS[slug].map(([row, text]) => {
    if (!built.some((r) => r.id === row)) throw new Error(`${slug}: no row ${row} for "${text}"`);
    return { cite: row, num: row, text };
  });
  return { slug, rows: built, analyses: table.list, notes: {}, outline };
});

// ---------------------------------------------------------------- the dictionary

const items: GlossaryItem[] = [];
const glossOf = new Map<string, string>();
const oraccArticles = new Map<string, Article>();
const unread = new Set(glosses.keys());
for (const lemma of lemmas.values()) {
  if (lemma.name) continue;
  const sections: ArticleSection[] = [];
  const senses = [...lemma.senses.values()].sort((a, b) => b.count - a.count);
  for (const { cf, pos, gw } of senses) {
    const upos = parseMorph(morphOf(pos, "", "", "", "")).upos;
    const label = WORD_CLASS[upos]!;
    const key = `${lemma.shown}\t${pos}`;
    const checked = glosses.get(key);
    if (checked) {
      items.push({ head: lemma.shown, pos: label, gloss: checked, classes: [upos] });
      unread.delete(key);
    }
    if (!glossOf.has(lemma.shown)) glossOf.set(lemma.shown, checked ?? gw);
    const entry = oracc.get(`${cf}\t${pos}`);
    const meanings = [gw, ...entry?.senses.filter((sense) => sense !== gw) ?? []].slice(0, 6);
    sections.push({
      label: `<i>${label}</i> `,
      senses: meanings.map((meaning, i) => ({ ...(meanings.length > 1 ? { marker: `${i + 1}.` } : {}), gloss: esc(meaning) })),
      classes: [upos],
    });
  }
  oraccArticles.set(lemma.shown, { head: lemma.shown, sections });
}
if (unread.size) throw new Error(`glosses.tsv glosses readings no word has: ${[...unread].join(", ")}`);
const glossary = buildGlossary(items, pack.fold, "akkadian glossary");
const wiktionary = new Wiktionary(await Bun.file(WIKTIONARY).text(), { fold: wiktionaryFold });

const records = new Map<string, DictHit>();
for (const lemma of lemmas.values()) {
  const entries: DictHit["entries"] = {};
  const own = glossary.get(pack.fold(lemma.shown));
  if (own) entries.glossary = [own.article];
  const article = oraccArticles.get(lemma.shown);
  if (article) entries.oracc = [article];
  const found = wiktionary.article(wiktionaryFold([...lemma.senses.values()][0]!.cf), lemma.name);
  if (found) entries.wiktionary = found;
  records.set(pack.fold(lemma.shown), { entries });
}
for (const [key, articles] of nameArticles(NAMES, works, "akk", pack.fold)) {
  records.get(key)!.entries = { names: articles, ...records.get(key)!.entries };
}
const unnamed = [...lemmas.values()].filter((l) => !Object.keys(records.get(pack.fold(l.shown))!.entries).length);
if (unnamed.length) throw new Error(`Names without a line in names.ts: ${unnamed.map((l) => l.shown).join(", ")}`);

// ---------------------------------------------------------------- outputs

const labelled = new Set<string>();
for (const work of works) {
  for (const [, morph] of work.analyses) {
    if (!labelled.has(morph)) describeMorph(morph);
    labelled.add(morph);
  }
}
const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
for (const work of works) {
  await outputs.writeWork(work);
  console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
}
await outputs.writeShards("lex", records);
await concordance.write(outputs, (lemma, morph) =>
  (parseMorph(morph).upos === "PROPN" ? identification(NAMES[lemma]!) : glossOf.get(lemma)!));
console.log(`words with a lemma ${words}, lemmas ${lemmas.size}, labelled morphologies ${labelled.size}`);
