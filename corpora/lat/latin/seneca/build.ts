// Aligns each section of Seneca's letters to LASLA and to Gummere's English, one letter per work and one section per
// row, as Cicero's are (../cicero/build.ts). Greek in the Latin (Seneca quotes and names the Greek philosophers' terms)
// is printed as it stands, without LASLA's tags for it.
import { fold } from "../../../../packs/lat/spelling";
import { alignProse, type PrintedWord } from "../../../../packs/lat/build/align";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { laslaWords, readLasla, repairLasla, type LaslaToken, type LaslaWord } from "../../../../packs/lat/build/lasla";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { parseSections } from "../cicero/lib/perseus";
import { cached, type CollectionBuild } from "../common";
import { checkEnglishSplits, repairCitations, repairEnglish, repairTags } from "./alignment";
import { parseGummere } from "./lib/gummere";
import { LETTERS } from "./site";
import { englishFile, LASLA_FILE, LATIN_FILE } from "./sources";

const read = cached("seneca");

let lasla: Promise<{ source: string; repaired: string[]; moved: number }> | undefined;
/** LASLA's file with its tags, citations and damaged ranges repaired, read once. */
const readSource = () => lasla ??= read(LASLA_FILE).then((text) => {
  const { source, moved } = repairCitations(repairTags(text));
  return { ...repairLasla(source), moved };
});

export async function words(): Promise<LaslaWord[]> {
  return laslaWords((await readSource()).source);
}

/** A run of Greek letters, with the marks and spaces between its words. */
const GREEK = /([\p{Script=Greek}][\p{Script=Greek}\p{M}\s'’]*[\p{Script=Greek}\p{M}]|[\p{Script=Greek}])/u;

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  const { source, repaired, moved } = await readSource();
  // Seneca's own forms distinguish spellings from other readings, as in Cicero.
  const readings = new Map<string, Set<string>>();
  const readingKey = ({ lemma, variant, upos, feats }: LaslaWord) => `${lemma}\t${variant}\t${upos}\t${feats}`;
  for (const word of laslaWords(source)) {
    const form = fold(word.form);
    let keys = readings.get(form);
    if (!keys) readings.set(form, keys = new Set());
    keys.add(readingKey(word));
  }
  // LASLA's tokens by letter and section.
  const tokens = new Map<string, LaslaToken[]>();
  for (const line of readLasla(source)) tokens.set(`${line.book}.${line.line}`, [...tokens.get(`${line.book}.${line.line}`) ?? [], ...line.tokens]);

  const latinXml = await read(LATIN_FILE);
  const splits = new Set<string>();
  const works: Work[] = [];
  let dropped = 0;
  let noteCount = 0;
  let sections = 0;
  for (const { n, slug } of LETTERS) {
    const what = `Sen. Ep. ${n}`;
    const latin = parseSections(latinXml, { division: { subtype: "letter", n: String(n) }, notes: false, what: `${what} Latin` }).sections;
    const english = repairEnglish(n, parseGummere(await read(englishFile(n)), n), splits);
    const numbers = latin.map((s) => s.n).join();
    if (english.map((s) => s.n).join() !== numbers) throw new Error(`${what}: the Latin and Gummere's English number their sections differently`);

    const table = new AnalysisTable();
    const notes: Record<string, string> = {};
    const rows = latin.map((section, s): Row => {
      const laslaTokens = tokens.get(`${n}.${section.n}`);
      if (!laslaTokens) throw new Error(`${what}.${section.n}: LASLA has no such section`);
      tokens.delete(`${n}.${section.n}`);
      // Each line as text and words, Greek left as text; each word's index into the section's printed words.
      const words: PrintedWord[] = [];
      const parts = section.paragraphs.map((paragraph) => paragraph.lines.map((line) =>
        line.split(GREEK).flatMap((run, k) => (k % 2 ? [run] : run.split(/(\p{L}+)/u))).filter(Boolean).map((part): string | number => {
          if (!/^\p{L}/u.test(part) || /^\p{Script=Greek}/u.test(part)) return part;
          words.push({ surface: part, cite: section.n });
          return words.length - 1;
        })));
      const { aligned, dropped: left } = alignProse(words, laslaTokens, (surface, token) => {
        const keys = readings.get(fold(surface));
        return keys !== undefined && token.words.length === 1 && !keys.has(readingKey(token.words[0]!));
      });
      dropped += left;
      const ids = aligned.map((word) => annotator.wordIds(word, table));
      const la = section.paragraphs.map((paragraph, p): SourceUnit => ({
        key: `la-${p + 1}`,
        kind: paragraph.kind === "verse" ? "stanza" : "prose",
        lines: parts[p]!.map((line) => line.map((part): Piece => (typeof part === "string" ? part : [words[part]!.surface, ids[part]!]))),
      }));
      const en = english[s]!.paragraphs.map((paragraph, p): TextUnit => {
        const keys = paragraph.notes.map((note, k) => {
          const key = `n-${section.n}-${p + 1}-${k + 1}`;
          notes[key] = note;
          return key;
        });
        noteCount += keys.length;
        return {
          key: `en-${p + 1}`,
          kind: paragraph.kind === "verse" ? "stanza" : "prose",
          lines: paragraph.lines,
          ...(keys.length ? { notes: keys } : {}),
        };
      });
      // A section whose Latin carries on the paragraph before is marked so (WorkInfo.paragraphMarks).
      return { id: section.n, sides: { la, en }, ...(s > 0 && !section.indented ? { continues: true } : {}) };
    });
    sections += rows.length;
    works.push({ slug, rows, analyses: table.list, notes });
  }
  checkEnglishSplits(splits);
  if (tokens.size) throw new Error(`Seneca: LASLA's sections ${[...tokens.keys()].slice(0, 5).join(", ")} are in no letter`);
  return { works, summary: [
    `letters: ${works.length}; sections: ${sections}; Gummere's notes: ${noteCount}; LASLA words moved to their section: ` +
      `${moved}; ranges repaired: ${repaired.length} (${[...new Set(repaired)].join(", ")}); tokens the text lacks: ${dropped}`,
  ] };
}
