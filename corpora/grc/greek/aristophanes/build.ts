// Builds Aristophanes for the Ancient Greek reader (corpora/grc/greek/build.ts) from GLAUx (lib/glaux-text.ts), each
// play beside a published English translation laid speech by speech (english.ts), a speech or a run of speeches per
// row, each turn under its speaker, and the parts of the play (prologue, parodos, …) as its contents.
import { join } from "node:path";
import { buildGlauxText, glauxTextLemmas, type GlauxTextCollection } from "../lib/glaux-text";
import type { GlauxWord } from "../../../../packs/grc/build/glaux";
import { cached } from "../common";
import { align, greekTurns, gutenbergSpeeches, perseusSpeeches, translationOf, type Cast } from "./english";
import { LEMMA_FIXES, NO_ENTRY } from "./lemmas";
import { PLAYS } from "./plays";
import { aristophanes } from "./site";
import { ENGLISH, glauxFile, type AristophanesWork } from "./sources";

/** Perseus's slips that give a speech to no one: dr. for pr. (Ach. 108), dis. for ais. (Ran. 1431). */
const MISNAMED: Readonly<Record<string, string>> = { "Δρ": "Πρέσβυς", "Δις": "Αἰσχύλος" };
/** Line numbers GLAUx garbles (Eccl. 998–999). */
const LINES: Readonly<Record<string, string>> = { "9998": "998", "9999": "999" };

const read = cached("aristophanes");

/** The edition's text and speakers as GLAUx should give them. */
export function repairTokens(tokens: GlauxWord[]): void {
  // The closing marks of quotations whose opening marks are lost (;’), which would read as words for their ʼ.
  for (let i = tokens.length - 1; i >= 0; i--) if (tokens[i]!.form === "’") tokens.splice(i, 1);
  // γρᾳδίων (Wealth 536), split at its iota and tagged as two words.
  const split = tokens.findIndex((token, i) => token.form === "γραι" && tokens[i + 1]?.form === "·δίων");
  if (split >= 0) {
    Object.assign(tokens[split]!, { form: "γρᾳδίων", lemma: "γραίδιον", postag: "n-p---ng-" });
    tokens.splice(split + 1, 1);
  }
  for (const token of tokens) {
    token.form = token.form.replace(/^([;·])’$/u, "$1");
    // A line shared between speakers or divided into cola is numbered "35b": it is line 35.
    token.line = LINES[token.line] ?? token.line.replace(/[a-z]+$/u, "");
    // A cue lost in the Ecclesiazusae's gap (1167) is the chorus's.
    const speaker = token.speaker?.trim() ?? "Χορός";
    token.speaker = MISNAMED[speaker] ?? speaker;
  }
}

const ARISTOPHANES: GlauxTextCollection = {
  id: "aristophanes",
  noteKey: "tr",
  works: aristophanes.works.map((info) => {
    const slug = info.slug as AristophanesWork;
    const { cast, book, pins, joined = [], added = [], parts } = PLAYS[slug];
    return {
      info, glaux: glauxFile(slug), verse: true as const, parts,
      english: async (tokens) => {
        const breaks = new Set(parts.map(([line]) => line));
        const turns = greekTurns(tokens, breaks);
        for (const turn of turns) {
          if (joined.some(([first, last]) => turn.line > first && turn.line <= last)) turn.opensLine = false;
        }
        const edition = await read(ENGLISH[slug]);
        const speeches = book
          ? gutenbergSpeeches(edition, book, Object.keys(cast), info.abbr)
          : perseusSpeeches(edition, info.abbr);
        for (const { before, speaker, text } of added) {
          const at = speeches.findIndex((speech) => speech.paragraphs[0]!.startsWith(before));
          if (at < 0) throw new Error(`${info.abbr}: no speech opens ${JSON.stringify(before)}`);
          speeches.splice(at, 0, { speaker, paragraphs: [text] });
        }
        return translationOf(turns, speeches, align(turns, speeches, cast, pins, new Set([...breaks].map(Number)), info.abbr));
      },
    };
  }),
  repairText: (_file, tokens) => repairTokens(tokens),
  LEMMA_FIXES,
  NO_ENTRY,
  // The cues GLAUx misspells: breathings and accents lost or misplaced, and two spellings of one name.
  SPEAKERS: {
    "Χορὸς": "Χορός", "Ἐυελπίδης": "Εὐελπίδης", "Ερμῆς": "Ἑρμῆς", "Αμυνίας": "Ἀμυνίας", "Αρτόπωλις": "Ἀρτόπωλις",
    "Παίς": "Παῖς", "Ἄιακος": "Αἰακός", "Θεραπαίνα": "Θεράπαινα", "Θωρακόπωλης": "Θωρακοπώλης", "Ὄρνις Τις": "Ὄρνις τις",
    "Αἰσχύλος καί Εὐριπίδης": "Αἰσχύλος καὶ Εὐριπίδης", "γέρων": "Γέρων",
  },
  // Half-words of broken speech and foreigners' words tagged as punctuation or unknown (u, z), and adjectives and an
  // oath particle tagged as pronouns the edition's tag set has no type for.
  TAG_FIXES: {
    "557.101177815": ["u--------", "c--------"], "554.101230173": ["u--------", "c--------"],
    "728.101189242": ["z--------", "c--------"], "319.101236999": ["z--------", "d--------"],
    "797.101241685": ["z--------", "r--------"], "586.101200457": ["p-s---cd-", "g--------"],
    "192.101173876": ["p-s---na-", "a-s---na-"], "883.101180844": ["p-s---mv-", "a-s---mv-"],
    "597.101209955": ["p-s---na-", "a-s---na-"], "598.101209958": ["p-s---nn-", "a-s---nn-"],
  },
};

export const lemmas = (): Promise<Set<string>> => glauxTextLemmas(ARISTOPHANES);
export const build = () => buildGlauxText(ARISTOPHANES);
