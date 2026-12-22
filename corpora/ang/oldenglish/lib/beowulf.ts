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

/**
 * What happens in the opening lines ("") and in each numbered fitt after them, by the manuscript’s number as Slade
 * prints it; the manuscript has no number XXIV.
 */
const FITTS: Readonly<Record<string, string>> = {
  "": "Scyld Scefing’s reign and ship burial",
  I: "Heorot is built, and Grendel hears the singing",
  II: "Grendel’s raids on Heorot",
  III: "Beowulf sails to Denmark",
  IIII: "The coast guard lets the Geats land",
  V: "Wulfgar announces them at Heorot",
  VI: "Beowulf asks to fight Grendel",
  VII: "Hrothgar’s welcome and the feast",
  VIII: "Unferth taunts Beowulf about Breca",
  VIIII: "Beowulf’s answer; Wealhtheow bears the cup",
  X: "Beowulf waits for Grendel unarmed",
  XI: "Grendel comes, and Beowulf grips him",
  XII: "Grendel loses his arm and flees",
  XIII: "Rejoicing; the tales of Sigemund and Heremod",
  XIIII: "Hrothgar’s thanks; Beowulf tells of the fight",
  XV: "The feast and Hrothgar’s gifts",
  XVI: "The lay of Finnsburh: Hnæf’s funeral",
  XVII: "Finnsburh: Hengest’s revenge; Wealhtheow’s cup",
  XVIII: "The great neck-ring; Wealhtheow’s plea",
  XVIIII: "Grendel’s mother carries off Æschere",
  XX: "Hrothgar describes the monsters’ mere",
  XXI: "The ride to the mere; Unferth lends Hrunting",
  XXII: "The fight under the water",
  XXIII: "The giant sword; Grendel’s head brought back",
  XXV: "Beowulf gives the hilt; Hrothgar on Heremod",
  XXVI: "Hrothgar’s warning against pride",
  XXVII: "Beowulf takes leave of Hrothgar",
  XXVIII: "The voyage home; Hygd and Modthryth",
  XXVIIII: "At Hygelac’s court: Freawaru and Ingeld",
  "[XXX]": "Ingeld’s feud foreseen; the fights retold",
  XXXI: "Gifts to Hygelac; Beowulf as king; the dragon",
  XXXII: "The thief, the hoard and its last guardian",
  XXXIII: "The dragon burns the land",
  XXXIIII: "Beowulf at the barrow recalls King Hrethel",
  XXXV: "The Swedish wars; the fight begins",
  XXXVI: "Wiglaf comes to his lord’s side",
  XXXVII: "The dragon is slain; Beowulf’s wound",
  XXXVIII: "The treasure; Beowulf’s last words and death",
  XXXVIIII: "Wiglaf rebukes those who fled",
  XL: "A messenger foretells war: Ravenswood",
  XLI: "Ravenswood: the death of Ongentheow",
  XLII: "The curse on the gold; the hoard carried out",
  XLIII: "Beowulf’s funeral",
};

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
  const outline = [{ id: lines[0]!.id, heading: "" }, ...lines.filter((line) => line.heading)].map(({ id, heading }) => {
    const text = FITTS[heading!];
    if (text === undefined) throw new Error(`No title for fitt ${heading}`);
    return { cite: id, num: heading!, text };
  });
  return { slug: "beowulf", rows, analyses: analyses.list, notes: {}, intro: INTRO, outline };
}
