// AED's part-of-speech and form tags as the reader's morphology (labelled by packs/egy/morph.ts).
import { formatMorph } from "../../../../src/lib/morph";

type Feats = Record<string, string[]>;

/** Tags that set one feature each, whatever the word class. */
const TAG: Readonly<Record<string, [feature: string, value: string]>> = {
  substantive_masc: ["Gender", "Masc"], substantive_fem: ["Gender", "Fem"], masculine: ["Gender", "Masc"],
  feminine: ["Gender", "Fem"], singular: ["Number", "Sing"], plural: ["Number", "Plur"], dual: ["Number", "Dual"],
  st_constructus: ["EgyState", "Constr"], st_pronominalis: ["EgyState", "Pron"],
  place_name: ["EgyName", "Place"], gods_name: ["EgyName", "God"], kings_name: ["EgyName", "King"],
  person_name: ["EgyName", "Person"], org_name: ["EgyName", "Inst"], artifact_name: ["EgyName", "Thing"],
  title: ["EgyType", "Title"], epith_god: ["EgyType", "Epithet"], epith_king: ["EgyType", "Epithet"],
  particle_enclitic: ["EgyType", "Encl"], particle_nonenclitic: ["EgyType", "NonEncl"],
  nisbe_adjective_preposition: ["EgyType", "NisbePrep"], nisbe_adjective_substantive: ["EgyType", "NisbeNoun"],
  cardinal: ["NumType", "Card"],
  "verb_2-lit": ["EgyClass", "2lit"], "verb_3-lit": ["EgyClass", "3lit"], "verb_4-lit": ["EgyClass", "4lit"],
  "verb_5-lit": ["EgyClass", "5lit"], "verb_3-inf": ["EgyClass", "3inf"], "verb_4-inf": ["EgyClass", "4inf"],
  "verb_2-gem": ["EgyClass", "2gem"], verb_irr: ["EgyClass", "irr"], "verb_caus_2-lit": ["EgyClass", "caus2"],
  "verb_caus_3-lit": ["EgyClass", "caus3"], "verb_caus_3-inf": ["EgyClass", "caus3inf"],
  "verb_caus_2-gem": ["EgyClass", "caus2gem"],
  passive: ["Voice", "Pass"], geminated: ["EgyStem", "Gem"], prefixed: ["EgyStem", "Pref"],
  "tw-morpheme": ["EgyEnding", "tw"], "t-morpheme": ["EgyEnding", "t"], "w-morpheme": ["EgyEnding", "w"],
  "wt-morpheme": ["EgyEnding", "wt"],
};
/** Tags that say nothing the word class and the other tags do not. */
const UNSAID: Record<string, true> = {
  st_absolutus: true, active: true, commonGender: true, special: true, undefined: true,
  // The pronoun kinds are read from the whole list, and a prepositional adverb is an adverb.
  personal_pronoun: true, demonstrative_pronoun: true, interrogative_pronoun: true, relative_pronoun: true,
  prepositional_adverb: true,
};

const UPOS: Readonly<Record<string, string>> = {
  substantive: "NOUN", entity_name: "PROPN", epitheton_title: "NOUN", pronoun: "PRON", preposition: "ADP",
  particle: "PART", adjective: "ADJ", adverb: "ADV", numeral: "NUM", verb: "VERB",
};

/** The pronouns of these texts by AED lemma: person, gender and number, which the tags leave out. */
const PRONOUNS: Readonly<Record<string, string>> = {
  "10030": "1 - Sing", "27940": "1 - Sing", "44000": "1 - Sing", "10070": "1 - Plur", "80016": "1 - Plur",
  "10110": "2 Masc Sing", "174900": "2 Masc Sing", "90120": "2 Masc Sing", "10120": "2 Fem Sing", "175650": "2 - Plur",
  "10050": "3 Masc Sing", "129490": "3 Masc Sing", "90020": "3 Masc Sing", "10060": "3 Masc Sing",
  "10090": "3 Fem Sing", "127770": "3 Fem Sing", "127780": "3 Fem Sing", "10100": "3 - Plur", "400960": "3 - Plur",
  "147350": "3 - Sing",
  // =tw, the impersonal "one".
  "170100": "- - -",
};
const INDEPENDENT: Record<string, true> = { "27940": true, "90020": true, "90120": true };

export interface MorphSource {
  lemma: string;
  /** The lemma's headword, whose "=" marks a suffix pronoun. */
  head: string;
  feats: readonly string[];
}

export function morphOf({ lemma, head, feats }: MorphSource, writing: string): string {
  const [kind = "", ...tags] = feats;
  const upos = UPOS[kind];
  if (!upos) throw new Error(`Unknown AED word class ${kind} (${head})`);
  const out: Feats = {};
  let form: string | undefined;
  for (const tag of tags) {
    if (tag === "suffixConjugation") form ??= "SDm";
    else if (tag === "n-morpheme") form = "SDmn";
    else if (tag === "jn-morpheme") form = "SDmjn";
    else if (tag === "pseudoParticiple") form = "Stat";
    else if (tag === "infinitive") form = "Inf";
    else if (tag === "participle") form = "Part";
    else if (tag === "relativeform") form = "Rel";
    else if (tag === "imperative") form = "Imp";
    else if (Object.hasOwn(TAG, tag)) {
      const [name, value] = TAG[tag]!;
      out[name] = [value];
    } else if (!Object.hasOwn(UNSAID, tag)) {
      throw new Error(`Unknown AED tag ${tag} (${head})`);
    }
  }
  if (upos === "VERB") {
    // jmi "give!" and m "do not!" are imperatives the database tags with no form.
    if (lemma === "851706" || lemma === "64410") form = "Imp";
    if (lemma === "64410") out.Polarity = ["Neg"];
    if (form) out.EgyForm = [form];
  }
  if (upos === "PRON") {
    const personal = PRONOUNS[lemma];
    out.EgyPron = [personal === undefined
      ? (tags.includes("demonstrative_pronoun") ? "Dem" : tags.includes("relative_pronoun") ? "Rel" : "Int")
      : head.startsWith("=") ? "Suffix" : Object.hasOwn(INDEPENDENT, lemma) ? "Indep" : "Dep"];
    if (personal) {
      const [person, gender, number] = personal.split(" ");
      if (person !== "-") out.Person = [person!];
      if (gender !== "-") out.Gender = [gender!];
      if (number !== "-") out.Number = [number!];
    }
  }
  if (writing) out.Writing = [writing];
  return formatMorph({ upos, feats: out });
}
