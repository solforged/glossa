// The reader's morphology (labelled by packs/akk/morph.ts) from ORACC's part of speech and the form codes of
// data/forms.tsv, which parse each form of these texts: ORACC lemmatizes them but does not parse them.
//
// A code is fields joined by ".": for a verb its stem (G, D, Š, N, Gt, Gtn, Dt, Št), its form (prt, prs, prf,
// stv, imp, prc, vet, inf, ptc), and the person, gender and number of its subject (1s, 2ms, 3fp ...). For a noun or
// adjective, and after the stem and form of an infinitive or participle, its case (nom, acc, gen, obl for accusative or
// genitive), number (sg, pl, du) and state (cs construct, abs absolute). Then, in any order: v ventive, sj
// subjunctive, o=3ms an object suffix, d=1s a dative suffix, p=1s a possessive suffix, ma the particle -ma, t the
// adverbial ending -iš.
import { formatMorph } from "../../../../src/lib/morph";

const UPOS: Readonly<Record<string, string>> = {
  V: "VERB", N: "NOUN", AJ: "ADJ", AV: "ADV", PRP: "ADP", CNJ: "CCONJ", SBJ: "SCONJ", REL: "PRON", IP: "PRON",
  DP: "PRON", XP: "PRON", QP: "PRON", RP: "PRON", DET: "DET", MOD: "PART", J: "INTJ", NU: "NUM", n: "NUM",
};

/** ORACC's classes of proper names: kings, persons, gods, places, peoples and so on. */
const NAMES: Readonly<Record<string, string>> = {
  RN: "King", PN: "Person", DN: "God", GN: "Place", SN: "Place", TN: "Temple", WN: "Water", QN: "Quarter",
  EN: "People", MN: "Month", ON: "Object",
};

const STEMS: Readonly<Record<string, string>> = {
  G: "G", D: "D", "Š": "Š", N: "N", Gt: "Gt", Gtn: "Gtn", Dt: "Dt", Dtn: "Dtn", "Št": "Št", Ntn: "Ntn",
};
const FORMS: Readonly<Record<string, string>> = {
  prt: "Prt", prs: "Prs", prf: "Prf", stv: "Stv", imp: "Imp", prc: "Prc", vet: "Vet", inf: "Inf", ptc: "Part",
};
const CASES: Readonly<Record<string, string>> = { nom: "Nom", acc: "Acc", gen: "Gen", obl: "Acc,Gen" };
const NUMBERS: Readonly<Record<string, string>> = { sg: "Sing", pl: "Plur", du: "Dual" };
const PERSON = /^([123])([mfc]?)([sp])$/u;
const GENDERS: Readonly<Record<string, string>> = { m: "Masc", f: "Fem", c: "" };

export const isName = (pos: string): boolean => Object.hasOwn(NAMES, pos);

/**
 * The morphology of one word: `code` from data/forms.tsv ("" for a word with nothing to parse), with its
 * transliteration, cuneiform and logograms.
 */
export function morphOf(pos: string, code: string, writing: string, signs: string, logo: string): string {
  const feats: Record<string, string[]> = {};
  const set = (name: string, value: string) => feats[name] = value.split(",");
  const name = NAMES[pos];
  const upos = name ? "PROPN" : UPOS[pos];
  if (!upos) throw new Error(`Unknown ORACC part of speech ${pos}`);
  if (name) set("AkkName", name);
  if (pos === "REL") set("PronType", "Rel");
  if (pos === "IP") set("PronType", "Prs");
  if (pos === "QP") set("PronType", "Int");
  if (pos === "RP") set("PronType", "Rcp");
  if (pos === "DP") set("PronType", "Dem");
  if (pos === "XP") set("PronType", "Ind");
  for (const field of code ? code.split(".") : []) {
    const person = PERSON.exec(field);
    const suffix = /^([odp])=(.+)$/u.exec(field);
    if (suffix) set({ o: "Obj", d: "Dat", p: "Poss" }[suffix[1] as "o" | "d" | "p"], suffix[2]!);
    else if (person) {
      set("Person", person[1]!);
      if (GENDERS[person[2]!]) set("Gender", GENDERS[person[2]!]!);
      set("Number", person[3] === "s" ? "Sing" : "Plur");
    } else if (Object.hasOwn(STEMS, field)) set("VerbStem", STEMS[field]!);
    else if (Object.hasOwn(FORMS, field)) set("AkkForm", FORMS[field]!);
    else if (Object.hasOwn(CASES, field)) set("Case", CASES[field]!);
    else if (Object.hasOwn(NUMBERS, field)) set("Number", NUMBERS[field]!);
    else if (field === "cs") set("State", "Constr");
    else if (field === "abs") set("State", "Abs");
    else if (field === "v") set("Ventive", "Yes");
    else if (field === "sj") set("Mood", "Sub");
    else if (field === "ma") set("Ma", "Yes");
    else if (field === "t") set("Terminative", "Yes");
    else throw new Error(`Unknown form code "${field}" in "${code}"`);
  }
  if (writing) set("Writing", writing);
  if (signs) set("Signs", signs);
  if (logo) set("Logo", logo.replaceAll(" ", "."));
  return formatMorph({ upos, feats });
}
