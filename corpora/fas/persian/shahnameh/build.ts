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
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { esc } from "../../../../scripts/core/html";
import { readPinned } from "../../../../scripts/core/pins";
import type { Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { CACHE, DATA } from "./fetch";
import type { Annotator } from "./lib/annotate";
import { parseSection, type CoupletAnnotation } from "./lib/conllu";
import { coupletText, readCouplets, readTitles } from "./lib/ganjoor";
import { scanCouplet } from "./lib/meter";
import { parseWarner, type WarnerParagraph } from "./lib/warner";
import { site } from "./site";
import { CONLLU_SHA, DERIVED, SECTIONS, type Section } from "./sources";

export async function build(an: Annotator): Promise<{ works: Work[]; summary: string[] }> {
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
/**
 * English a row lacks, ahead of Warner's: his edition opens the story with the couplet that Ganjoor's closes it with
 * (21.27), and he does not repeat it there. The lines are those of his prelude, adapted.
 */
const REPEATED: Readonly<Record<string, readonly string[]>> = {
  "21.27": ["A story this, and fraught with many a tear,", "And Rustam will enrage the gentle heart."],
};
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
      lines: row.couplets.map((couplet) => an.pieces(annotated.get(couplet.n)!, table)),
    };
    const id = `${s + 1}.${first.k}`;
    const repeated = REPEATED[id];
    if (repeated) en.unshift({ key: `en${id}`, kind: "stanza", stichic: true, lines: [...repeated] });
    rows.push({ id, sides: { fa: [fa], en } });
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

const allRows = works.flatMap((work) => work.rows);
const summary = [
  `rows ${allRows.length} (${allRows.filter((row) => !row.sides.fa!.length).length} of English alone); couplets ${couplets.length}; ` +
    `written words ${an.written} (${an.multiword} joining several words); labelled morphologies ${an.labelled.size}`,
];
return { works, summary };
}
