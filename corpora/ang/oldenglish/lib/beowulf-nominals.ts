import type { GlossGrammar } from "./beowulf-glossary";

const CASE: Readonly<Record<string, string>> = {
  a: "Acc", d: "Dat", g: "Gen", i: "Ins", n: "Nom", v: "Voc",
};
const GENDER: Readonly<Record<string, string>> = {
  m: "Masc", f: "Fem", n: "Neut", mn: "Masc,Neut", fn: "Fem,Neut", mf: "Fem,Masc",
};
const DEGREE: Readonly<Record<string, string>> = {
  "adj.": "Pos", "comp. adj.": "Cmp", "super. adj.": "Sup",
};
const QUANTIFIER: Readonly<Record<string, string>> = {
  eall: "Tot", ealfela: "Ind", fela: "Ind", monig: "Ind", nan: "Neg", oðer: "Ind", sum: "Ind",
};

const trimSeparators = (label: string): string => label.replace(/^[\s,;]+|[\s,;]+$/gu, "");
const number = (code: string): string => code === "p" ? "Plur" : "Sing";

/** Read the glossary's noun and adjective inflection codes, not case names in usage notes. */
export function nominalMorph({ lemma, surface, head, form, usage }: GlossGrammar): string | undefined {
  const label = trimSeparators(head);
  const occurrence = trimSeparators(form);
  const noun = /^([mfn]{1,2})\.$/u.exec(label);
  if (noun) {
    const gender = GENDER[noun[1]!]!;
    const inflection = /^(?:nickname for Offa\s*;\s*)?([adginv])([sp])\.$/u.exec(occurrence);
    if (!gender || !inflection) return undefined;
    const [, kase, count] = inflection;
    const pos = /^\p{Lu}/u.test(lemma) ? "PROPN" : "NOUN";
    return `${pos} Case=${CASE[kase!]}|Gender=${gender}|Number=${number(count!)}`;
  }

  let degree = DEGREE[label];
  if (!degree) return undefined;
  const inflection = /^(undecl\.,\s*)?([fmn])([adginv])([sp])\.(?:\s+(wk\.))?$/u.exec(occurrence);
  if (!inflection) return undefined;
  const [, undecl, gender, kase, count, weak] = inflection;
  const agree = `Case=${CASE[kase!]}|Gender=${GENDER[gender!]}|Number=${number(count!)}`;
  const note = trimSeparators(usage);
  if (note === "adv.") return "ADV";

  const pronType = QUANTIFIER[lemma];
  if (pronType) {
    const standalone = /^subst\./u.test(note)
      || (lemma === "sum" && note !== "as adj.")
      || lemma === "nan"
      || ((lemma === "fela" || lemma === "ealfela") && note === "w. part. gen.");
    return `${standalone ? "PRON" : "DET"} ${agree}|PronType=${pronType}`;
  }

  // The comparative label for mærum and the positive label for leofestan disagree with their
  // inflections (and the entries for mǣre and lēof in the Harrison–Sharp glossary).
  if (lemma === "mære" && surface === "mærum") degree = "Pos";
  if (lemma === "leof" && surface === "leofestan") degree = "Sup";
  const strength = undecl || /^uninfl\./u.test(note) ? ""
    : weak || degree === "Cmp" || lemma === "Ælmihtiga" ? "|Strength=Weak" : "|Strength=Strong";
  if (lemma === "forma" && degree === "Pos") {
    return `ADJ ${agree}|NumType=Ord${strength}`;
  }

  // The glossary treats these compounds as adjectival lexemes, not as forms of a verb headword.
  // Keep their adjectival agreement and distinguish participial forms from degree. The -end
  // head ealodrincend is an agent noun in this occurrence, as opposed to an adjectival -ende form.
  if (lemma === "ealodrincend") return `NOUN ${agree}`;
  const tense = /^(?:uninfl\.\s+)?pres\. ptc\.$/u.test(note) || lemma === "bealohycgende" ? "Pres"
    : /^pp\.(?:$|,)/u.test(note) && lemma !== "gylden" && lemma !== "fægen" && lemma !== "goldhwæte" ? "Past" : undefined;
  if (tense) return `ADJ ${agree}${strength}|Tense=${tense}|VerbForm=Part`;
  return `ADJ Case=${CASE[kase!]}|Degree=${degree}|Gender=${GENDER[gender!]}|Number=${number(count!)}${strength}`;
}
