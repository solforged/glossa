// The annotation written for this reader (data/*.ann): one line of analyses for each line of the text, one token for
// each word, a token's parts (the words sandhi and composition join) divided by "+".
//
//   part  [segment:]lemma.code[=gloss]     "_" in a gloss is a space; the segment is the part as written, when it
//                                          differs from the word (in a word of several parts, from the lemma)
//   code  n noun, j adjective, r pronoun, m numeral, q proper noun, followed by case (n a i d b g l v), number (s p)
//         and gender (m f t for neuter), or by "c" for a member of a compound
//         pp past, pr present participle, gd gerundive, followed by the same or "c"; abs absolutive; inf infinitive
//         v followed by person (1-3), number (s p), tense or mood (p present, a aorist, f future, o optative,
//         i imperative, c conditional, h perfect) and P for passive
//         adv, cj conjunction, i particle, ng negation, int interjection, po postposition
import { formatMorph } from "../../../../src/lib/morph";

export interface Part {
  lemma: string;
  morph: string;
  /** The part as written; absent when it is the whole word. */
  segment?: string;
  gloss?: string;
}

export interface AnnToken {
  parts: Part[];
  /** Where the token is written, for messages. */
  at: string;
}

const CASE: Record<string, string> = { n: "Nom", a: "Acc", i: "Ins", d: "Dat", b: "Abl", g: "Gen", l: "Loc", v: "Voc" };
const NUMBER: Record<string, string> = { s: "Sing", p: "Plur" };
const GENDER: Record<string, string> = { m: "Masc", f: "Fem", t: "Neut" };
const NOMINAL: Record<string, string> = { n: "NOUN", j: "ADJ", r: "PRON", m: "NUM", q: "PROPN" };
const INDECLINABLE: Record<string, string> = {
  adv: "ADV", cj: "CCONJ", i: "PART", ng: "PART", int: "INTJ", po: "ADP",
};
const PARTICIPLE: Record<string, readonly [string, string?]> = { pp: ["Part", "Past"], pr: ["Part", "Pres"], gd: ["Gdv"] };
const TENSE: Record<string, Readonly<Record<string, string>>> = {
  p: { Mood: "Ind", Tense: "Pres" }, a: { Mood: "Ind", Tense: "Past" }, f: { Mood: "Ind", Tense: "Fut" },
  o: { Mood: "Opt" }, i: { Mood: "Imp" }, c: { Mood: "Cnd" }, h: { Mood: "Ind", Tense: "Past", Aspect: "Perf" },
};

function inflection(code: string): Record<string, string[]> | undefined {
  if (code === "c") return { Case: ["Cpd"] };
  const m = /^([naidbglv])([sp])([mft])?$/u.exec(code);
  if (!m) return undefined;
  return { Case: [CASE[m[1]!]!], Number: [NUMBER[m[2]!]!], ...(m[3] && { Gender: [GENDER[m[3]]!] }) };
}

/** A code's UD morphology (src/lib/morph.ts). */
export function morphology(code: string): string | undefined {
  if (Object.hasOwn(INDECLINABLE, code)) return INDECLINABLE[code];
  if (code === "abs") return "VERB VerbForm=Conv";
  if (code === "inf") return "VERB VerbForm=Inf";
  const participle = /^(pp|pr|gd)(.+)$/u.exec(code);
  if (participle) {
    const feats = inflection(participle[2]!);
    const [form, tense] = PARTICIPLE[participle[1]!]!;
    return feats && formatMorph({ upos: "VERB", feats: { ...feats, VerbForm: [form], ...(tense && { Tense: [tense] }) } });
  }
  const verb = /^v([123])([sp])([pafoich])(P?)$/u.exec(code);
  if (verb) {
    const feats = Object.fromEntries(Object.entries(TENSE[verb[3]!]!).map(([name, value]) => [name, [value]]));
    return formatMorph({
      upos: "VERB",
      feats: {
        ...feats, Person: [verb[1]!], Number: [NUMBER[verb[2]!]!], VerbForm: ["Fin"], ...(verb[4] && { Voice: ["Pass"] }),
      },
    });
  }
  const upos = NOMINAL[code[0]!];
  const feats = upos && inflection(code.slice(1));
  return feats ? formatMorph({ upos: upos!, feats }) : undefined;
}

export function parseToken(token: string, at: string): AnnToken {
  const parts = token.split("+").map((text): Part => {
    const m = /^(?:([^:.=]+):)?([^:.=]+)\.([a-z0-9]+P?)(?:=(.+))?$/u.exec(text);
    const morph = m && morphology(m[3]!);
    if (!m || !morph) throw new Error(`${at}: cannot read "${text}"`);
    const [, segment, lemma, , gloss] = m;
    return {
      lemma: lemma!.normalize("NFC").replace(/_/gu, " "), morph, ...(segment && { segment: segment.normalize("NFC") }),
      ...(gloss && { gloss: gloss.replace(/_/gu, " ") }),
    };
  });
  // A part written as its lemma needs no segment of its own.
  if (parts.length > 1) for (const part of parts) part.segment ??= part.lemma;
  return { parts, at };
}

/** An annotation file's passages: the lines that follow each "@id" line, as tokens. "#" opens a comment line. */
export function parseAnnotation(text: string, file: string): Map<string, AnnToken[][]> {
  const passages = new Map<string, AnnToken[][]>();
  let lines: AnnToken[][] | undefined;
  let id = "";
  text.split("\n").forEach((line, i) => {
    if (!line.trim() || line.startsWith("#")) return;
    if (line.startsWith("@")) {
      id = line.slice(1).trim();
      if (passages.has(id)) throw new Error(`${file}:${i + 1}: ${id} is annotated twice`);
      passages.set(id, lines = []);
    } else {
      if (!lines) throw new Error(`${file}:${i + 1}: a line before the first "@"`);
      lines.push(line.trim().split(/\s+/u).map((token) => parseToken(token, `${file}:${i + 1} (${id})`)));
    }
  });
  return passages;
}
