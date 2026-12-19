// The first four collections use per-work TSVs and note markers. Meyer keeps a
// single page inventory, with the bilingual notes in the reading order.
import { GERMAN } from "../../../../packs/deu/build/reader";
import type { Work } from "../../../../scripts/core/types";
import { tsvConlluWorks, type Words } from "../../../../scripts/core/udpipe-reader";
import { DATA } from "../fetch";
import { meyerWorks } from "../meyer/works";
import { site } from "../site";
import { CONLLU_SHA, WORK_SLUGS } from "../sources";

const NOTE_ID = /^\d+-(\d+|\*+)$/u;
const NOTE_MARK = /\{(\d+-(?:\d+|\*+))\}/gu;
/** Collections whose German prints a note's number bare ("62 Für die belege"), not as "1)". */
const BARE_NOTE_NUMBERS: Readonly<Record<string, true>> = { usener: true };
const COLLECTION_BY_SLUG = new Map(site.works.map((w) => [w.slug, w.collection]));

export async function altertumWorks(words: Words): Promise<Work[]> {
  const works = await tsvConlluWorks({
    language: GERMAN,
    dataDir: DATA,
    slugs: WORK_SLUGS,
    noteId: NOTE_ID,
    noteMark: NOTE_MARK,
    formatNoteLabel: (label, slug) => (BARE_NOTE_NUMBERS[COLLECTION_BY_SLUG.get(slug)!] ? label : `${label})`),
    conlluSha: CONLLU_SHA,
  }, words);
  works.push(...await meyerWorks(words));
  return works;
}
