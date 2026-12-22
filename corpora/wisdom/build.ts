import { join } from "node:path";
import { AnalysisTable } from "../../scripts/core/analyses";
import { esc } from "../../scripts/core/html";
import { readPinned } from "../../scripts/core/pins";
import type { Piece, Row, Work } from "../../scripts/core/types";
import type { ReaderSite } from "../../src/sites/types";
import { loadTafhim } from "../tafhim/edition";

export interface Edition {
  source: string;
  links: { label: string; url: string }[];
  rows: {
    id: string;
    original: string;
    english: string;
    kind?: "stanza";
    speaker?: string | [source: string, english: string];
    note?: string;
  }[];
  /** Words with a reading of their own here, by written form: its gloss shows as the word's meaning in context. */
  glossary: Record<string, [lemma: string, morphology: string, gloss: string]>;
}

/** A source line as its tagger read it: the line, and its pieces with their words' analyses added to `table`. */
export interface TaggedLine {
  text: string;
  pieces(table: AnalysisTable): Piece[];
}

/** A local edition checked in with its English. Neither building nor verifying needs network access. */
export async function loadEditions(dir: string, pins: Record<string, string>): Promise<Map<string, Edition>> {
  const editions = new Map<string, Edition>();
  for (const [slug, sha] of Object.entries(pins)) {
    const path = join(dir, "data", `${slug}.json`);
    editions.set(slug, JSON.parse(await readPinned(path, sha, path)) as Edition);
  }
  return editions;
}

function englishFacing(edition: Edition, code: string, pieces: (line: string) => Piece[], slug: string): Pick<Work, "rows" | "notes"> {
  let section = -1, unit = 0;
  const notes: Record<string, string> = {};
  const rows = edition.rows.map(({ id, original, english, kind, speaker, note }): Row => {
    const [s, u] = id.split(".").map(Number);
    if (!/^\d+\.[1-9]\d*$/u.test(id) || s! < section || u !== (s === section ? unit + 1 : 1)
      || !original.trim() || !english.trim()) throw new Error(`${slug}: empty or out-of-sequence passage ${id}`);
    section = s!; unit = u!;
    const [srcSpeaker, enSpeaker] = Array.isArray(speaker) ? speaker : [speaker, speaker];
    if (speaker !== undefined && (!srcSpeaker?.trim() || !enSpeaker?.trim())) {
      throw new Error(`${slug}: empty speaker cue on passage ${id}`);
    }
    if (note !== undefined) {
      if (!note.trim()) throw new Error(`${slug}: empty note on passage ${id}`);
      notes[id] = note.split("\n").map(p => `<p>${esc(p)}</p>`).join("");
    }
    return { id, sides: {
      [code]: [{ key: id, kind: kind ?? "prose", ...(srcSpeaker ? { speaker: srcSpeaker } : {}), lines: original.split("\n").map(pieces) }],
      en: [{ key: id, kind: kind ?? "prose", ...(enSpeaker ? { speaker: enSpeaker } : {}), ...(note ? { notes: [id] } : {}), lines: english.split("\n") }],
    } };
  });
  return { rows, notes };
}

/** A work's edition, and `compose`, which lays out its rows, asking `pieces` for each source line in reading order. */
async function open(slug: string, code: string, editions: ReadonlyMap<string, Edition>) {
  const edition = slug === "tafhim" ? await loadTafhim(code) : editions.get(slug);
  if (!edition) throw new Error(`${slug}: missing edition`);
  const compose = (pieces: (line: string) => Piece[]): Pick<Work, "rows" | "notes"> =>
    "compose" in edition ? edition.compose(pieces) : englishFacing(edition, code, pieces, slug);
  return { edition, compose };
}

/** The source-language lines of a work, in reading order: what its tagger is run over. */
export async function sourceLines(slug: string, code: string, editions: ReadonlyMap<string, Edition>): Promise<string[]> {
  const lines: string[] = [];
  (await open(slug, code, editions)).compose((line) => {
    lines.push(line);
    return [line];
  });
  return lines;
}

export async function buildWisdom(site: ReaderSite, code: string, editions: ReadonlyMap<string, Edition>,
  tagged: (slug: string) => Promise<TaggedLine[]>,
): Promise<{ works: Work[]; glosses: Map<string, string>; summary: string[] }> {
  /** The reading gloss of a lemma that stands alone as a glossed word, for a lemma no dictionary defines. */
  const glosses = new Map<string, string>();
  const works: Work[] = [];
  const summary: string[] = [];
  for (const { slug } of site.works) {
    const lines = await tagged(slug);
    const { edition, compose } = await open(slug, code, editions);
    const table = new AnalysisTable();
    const used = new Set<string>();
    let at = 0;
    const { rows, notes } = compose((text) => {
      const line = lines[at++];
      if (line?.text !== text) {
        throw new Error(`${slug}: line ${at} of the annotation is ${JSON.stringify(line?.text)}, of the text ${JSON.stringify(text)}`);
      }
      return line.pieces(table).map((piece) => {
        if (typeof piece === "string" || !Object.hasOwn(edition.glossary, piece[0])) return piece;
        const [surface, ids] = piece;
        const gloss = edition.glossary[surface]![2];
        if (!gloss?.trim()) throw new Error(`${slug}: missing reading for ${surface}`);
        used.add(surface);
        const lemma = table.list[ids[0]!]![0];
        if (ids.length === 1 && !glosses.has(lemma)) glosses.set(lemma, gloss);
        return [surface, ids, 0, gloss];
      });
    });
    if (!rows.length) throw new Error(`${slug}: no readings`);
    if (at !== lines.length) throw new Error(`${slug}: the annotation has ${lines.length} lines, the text ${at}`);
    for (const surface of Object.keys(edition.glossary)) if (!used.has(surface)) throw new Error(`${slug}: glossary form absent from text: ${surface}`);
    // Each right-to-left phrase on its own, so that a list of them ("خد, حص, س") keeps the order of the sentence.
    const isolated = (text: string) => esc(text).replace(/[\u0590-\u08ff]+(?: [\u0590-\u08ff]+)*/g, "<bdi>$&</bdi>");
    const intro = [isolated(edition.source), edition.links.map(({ url, label }) =>
      `<a href="${esc(new URL(url).href).replaceAll('"', '&quot;')}">${isolated(label)}</a>`).join(" · ")];
    works.push({ slug, rows, intro, notes, analyses: table.list });
    summary.push(`${slug}: ${rows.length} aligned passages; ${used.size} glossed forms`);
  }
  return { works, glosses, summary };
}
