// Lemmas for the words MHDBDB leaves without one, and the keys that find a lemma in the dictionaries. MHDBDB
// lemmatizes all but about 3,800 of the poem's 81,500 words: the personal pronouns si, ir and in, the possessive ir,
// ob, and a few others. The build gives those a lemma by these rules, in order:
//
// 1. A personal pronoun by the person, number and gender of its tag: ich, wir; dû, ir; er, ez, sie.
// 2. A possessive written ir- ("her, their") is sie, as MHDBDB lemmatizes each possessive under its personal pronoun.
// 3. The lemma MHDBDB gives most often to the same written form with the same word class elsewhere in the poem.
// 4. LEMMAS, by written form.
// 5. The written form itself.
import { parseMorph } from "../../../../src/lib/morph";

/** Rule 1: MHDBDB's lemmas of the personal pronouns, by person and number; the third person singular by gender. */
export function personalLemma(morph: string): string | undefined {
  const { upos, feats } = parseMorph(morph);
  if (upos !== "PRON" || feats.PronType?.join() !== "Prs" || feats.Reflex) return undefined;
  const person = feats.Person?.join();
  const number = feats.Number?.join();
  if (person === "1") return { Sing: "ich", Plur: "wir" }[number ?? ""];
  if (person === "2") return { Sing: "dû", Plur: "ir" }[number ?? ""];
  if (person !== "3") return undefined;
  if (number === "Plur") return "sie";
  if (number !== "Sing") return undefined;
  return { Masc: "er", Neut: "ez", Fem: "sie" }[feats.Gender?.join() ?? ""];
}

/**
 * Rule 4: lemmas, in MHDBDB's spelling, for written forms it never lemmatizes elsewhere with the same word class. A
 * form left out (ob, hort, war, inder) is its own lemma.
 */
export const LEMMAS: Readonly<Record<string, string>> = {
  schoenen: "schœne", horde: "hort", saelden: "sælde", son: "sô'n", si: "sie", op: "ob", woldes: "wellen",
  "möhtes": "mügen", "gedâhtes": "gedenken", klagende: "klagen", leid: "leit", anden: "ande", jene: "jener",
  sippen: "sippe", waskensteine: "Waskenstein",
};

/**
 * Lemmas the dictionaries spell otherwise than MHDBDB, with the headword they use: MHDBDB's soln is Wright's suln, its
 * swaz Wright's swër (whose neuter it is), its article die a form of Wright's dër. Tried after the lemma itself and
 * before the loose key; an entry under the lemma that only refers elsewhere gives way to the alias's.
 */
export const ALIASES: Readonly<Record<string, string>> = {
  die: "dër", soln: "suln", swaz: "swër", "küniginne": "küneginne", "hôchzît": "hōchgezīt", schier: "schiere",
  antwerten: "antwürten", nidere: "nider", "kurzwîle": "kurzewīle", bezzist: "beste",
};

/**
 * A key (the pack's fold) that also meets spellings that differ only in doubled consonants, v for f, k for c and the
 * unstressed -ic or -ec of an ending: künnegin and künegin, vriunt and friunt, kunic and künec.
 */
export const looseKey = (key: string): string =>
  key.replace(/(.)\1/gu, "$1").replace(/v/gu, "f").replace(/k/gu, "c").replace(/ph/gu, "pf").replace(/[ie]c(?=h?e?n?$)/u, "ec");
