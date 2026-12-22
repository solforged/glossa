// Readings the candidate tables get wrong: they match a spelling whatever its case, so a common word can come out as
// the name it shares its letters with.

import type { Analysis } from "../../../../scripts/core/types";

/** The editions capitalize names, so a lowercase word is read as one only where nothing else fits. */
function commonWords(surface: string, analyses: Analysis[]): Analysis[] {
  if (!/^\p{Ll}/u.test(surface)) return analyses;
  const common = analyses.filter(([lemma, morph]) => !/^\p{Lu}/u.test(lemma) && !morph.startsWith("PROPN"));
  return common.length ? common : analyses;
}

type Reading = readonly [lemma: string, morph: string];

const noun = (lemma: string, gender: "Masc" | "Fem" | "Neut", ...cases: string[]): Reading[] => cases.map((c) => {
  const [kase, num] = c.split(" ");
  return [lemma, `NOUN Case=${kase}|Definite=Ind|Gender=${gender}|Number=${num ?? "Sing"}`];
});
const adjective = (lemma: string, gender: "Masc" | "Fem" | "Neut", kase: string, number = "Sing", definite = "Ind"): Reading[] =>
  [[lemma, `ADJ Case=${kase}|Definite=${definite}|Degree=Pos|Gender=${gender}|Number=${number}`]];
const infinitive = (lemma: string, inflClass: "Strong" | "Weak"): Reading =>
  [lemma, `VERB InflClass=${inflClass}|Tense=Pres|VerbForm=Inf|Voice=Act`];
const theyDo = (lemma: string): Reading =>
  [lemma, "VERB InflClass=Weak|Mood=Ind|Number=Plur|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act"];

/**
 * What a word is where no candidate table knows it, by the form as printed: words the Codex Regius edition never
 * annotates, and a name whose contracted form Wiktionary files under the long one.
 */
const READINGS: Readonly<Record<string, readonly Reading[]>> = {
  "bergrisa": noun("bergrisi", "Masc", "Gen Plur"),
  "bergrisi": noun("bergrisi", "Masc", "Nom"),
  "bil": noun("bil", "Neut", "Acc"),
  "feng": noun("fengr", "Masc", "Acc"),
  "frár": adjective("frár", "Masc", "Nom"),
  "frosti": noun("frost", "Neut", "Dat"),
  "fullu": adjective("fullr", "Neut", "Dat"),
  "fundinn": [["finna", "VERB Case=Nom|Definite=Ind|Gender=Masc|InflClass=Strong|Number=Sing|Tense=Past|VerbForm=Part|Voice=Act"]],
  "garmar": noun("garmr", "Masc", "Nom Plur"),
  "garmi": noun("garmr", "Masc", "Dat"),
  "gera": [infinitive("gera", "Weak"), theyDo("gera"), ...noun("geri", "Masc", "Gen Plur")],
  "ginnarr": noun("ginnarr", "Masc", "Nom"),
  "gler": noun("gler", "Neut", "Acc"),
  "gotna": noun("gotnar", "Masc", "Gen Plur"),
  "gráð": noun("gráð", "Neut", "Acc"),
  "grímr": noun("grímr", "Masc", "Nom"),
  "gunnr": noun("gunnr", "Fem", "Nom"),
  "gustr": noun("gustr", "Masc", "Nom"),
  "gymir": noun("gymir", "Masc", "Nom"),
  "gömul": adjective("gamall", "Fem", "Nom"),
  "göll": noun("gǫll", "Fem", "Nom"),
  "hata": [infinitive("hata", "Weak")],
  "hati": noun("hati", "Masc", "Nom"),
  "haudr": noun("hauðr", "Neut", "Nom"),
  "helgu": adjective("heilagr", "Neut", "Dat", "Sing", "Def"),
  "hlökk": noun("hlǫkk", "Fem", "Nom"),
  "hringr": noun("hringr", "Masc", "Nom"),
  "hrings": noun("hringr", "Masc", "Gen"),
  "hriþ": noun("hríð", "Fem", "Acc"),
  "hríð": noun("hríð", "Fem", "Acc", "Nom"),
  "hróðrs": noun("hróðr", "Masc", "Gen"),
  "hrönn": noun("hrǫnn", "Fem", "Nom"),
  "hárs": noun("hár", "Neut", "Gen"),
  "kjalar": noun("kjǫlr", "Masc", "Gen"),
  "lofts": noun("lopt", "Neut", "Gen"),
  "magna": [theyDo("magna")],
  "nauð": noun("nauð", "Fem", "Acc"),
  "norðri": noun("norðr", "Neut", "Dat"),
  "nýi": adjective("nýr", "Masc", "Nom", "Sing", "Def"),
  "otr": noun("otr", "Masc", "Nom", "Acc"),
  "rán": noun("rán", "Neut", "Nom", "Acc"),
  "rúni": noun("rúni", "Masc", "Nom"),
  "sif": noun("sif", "Fem", "Acc"),
  "skaði": noun("skaði", "Masc", "Nom"),
  "skeggjöld": noun("skeggǫld", "Fem", "Nom"),
  "skuld": noun("skuld", "Fem", "Nom"),
  "suðri": noun("suðr", "Neut", "Dat"),
  "sumars": noun("sumar", "Neut", "Gen"),
  "sverri": noun("sverrir", "Masc", "Dat"),
  "uðr": noun("unnr", "Fem", "Nom"),
  "vestri": noun("vestr", "Neut", "Dat"),
  "vitar": noun("viti", "Masc", "Nom Plur"),
  "ylgr": noun("ylgr", "Fem", "Nom"),
  "yngva": noun("yngvi", "Masc", "Acc"),
  "yngvi": noun("yngvi", "Masc", "Nom"),
  "áá": [["á", "ADP Govern=Dat"]],
  "ægir": [...noun("ægir", "Masc", "Nom"), ...noun("ǿgir", "Masc", "Nom")],
  "óðs": noun("óðr", "Masc", "Gen"),
  "ýmis": adjective("ýmiss", "Neut", "Acc", "Plur"),
  "þekkr": adjective("þekkr", "Masc", "Nom"),
  "Hölga": [["Hǫlgi", "PROPN Case=Gen|Gender=Masc|Number=Sing"]],
  "Þórðr": [["Þórðr", "PROPN Case=Nom|Gender=Masc|Number=Sing"]],
};

/** A word's candidates, corrected: its own reading where the tables have it wrong, else common words before names. */
export function corrected(surface: string, candidates: () => Analysis[]): Analysis[] {
  const readings = Object.hasOwn(READINGS, surface) ? READINGS[surface]! : undefined;
  return readings ? readings.map(([lemma, morph]): Analysis => [lemma, morph, "w"]) : commonWords(surface, candidates());
}
