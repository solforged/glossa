// How the Vulgate edition reads PROIEL's Latin: the tag conversion's rules (scripts/core/proiel-morph.ts), restated in
// the features the Latin pack labels, which are LASLA's (packs/lat/morph.ts), and the lemma the reader shows.
import { fold } from "../../../packs/lat/spelling";
import type { ProielRules } from "../../../scripts/core/proiel-morph";

/** LASLA's aspect and tense for a finite verb of each PROIEL tense: the perfect is Aspect=Perf|Tense=Past. */
const FINITE: Readonly<Record<string, readonly [aspect: string, tense: string]>> = {
  Pres: ["Imp", "Pres"], Imp: ["Imp", "Past"], Fut: ["Imp", "Fut"],
  Perf: ["Perf", "Past"], Pqp: ["Perf", "Pqp"], FutPerf: ["Perf", "Fut"],
};
/** LASLA's aspect, without a tense, for a participle or infinitive: the future participle is prospective. */
const NONFINITE: Readonly<Record<string, string>> = { Pres: "Imp", Perf: "Perf", Fut: "Prosp" };

/**
 * Latin for the tag conversion. sum is the auxiliary and copula. LASLA's features replace PROIEL's tense (above), its
 * superlative (Degree=Abs) and its deponents, which are verbs whose lemma ends in -or (Deponent=Yes, as
 * packs/lat/build/morph.ts gives them); sum and its compounds (possum, adsum) have no voice.
 */
export const RULES: ProielRules = {
  name: "Latin",
  aux: (lemma) => lemma === "sum",
  possessors: { meus: ["1", "Sing"], tuus: ["2", "Sing"], noster: ["1", "Plur"], vester: ["2", "Plur"] },
  negative: { non: true, haud: true, nequaquam: true },
  voices: "ap",
  finish: (upos, feats, form) => {
    if (feats.Degree) feats.Degree = feats.Degree.map((degree) => (degree === "Sup" ? "Abs" : degree));
    if (upos !== "VERB" && upos !== "AUX") return;
    const tense = feats.Tense;
    delete feats.Tense;
    if (tense) {
      if (tense.length !== 1) throw new Error(`Latin: several tenses on ${form.lemma}`);
      if (feats.VerbForm?.[0] === "Fin") {
        const [aspect, latin] = FINITE[tense[0]!] ?? [];
        if (!aspect || !latin) throw new Error(`Latin: no tense for ${tense[0]} on ${form.lemma}`);
        feats.Aspect = [aspect];
        feats.Tense = [latin];
      } else {
        const aspect = NONFINITE[tense[0]!];
        if (!aspect) throw new Error(`Latin: no aspect for ${tense[0]} on ${form.lemma}`);
        feats.Aspect = [aspect];
      }
    }
    const lemma = form.lemma.replace(/#\d+$/u, "");
    if (lemma.endsWith("or")) feats.Deponent = ["Yes"];
    if (lemma.endsWith("sum")) delete feats.Voice;
  },
};

/**
 * The spellings of a PROIEL lemma, without its homograph number (volo#1): where PROIEL brackets letters some spellings
 * lack (ex(s)urgo, dext(e)ra), the spelling with them and the one without.
 */
export function lemmaSpellings(lemma: string): [string] | [full: string, short: string] {
  const shown = lemma.replace(/#\d+$/u, "");
  return shown.includes("(") ? [shown.replace(/[()]/gu, ""), shown.replace(/\([^)]*\)/gu, "")] : [shown];
}

/**
 * The lemma the reader shows for PROIEL's: of its spellings, the one with the bracketed letters, or the one without
 * when only that has a Wiktionary entry (`has`, by lookup key).
 */
export function lemmaOf(lemma: string, has: (key: string) => boolean): string {
  const [full, short] = lemmaSpellings(lemma);
  return short !== undefined && !has(fold(full)) && has(fold(short)) ? short : full;
}

/** The Clementine verses whose "os", in the singular's ambiguous form, is a bone ("os ex ossibus meis"). */
const BONES: Readonly<Record<string, true>> = Object.fromEntries([
  "GEN 2.23", "GEN 29.14", "EXO 12.46", "NUM 9.12", "NUM 19.16", "JDG 9.2", "2SA 5.1", "2SA 19.12", "2SA 19.13", "1CH 11.1",
  "JOB 2.5", "JOB 19.20", "PSA 101.6", "PSA 138.15", "EZE 39.15",
].map((verse) => [verse, true]));

/**
 * The Clementine tagger's lemma with PROIEL's homograph number for os, which its training did not keep: a bone (os#2),
 * by the form (ossa) or else the verse, or the mouth (os#1).
 */
export const numbered = (lemma: string, form: string, verse: string): string =>
  lemma !== "os" ? lemma : /^oss/iu.test(form) || Object.hasOwn(BONES, verse) ? "os#2" : "os#1";

/** Names the tagger gave a common word's lemma, by that lemma and the form: the city Ai, and Korah. */
export const MISTAGGED: Readonly<Record<string, string>> = { "hic Hai": "Hai", "cor Core": "Core" };
