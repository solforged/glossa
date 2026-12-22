// Repairs UDPipe 2 (french-gsd-ud-2.17-251125) lemma and morphology slips on 19th-century literary French and maps
// 1864 spellings to modern Wiktionary headwords without altering Fustel de Coulanges's displayed text.
import type { Token } from "../../../../../scripts/core/conllu";
import type { Repaired } from "../../../../../scripts/core/udpipe-reader";

/** UDPipe French-GSD lemma → corrected French lemma. */
const LEMMA_REPAIRS: Readonly<Record<string, string>> = {
  poûvoir: "pouvoir",
  pusser: "pouvoir",
  dûevoir: "devoir",
  dvoir: "durer",
  êre: "être",
  uînt: "venir",
  mœur: "mœurs",
  mâne: "mânes",
  Lares: "Lare",
  Lar: "Lare",
  pénate: "Pénates",
  Penates: "Pénates",
  penates: "Pénates",
  prémice: "prémices",
  ossement: "ossements",
  entraille: "entrailles",
  scipion: "Scipions",
  institute: "Institutes",
  sapindas: "sapinda",
  samanodacas: "samanodaca",
  gentile: "gentiles",
  consorte: "consortes",
  libripen: "libripens",
  Goths: "Goth",
  lèguer: "léguer",
  villæ: "villa",
  aleu: "alleu",
  servil: "servile",
  Alamans: "Alaman",
  lètes: "lète",
  leg: "legs",
  disposion: "disposition",
  "petits-fil": "petit-fils",
  "toute-puissant": "tout-puissant",
  épar: "épars",
  sacr: "sacra",
  prononçer: "prononcer",
  plaçer: "placer",
  traçer: "tracer",
  exerçer: "exercer",
  commençer: "commencer",
  avançer: "avancer",
  essaier: "essayer",
  répondître: "répondre",
  accroisser: "accroître",
  mangr: "manger",
  disparer: "disparaître",
  resplendre: "resplendir",
  passâr: "passer",
  participâer: "participer",
  prescrivre: "prescrire",
  désaisir: "dessaisir",
  restâtir: "rester",
  mourer: "mourir",
  meurer: "mourir",
  revêtre: "revêtir",
  vêtre: "vêtir",
  éteigner: "éteindre",
  éteignîre: "éteindre",
  feigner: "feindre",
  cruer: "croire",
  croyer: "croire",
  imprévoir: "imprévu",
  contraigner: "contraindre",
  délèéuer: "déléguer",
  imbuer: "imbu",
  préférâr: "préférer",
  transmetter: "transmettre",
  interdiser: "interdire",
  conservir: "conserver",
  régisser: "régir",
  permîre: "permettre",
  commandâr: "commander",
  suffir: "suffire",
  sacrifer: "sacrifier",
  vir: "vivre",
  arrivâer: "arriver",
  règler: "régler",
  véner: "vénérer",
  "aurions-noure": "avoir",
  payâer: "payer",
  enjoigner: "enjoindre",
  naisser: "naître",
  osât: "oser",
  "donne-nous": "donner",
  "pardonne-nous": "pardonner",
  "rends-nous": "rendre",
  "dieux-là": "dieu",
  "temps-là": "temps",
  "jour-là": "jour",
  "très-bonne": "bon",
  "non-seulement": "non seulement",
  appeller: "appeler",
  asseyer: "asseoir",
  fîre: "faire",
  votâer: "voter",
  naquire: "naître",
  inscrivir: "inscrire",
  croistre: "croire",
  Junons: "Junon",
  semaille: "semailles",
  comice: "comices",
  répander: "répandre",
  "és-tu": "être",
  suffîre: "suffire",
  unisser: "unir",
  conçurer: "concevoir",
  vécurer: "vivre",
  propageer: "propager",
  "de.lequel": "lequel",
  apprire: "apprendre",
  soumir: "soumettre",
  recommecer: "recommencer",
  accroîre: "accroître",
  usâer: "user",
  prétendître: "prétendre",
  posséer: "posséder",
  "cherche-leur": "chercher",
  fater: "fata",
  ensevelisser: "ensevelir",
  êtrae: "être",
  "gardons-noure": "garder",
  protégeer: "protéger",
  veiller1: "veiller",
  "prends-nousr": "prendre",
  permir: "permettre",
  revêter: "revêtir",
  vêter: "vêtir",
  epulone: "epulones",
  règner: "régner",
  "quelqu'erreur": "erreur",
  suire: "suivre",
  assurasser: "assurer",
  existasser: "exister",
  contentir: "contenter",
  changr: "changer",
  tombasser: "tomber",
  mîttre: "mettre",
  apprendr: "apprendre",
  écartir: "écarter",
  restasser: "rester",
  crûer: "croire",
  sincer: "sincère",
  prévir: "prévoir",
  "rois-prêtre": "roi-prêtre",
  perdître: "perdre",
  crurer: "croire",
  offerer: "offrir",
  succéer: "succéder",
  sacher: "savoir",
  éparser: "épars",
  allèéuer: "alléguer",
  réunître: "réunir",
  fuier: "fuir",
  veiler: "veiller",
  samnit: "samnite",
  entrâr: "entrer",
  entreter: "entretenir",
  croier: "croire",
  tempèrer: "tempérer",
  semi: "semis",
  prir: "prendre",
  "dit-ilr": "dire",
  raffermettre: "raffermir",
  "suis-nous": "suivre",
  revêtr: "revêtir",
  dire1: "dire",
  reverr: "revoir",
  tîntir: "tenir",
  avire: "aviser",
  mundu: "mundus",
  patre: "patres",
  spartiat: "spartiate",
  accroîtrt: "accroître",
  "magisrats-prêtre": "magistrat-prêtre",
  apparter: "appartenir",
  dispartr: "disparaître",
  Laconiens: "laconien",
  Hilotes: "hilote",
  Néodamodes: "néodamode",
  Mothaces: "mothace",
  Épeunactes: "épeunacte",
  Eupatrides: "eupatride",
  Thètes: "thète",
  Génies: "génie",
  Sabins: "sabin",
  Samnites: "samnite",
  Véiens: "véien",
  Messéniens: "messénien",
  Albains: "albain",
  Platéens: "Platéen",
  fussion: "être",
  jouître: "jouir",
  rege: "reges",
  "voyons-nour": "voir",
  "guerriers-prêtre": "guerrier-prêtre",
  dévoluer: "dévolu",
  complétérer: "compléter",
  possédérer: "posséder",
  plure: "plaire",
  "connut-eller": "connaître",
  conquire: "conquérir",
  eupatrid: "eupatride",
  "très-préci": "précis",
  curiat: "curiate",
  souvenir1: "souvenir",
  dérire: "dériver",
  sentître: "sentir",
  grandre: "grandir",
  celere: "celeres",
  transmîttre: "transmettre",
  gémettre: "gémir",
  boir: "boire",
  rier: "rire",
  annonçer: "annoncer",
  êutre: "émouvoir",
  partageer: "partager",
  irréfléchir: "irréfléchi",
  protégérer: "protéger",
  dissolver: "dissoudre",
  fondâer: "fonder",
  exclre: "exclure",
  sûvre: "savoir",
  sût: "savoir",
  étendître: "étendre",
  choisître: "choisir",
  "avez-voir": "avoir",
  "année-là": "année",
  émuer: "émouvoir",
  différâr: "différer",
  sacrifiâer: "sacrifier",
  interromper: "interrompre",
  parurir: "paraître",
  elui: "être",
  focer: "forcer",
  elel: "elle",
  dusser: "devoir",
  nuisîre: "nuire",
  commît: "commettre",
  tapageux: "tapageur",
  ralentîtr: "ralentir",
  donnasser: "donner",
  unître: "unir",
  ASsurât: "assurer",
  effaçer: "effacer",
  enduisir: "enduire",
  vouvoir: "vouloir",
  "gens-là": "gens",
  avouâr: "avouer",
  effréner: "effréné",
  accomplîre: "accomplir",
  brire: "briser",
  répandir: "répandre",
  vainquir: "vaincre",
  fir: "faire",
  précédérer: "précéder",
  élevâer: "élever",
  écrivir: "écrire",
  ensuire: "ensuivre",
  "dut-onr": "devoir",
  réfléchisser: "réfléchir",
  reçusser: "recevoir",
  rejettr: "rejeter",
  essaer: "essayer",
  fuyer: "fuir",
  démenter: "démentir",
  appartener: "appartenir",
  isre: "isoler",
  Sabines: "sabin",
  souter: "soutenir",
  travaillasser: "travailler",
  accueiller: "accueillir",
  voicir: "voici",
  aperçurer: "apercevoir",
  retirâer: "retirer",
  avertisser: "avertir",
  habitâer: "habiter",
  cessâtir: "cesser",
  vouoir: "vouer",
  instruiser: "instruire",
  "rois-pontife": "roi-pontife",
  "prêtres-fondateur": "prêtre-fondateur",
  abaître: "abaisser",
  dépendître: "dépendre",
};

/** 1864 spelling → modern Wiktionary headword (folded keys). */
const MODERN_SPELLINGS: Readonly<Record<string, string>> = {
  complétement: "complètement",
  avénement: "avènement",
  privilége: "privilège",
  cortége: "cortège",
  sacrilége: "sacrilège",
  collége: "collège",
  chorége: "chorège",
  stratége: "stratège",
  siége: "siège",
  emblême: "emblème",
  poëte: "poète",
  poëme: "poème",
  rhythme: "rythme",
  rhythmer: "rythmer",
  "moyen-âge": "moyen âge",
  "grand-prêtre": "grand prêtre",
  o: "ô",
};

/** Embedded Latin words in Fustel's prose and verse quotations that UDPipe French-GSD misclassifies as French words. */
const LATIN_TOKENS = new Set([
  "manesque", "dii", "quisque", "gignere", "genitor", "genus", "prœnomen",
  "dum", "conderet", "aut", "multa", "considere", "sedem", "patriis",
  "obstant", "tantæ", "inveniunt", "spondeo", "pro", "aris", "removisse", "deos",
  "exstitit", "incipiunt", "per", "rege", "suo",
]);

/** Unambiguous 3rd-person imperfect subjunctive forms that UD_French-GSD (trained on journalism) mislabels. */
const IMPERFECT_SUBJ_3SG = new Set([
  "fût", "eût", "pût", "dût", "bût", "sût", "fallût", "vécût", "vînt", "devînt", "tînt",
  "appartînt", "entretînt", "soutînt",
  "fît", "mît", "commît", "transmît", "prît", "crût", "parût", "disparût", "voulût",
  "reçût", "conçût", "répondît", "prétendît", "perdît", "étendît", "dépendît", "réunît", "unît",
  "suffît", "jouît", "sentît", "choisît", "produisît", "nuisît", "ralentît", "accomplît",
  "éteignît", "permît",
  "mangeât", "passât", "participât", "restât", "trouvât", "touchât", "séparât", "laissât",
  "préférât", "existât", "conférât", "commandât", "osât", "arrivât", "portât", "payât",
  "arrêtât", "continuât", "adoptât", "adressât", "allât", "avisât", "changeât", "confirmât",
  "emportât", "entrât", "glissât", "possédât", "propageât", "protégeât", "recommençât",
  "représentât", "succédât", "usât", "veillât", "votât",
  "abusât", "éprouvât", "dérivât", "partageât", "donnât", "fondât", "ramenât", "attachât",
  "convoquât", "différât", "sacrifiât", "forçât", "demandât", "montrât", "élevât", "assurât",
  "avouât", "brisât", "rejetât", "essayât", "isolât", "tombât", "retirât", "habitât", "cessât",
]);
const IMPERFECT_SUBJ_3PL = new Set([
  "fussent", "fusent", "eussent", "pussent", "dussent", "fissent", "reçussent", "allassent",
  "rencontrassent", "adressassent", "offrissent", "assurassent", "attestassent", "découvrissent",
  "existassent", "figurassent", "occupassent", "permissent", "prissent", "restassent",
  "sortissent", "tombassent", "veillassent", "donnassent", "travaillassent",
]);

/** Section-marker Roman numerals tagged NUM by UDPipe (kept readable without requiring a dictionary entry). */
const ROMAN_SECTION_NUMS = new Set(["I", "II", "III"]);

/** The lemmas UDPipe files other personal pronouns under: "lui" for il, elle and the object le, "soi" for se. */
const PRONOUN_HEADS = new Set(["lui", "eux", "moi", "toi", "soi"]);
/** A personal pronoun's surface → the headword it has of its own. */
const PRONOUNS: Readonly<Record<string, string>> = {
  il: "il", elle: "elle", ils: "ils", elles: "elles", le: "le", la: "le", "l'": "le", les: "le", lui: "lui", leur: "leur",
  eux: "eux", je: "je", "j'": "je", me: "me", "m'": "me", moi: "moi", tu: "tu", te: "te", "t'": "te", toi: "toi", se: "se",
  "s'": "se", soi: "soi",
};
/** A possessive determiner's surface → its headword; UDPipe calls them all "son", leur and nos among them. */
const POSSESSIVES: Readonly<Record<string, string>> = {
  mon: "mon", ma: "mon", mes: "mon", ton: "ton", ta: "ton", tes: "ton", son: "son", sa: "son", ses: "son",
  notre: "notre", nos: "notre", votre: "votre", vos: "votre", leur: "leur", leurs: "leur",
};

export function normalizeLemma(lemma: string, form: string): string {
  const lower = form.toLowerCase();
  if (PRONOUN_HEADS.has(lemma) || lemma === "son") {
    const surface = lower.replace(/^-(?:t-)?/u, "").replace("’", "'");
    const own = (lemma === "son" ? POSSESSIVES : PRONOUNS)[surface];
    if (own) return own;
  }
  // 1864 Durand edition prints "fusent comptés" (I.2.3), "les disposions" (II.7.11), and "elel a fait" (IV.10.14).
  if (lower === "fusent") return "être";
  if (lower === "bût") return "boire";
  if (lower === "impiété") return "impiété";
  if (lemma === "êtare") return "état";
  const mapped = LEMMA_REPAIRS[lemma];
  if (mapped) return mapped;
  // 19th-century French hyphenates très- before adjectives and adverbs (très-antique, très-clairement).
  if (lemma.startsWith("très-")) return lemma.slice(5);
  return lemma;
}

export function repairWord(word: Token): Repaired {
  const lower = word.form.toLowerCase();
  const lemma = normalizeLemma(word.lemma, word.form);
  if (lower === "impiété") return { lemma, morph: "NOUN Gender=Fem|Number=Sing" };
  if (word.lemma === "êtare") return { lemma: "état", morph: "NOUN Gender=Masc|Number=Sing" };
  if (word.lemma === "mundu") return { lemma: "mundus", morph: "NOUN Number=Sing" };
  if (word.form === "Lar") return { lemma: "Lare", morph: "NOUN Gender=Masc|Number=Sing" };
  if (lower === "fata") return { lemma: "fata", morph: "NOUN Number=Plur" };
  if (word.form === "Abantes") return { lemma: "Abantes", morph: "PROPN Number=Plur" };
  if (word.form === "Opunte") return { lemma: "Opunte", morph: "PROPN" };
  if (word.lemma === "voicir") return { lemma: "voici", morph: "ADP" };
  if (word.form === "Dis" || LATIN_TOKENS.has(lower)) return { lemma: word.form, morph: "X Foreign=Yes" };
  if (word.lemma === "croistre") return { lemma: "croire", morph: "VERB Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin" };
  if (word.lemma === "éparser") return { lemma: "épars", morph: "ADJ Gender=Fem|Number=Plur" };
  if (word.lemma === "dévoluer") return { lemma: "dévolu", morph: "ADJ Gender=Fem|Number=Sing" };
  if (word.lemma === "irréfléchir") return { lemma: "irréfléchi", morph: "ADJ Gender=Fem|Number=Sing" };
  if (word.lemma === "effréner") return { lemma: "effréné", morph: "ADJ Gender=Masc|Number=Sing" };
  if (word.lemma === "és-tu") return { lemma: "être", morph: "AUX Mood=Ind|Number=Sing|Person=2|Tense=Pres|VerbForm=Fin" };
  if (word.lemma === "cherche-leur") return { lemma: "chercher", morph: "VERB Mood=Imp|Number=Sing|Person=2|Tense=Pres|VerbForm=Fin" };
  if (word.lemma === "suis-nous") return { lemma: "suivre", morph: "VERB Mood=Imp|Number=Sing|Person=2|Tense=Pres|VerbForm=Fin" };
  if (word.lemma === "prends-nousr") return { lemma: "prendre", morph: "VERB Mood=Imp|Number=Sing|Person=2|Tense=Pres|VerbForm=Fin" };
  if (lower === "fuie" || lower === "croie") {
    return { lemma, morph: "VERB Mood=Sub|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin" };
  }
  if (lower === "fussions") {
    return { lemma: "être", morph: "AUX Mood=Sub|Number=Plur|Person=1|Tense=Imp|VerbForm=Fin" };
  }
  if (word.upos === "NUM" && ROMAN_SECTION_NUMS.has(word.form)) return { lemma: word.form, morph: "NUM NumForm=Roman|NumType=Ord" };
  if (IMPERFECT_SUBJ_3SG.has(lower)) {
    return { lemma, morph: `${word.upos === "AUX" ? "AUX" : "VERB"} Mood=Sub|Number=Sing|Person=3|Tense=Imp|VerbForm=Fin` };
  }
  if (IMPERFECT_SUBJ_3PL.has(lower)) {
    return { lemma, morph: `${word.upos === "AUX" ? "AUX" : "VERB"} Mood=Sub|Number=Plur|Person=3|Tense=Imp|VerbForm=Fin` };
  }
  return { lemma, morph: word.morph };
}

/** Modern French Wiktionary key for an 1864 spelling, when it differs from the author's spelling. */
export function modernKey(folded: string): string | undefined {
  return MODERN_SPELLINGS[folded];
}
