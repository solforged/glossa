// Builds the 39 books of the Hebrew Bible into generated/tanakh/. Run `READER=tanakh bun run fetch` first.
// The Hebrew is the Westminster Leningrad Codex as OSHB encodes it, one row per verse; each written word has one
// analysis per morpheme (prefixes, stem, suffixes). JPS's 1917 English, cut at the Hebrew verses, follows them one for one.
import { join } from "node:path";
import type { Article, DictHit } from "../../../src/lib/dict";
import { formatMorph, parseMorph } from "../../../src/lib/morph";
import { pack as hebrew } from "../../../packs/hbo";
import { bdbArticle } from "../../../packs/hbo/build/bdb";
import { SUFFIX_MORPHEMES } from "../../../packs/hbo/build/morph";
import { fold, stripAccents } from "../../../packs/hbo/spelling";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../scripts/core/types";
import { JPS_FIXES } from "./alignment";
import { BOOKS } from "./books";
import { CACHE } from "./fetch";
import { readHebrewBible } from "./hebrew";
import { parseJps, type JpsBook } from "./lib/jps";
import { site } from "./site";
import { esc } from "../../../scripts/core/html";

const read = (rel: string) => Bun.file(join(CACHE, rel)).text();

if (site.works.map((work) => work.slug).join() !== BOOKS.map((book) => book.slug).join()) throw new Error("The site's works are not the books");
const unknownFixes = Object.keys(JPS_FIXES).filter((osis) => !BOOKS.some((book) => book.osis === osis));
if (unknownFixes.length) throw new Error(`JPS fixes for unknown books: ${unknownFixes.join(", ")}`);

// ---------------------------------------------------------------- the books, verse by verse
const hebrewBible = await readHebrewBible(read);
const { counts, keys, entryOf, shown, bdb, gloss: glossOf } = hebrewBible;
const books = await Promise.all(hebrewBible.books.map(async ({ book, verses, morphemes }) => {
  const jps: JpsBook = parseJps(await read(`jps/${book.jps}`), book.opening, JPS_FIXES[book.osis]);
  const ids = (list: readonly { chapter: number; verse: number }[]) => list.map((v) => `${v.chapter}.${v.verse}`);
  const [hebrewIds, englishIds] = [ids(verses), ids(jps.verses)];
  if (hebrewIds.join() !== englishIds.join()) {
    const at = hebrewIds.findIndex((id, i) => id !== englishIds[i]);
    throw new Error(`${book.title}: OSHB has ${verses.length} verses and JPS ${jps.verses.length}; they differ at ${hebrewIds[at]} (JPS ${englishIds[at]})`);
  }
  return { book, verses, jps, morphemes };
}));

// ---------------------------------------------------------------- the Hebrew rows
const labelled = new Set<string>();
let written = 0;
let parts = 0;
const SEGS = { maqqef: "־", "sof-pasuq": "׃", paseq: "׀", pe: "{פ}", samekh: "{ס}", reversednun: "׆" } as const;
const works: Work[] = books.map(({ book, verses, jps, morphemes }) => {
  const table = new AnalysisTable();
  const lines = verses.map((verse, v): Piece[] => {
    const line: Piece[] = [];
    const push = (piece: Piece, space: boolean) => {
      if (space && line.length) line.push(" ");
      line.push(piece);
    };
    verse.items.forEach((item, i) => {
      if (item.kind === "seg") return push(SEGS[item.type], item.space);
      const list = morphemes[v]![i]!;
      written++;
      parts += list.length;
      const ids = list.map((m, j) => {
        let morph = m.morph;
        const { ketiv, read: inReading, written: inText } = item.word;
        if (j === 0 && (ketiv || inReading === false || inText === false)) {
          const parsed = parseMorph(morph);
          const feats = { ...parsed.feats };
          if (ketiv) feats.Ketiv = [ketiv];
          if (inReading === false) feats.Masorah = ["NotRead"];
          if (inText === false) feats.Masorah = ["NotWritten"];
          morph = formatMorph({ upos: parsed.upos, feats });
        }
        if (!labelled.has(morph)) {
          hebrew.describeMorph(morph); // Throws on any word class, feature or value without an English label.
          labelled.add(morph);
        }
        const lemma = shown.get(m.lemma)!;
        return table.add(list.length > 1 ? [lemma, morph, "e", stripAccents(m.text)] : [lemma, morph, "e"]);
      });
      push([stripAccents(item.word.text.replaceAll("/", "")), ids], item.space);
    });
    // Adjacent plain pieces are one: the text between two words.
    return line.reduce<Piece[]>((out, piece) => {
      const last = out.at(-1);
      if (typeof piece === "string" && typeof last === "string") out[out.length - 1] = last + piece;
      else out.push(piece);
      return out;
    }, []);
  });
  // Keep the three poetic books (Sifrei Emet) as stanzas; emit prose elsewhere without `label` (matching greek-bible
  // and vulgate, since render.ts prints `.prose-label` inline even when it repeats the gutter citation).
  const unitKind = book.group === "Psalms, Proverbs and Job" ? "stanza" : "prose";
  const rows: Row[] = verses.map((verse, v) => {
    const id = `${verse.chapter}.${verse.verse}`;
    const label = String(verse.verse);
    const opens = verse.verse === 1;
    const head = { key: `c${verse.chapter}`, kind: "head" as const, label: String(verse.chapter) };
    // The heading of a book of the Psalms stands in the English only, so the outline keeps the psalm's opening words.
    const heading = jps.headings.get(verse.chapter);
    const verseLabel = unitKind === "stanza" ? { label } : {};
    const hebrewUnits: SourceUnit[] = [
      ...(opens ? [{ ...head, lines: [] }] : []),
      { key: `hbo-${id}`, kind: unitKind, ...verseLabel, lines: [lines[v]!] },
    ];
    const englishUnits: TextUnit[] = [
      ...(opens ? [{ ...head, lines: heading ? [heading] : [] }] : []),
      { key: `jps-${id}`, kind: unitKind, ...verseLabel, lines: [jps.verses[v]!.text] },
    ];
    return { id, sides: { hbo: hebrewUnits, en: englishUnits } };
  });
  return { slug: book.slug, rows, analyses: table.list, notes: {} };
});

// ---------------------------------------------------------------- dictionary records and glosses
const records = new Map<string, DictHit>();
const glosses = new Map<string, string>();
const lexiconCounts = { bdb: 0, indexGloss: 0, noBdb: 0, pseudo: 0 };
for (const key of keys) {
  const lemma = shown.get(key)!;
  const pseudo = SUFFIX_MORPHEMES[key];
  const articles: Record<string, Article[]> = {};
  if (pseudo) {
    articles.lexicon = [{ head: lemma, sections: [{ grammar: "suffix", senses: [{ gloss: `${esc(pseudo.gloss)}. ${esc(pseudo.note)}` }] }] }];
    lexiconCounts.pseudo++;
  } else {
    const entry = entryOf(key);
    const strong = /^\d/u.test(key) ? `Strong’s H${key}` : "";
    const gloss = entry.gloss;
    if (!gloss && !entry.bdb) throw new Error(`Lemma ${key} (${entry.head}) has neither a gloss nor a BDB entry`);
    articles.lexicon = [{
      head: lemma,
      sections: [{ grammar: esc([entry.xlit, strong].filter(Boolean).join(" · ")), senses: gloss ? [{ gloss: esc(gloss) }] : [] }],
    }];
    const element = entry.bdb ? bdb.get(entry.bdb) : undefined;
    if (entry.bdb && !element) throw new Error(`BDB entry ${entry.bdb} for ${key} is missing`);
    if (element) {
      articles.bdb = [bdbArticle(element, gloss)];
      lexiconCounts.bdb++;
      if (!element.getElementsByTagName("def").length) lexiconCounts.indexGloss++;
    } else lexiconCounts.noBdb++;
  }
  glosses.set(lemma, glossOf(key));
  records.set(fold(lemma), { entries: articles });
}
const glossFor = (lemma: string) => glosses.get(lemma) ?? "";

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
for (const work of works) {
  await outputs.writeWork(work);
  const stats = concordance.addWork(work.slug, work.rows, work.analyses);
  console.log(statsLine(work.slug, work.rows.length, stats));
}
await outputs.writeShards("lex", records);
await concordance.write(outputs, glossFor);
console.log(`verses: ${works.reduce((n, work) => n + work.rows.length, 0)}; written words: ${written}; morphemes: ${parts}; ` +
  `ketiv/qere words: ${counts.ketiv}, written and not read: ${counts.notRead}, read and not written: ${counts.notWritten}`);
console.log(`labelled morphologies: ${labelled.size}; lemmas: ${keys.length} (${lexiconCounts.bdb} with a BDB entry, of which ` +
  `${lexiconCounts.indexGloss} have no definition and show the lexical-index gloss; ${lexiconCounts.noBdb} without a BDB entry; ` +
  `${lexiconCounts.pseudo} suffix morphemes); concordance lemmas: ${concordance.size}`);
