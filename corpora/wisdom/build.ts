import { join } from "node:path";
import { READING_GLOSSARY } from "../../packs/reading-glossary";
import { AnalysisTable } from "../../scripts/core/analyses";
import { esc } from "../../scripts/core/html";
import { readPinned } from "../../scripts/core/pins";
import type { Piece, Row, Work } from "../../scripts/core/types";
import type { LanguagePack } from "../../src/lang/types";
import type { DictHit } from "../../src/lib/dict";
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
  glossary: Record<string, [lemma: string, morphology: string, gloss: string]>;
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

// Match the exact surface (including combining marks and internal Persian half-spaces), not the search fold:
// homographs folded together for search need not share a reading. Unglossed stretches stay ordinary text.
const word = /\p{L}[\p{L}\p{M}]*(?:[\u200C\u200D][\p{L}\p{M}]+)*/gu;

export async function buildWisdom(site: ReaderSite, pack: LanguagePack, editions: ReadonlyMap<string, Edition>): Promise<{
  works: Work[];
  dict: Map<string, DictHit>;
  glosses: Map<string, string>;
  summary: string[];
}> {
  const dict = new Map<string, DictHit>();
  const glosses = new Map<string, string>();
  const works: Work[] = [];
  const summary: string[] = [];
  for (const { slug } of site.works) {
    const edition = slug === "tafhim" ? await loadTafhim(pack.code) : editions.get(slug);
    if (!edition) throw new Error(`${slug}: missing edition`);
    const table = new AnalysisTable();
    const readings = new Map<string, number>();
    for (const [surface, [lemma, morph, gloss]] of Object.entries(edition.glossary)) {
      if (!lemma || !gloss?.trim()) throw new Error(`${slug}: missing reading for ${surface}`);
      pack.describeMorph(morph); // A word panel must know how to display each analysis.
      readings.set(surface, table.add([lemma, morph, "e"]));
      if (!glosses.has(lemma)) glosses.set(lemma, gloss);
      const key = pack.fold(lemma);
      let hit = dict.get(key);
      if (!hit) dict.set(key, hit = { entries: { [READING_GLOSSARY.id]: [] } });
      hit.entries[READING_GLOSSARY.id]!.push({ head: surface, sections: [{ senses: [{ gloss: esc(gloss) }] }] });
    }

    const used = new Set<string>();
    function pieces(line: string): Piece[] {
      const parts: Piece[] = [];
      let cursor = 0;
      for (const { 0: surface, index } of line.matchAll(word)) {
        const analysis = readings.get(surface);
        if (analysis === undefined) continue;
        if (index > cursor) parts.push(line.slice(cursor, index));
        parts.push([surface, [analysis], 0, edition!.glossary[surface]![2]]);
        used.add(surface);
        cursor = index + surface.length;
      }
      if (cursor < line.length) parts.push(line.slice(cursor));
      return parts;
    }

    const { rows, notes } = "compose" in edition ? edition.compose(pieces) : englishFacing(edition, pack.code, pieces, slug);
    if (!rows.length) throw new Error(`${slug}: no readings`);
    for (const surface of readings.keys()) if (!used.has(surface)) throw new Error(`${slug}: glossary form absent from text: ${surface}`);
    const intro = [esc(edition.source), edition.links.map(({ url, label }) =>
      `<a href="${esc(new URL(url).href).replaceAll('"', '&quot;')}">${esc(label)}</a>`).join(" · ")];
    works.push({ slug, rows, intro, notes, analyses: table.list });
    summary.push(`${slug}: ${rows.length} aligned passages; ${used.size} glossed forms`);
  }
  return { works, dict, glosses, summary };
}
