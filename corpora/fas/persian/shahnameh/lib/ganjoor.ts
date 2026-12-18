// Reads the story's couplets from Ganjoor's JSON export (one file per section, sources.ts GANJOOR). A section's `Verses`
// are its hemistichs in order: VOrder counts them from 1, CoupletIndex numbers the couplets from 0 within the section, and
// Position alternates Right (the first hemistich) and Left (the second). Strict: anything else throws, so a change in the
// export's shape is noticed rather than misread.
//
// Couplets are numbered through the story from 1, in Ganjoor's order (the CoNLL-U's sent_id), and within their section
// (k), which with the section is the reader's citation: Soh. 5.12 is sh5's twelfth couplet, as on ganjoor.net.
import { join } from "node:path";
import { readPinned } from "../../../../../scripts/core/pins";
import { GANJOOR, SECTIONS, type Section } from "../sources";

export interface Couplet {
  /** Number in the story, from 1. */
  n: number;
  section: Section;
  /** Number within Ganjoor's section, from 1. */
  k: number;
  /** The two hemistichs as Ganjoor prints them. */
  hemistichs: [string, string];
}

interface Verse {
  VOrder: number;
  Position: string;
  Text: string;
  CoupletIndex: number;
}

/** The text of a couplet as the CoNLL-U's # text has it: the two hemistichs joined by " ... ". */
export const coupletText = (couplet: Couplet): string => couplet.hemistichs.join(" ... ");

/** Every couplet of the story, from the pinned files in `dir` (fetch.ts's cache). */
export async function readCouplets(dir: string): Promise<Couplet[]> {
  const couplets: Couplet[] = [];
  for (const section of SECTIONS) {
    const json = JSON.parse(await readPinned(join(dir, `${section}.json`), GANJOOR.sha256[section], `ganjoor/${section}.json`)) as { Verses: Verse[] };
    const verses = json.Verses;
    if (!verses.length || verses.length % 2) throw new Error(`${section}: ${verses.length} hemistichs, not a whole number of couplets`);
    verses.forEach((verse, i) => {
      const position = i % 2 ? "Left" : "Right";
      if (verse.VOrder !== i + 1 || verse.Position !== position || verse.CoupletIndex !== Math.floor(i / 2)) {
        throw new Error(`${section}: hemistich ${i + 1} is VOrder ${verse.VOrder}, ${verse.Position}, couplet ${verse.CoupletIndex}`);
      }
      if (verse.Text !== verse.Text.trim() || !verse.Text || /\s{2}|\.\.\./u.test(verse.Text)) {
        throw new Error(`${section}: hemistich ${i + 1} has stray spacing or an ellipsis: ${JSON.stringify(verse.Text)}`);
      }
    });
    for (let i = 0; i < verses.length; i += 2) {
      couplets.push({ n: couplets.length + 1, section, k: i / 2 + 1, hemistichs: [verses[i]!.Text, verses[i + 1]!.Text] });
    }
  }
  return couplets;
}

/** Each section's title, as Ganjoor prints it after "بخش <n> - ". */
export async function readTitles(dir: string): Promise<Map<Section, string>> {
  const titles = new Map<Section, string>();
  for (const [i, section] of SECTIONS.entries()) {
    const { Title } = JSON.parse(await readPinned(join(dir, `${section}.json`), GANJOOR.sha256[section], `ganjoor/${section}.json`)) as { Title: string };
    const prefix = `بخش ${(i + 1).toLocaleString("fa-IR")} - `;
    if (!Title.startsWith(prefix)) throw new Error(`${section}: the title ${JSON.stringify(Title)} does not begin ${JSON.stringify(prefix)}`);
    titles.set(section, Title.slice(prefix.length));
  }
  return titles;
}
