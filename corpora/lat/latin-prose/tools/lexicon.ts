// Gives a word UDPipe has tagged in context the lemma and features LASLA gives its form, so that a word of these texts
// is the same word as in the classical reader. LASLA's readings of the form are ranked by how far they agree with
// UDPipe's; a form LASLA lacks keeps UDPipe's analysis, under LASLA's spelling of the lemma where it has the lemma.
import { fold } from "../../../../packs/lat/spelling";

/** The features the Latin pack labels (packs/lat/morph.ts); others a tagger writes are dropped. */
const LABELLED: Readonly<Record<string, readonly string[]>> = {
  Case: ["Nom", "Gen", "Dat", "Acc", "Abl", "Voc", "Loc"], Gender: ["Masc", "Fem", "Neut"], Number: ["Sing", "Plur"],
  Person: ["1", "2", "3"], Degree: ["Pos", "Cmp", "Abs"], Mood: ["Ind", "Sub", "Imp"], Voice: ["Act", "Pass"],
  VerbForm: ["Fin", "Inf", "Part", "Ger", "Gdv", "Sup"], Tense: ["Pres", "Past", "Pqp", "Fut"], Aspect: ["Imp", "Perf", "Prosp"],
  NumType: ["Card", "Ord", "Dist", "Mult"], PronType: ["Prs", "Rel", "Dem", "Int", "Ind", "Emp", "Tot", "Neg", "Con", "Rcp"],
  Poss: ["Yes"], Reflex: ["Yes"], Polarity: ["Neg"], PartType: ["Emp", "Int"], AdpType: ["Prep"], ConjType: ["Cmpr"],
  InflClass: ["IndEurA", "IndEurO", "IndEurX", "IndEurI", "IndEurU", "IndEurE", "Ind", "IndEurInd", "LatPron", "LatAnom", "LatA",
    "LatE", "LatX", "LatI2", "LatI"],
  "InflClass[nominal]": ["IndEurA", "IndEurO", "IndEurX", "IndEurI", "IndEurU", "IndEurE"],
};

export interface Reading {
  lemma: string;
  upos: string;
  feats: Readonly<Record<string, string>>;
  variant: string;
  count: number;
}

export interface Tagged {
  lemma: string;
  upos: string;
  feats: Readonly<Record<string, string>>;
}

export const parseFeats = (feats: string): Record<string, string> => {
  const out: Record<string, string> = {};
  if (feats === "_" || !feats) return out;
  for (const pair of feats.split("|")) {
    const [name, value] = pair.split("=") as [string, string];
    if (LABELLED[name]?.includes(value)) out[name] = value;
  }
  return out;
};

export const formatFeats = (feats: Readonly<Record<string, string>>): string =>
  Object.entries(feats).sort(([a], [b]) => a.localeCompare(b, "en")).map(([k, v]) => `${k}=${v}`).join("|") || "_";

/** How much agreement in each feature says, and disagreement against. */
const WEIGHT: Readonly<Record<string, number>> = {
  Case: 2.5, Number: 1.2, Gender: 0.6, Mood: 1.5, VerbForm: 2, Person: 1.2, Tense: 0.8, Aspect: 0.8, Voice: 0.4,
};

const CLASSES: Readonly<Record<string, string>> = {
  VERB: "v", AUX: "v", NOUN: "n", PROPN: "n", ADJ: "n", NUM: "n", PRON: "p", DET: "p", ADV: "f", CCONJ: "f", SCONJ: "f",
  PART: "f", ADP: "f", INTJ: "f",
};

export class Lexicon {
  /** Readings of each form, by its fold. */
  private readonly forms = new Map<string, Map<string, Reading>>();
  /** Each lemma fold's spellings with their class, most frequent first. */
  private lemmas: Map<string, Reading[]> | undefined;
  private readonly lemmaCounts = new Map<string, Reading>();
  /** Forms written as one word with an enclitic, and how often. */
  private readonly joined = new Map<string, number>();

  add(form: string, lemma: string, upos: string, feats: string, variant: string): void {
    const key = fold(form);
    let readings = this.forms.get(key);
    if (!readings) this.forms.set(key, readings = new Map());
    const id = `${lemma}\t${upos}\t${feats}\t${variant}`;
    const reading = readings.get(id);
    if (reading) reading.count++;
    else readings.set(id, { lemma, upos, feats: parseFeats(feats), variant, count: 1 });
    const lemmaId = `${lemma}\t${upos}\t${variant}`;
    const entry = this.lemmaCounts.get(lemmaId);
    if (entry) entry.count++;
    else this.lemmaCounts.set(lemmaId, { lemma, upos, feats: parseFeats(feats), variant, count: 1 });
  }

  /** The folded forms it reads. */
  keys(): Set<string> {
    return new Set(this.forms.keys());
  }

  /** Adds a CoNLL-U (or CoNLL-UP) file's words, but for the forms in `skip` (folded). */
  addConllu(source: string, variantKey: string, skip?: ReadonlySet<string>): void {
    for (const row of source.split("\n")) {
      if (!row || row.startsWith("#")) continue;
      const cols = row.split("\t");
      const [id, form, lemma, upos, , feats] = cols as [string, string, string, string, string, string];
      if (id.includes("-")) {
        const key = fold(form);
        this.joined.set(key, (this.joined.get(key) ?? 0) + 1);
        continue;
      }
      if (!lemma || lemma === "_" || upos === "PUNCT" || upos === "X" || skip?.has(fold(form))) continue;
      const variant = cols[9]?.split("|").find((pair) => pair.startsWith(`${variantKey}=`))?.slice(variantKey.length + 1) ?? "";
      this.add(form, lemma, upos, feats ?? "_", variant);
    }
  }

  has(form: string): boolean {
    return this.forms.has(fold(form));
  }

  /** How often the form is read in all. */
  count(form: string): number {
    let n = 0;
    for (const r of this.forms.get(fold(form))?.values() ?? []) n += r.count;
    return n;
  }

  /** Whether the form is more often an enclitic joined to its word than a word of its own. */
  isJoined(form: string): boolean {
    return (this.joined.get(fold(form)) ?? 0) > this.count(form);
  }

  private spellings(lemma: string): Reading[] {
    if (!this.lemmas) {
      this.lemmas = Map.groupBy(this.lemmaCounts.values(), (r) => fold(r.lemma));
      for (const list of this.lemmas.values()) list.sort((a, b) => b.count - a.count);
    }
    return this.lemmas.get(fold(lemma)) ?? [];
  }

  /** The reading of `form` for a word UDPipe read as `tagged`, or the reading `tagged` itself gives; `only` limits LASLA's. */
  resolve(form: string, tagged: Tagged, only: (reading: Reading) => boolean = () => true): Reading {
    const readings = [...this.forms.get(fold(form))?.values() ?? []].filter(only);
    const spelled = this.spellings(tagged.lemma);
    const own = fold(tagged.lemma);
    let best: Reading | undefined;
    let score = -Infinity;
    for (const r of readings) {
      let s = r.upos === tagged.upos ? 4
        : CLASSES[r.upos] === CLASSES[tagged.upos] ? (CLASSES[r.upos] === "v" || CLASSES[r.upos] === "p" ? 3.5 : 1.5) : 0;
      if (fold(r.lemma) === own) s += 3;
      for (const [name, weight] of Object.entries(WEIGHT)) {
        const a = r.feats[name];
        const b = tagged.feats[name];
        if (a && b) s += a === b ? weight : -weight;
      }
      s += 1.5 * Math.log10(r.count + 1);
      if (s > score) {
        best = r;
        score = s;
      }
    }
    // A name LASLA never has is not the common word of the same letters.
    if (best && tagged.upos === "PROPN" && /^\p{Lu}/u.test(form) && readings.every((r) => r.variant !== "N" && r.upos !== "PROPN" && r.upos !== "ADJ")) {
      best = undefined;
    }
    if (!best) {
      const known = spelled.find((r) => CLASSES[r.upos] === CLASSES[tagged.upos]);
      const lemma = known?.lemma ?? tagged.lemma.toLowerCase().replace(/v/gu, "u").replace(/j/gu, "i");
      const feats = { ...tagged.feats };
      if (known?.feats.InflClass && (tagged.upos === "VERB" || tagged.upos === "NOUN")) feats.InflClass = known.feats.InflClass;
      return { lemma, upos: tagged.upos, feats, variant: known?.variant ?? (tagged.upos === "PROPN" ? "N" : ""), count: 0 };
    }
    const agrees = (["Case", "Number", "Mood", "VerbForm", "Person"] as const)
      .every((name) => !best.feats[name] || !tagged.feats[name] || best.feats[name] === tagged.feats[name]);
    if (agrees) return best;
    // LASLA never met the form so: the context's features with the word's inflection class.
    const feats: Record<string, string> = { ...tagged.feats };
    for (const name of ["InflClass", "InflClass[nominal]", "Voice", "PronType", "NumType"] as const) {
      if (best.feats[name] && !feats[name] && CLASSES[best.upos] === CLASSES[tagged.upos]) feats[name] = best.feats[name];
    }
    if (CLASSES[best.upos] !== CLASSES[tagged.upos]) return best;
    return { ...best, feats };
  }
}
