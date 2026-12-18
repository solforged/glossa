// The works of Bogdanov's Empiriomonism and Tektology for the Russian Radical Thought reader
// (corpora/rus/russian-radicals/build.ts): the rows from lib/works.ts, read from the pinned FB2 archives against the vendored
// UDPipe 2 CoNLL-U, their words repaired by LEMMA_ALIASES and MORPH_FIXES.
import type { Words } from "../../../../scripts/core/udpipe-reader";
import { bogdanovWorks } from "./lib/works";

/** Small table repairing UDPipe lemmatization quirks (e.g. pluralia tantum путы, fleeting vowel мох, Ле-Шателье). */
export const LEMMA_ALIASES: Readonly<Record<string, string>> = {
  "пут": "путы",
  "мх": "мох",
  "ле-шателое": "Ле-Шателье",
  "ле-шатяеуье": "Ле-Шателье",
  "ле-шатьть": "Ле-Шателье",
};
/**
 * UDPipe feature errors by lemma: [wrong, right] in the feature string. Мах is Ernst Mach, tagged a zoonym; the пол of
 * «полвека», which UDPipe splits off, is a fraction, not a Roman numeral.
 */
const MORPH_FIXES: Readonly<Record<string, readonly [string, string]>> = {
  "Мах": ["NameType=Zoo", "NameType=Prs"],
  "пол": ["NumForm=Roman|", ""],
};

export const works = (words: Words) =>
  bogdanovWorks(words.repairing(({ lemma, morph }) => {
    const fix = MORPH_FIXES[lemma];
    return { lemma: LEMMA_ALIASES[lemma] ?? lemma, morph: fix ? morph.replace(fix[0], fix[1]) : morph };
  }));
