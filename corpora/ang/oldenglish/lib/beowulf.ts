import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Piece, Row, Work } from "../../../../scripts/core/types";
import { BEOWULF_URL } from "../sources";
import type { BeowulfWords } from "./beowulf-words";
import type { SladeLine } from "./slade";

const CAESURA = " ... ";
const WORD = /(\p{L}[\p{L}\p{M}]*(?:[-’']\p{L}[\p{L}\p{M}]*)*|&)/gu;
const INTRO = [
  "<i>Beowulf</i> is an anonymous Old English poem set among the Danes and Geats. Beowulf comes to the aid of " +
    "the Danish king Hrothgar, whose hall is attacked by Grendel. Long afterwards, as king of the Geats, he faces " +
    "a dragon. The poem survives in a single manuscript, now British Library, Cotton MS Vitellius A XV.",
  `The Old English text and facing translation are from <a href="${BEOWULF_URL}">Benjamin Slade’s edition</a> ` +
    '(22 June 2022), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. The spacing is adapted ' +
    "for this reader; the gap within a line separates its two half-lines. Each row can be cited by line number.",
  "Bracketed dots mark the missing half-lines 2228b and 2230a and the wholly missing line 2229. Slade’s marginal " +
    "number 1593 is a misprint for 1594; the standard line numbers are used here.",
  'The word panel gives a lemma and grammar for every word. It uses line-specific grammatical evidence from Kevin ' +
    'Kiernan’s <a href="https://ebeowulf.uky.edu/eBeowulf/"><i>Electronic Beowulf</i>, fifth edition (2026)</a>, ' +
    "with local annotations where the editions differ or the glossary does not resolve the form. Some grammatical " +
    "features admit more than one value. The glossary’s definitions are not reproduced here.",
  'Start with <a href="#/oldenglish/read/beowulf?cite=26">Scyld’s ship burial, lines 26–52</a>. The Danes lay their ' +
    "king in a ship with arms and treasure and let the sea carry him away. This scene retains its separately reviewed readings.",
];

export function buildBeowulf(lines: readonly SladeLine[], words: BeowulfWords): Work {
  const analyses = new AnalysisTable();
  const rows = lines.map(({ id, ang, en, heading }): Row => {
    const pieces: Piece[] = [];
    const halves = ang.split(CAESURA).map((text) => text.split(WORD));
    const surfaces = halves.flatMap((parts) => parts.filter((_, i) => i % 2 === 1));
    const readings = words.line(id, surfaces);
    let ordinal = 0;
    for (const [half, parts] of halves.entries()) {
      if (half > 0) pieces.push(CAESURA);
      for (const [i, part] of parts.entries()) {
        if (!part) continue;
        if (i % 2 === 0) {
          pieces.push(part);
          continue;
        }
        const reading = readings[ordinal++];
        if (!reading) continue; // The build reports all missing readings together before returning any rows.
        const ids = reading.analyses.map((analysis) => analyses.add(analysis));
        pieces.push(reading.gloss ? [part, ids, 0, reading.gloss] : [part, ids]);
      }
    }
    return {
      id,
      sides: {
        ang: [
          ...(heading ? [{ key: `fitt-${id}`, kind: "head" as const, lines: [[heading]] }] : []),
          {
            key: `ang-${id}`, kind: "stanza", lines: [pieces], firstLine: Number(id),
            ...(halves.length > 1 ? { hemistichs: true } : {}),
          },
        ],
        en: [{ key: `en-${id}`, kind: "stanza", stichic: true, lines: [en] }],
      },
    };
  });
  words.finish();
  return { slug: "beowulf", rows, analyses: analyses.list, notes: {}, intro: INTRO };
}
