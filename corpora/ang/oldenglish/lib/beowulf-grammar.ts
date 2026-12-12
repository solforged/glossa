import { formatMorph } from "../../../../src/lib/morph";
import type { GlossGrammar } from "./beowulf-glossary";

type Features = Record<string, string[]>;

const CASE: Record<string, string> = { a: "Acc", d: "Dat", g: "Gen", i: "Ins", n: "Nom", v: "Voc" };
const GENDER: Record<string, string> = { f: "Fem", m: "Masc", n: "Neut" };
const NUMBER: Record<string, string> = { p: "Plur", s: "Sing" };

function inflection(form: string): Features | undefined {
  const code = form.replace(/\b(?:undecl|wk)\./gu, "").replace(/^[\s,;]+|[\s,;]+$/gu, "");
  const match = /^(?:([fmn])?([adginv])([sp])|([sp]))\.(?:\s+(dual))?$/u.exec(code);
  if (!match) return undefined;
  const [, gender, kase, number, numberOnly, dual] = match;
  const feats: Features = { Number: [dual ? "Dual" : NUMBER[(number || numberOnly)!]!] };
  if (gender) feats.Gender = [GENDER[gender]!];
  if (kase) feats.Case = [CASE[kase]!];
  if (/\bwk\./u.test(form)) feats.Strength = ["Weak"];
  return feats;
}

const morph = (upos: string, feats: Features = {}) => formatMorph({ upos, feats });
const MODAL: Readonly<Record<string, true>> = {
  durran: true, magan: true, motan: true, sculan: true, willan: true, þurfan: true,
};

function verbMorph(entry: GlossGrammar, form: string): string | undefined {
  const { head, lemma, line, surface, usage } = entry;
  const auxiliary = head.includes("anom. + st. 5") || Object.hasOwn(MODAL, lemma) ||
    (lemma === "habban" && /\bw\. (?:un)?infl\. pp\./u.test(usage)) ||
    (lemma === "weorðan" && usage.startsWith("aux.")) ||
    (lemma === "cunnan" && usage === "w. inf.");
  const upos = auxiliary ? "AUX" : "VERB";
  const neg = /^neg\./u.test(form);
  const feats: Features = neg ? { Polarity: ["Neg"] } : {};
  let label = form.replace(/^neg\.[\s,;]*/u, "");

  // These two plural preterites have no occurrence label.
  if (!label && ((line === "308" && surface === "ongyton") || (line === "2167" && surface === "bregdon"))) label = "pret. 3p.";
  if (!label || label === "st. 5" || (line === "2373" && surface === "findan") || /^(?:infl\.\s*)?inf\.$/u.test(label)) {
    // A citation-shaped occurrence normally has no label. The inflected infinitive is the dative form.
    if (label.startsWith("infl.")) feats.Case = ["Dat"];
    return morph(upos, { ...feats, VerbForm: ["Inf"] });
  }

  const participle = /^(pp\.|pres\.\s+ptc\.)[\s,;]*(.*)$/u.exec(label);
  if (participle) {
    let code = participle[2]!;
    // The malformed code «aas.» occurs in a perfect with fela as neuter accusative object.
    if (line === "2266" && surface === "onsended" && code === "aas.") code = "nas.";
    const agreement = code ? inflection(code) : {};
    if (!agreement) return undefined;
    return morph(upos, { ...feats, ...agreement, Tense: [participle[1] === "pp." ? "Past" : "Pres"], VerbForm: ["Part"] });
  }

  const finite = /^(pret|pres)\.(?:\s+(subj|imp)\.)?[\s,;]+([123])?([sp])\.(?:[\s,;]|$)/u.exec(label);
  if (!finite) return undefined;
  const [, tense, mood, person, num] = finite;
  if (!person && mood !== "imp") return undefined;
  return morph(upos, {
    ...feats, Mood: [mood === "subj" ? "Sub" : mood === "imp" ? "Imp" : "Ind"],
    Number: [NUMBER[num!]!], Person: [person || "2"],
    // The imperative of wesan belongs to the present system, not the preterite.
    Tense: [tense === "pret" && mood !== "imp" ? "Past" : "Pres"], VerbForm: ["Fin"],
  });
}

const POSSESSOR: Record<string, [person: string, number?: string]> = {
  min: ["1", "Sing"], uncer: ["1", "Dual"], ure: ["1", "Plur"],
  þin: ["2", "Sing"], eower: ["2", "Plur"], sin: ["3"],
};
const COORDINATING: Readonly<Record<string, true>> = { ac: true, ge: true, noðer: true, ond: true, oððe: true };
const NEGATIVE_ADVERB: Readonly<Record<string, true>> = { ne: true, nealles: true, no: true, næfre: true, næs: true };
const QUESTION_ADVERB: Readonly<Record<string, true>> = { hu: true, hwanan: true, hwyder: true };

export function otherMorph(entry: GlossGrammar): string | undefined {
  const { lemma, line } = entry;
  const head = entry.head.replace(/^[\s.,;]+|[\s,;]+$/gu, "");
  const form = entry.form.replace(/^[\s,;]+|[\s,;]+$/gu, "");
  const usage = entry.usage.trim();
  if (/^(?:st\.|wk\.|anom\.|pret-pres\.|preterit-present$)/u.test(head)) return verbMorph(entry, form);
  if (head.startsWith("prep.")) return /\binf\./u.test(head) ? "PART PartType=Inf" : "ADP";
  if (head === "interj.") return lemma === "hu" ? "ADV PronType=Int" : "INTJ";
  if (head === "conj.") {
    if (lemma === "hu") return "ADV PronType=Int";
    if (lemma === "þær" && usage === "rel.") return "ADV PronType=Rel";
    if (lemma === "ne") return "CCONJ Polarity=Neg";
    // Exceptive particles introduce noun phrases on these lines, not clauses.
    if ((lemma === "buton" && (line === "657" || line === "879" || line === "1614")) ||
        (lemma === "nefne, nemne" && (line === "1934" || line === "2151" || line === "2533"))) return "ADP";
    return Object.hasOwn(COORDINATING, lemma) ? "CCONJ" : "SCONJ";
  }
  if (head === "adv.") {
    const feats: Features = {};
    if (form === "comparative") feats.Degree = ["Cmp"];
    else if (form === "superlative") feats.Degree = ["Sup"];
    if (Object.hasOwn(NEGATIVE_ADVERB, lemma)) feats.Polarity = ["Neg"];
    if (Object.hasOwn(QUESTION_ADVERB, lemma) || (lemma === "hwær" && line === "3062")) feats.PronType = ["Int"];
    const substantive = /^subst\.\s+(\w+\.)/u.exec(usage);
    if (substantive) {
      const agreement = inflection(substantive[1]!);
      if (!agreement) return undefined;
      return morph("PRON", { ...feats, ...agreement, PronType: ["Ind"] });
    }
    return morph("ADV", feats);
  }
  if (head === "relative particle pron.") {
    // The occurrence codes describe its antecedent; þe itself has no inflection.
    if (usage === "w. conj." || /^þæt [ðþ]e$/u.test(usage)) return "PART";
    if (line === "1436") return "SCONJ";
    return "PART PronType=Rel";
  }

  const declined = head.endsWith(" pron.") || /^adj\. (?:card\. num\.|ord\. num\.|poss\.)$/u.test(head);
  if (!declined) return undefined;
  let code = form;
  if (line === "949" && lemma === "ænig" && code === "fgp.") code = "fgs.";
  if (line === "2278" && lemma === "þreo" && code === "mdp.") code = "nap.";
  const feats = inflection(code);
  if (!feats) return undefined;
  switch (head) {
    case "personal pron.": {
      feats.PronType = ["Prs"];
      if (lemma === "self") {
        if (/\bwk\. decl\./u.test(usage)) feats.Strength = ["Weak"];
      } else {
        const person = lemma.startsWith("ic,") ? "1" : lemma.startsWith("þu,") ? "2" : "3";
        feats.Person = [person];
        // The 1st/2nd persons and the entire plural personal paradigm do not contrast gender.
        if (person !== "3" || feats.Number?.[0] !== "Sing") delete feats.Gender;
      }
      return morph("PRON", feats);
    }
    case "demonstrative pron.": {
      const relative = usage.startsWith("relative") || (!usage && (line === "70" || line === "113" || line === "704"));
      const adjective = usage.startsWith("dem. adj.") || (!usage && (
        (lemma.startsWith("se,") && (line === "1011" || line === "2606" || line === "2618")) ||
        (lemma === "swylc" && line === "582")
      ));
      feats.PronType = [relative ? "Rel" : "Dem"];
      return morph(adjective ? "DET" : "PRON", feats);
    }
    case "indefinite pron.":
    case "interrogative pron.": {
      const adjective = (usage === "adj." && line !== "949") ||
        (lemma === "hwylc" && (line === "943" || line === "1986" || line === "2002")) ||
        (lemma === "hwæðer" && line === "686");
      const interrogative = head === "interrogative pron." || (lemma === "hwæðer" && line === "2530");
      feats.PronType = [interrogative ? "Int" : lemma === "nænig" ? "Neg" : /^(?:ge|æg)hw/u.test(lemma) ? "Tot" : "Ind"];
      return morph(adjective ? "DET" : "PRON", feats);
    }
    case "adj. poss.":
    case "possessive pron.": {
      const possessor = POSSESSOR[lemma];
      if (!possessor) return undefined;
      feats.Poss = ["Yes"];
      feats.PronType = ["Prs"];
      feats["Person[psor]"] = [possessor[0]];
      if (possessor[1]) feats["Number[psor]"] = [possessor[1]];
      return morph(usage.startsWith("subst.") ? "PRON" : "DET", feats);
    }
    case "adj. card. num.":
      return morph("NUM", { ...feats, NumType: ["Card"] });
    case "adj. ord. num.":
      return morph("ADJ", { ...feats, NumType: ["Ord"] });
    default:
      return undefined;
  }
}
