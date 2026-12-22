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
  "cuydar": "cuidar",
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

/**
 * The poem's sense of a word whose entries open on another: lemma → the dictionary that has it, the word it is entered
 * under there, and how the sense begins. The dictionary record leads with that sense, and a Spanish one replaces the
 * Old Spanish entry, which misleads (sí read as si, 'if'; ver, "alternative form of veer").
 */
export const SENSES: Readonly<Record<string, readonly [dictionary: "wikt" | "wikt-es", word: string, sense: string]>> = {
  adeliñar: ["wikt-es", "adeliñar", "to head, to set out"],
  adelinnar: ["wikt-es", "adeliñar", "to head, to set out"],
  aduzir: ["wikt-es", "aducir", "to bring"],
  atorgar: ["wikt", "atorgar", "to grant"],
  Campeador: ["wikt-es", "campeador", "champion"],
  Canpeador: ["wikt-es", "campeador", "champion"],
  catar: ["wikt-es", "catar", "to examine, look at"],
  corte: ["wikt-es", "corte", "court (the hall"],
  cosso: ["wikt-es", "coso", "road, way"],
  derecho: ["wikt-es", "derecho", "correct, appropriate, right"],
  ensayar: ["wikt-es", "ensayar", "to test, to try out"],
  escaño: ["wikt-es", "escaño", "bench with a backrest"],
  espedir: ["wikt-es", "despedir", "to say goodbye"],
  fartar: ["wikt-es", "hartar", "to satisfy"],
  franco: ["wikt-es", "franco", "generous, liberal"],
  grado: ["wikt-es", "grado", "will, wish"],
  guardar: ["wikt-es", "guardar", "to keep"],
  iffante: ["wikt-es", "infante", "prince, infante"],
  ifante: ["wikt-es", "infante", "prince, infante"],
  infante: ["wikt-es", "infante", "prince, infante"],
  lid: ["wikt-es", "lid", "fight"],
  mandar: ["wikt", "mandar", "to order"],
  marco: ["wikt-es", "marco", "marco, Spanish mark"],
  mio: ["wikt-es", "mío", "mine, my"],
  natural: ["wikt-es", "natural", "native; indigenous"],
  Pero: ["wikt-es", "Pedro", "a male given name"],
  pesar: ["wikt", "pesar", "to burden"],
  poridad: ["wikt-es", "puridad", "secretiveness"],
  posar: ["wikt-es", "posar", "to stay or lodge"],
  puridad: ["wikt-es", "puridad", "secretiveness"],
  quinta: ["wikt-es", "quinto", "fifth"],
  rapaz: ["wikt-es", "rapaz", "lad; kiddo"],
  recordar: ["wikt-es", "recordar", "to wake up"],
  sávana: ["wikt-es", "sábana", "sheet"],
  seer: ["wikt", "seer", "to be"],
  señor: ["wikt-es", "señor", "master"],
  sí: ["wikt-es", "así", "like this"],
  sierra: ["wikt-es", "sierra", "mountain range"],
  sinon: ["wikt-es", "sino", "but (rather)"],
  so: ["wikt-es", "suyo", "his, hers, its"],
  tierra: ["wikt-es", "tierra", "land, country"],
  to: ["wikt-es", "tuyo", "yours, your"],
  tuerto: ["wikt-es", "tuerto", "tort, injury"],
  varaja: ["wikt-es", "baraja", "quarrel"],
  varajar: ["wikt-es", "barajar", "to quarrel"],
  yente: ["wikt", "yente", "people"],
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
