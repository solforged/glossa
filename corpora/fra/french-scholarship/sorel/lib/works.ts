// The rows of La Ruine du monde antique, from the pinned French source TSVs, checked against UDPipe 2 CoNLL-U, paired
// with English and the footnotes of Sorel and Berth marked as {<id>}.
import { FRENCH } from "../../../../../packs/fra/build/reader";
import type { Work } from "../../../../../scripts/core/types";
import { tsvConlluWorks, type Words } from "../../../../../scripts/core/udpipe-reader";
import { DATA } from "../fetch";
import { CONLLU_SHA, SOURCE_SHA, WORK_SLUGS } from "../sources";

const NOTE_ID = /^(?:\d+|[ivxlc]+)-(\d+)$/u;
export const NOTE_MARK = /\{((?:\d+|[ivxlc]+)-\d+)\}/gu;

export const sorelWorks = (words: Words): Promise<Work[]> =>
  tsvConlluWorks({
    language: FRENCH,
    dataDir: DATA,
    slugs: WORK_SLUGS,
    noteId: NOTE_ID,
    noteMark: NOTE_MARK,
    formatNoteLabel: (label) => `(${label})`,
    sourceSha: SOURCE_SHA,
    conlluSha: CONLLU_SHA,
  }, words);
