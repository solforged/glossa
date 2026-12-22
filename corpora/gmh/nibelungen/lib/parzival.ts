// Readings for Parzival's words. MHDBDB gives a lemma and the word classes that lemma can have, and no inflection, so a
// word is read as a lemma and a word class. Where MHDBDB allows several classes, or leaves the word unlemmatized (the
// same pronouns and particles as in the Nibelungenlied), the Nibelungenlied's tagged words settle which it is.
import { formatMorph, parseMorph } from "../../../../src/lib/morph";
import type { MhdbdbWord } from "./mhdbdb";

/** MHDBDB's word classes as UD's; NEG, IPA (interrogative) and GRA (of degree) qualify another, when there is one. */
const CLASSES: Readonly<Record<string, string>> = {
  NOM: "NOUN", NAM: "PROPN", VRB: "VERB", VEX: "AUX", VEM: "AUX", ADJ: "ADJ", ADV: "ADV", ART: "DET", DET: "DET",
  PRO: "PRON", POS: "DET", PRP: "ADP", CNJ: "CCONJ", NUM: "NUM", INJ: "INTJ",
};
const QUALIFIERS: Readonly<Record<string, string>> = { NEG: "PART", IPA: "PRON", GRA: "ADV" };

/** Classes the two taggings draw apart differently: what MHDBDB calls one, the Nibelungenlied's tags may call the other. */
const KIN: Readonly<Record<string, string>> = {
  VERB: "verb", AUX: "verb", DET: "pronoun", PRON: "pronoun", CCONJ: "conjunction", SCONJ: "conjunction",
  NOUN: "noun", PROPN: "noun",
};
const kin = (upos: string): string => KIN[upos] ?? upos;

/** The features that belong to the word as such; the others are of one occurrence. */
const LEXICAL = ["PronType", "Poss", "Reflex", "VerbType", "NumType", "Polarity", "PartType", "Person[psor]", "Number[psor]"];

function lexical(morph: string): string {
  const { upos, feats } = parseMorph(morph);
  return formatMorph({ upos, feats: Object.fromEntries(Object.entries(feats).filter(([name]) => LEXICAL.includes(name))) });
}

/**
 * Unlemmatized forms the Nibelungenlied does not have and Parzival never lemmatizes: the lemma (in MHDBDB's spelling)
 * and word class of each, from its line.
 */
export const PARZIVAL_FORMS: Readonly<Record<string, string>> = {
  "wîs": "wîs ADJ", schame: "schame NOUN", phlegen: "phlegen VERB", gevalt: "vellen VERB", erst: "er PRON",
  gebot: "gebieten VERB", "vlôch": "vliehen VERB", "vlîz": "vlîʒ NOUN", ehte: "ahte NUM", valte: "vellen VERB",
  vromen: "vrume NOUN", "vüeren": "vüeren VERB", phlege: "phlege NOUN", vuoren: "varn VERB", graben: "grabe NOUN",
  decke: "decke NOUN", obe: "obe ADV", gewuoc: "gewahen VERB", sparn: "sparn VERB", gerich: "gerich NOUN",
  mane: "manen VERB", halden: "halden VERB", "kür": "kür NOUN", linde: "linde ADJ", "vrâgens": "vrâgen VERB",
  varnde: "varn VERB", gelust: "gelust NOUN", widerwac: "widerwegen VERB", blic: "blic NOUN", streich: "strîchen VERB",
  "lôt": "Lôt PROPN", halben: "halp ADJ", schoup: "schoup NOUN", "brizljân": "Brizljân PROPN", "gevüege": "gevüege ADJ",
  zende: "ende NOUN", geschicket: "schicken VERB", "dürren": "dürre ADJ", sange: "sanc NOUN", sachen: "sache NOUN",
  cuns: "cuns NOUN", gewent: "gewenen VERB", knien: "knien VERB", "gelîchen": "gelîchen VERB", bite: "biten VERB",
  stich: "stich NOUN", geluste: "gelüsten VERB", hazze: "haʒ NOUN", ringent: "ringen VERB", borte: "borte NOUN",
  "trân": "trân NOUN", stal: "steln VERB", swenden: "swenden VERB", lam: "lam ADJ", dol: "dol NOUN", zarte: "zerren VERB",
  schrei: "schrîen VERB", kraz: "kraz NOUN", schaten: "schate NOUN", geschickede: "geschickede NOUN",
  erberme: "erbärme NOUN", gedinge: "gedinge NOUN", trouf: "triefen VERB", stegen: "stege NOUN", glesten: "glesten VERB",
  vergolden: "vergelten VERB", schaben: "schaben VERB", wasen: "wase NOUN", "zevüeret": "zevüeren VERB",
  lent: "lenen VERB", zuc: "zuc NOUN", vordern: "vorder NOUN", geziuge: "geziuc NOUN", sandes: "sant NOUN",
  liuge: "liegen VERB", brimmen: "brimmen VERB", meins: "meinen VERB", geniez: "genieʒ NOUN", "kêrens": "kêren VERB",
  neigen: "neigen VERB", traege: "træge ADJ", "gemâle": "gemâl ADJ", lenden: "lende NOUN", fieren: "fier ADJ",
  zarten: "zerren VERB", bewarten: "bewarn VERB", lege: "legen VERB", geruowet: "ruowen VERB", sei: "sei X",
  spitze: "spitze NOUN", enmaht: "mügen AUX", gezemt: "zemen VERB", vrumen: "vrümen VERB", vort: "vort ADV",
  riuten: "riuten VERB", eren: "ern VERB", schart: "schart ADJ", "vürte": "vurt NOUN", riche: "rechen VERB",
  "spân": "spân NOUN", ringens: "ringen VERB", heizes: "heiʒʒen VERB", ier: "ern VERB", verscherte: "verscherten VERB",
  gerechen: "rechen VERB", zechen: "zechen VERB", schoube: "schoup NOUN", loube: "loube NOUN", "sîs": "sîn AUX",
  vrum: "vrum ADJ", "wîser": "wîser NOUN", "schûften": "schûft NOUN", "rûhen": "rûch ADJ", vasten: "vasten VERB",
  eise: "eise NOUN", "betrâgen": "betrâgen VERB", noit: "Noit PROPN", span: "spannen VERB", schocken: "schocke NOUN",
  mager: "mager ADJ", albe: "albe NOUN", bewanden: "bewenden VERB", merre: "mêr ADJ", gereche: "rechen VERB",
  hern: "her NOUN", vellen: "vellen VERB", drucke: "druc NOUN", zirben: "zirben VERB", gemenge: "gemenge NOUN",
  urborn: "urborn VERB", lone: "lônen VERB", widerwant: "widerwenden VERB", geveilet: "veilen VERB",
  biuge: "biuge NOUN", "île": "île NOUN", terre: "terre NOUN", unsz: "wir PRON", state: "state NOUN",
  garnes: "garnen VERB", kloben: "klobe NOUN", lacken: "lachen NOUN", geschihte: "geschiht NOUN", "hâts": "haben AUX",
  kriege: "kriec NOUN", weich: "wîchen VERB", holn: "holn VERB", werst: "sîn AUX", "vrâctes": "vrâgen VERB",
  zangen: "zange NOUN", "genôzen": "genôʒ NOUN", vach: "vach NOUN", surziere: "surziere NOUN", vuozen: "vuoʒ NOUN",
  gelieben: "liep ADJ", krieche: "Krieche PROPN", turkoite: "turkoite NOUN", muor: "muor NOUN",
  missewenden: "missewende NOUN", la: "la DET", zeltstangen: "zeltstange NOUN",
};

/** How often the Nibelungenlied's words have each reading, by some key. */
type Evidence = Map<string, Map<string, number>>;

function count(evidence: Evidence, key: string, reading: string): void {
  let readings = evidence.get(key);
  if (!readings) evidence.set(key, readings = new Map());
  readings.set(reading, (readings.get(reading) ?? 0) + 1);
}

const commonest = (readings: ReadonlyMap<string, number> | undefined): [string, number][] =>
  [...readings ?? []].sort((a, b) => b[1] - a[1]);

/** A second reading of an unlemmatized form is given when the Nibelungenlied has it this often. */
const SHARE = 0.2;

export interface Reading {
  lemma: string;
  morph: string;
}

/** Reads Parzival's words by the Nibelungenlied's, which are given to `learn`, and by Parzival's own lemmatized ones. */
export class ParzivalReader {
  /** Keys "form lemma" and "lemma"; readings are lexical morphologies. */
  private readonly classes: Evidence = new Map();
  /** Keys are written forms; readings are "lemma\tmorphology". */
  private readonly forms: Evidence = new Map();
  /** Keys are written forms; readings are "lemma\tMHDBDB's classes". */
  private readonly own: Evidence = new Map();
  readonly unread = new Set<string>();

  constructor(private readonly lexicon: ReadonlyMap<string, string>, words: Iterable<MhdbdbWord>) {
    for (const word of words) {
      if (word.lemmaRef) count(this.own, word.form, `${this.lemmaOf(word)}\t${word.pos ?? ""}`);
    }
  }

  private lemmaOf(word: MhdbdbWord): string {
    const lemma = this.lexicon.get(word.lemmaRef!);
    if (lemma === undefined) throw new Error(`${word.id}: ${word.lemmaRef} is not in the lexicon`);
    return lemma;
  }

  /** One tagged word of the Nibelungenlied. */
  learn(form: string, lemma: string, morph: string): void {
    const reading = lexical(morph);
    count(this.classes, `${form} ${lemma}`, reading);
    count(this.classes, lemma, reading);
    count(this.forms, form, `${lemma}\t${reading}`);
  }

  /** The reading of a lemma whose classes MHDBDB gives as `pos`: the Nibelungenlied's, where it is one of those. */
  private ofClasses(form: string, lemma: string, pos: string): Reading[] {
    if (/^\p{Lu}/u.test(lemma)) return [{ lemma, morph: "PROPN" }];
    const names = pos.split(" ").filter(Boolean);
    let allowed = names.filter((name) => Object.hasOwn(CLASSES, name)).map((name) => CLASSES[name]!);
    if (!allowed.length) allowed = names.map((name) => QUALIFIERS[name] ?? "").filter(Boolean);
    const kinds = new Set(allowed.map(kin));
    const known = commonest(this.classes.get(`${form} ${lemma}`)).concat(commonest(this.classes.get(lemma)))
      .find(([morph]) => !kinds.size || kinds.has(kin(parseMorph(morph).upos)));
    if (known) return [{ lemma, morph: known[0] }];
    if (!allowed.length) return [];
    return [...new Set(allowed)].slice(0, 2).map((upos) => ({
      lemma,
      morph: formatMorph({
        upos, feats: upos === "PART" ? { Polarity: ["Neg"] } : names.includes("POS") && upos === "DET" ? { Poss: ["Yes"] } : {},
      }),
    }));
  }

  read(word: MhdbdbWord): Reading[] {
    if (word.lemmaRef) {
      const readings = this.ofClasses(word.form, this.lemmaOf(word), word.pos ?? "");
      if (readings.length) return readings;
    }
    const tagged = commonest(this.forms.get(word.form));
    if (tagged.length) {
      const total = tagged.reduce((sum, [, n]) => sum + n, 0);
      return tagged.filter(([, n], i) => i === 0 || (i === 1 && n >= SHARE * total)).map(([reading]) => {
        const [lemma, morph] = reading.split("\t");
        return { lemma: lemma!, morph: morph! };
      });
    }
    const elsewhere = commonest(this.own.get(word.form))[0];
    if (elsewhere) {
      const [lemma, pos] = elsewhere[0].split("\t");
      const readings = this.ofClasses(word.form, lemma!, pos!);
      if (readings.length) return readings;
    }
    const listed = PARZIVAL_FORMS[word.form];
    if (listed) {
      const [lemma, upos] = listed.split(" ");
      return [{ lemma: lemma!, morph: upos === "X" ? "X Foreign=Yes" : upos! }];
    }
    this.unread.add(word.form);
    return [];
  }
}
