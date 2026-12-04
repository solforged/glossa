// Repairs to Seneca's sources, each checked so that it is dropped once the source is corrected.
import type { EnglishSection } from "./lib/gummere";

const CITATION = /CitationHierarchy=Capitulum_(\d+),Paragraphus_(\d+)/u;

/** Slips in LASLA's tags, each found once: [as LASLA has it, repaired]. */
const TAG_FIXES: readonly (readonly [string, string])[] = [
  // A class no other word has; LASLA declines trecenti, like ducenti, in the second declension.
  ["trecentis\ttrecenti\tNUM\tD1\tCase=Dat|Gender=Fem,Masc,Neut|InflClass=IndEurInd|", "trecentis\ttrecenti\tNUM\tD1\tCase=Dat|Gender=Fem,Masc,Neut|InflClass=IndEurO|"],
];

/** LASLA's file with TAG_FIXES made. */
export function repairTags(source: string): string {
  return TAG_FIXES.reduce((text, [from, to]) => {
    const at = text.indexOf(from);
    if (at < 0 || text.indexOf(from, at + 1) >= 0) throw new Error(`LASLA's letters: "${from}" is not in the file once; remove the repair`);
    return text.slice(0, at) + to + text.slice(at + from.length);
  }, source);
}

/**
 * LASLA's file of the letters cites a few words at the wrong section: a word of 8.7 at 8.8, and Greek words with the
 * letter's first digit lost (κατὰ of 87.39 at 7.39, ἡδονὴ of 99.25 at 9.25). A word whose section is a lone break in
 * its neighbours' (the words before and after it share another section) takes the section of the word before it, as
 * does a word cited at a section before that word's. Throws when the file has no such word.
 */
export function repairCitations(source: string): { source: string; moved: number } {
  const rows = source.split("\n");
  const cited = rows.map((row) => {
    const cols = row.split("\t");
    return cols.length >= 10 && /^\d+$/u.test(cols[0]!) ? CITATION.exec(cols[9]!) : null;
  });
  const words = cited.flatMap((match, i) => (match ? [i] : []));
  const label = (i: number) => `${cited[i]![1]}.${cited[i]![2]}`;
  const order = (i: number) => Number(cited[i]![1]) * 1000 + Number(cited[i]![2]);
  let current = "";
  let at = 0;
  let moved = 0;
  words.forEach((i, w) => {
    const before = w > 0 ? words[w - 1]! : undefined;
    const after = words[w + 1];
    const own = label(i);
    const lone = before !== undefined && after !== undefined && label(before) === label(after) && own !== label(before);
    if (before !== undefined && (lone || order(i) < at)) {
      const [letter, section] = current.split(".");
      rows[i] = rows[i]!.replace(CITATION, `CitationHierarchy=Capitulum_${letter},Paragraphus_${section}`);
      cited[i] = CITATION.exec(rows[i]!.split("\t")[9]!);
      moved++;
      return;
    }
    current = own;
    at = order(i);
  });
  if (!moved) throw new Error("LASLA's letters no longer cite any word at a wrong section; remove repairCitations");
  return { source: rows.join("\n"), moved };
}

/**
 * Sections whose English opens in the section before on Wikisource, by citation: the words that open it there. In
 * 108 the mark of section 38 stands a sentence late and that of 39 is missing.
 */
const ENGLISH_SPLITS: Readonly<Record<string, string>> = {
  "108.38": "All the words that these men utter",
  "108.39": "Since therefore I have given you",
};

/** Gummere's sections of a letter with ENGLISH_SPLITS made; `used` collects the splits made. */
export function repairEnglish(letter: number, sections: readonly EnglishSection[], used: Set<string>): EnglishSection[] {
  const out = sections.map((s) => ({ ...s, paragraphs: [...s.paragraphs] }));
  for (const [at, opening] of Object.entries(ENGLISH_SPLITS)) {
    const [l, n] = at.split(".").map(Number) as [number, number];
    if (l !== letter) continue;
    const before = out[n - 2];
    const p = before?.paragraphs.findIndex((paragraph) => paragraph.kind === "prose" && paragraph.lines[0]!.includes(opening)) ?? -1;
    if (!before || p < 0) throw new Error(`Gummere ${at}: "${opening}" is not in section ${n - 1}`);
    const paragraph = before.paragraphs[p]!;
    const cut = paragraph.lines[0]!.indexOf(opening);
    const moved = [{ kind: "prose" as const, lines: [paragraph.lines[0]!.slice(cut)], notes: [] }, ...before.paragraphs.slice(p + 1)];
    before.paragraphs.splice(p, Infinity, ...(cut > 0 ? [{ ...paragraph, lines: [paragraph.lines[0]!.slice(0, cut).trimEnd()] }] : []));
    if (out[n - 1]) out[n - 1]!.paragraphs.unshift(...moved);
    else if (out.length === n - 1) out.push({ n: String(n), paragraphs: moved });
    else throw new Error(`Gummere ${at}: no section ${n} to open`);
    used.add(at);
  }
  return out;
}

/** Throws unless every English split was made. */
export function checkEnglishSplits(used: ReadonlySet<string>): void {
  const unused = Object.keys(ENGLISH_SPLITS).filter((at) => !used.has(at));
  if (unused.length) throw new Error(`Seneca: ENGLISH_SPLITS not used: ${unused.join(", ")}`);
}
