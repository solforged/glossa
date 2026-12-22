// The French words of Michelet: UDPipe 2 reads each printed line (tools/tag.ts), and the reader shows its words over the
// line's own text. A few passages also carry hand-written notes on what a word means where it stands.
import type { Sentence } from "../../../scripts/core/conllu";
import type { TagParagraph } from "../../../scripts/core/udpipe";
import type { Words } from "../../../scripts/core/udpipe-reader";
import type { AnalysisTable } from "../../../scripts/core/analyses";
import type { Piece } from "../../../scripts/core/types";
import { pack } from "../../../packs/fra";
import type { extractVolume } from "./volume";

const NOTE_CALL = /\[\d+\]/gu;
const TRAILING_PUNCTUATION = /\p{P}+$/u;
/**
 * A number written in figures, which the reader leaves as text: Arabic, or Roman up to LXXXIX with an ordinal ending if
 * any (beyond it the letters also spell words and abbreviations: MM., DIX).
 */
export const NUMERAL = /^(?:\d.*|(?:[IVX]|(?=[IVXL]{2})(?:XL|L?X{0,3})(?:IX|IV|V?I{0,3}))(?:er|re|e|ère|ème|me)?)$/u;

/**
 * A printed line as the tagger reads it: without its note calls, with its dashes spaced, since UD_French-GSD reads
 * "Romains.—Les" as one word, and in NFC, which the service returns (the edition types a few Greek letters otherwise).
 */
export const taggerText = (line: string): string =>
  line.normalize("NFC").replace(NOTE_CALL, "").replace(/[—–]/gu, " $& ").replace(/\s+/gu, " ").trim();

/** The paragraphs the tagger reads for a tome: the distinct printed lines of its rows, in print order. */
export function taggerParagraphs(volume: ReturnType<typeof extractVolume>): TagParagraph[] {
  const lines = volume.flatMap(section => section.rows.flatMap(row => row.fr.split("\n").map(taggerText)));
  return [...new Set(lines.filter(Boolean))].map((text, i) => ({ n: i + 1, text }));
}

type Context = { before?: string; after?: string };
type Note = [gloss: string, ...forms: [surface: string, context?: Context][]];

// The contextual notes on the first nine paragraphs of the 1869 preface and the first three of Celtes et Ibères.
const notes: Note[] = [
  // Préface de 1869
  ["work (here, Michelet’s history as a whole)", ["œuvre"]],
  ["requiring great effort", ["laborieuse"]],
  ["flash; l’éclair de Juillet evokes the sudden illumination of the July Revolution of 1830",
    ["éclair", { after: " de Juillet" }]],
  ["to catch sight of; j’aperçus la France: I caught sight of France", ["aperçus", { before: "j'" }]],
  ["annals: chronological records, as opposed here to a history that interprets events", ["annales"]],
  ["to encompass; embrasser du regard: to take in as a whole at a glance", ["embrassée", { after: " du regard" }]],
  ["to see; je la vis: I saw her", ["vis", { before: "je la " }]],
  ["discerning, sound in judgment", ["judicieux"]],
  ["view; vues d’ensemble: broad views of the whole", ["vues", { after: " d'ensemble" }]],
  ["ne … guère: hardly, not much, or rarely", ["guère"]],
  ["scholarly, based on learned research", ["érudites"]],
  ["original, earliest; sources primitives: original sources", ["primitives"]],
  ["unpublished (here, of archival sources)", ["inédites"]],
  ["a group of distinguished people; Michelet spells it pléïade", ["pléïade"], ["pléiade"]],
  ["brilliance, distinction; jeter un grand éclat: to shine brilliantly", ["éclat"]],
  ["to consider, look at from a particular point of view", ["envisagea"]],
  ["customs, ways of life", ["mœurs"]],
  ["to arise, spring up", ["surgissent"]],
  ["to clarify, make clear", ["éclaircir"]],
  ["to hide from view, conceal (the harmony of the whole)", ["dérober"]],
  ["paramount, taking precedence over everything else", ["souveraine"]],
  ["ne … qu’autant que: only insofar as, only to the extent that",
    ["autant", { before: "qu'", after: " qu'elle est complète" }]],
  ["interdependent; each organ depends on the others", ["solidaires"]],
  ["to presuppose, require; se supposent l’une l’autre: depend on one another", ["supposent", { before: "se " }]],
  ["interplay, the way the various forces act on one another", ["jeu", { after: " de tout cela" }]],
  ["to seem; ne parut pas troublé: did not seem daunted", ["parut"]],
  ["sketch, preliminary study (here, Géricault’s sketches after works in the Louvre)", ["ébauches"]],
  ["to grasp, take in what one sees", ["saisissant"]],
  ["to make something one’s own", ["appropriant", { before: "s'" }]],
  ["to have; eût tenu or eût songé: would have kept or considered; n’eussent-ils …: even if they had …",
    ["eût"], ["eussent", { after: "-ils" }]],
  ["one’s word, promise; tenir parole: to keep one’s word", ["parole", { before: "tenu " }]],
  ["frenzy, fierce passion", ["furies"]],
  ["resurrection, bringing back to life (not mere reconstruction of the past)", ["résurrection"]],
  ["whole, complete in all its aspects", ["intégrale"]],
  ["to think of, contemplate; n’y eût songé: would have given it no thought", ["songé"]],

  // Celtes et Ibères
  ["Gallic, of the ancient Gauls", ["gallique"]],
  ["quick, ready; prompte au combat: quick to fight", ["prompte"]],
  ["malice, ill will", ["malignité"]],
  ["cunning, trickery", ["ruse"]],
  ["end; venir à bout de quelqu’un: to get the better of someone", ["bout", { before: "vient aisément à " }]],
  ["capable of improvement or development", ["perfectible"]],
  ["Gall (not “Gaul”); Michelet uses Galls here as another name for the Celts, distinct from Gaulois (“Gauls”)", ["Galls"]],
  ["greed, eagerness for gain", ["avidité"]],
  ["drive, initial impetus", ["élan"]],
  ["breath; peu d’haleine suggests little stamina", ["haleine"]],
  ["conceited, full of themselves (of the men, not the earlier vain désir)", ["vains"]],
  ["to stand one’s ground, hold out; qui tînt devant eux: that could withstand them", ["tînt"]],
  ["terror, intense fright", ["effroi"]],
  ["to thunder (of the sky)", ["tonnait"]],
  ["ablaze, on fire", ["embrasé"]],
  ["bargain; faire bon marché de sa vie: to set little store by one’s life", ["marché", { before: "meilleur " }]],
  ["raised platform", ["estrade"]],
  ["thigh, hind leg (of the meat served at the feast)", ["cuisse"]],
  ["will, consent; bon gré, mal gré: whether willing or not", ["gré"]],
  ["forced recruitment or seizure; faire la presse des étrangers: to round up strangers by force",
    ["presse", { before: "faisaient la " }]],
  ["figure of speech, rhetorical turn", ["figures", { before: "abondants en " }]],
  ["comically; burlesquement graves: so solemn as to be comical", ["burlesquement"]],
  ["guttural, produced in the throat", ["gutturale"]],
  ["to go, march; marcher sur quelqu’un: to advance on someone", ["marchât"]],
  ["formal order or warning (here, to keep silent)", ["sommation"]],
  ["to be able to; de façon qu’il ne pût porter le reste: so that he could not wear the rest", ["pût"]],
];

const noteByForm = new Map<string, { gloss: string; context?: Context }>();
for (const [gloss, ...forms] of notes) {
  for (const [surface, context] of forms) noteByForm.set(pack.fold(surface), { gloss, ...(context ? { context } : {}) });
}
const contextKey = (text: string) => pack.fold(text).replace(/\s+/gu, " ");

/** The note on the word at [start, end) of a line, if the words around it are those the note was written for. */
function noteOn(line: string, start: number, end: number): string | undefined {
  const note = noteByForm.get(pack.fold(line.slice(start, end)));
  if (!note) return;
  const { before, after } = note.context ?? {};
  if (before && !contextKey(line.slice(0, start)).endsWith(contextKey(before))) return;
  if (after && !contextKey(line.slice(end)).startsWith(contextKey(after))) return;
  return note.gloss;
}

/**
 * A printed line as pieces: the tagger's words over the line's own characters, so the text is the edition's to the
 * letter and its note calls stay plain. `annotated` adds the contextual notes.
 */
export function linePieces(
  line: string,
  tagged: ReadonlyMap<string, readonly Sentence[]>,
  words: Words,
  table: AnalysisTable,
  annotated = false,
): Piece[] {
  const text = taggerText(line);
  if (!text) return [line];
  const sentences = tagged.get(text);
  if (!sentences) throw new Error(`Line not tagged (run tools/tag.ts): ${line.slice(0, 100)}`);
  // The line as the tagger's words are found in it: NFC as they are (letter for letter here, so positions hold),
  // and its calls masked so that no word is found inside one.
  const search = line.normalize("NFC").replace(NOTE_CALL, call => "\0".repeat(call.length));
  const out: Piece[] = [];
  let found = 0;
  let shown = 0;
  for (const { surfaces } of sentences) {
    for (let surface of surfaces) {
      let start = search.indexOf(surface.form, found);
      if (start < 0) {
        // The tagger joined a word to the punctuation beyond its note call: "exil[303]." read as "exil.".
        const form = surface.form.replace(TRAILING_PUNCTUATION, "");
        if (!form) continue;
        surface = { ...surface, form, words: surface.words.map(w => ({ ...w, lemma: w.lemma.replace(TRAILING_PUNCTUATION, "") })) };
        start = search.indexOf(form, found);
        if (start < 0) throw new Error(`Tagged word "${form}" is not in the line: ${line.slice(0, 100)}`);
      }
      found = start + surface.form.length;
      if (NUMERAL.test(surface.form)) continue;
      const piece = words.surface(surface, table);
      // Punctuation and words in another script stay part of the line's own text.
      if (typeof piece === "string") continue;
      const note = annotated ? noteOn(line, start, found) : undefined;
      const word = line.slice(start, found);
      if (start > shown) out.push(line.slice(shown, start));
      out.push(note ? [word, piece[1], 0, note] : [word, piece[1]]);
      shown = found;
    }
  }
  if (shown < line.length) out.push(line.slice(shown));
  return out;
}
