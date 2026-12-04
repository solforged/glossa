// One spelling per lemma. The model that tagged the Cantar (data/ANNOTATION.md) mostly writes a lemma in the poem's
// spelling but now and then in another (ser for seer, merced for merçed, Diaz for Díaz), which would split the word's
// lexicon entry. Each spelling here is replaced by the one the tags use most, or by the poem's where they are even.
// A key "lemma UPOS" applies to that word class only (y the adverb is ý, 'there'; y the conjunction is e).

export const SPELLINGS: Readonly<Record<string, string>> = {
  "Alvaroz": "Álvaroz",
  "alcaçer": "alcáçer",
  "afé": "afe",
  "assi": "assí",
  "cena": "çena",
  "ceñir": "çeñir",
  "cerca": "çerca",
  "cibdad": "çibdad",
  "ciento": "çiento",
  "cincha": "çincha",
  "cinquaenta": "çinquaenta",
  "como": "commo",
  "cómo": "cómmo",
  "coñoscer": "conosçer",
  "coñoscedor": "coñosçedor",
  "coraçon": "coraçón",
  "criador": "Criador",
  "dia": "día",
  "Diago": "Díago",
  "Diaz": "Díaz",
  "dona": "doña",
  "enbair": "enbaír",
  "espacio": "espaçio",
  "esto": "este",
  "estonces": "estonçes",
  "galardon": "galardón",
  "gañado": "ganado",
  "gañar": "ganar",
  "García": "Garçía",
  "Garciaz": "Garçiaz",
  "Garçi": "Garci",
  "Gonçalvez": "Gonçálvez",
  "gradecer": "gradeçer",
  "gradesçer": "gradescer",
  "huesped": "huésped",
  "Leon": "León",
  "merced": "merçed",
  "merecer": "mereçer",
  "nacer": "nascer",
  "naçer": "nascer",
  "nasçer": "nascer",
  "noch": "noche",
  "oir": "oír",
  "palacio": "palaçio",
  "pensar": "penssar",
  "pero PROPN": "Pero",
  "preciado": "preçiado",
  "recebir": "reçebir",
  "recibir": "reçebir",
  "reçibir": "reçebir",
  "rio": "río",
  "Ruy": "Roy",
  "ser": "seer",
  "sinón": "sinon",
  "tercero": "terçero",
  "treínta": "treinta",
  "vazio": "vázio",
  "vencer": "vençer",
  "y ADV": "ý",
  "y CCONJ": "e",
  "çervicio": "çerviçio",
};

/**
 * Lexicon glosses for the possessives, which Wiktionary has no Old Spanish entry for and whose modern entries gloss
 * badly (su: "apocopic form of suyo"), and for seer, whose first sense, 'to sit', is not the poem's.
 */
export const GLOSSES: Readonly<Record<string, string>> = {
  mio: "my, mine",
  to: "your, yours (thy, thine)",
  so: "his, her, its, their",
  seer: "to be; to sit, to stay",
};

const used = new Set<string>();

/** The lemma's one spelling, for a word of class `upos`. */
export function spelling(lemma: string, upos: string): string {
  for (const key of [`${lemma} ${upos}`, lemma]) {
    if (Object.hasOwn(SPELLINGS, key)) {
      used.add(key);
      return SPELLINGS[key]!;
    }
  }
  return lemma;
}

/** The SPELLINGS no lemma used, which the build reports as stale. */
export const unusedSpellings = (): string[] => Object.keys(SPELLINGS).filter((key) => !used.has(key));
