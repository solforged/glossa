// Hand-selected readings for Michelet's pilot: the first nine paragraphs of Préface de 1869 (through
// “Par bonheur, je ne l'étais pas.”) and the first three of Celtes et Ibères. Call pieces only on these excerpts.
// This is a reading aid, not a French analyzer: no inferred forms, proper-name guesses, or coverage claim.
import type { AnalysisTable } from "../../../scripts/core/analyses";
import type { Analysis, Piece } from "../../../scripts/core/types";
import { GLOSSARY_ID, pack } from "../../../packs/fra";
import type { DictHit } from "../../../src/lib/dict";

type Context = { before?: string; after?: string };
type Form = [surface: string, morph: string, context?: Context];
type Entry = [lemma: string, gloss: string, ...forms: Form[]];

const femSg = "NOUN Gender=Fem|Number=Sing";
const femPl = "NOUN Gender=Fem|Number=Plur";
const mascSg = "NOUN Gender=Masc|Number=Sing";
const adjFemSg = "ADJ Gender=Fem|Number=Sing";
const infinitive = "VERB VerbForm=Inf";
const past3sg = "VERB Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin";
const subjImp3sg = "VERB Mood=Sub|Number=Sing|Person=3|Tense=Imp|VerbForm=Fin";

const entries: Entry[] = [
  // Préface de 1869
  ["œuvre", "work (here, Michelet’s history as a whole)", ["œuvre", femSg]],
  ["laborieux", "requiring great effort", ["laborieuse", adjFemSg]],
  ["éclair", "flash; l’éclair de Juillet evokes the sudden illumination of the July Revolution of 1830",
    ["éclair", mascSg, { after: " de Juillet" }]],
  ["apercevoir", "to catch sight of; j’aperçus la France: I caught sight of France",
    ["aperçus", "VERB Mood=Ind|Number=Sing|Person=1|Tense=Past|VerbForm=Fin", { before: "j'" }]],
  ["annales", "annals: chronological records, as opposed here to a history that interprets events", ["annales", femPl]],
  ["embrasser", "to encompass; embrasser du regard: to take in as a whole at a glance",
    ["embrassée", "VERB Gender=Fem|Number=Sing|Tense=Past|VerbForm=Part", { after: " du regard" }]],
  ["voir", "to see; je la vis: I saw her", ["vis", "VERB Mood=Ind|Number=Sing|Person=1|Tense=Past|VerbForm=Fin", { before: "je la " }]],
  ["judicieux", "discerning, sound in judgment", ["judicieux", "ADJ Gender=Masc|Number=Sing"]],
  ["vue", "view; vues d’ensemble: broad views of the whole", ["vues", femPl, { after: " d'ensemble" }]],
  ["guère", "ne … guère: hardly, not much, or rarely", ["guère", "ADV Polarity=Neg"]],
  ["érudit", "scholarly, based on learned research", ["érudites", "ADJ Gender=Fem|Number=Plur"]],
  ["primitif", "original, earliest; sources primitives: original sources", ["primitives", "ADJ Gender=Fem|Number=Plur"]],
  ["inédit", "unpublished (here, of archival sources)", ["inédites", "ADJ Gender=Fem|Number=Plur"]],
  ["pléiade", "a group of distinguished people; Michelet spells it pléïade", ["pléïade", femSg], ["pléiade", femSg]],
  ["éclat", "brilliance, distinction; jeter un grand éclat: to shine brilliantly", ["éclat", mascSg]],
  ["envisager", "to consider, look at from a particular point of view", ["envisagea", past3sg]],
  ["mœurs", "customs, ways of life", ["mœurs", femPl]],
  ["surgir", "to arise, spring up", ["surgissent", "VERB Mood=Ind|Number=Plur|Person=3|Tense=Pres|VerbForm=Fin"]],
  ["éclaircir", "to clarify, make clear", ["éclaircir", infinitive]],
  ["dérober", "to hide from view, conceal (the harmony of the whole)", ["dérober", infinitive]],
  ["souverain", "paramount, taking precedence over everything else", ["souveraine", adjFemSg]],
  ["autant", "ne … qu’autant que: only insofar as, only to the extent that",
    ["autant", "ADV", { before: "qu'", after: " qu'elle est complète" }]],
  ["solidaire", "interdependent; each organ depends on the others", ["solidaires", "ADJ Gender=Masc|Number=Plur"]],
  ["supposer", "to presuppose, require; se supposent l’une l’autre: depend on one another",
    ["supposent", "VERB Mood=Ind|Number=Plur|Person=3|Tense=Pres|VerbForm=Fin", { before: "se " }]],
  ["jeu", "interplay, the way the various forces act on one another", ["jeu", mascSg, { after: " de tout cela" }]],
  ["paraître", "to seem; ne parut pas troublé: did not seem daunted", ["parut", past3sg]],
  ["ébauche", "sketch, preliminary study (here, Géricault’s sketches after works in the Louvre)", ["ébauches", femPl]],
  ["saisir", "to grasp, take in what one sees", ["saisissant", "VERB Tense=Pres|VerbForm=Part"]],
  ["s’approprier", "to make something one’s own", ["appropriant", "VERB Tense=Pres|VerbForm=Part", { before: "s'" }]],
  ["avoir", "to have; eût tenu or eût songé: would have kept or considered; n’eussent-ils …: even if they had …",
    ["eût", "AUX Mood=Sub|Number=Sing|Person=3|Tense=Imp|VerbForm=Fin"],
    ["eussent", "VERB Mood=Sub|Number=Plur|Person=3|Tense=Imp|VerbForm=Fin", { after: "-ils" }]],
  ["parole", "one’s word, promise; tenir parole: to keep one’s word", ["parole", femSg, { before: "tenu " }]],
  ["furie", "frenzy, fierce passion", ["furies", femPl]],
  ["résurrection", "resurrection, bringing back to life (not mere reconstruction of the past)", ["résurrection", femSg]],
  ["intégral", "whole, complete in all its aspects", ["intégrale", adjFemSg]],
  ["songer", "to think of, contemplate; n’y eût songé: would have given it no thought",
    ["songé", "VERB Tense=Past|VerbForm=Part"]],

  // Celtes et Ibères
  ["gallique", "Gallic, of the ancient Gauls", ["gallique", adjFemSg]],
  ["prompt", "quick, ready; prompte au combat: quick to fight", ["prompte", adjFemSg]],
  ["malignité", "malice, ill will", ["malignité", femSg]],
  ["ruse", "cunning, trickery", ["ruse", femSg]],
  ["bout", "end; venir à bout de quelqu’un: to get the better of someone",
    ["bout", mascSg, { before: "vient aisément à " }]],
  ["perfectible", "capable of improvement or development", ["perfectible", adjFemSg]],
  ["Gall", "Gall (not “Gaul”); Michelet uses Galls here as another name for the Celts, distinct from Gaulois (“Gauls”)", ["Galls", "NOUN Gender=Masc|Number=Plur"]],
  ["avidité", "greed, eagerness for gain", ["avidité", femSg]],
  ["élan", "drive, initial impetus", ["élan", mascSg]],
  ["haleine", "breath; peu d’haleine suggests little stamina", ["haleine", femSg]],
  ["vain", "conceited, full of themselves (of the men, not the earlier vain désir)", ["vains", "ADJ Gender=Masc|Number=Plur"]],
  ["tenir", "to stand one’s ground, hold out; qui tînt devant eux: that could withstand them", ["tînt", subjImp3sg]],
  ["effroi", "terror, intense fright", ["effroi", mascSg]],
  ["tonner", "to thunder (of the sky)", ["tonnait", "VERB Mood=Ind|Number=Sing|Person=3|Tense=Imp|VerbForm=Fin"]],
  ["embrasé", "ablaze, on fire", ["embrasé", "ADJ Gender=Masc|Number=Sing"]],
  ["marché", "bargain; faire bon marché de sa vie: to set little store by one’s life",
    ["marché", mascSg, { before: "meilleur " }]],
  ["estrade", "raised platform", ["estrade", femSg]],
  ["cuisse", "thigh, hind leg (of the meat served at the feast)", ["cuisse", femSg]],
  ["gré", "will, consent; bon gré, mal gré: whether willing or not", ["gré", mascSg]],
  ["presse", "forced recruitment or seizure; faire la presse des étrangers: to round up strangers by force",
    ["presse", femSg, { before: "faisaient la " }]],
  ["figure", "figure of speech, rhetorical turn", ["figures", femPl, { before: "abondants en " }]],
  ["burlesquement", "comically; burlesquement graves: so solemn as to be comical", ["burlesquement", "ADV"]],
  ["guttural", "guttural, produced in the throat", ["gutturale", adjFemSg]],
  ["marcher", "to go, march; marcher sur quelqu’un: to advance on someone", ["marchât", subjImp3sg]],
  ["sommation", "formal order or warning (here, to keep silent)", ["sommation", femSg]],
  ["pouvoir", "to be able to; de façon qu’il ne pût porter le reste: so that he could not wear the rest", ["pût", subjImp3sg]],
];

export const dict = new Map<string, DictHit>();
export const glosses = new Map<string, string>();
const readings = new Map<string, { analysis: Analysis; context?: Context }>();
for (const [lemma, gloss, ...forms] of entries) {
  const key = pack.fold(lemma);
  glosses.set(key, gloss);
  dict.set(key, { entries: { [GLOSSARY_ID]: [{ head: lemma, sections: [{ senses: [{ gloss }] }] }] } });
  for (const [surface, morph, context] of forms) {
    // "e" is the reader's own annotation for this occurrence, not a candidate from a form list.
    readings.set(pack.fold(surface), { analysis: [lemma, morph, "e"], ...(context ? { context } : {}) });
  }
}

// Split common elisions (j’aperçus, s'appropriant), but keep other apostrophized words together.
// Hyphens in inversions (n'eussent-ils) stay plain, along with any unannotated clitics.
const words = /(?:[cdjlmnst]|qu|jusqu|lorsqu|puisqu|quoiqu)['’]|\p{L}[\p{L}\p{M}]*(?:['’]\p{L}[\p{L}\p{M}]*)*/giu;
const contextKey = (text: string) => pack.fold(text).replace(/\s+/gu, " ");

export function pieces(text: string, table: AnalysisTable): Piece[] {
  const out: Piece[] = [];
  let cursor = 0;
  for (const { 0: surface, index } of text.matchAll(words)) {
    const reading = readings.get(pack.fold(surface));
    if (!reading) continue;
    const end = index + surface.length;
    const { before, after } = reading.context ?? {};
    if (before && !contextKey(text.slice(0, index)).endsWith(contextKey(before))) continue;
    if (after && !contextKey(text.slice(end)).startsWith(contextKey(after))) continue;
    if (index > cursor) out.push(text.slice(cursor, index));
    out.push([surface, [table.add(reading.analysis)]]);
    cursor = end;
  }
  if (cursor < text.length) out.push(text.slice(cursor));
  return out;
}
