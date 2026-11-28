// ISWOC's PROIEL morphology → Universal Dependencies, by the shared conversion (scripts/core/proiel-morph.ts) with
// what it needs to know of Old English: its auxiliaries, possessives, negative adverbs and quantifiers, by ISWOC's
// lemmas. ISWOC marks no voice, and tags numerals and words like eal and sum as quantifiers (Py).
import { proielMorph, type ProielForm, type ProielRules, type Quantifier } from "../../../scripts/core/proiel-morph";

/** Lemmas ISWOC gives the wrong one of its two noun tags: heaf “wail” is tagged a name (Ne), Herodias a common noun (Nb). */
const NOUN_CLASS: Record<string, "NOUN" | "PROPN"> = { heaf: "NOUN", Herodias: "PROPN" };

/** Auxiliaries and modals: verbs that are auxiliary or copular whenever they occur. */
const AUX: Record<string, true> = {
  wesan: true, beon: true, magan: true, willan: true, sculan: true, motan: true, durran: true, þurfan: true,
};

/** Possessives by the treebank's lemma: the possessor's person and number (his and hire are both "3rd singular"). */
const POSSESSOR: Record<string, [person: string, number: string]> = {
  min: ["1", "Sing"], mynre: ["1", "Sing"], minre: ["1", "Sing"], minum: ["1", "Sing"], þin: ["2", "Sing"],
  ure: ["1", "Plur"], eower: ["2", "Plur"], his: ["3", "Sing"], hire: ["3", "Sing"], hyre: ["3", "Sing"],
  hira: ["3", "Plur"], hyra: ["3", "Plur"],
};

/** Adverbs that negate. */
const NEGATIVE_ADVERB: Record<string, true> = { ne: true, na: true, næfre: true, nahwar: true, næs: true };

const TOTAL: Quantifier = { upos: "DET", feats: { PronType: "Tot" } };
const INDEFINITE: Quantifier = { upos: "DET", feats: { PronType: "Ind" } };
const NEGATIVE: Quantifier = { upos: "DET", feats: { PronType: "Neg" } };
const CARDINAL: Quantifier = { upos: "NUM", feats: { NumType: "Card" } };

/**
 * Quantifiers (PROIEL "Py") by lemma. A numeral is a NUM; eal, sum and the like are determiners when they modify a
 * noun and pronouns otherwise (see `attributive`); micel and lytel are adjectives; hwon "a little" is an adverb.
 */
const QUANTIFIER: Record<string, Quantifier> = {
  eal: TOTAL, ælc: TOTAL, gehwylc: TOTAL, gehwilc: TOTAL,
  sum: INDEFINITE, ænig: INDEFINITE, manig: INDEFINITE, manega: INDEFINITE, fela: INDEFINITE, feawa: INDEFINITE,
  hwa: INDEFINITE, hwæt: INDEFINITE, hwilc: INDEFINITE,
  nan: NEGATIVE, nænig: NEGATIVE, nanum: NEGATIVE, nawiht: NEGATIVE,
  micel: { upos: "ADJ" }, lytel: { upos: "ADJ" }, healf: { upos: "ADJ" }, hwon: { upos: "ADV" },
  an: CARDINAL, twegen: CARDINAL, Twa: CARDINAL, þri: CARDINAL, feower: CARDINAL, fif: CARDINAL, six: CARDINAL,
  seofon: CARDINAL, tin: CARDINAL, twelf: CARDINAL, twelfe: CARDINAL, twentig: CARDINAL, þritig: CARDINAL,
  feowertig: CARDINAL, fiftig: CARDINAL, hund: CARDINAL, hundteontig: CARDINAL, hundred: CARDINAL, þusend: CARDINAL,
  þusendum: CARDINAL, begen: CARDINAL, butu: CARDINAL,
};

const RULES: ProielRules = {
  name: "Old English",
  aux: (lemma, relation) => Object.hasOwn(AUX, lemma) || (lemma === "habban" && relation === "aux"),
  possessors: POSSESSOR,
  negative: NEGATIVE_ADVERB,
  nounClass: NOUN_CLASS,
  quantifiers: QUANTIFIER,
  voices: "x",
};

/** The UD morphology string ("NOUN Case=Nom|Gender=Masc|Number=Sing") of one ISWOC token. */
export const iswocMorph = (form: ProielForm): string => proielMorph(form, RULES);
