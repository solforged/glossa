import { fold } from "../../../../packs/ang/spelling";

type Reading = { lemma: string; morph: string; gloss?: string };
type Case = "Acc" | "Dat" | "Gen" | "Ins" | "Nom" | "Acc,Dat" | "Dat,Ins";
type Gender = "Fem" | "Masc" | "Neut" | "Masc,Neut";
type Number = "Sing" | "Plur";

const r = (lemma: string, morph: string, gloss?: string): Reading =>
  gloss === undefined ? { lemma, morph } : { lemma, morph, gloss };
const n = (lemma: string, kase: Case, gender: Gender, gloss?: string, number: Number = "Sing"): Reading =>
  r(lemma, `NOUN Case=${kase}|Gender=${gender}|Number=${number}`, gloss);
const a = (lemma: string, kase: Case, gender: Gender, gloss?: string, number: Number = "Sing"): Reading =>
  r(lemma, `ADJ Case=${kase}|Degree=Pos|Gender=${gender}|Number=${number}|Strength=Strong`, gloss);

const PAST_SG = "VERB Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin";
const PAST_PL = "VERB Mood=Ind|Number=Plur|Person=3|Tense=Past|VerbForm=Fin";
const INF = "VERB VerbForm=Inf";
const HIM = r("hē", "PRON Case=Dat|Gender=Masc|Number=Sing|Person=3|PronType=Prs");
const HINE = r("hē", "PRON Case=Acc|Gender=Masc|Number=Sing|Person=3|PronType=Prs");
const HI = r("hē", "PRON Case=Nom|Number=Plur|Person=3|PronType=Prs");
const WAS = r("wesan", "AUX Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin");
const THEN = r("þā", "ADV");
const THERE = r("þǣr", "ADV");
const AT = r("æt", "ADP");
const ON = r("on", "ADP");
const TO = r("tō", "ADP");
const OVER = r("ofer", "ADP");
const AND = r("and", "CCONJ");
const NOT = r("ne", "ADV Polarity=Neg");
const TREASURES = n("māþum", "Gen", "Masc", "treasure, precious object", "Plur");

// Occurrences in Slade 26–52, in reading order. Keys ignore length and use ae for both Slade’s aé and æ.
// Cases follow the construction, not the idiomatic translation. The same -um endings can serve as datives or
// instrumentals; the equipment and gifts are means of furnishing here, not recipients.
const READINGS: Readonly<Record<string, Readonly<Record<string, Reading>>>> = {
  26: {
    him: HIM, þa: THEN,
    scyld: r("Scyld", "PROPN Case=Nom|Gender=Masc|Number=Sing", "Scyld Scefing, legendary founder of the Scylding dynasty of the Danes"),
    gewat: r("gewītan", PAST_SG, "depart, go away"),
    to: TO, gescaephwile: n("gesceaphwīl", "Dat", "Fem", "appointed time of death"),
  },
  27: {
    felahror: a("felahrōr", "Nom", "Masc", "very vigorous, in full strength"),
    feran: r("fēran", INF, "go, journey"), on: ON,
    // Frēa is the title ‘Lord’; the word alone does not establish whether the Norse cognate deity is meant.
    frean: n("frēa", "Gen", "Masc", "lord; here ‘the Lord’, with a possible allusion to Frea (Freyr)"),
    waere: n("wǣr", "Acc,Dat", "Fem", "keeping, protection"),
  },
  28: {
    hi: HI, hyne: HINE, þa: THEN, aetbaeron: r("ætberan", PAST_PL, "carry away"),
    to: TO, brimes: n("brim", "Gen", "Neut", "sea, surf"),
    faroþe: n("faroþ", "Dat", "Masc", "surging water, surf; here the water’s edge"),
  },
  29: {
    swaese: a("swǣs", "Nom", "Masc", "dear, beloved", "Plur"),
    gesiþas: n("gesīþ", "Nom", "Masc", "companion, retainer", "Plur"),
    swa: r("swā", "SCONJ"), he: r("hē", "PRON Case=Nom|Gender=Masc|Number=Sing|Person=3|PronType=Prs"),
    selfa: r("self", "PRON Case=Nom|Gender=Masc|Number=Sing|PronType=Prs|Strength=Weak", "self; emphatic ‘himself’"),
    baed: r("biddan", PAST_SG, "ask, bid, give instructions"),
  },
  30: {
    þenden: r("þenden", "SCONJ", "while, as long as"),
    wordum: n("word", "Dat,Ins", "Neut", "word; here a command", "Plur"),
    weold: r("wealdan", PAST_SG, "wield power, rule"), wine: n("wine", "Nom", "Masc", "friend; of a ruler, protector"),
    scyldinga: r("Scylding", "PROPN Case=Gen|Gender=Masc|Number=Plur", "the Scyldings, the Danish royal house named after Scyld; also the Danes"),
  },
  31: {
    leof: a("lēof", "Nom", "Masc"), landfruma: n("landfruma", "Nom", "Masc", "ruler of a land"),
    lange: r("lange", "ADV", "for a long time"), ahte: r("āgan", PAST_SG, "own, hold; here rule"),
  },
  32: {
    þaer: THERE, aet: AT, hyþe: n("hȳþ", "Dat", "Fem", "landing place, harbour"),
    stod: r("standan", PAST_SG), hringedstefna: n("hringedstefna", "Nom", "Masc", "ship with a ringed or ring-shaped prow"),
  },
  33: {
    isig: a("īsig", "Nom", "Masc", "icy, ice-covered"), ond: AND,
    utfus: a("ūtfūs", "Nom", "Masc", "eager to set out, ready to sail"),
    aeþelinges: n("æþeling", "Gen", "Masc", "prince, man of noble birth"), faer: n("fær", "Nom", "Neut", "vessel, ship"),
  },
  34: {
    aledon: r("ālecgan", PAST_PL, "lay down"), þa: THEN,
    leofne: a("lēof", "Acc", "Masc"), þeoden: n("þēoden", "Acc", "Masc", "ruler, prince"),
  },
  35: {
    beaga: n("bēah", "Gen", "Masc", "ring, often an arm-ring given as a reward", "Plur"),
    bryttan: n("brytta", "Acc", "Masc", "distributor, giver"),
    on: ON, bearm: n("bearm", "Acc", "Masc", "bosom, lap; here the ship’s interior"), scipes: n("scip", "Gen", "Neut"),
  },
  36: {
    maerne: a("mǣre", "Acc", "Masc", "renowned, illustrious"), be: r("be", "ADP"), maeste: n("mæst", "Dat", "Masc", "mast"),
    þaer: THERE, waes: WAS, madma: TREASURES,
    fela: r("fela", "PRON Case=Nom|Number=Sing|PronType=Ind", "a great number (with a genitive)"),
  },
  37: {
    of: r("of", "ADP"), feorwegum: n("feorweg", "Dat", "Masc", "distant way; here far-off lands", "Plur"),
    fraetwa: n("frætwe", "Gen", "Fem", "ornaments, precious trappings", "Plur"),
    gelaeded: r("gelǣdan", "VERB Tense=Past|VerbForm=Part", "bring, carry"),
  },
  38: {
    ne: NOT, hyrde: r("hȳran", "VERB Mood=Ind|Number=Sing|Person=1|Tense=Past|VerbForm=Fin"),
    ic: r("ic", "PRON Case=Nom|Number=Sing|Person=1|PronType=Prs"),
    cymlicor: r("cȳmlīce", "ADV Degree=Cmp", "more splendidly, more fittingly"),
    ceol: n("cēol", "Acc", "Masc", "keel; by extension a ship"), gegyrwan: r("gegyrwan", INF, "outfit, adorn"),
  },
  39: {
    hildewaepnum: n("hildewǣpen", "Ins", "Masc", "weapon of war", "Plur"), ond: AND,
    heaþowaedum: n("heaþuwǣd", "Ins", "Fem", "battle dress, armour", "Plur"),
  },
  40: {
    billum: n("bill", "Ins", "Neut", "sword, blade", "Plur"), ond: AND,
    byrnum: n("byrne", "Ins", "Fem", "mail coat", "Plur"),
    him: HIM, on: ON, bearme: n("bearm", "Dat", "Masc", "bosom, breast"), laeg: r("licgan", PAST_SG),
  },
  41: {
    madma: TREASURES, maenigo: n("menigu", "Nom", "Fem", "multitude, a great number"),
    þa: r("se", "PRON Case=Nom|Gender=Masc|Number=Plur|PronType=Rel", "which, referring to the treasures"),
    him: HIM, mid: r("mid", "ADP"),
    scoldon: r("sculan", "AUX Mood=Ind|Number=Plur|Person=3|Tense=Past|VerbForm=Fin", "must, be to"),
  },
  42: {
    on: ON, flodes: n("flōd", "Gen", "Masc", "sea, flowing water"), aeht: n("ǣht", "Acc", "Fem", "power, possession"),
    feor: r("feor", "ADV", "far away"), gewitan: r("gewītan", INF, "depart, go away"),
  },
  43: {
    nalaes: r("nalæs", "ADV Polarity=Neg", "by no means, not at all"), hi: HI, hine: HINE,
    // The comparative is clear; its agreement in the construction with hine and lācum is disputed.
    laessan: r("lǣssa", "ADJ Degree=Cmp|Strength=Weak", "less; here, no less lavishly furnished with gifts"),
    lacum: n("lāc", "Ins", "Neut", "gift, offering", "Plur"), teodan: r("tēon", PAST_PL, "furnish, provide with"),
  },
  44: {
    þeodgestreonum: n("þēodgestrēon", "Ins", "Neut", "treasure or wealth of a people", "Plur"),
    þonne: r("þonne", "SCONJ", "than, introducing a comparison"),
    þa: r("se", "PRON Case=Nom|Number=Plur|PronType=Dem", "those (who)"), dydon: r("dōn", PAST_PL),
  },
  45: {
    þe: r("þe", "SCONJ", "indeclinable relative marker: ‘who’ here"), hine: HINE, aet: AT,
    frumsceafte: n("frumsceaft", "Dat", "Fem", "origin, beginning; of Scyld’s infancy"),
    forþ: r("forþ", "ADV", "forth, away"), onsendon: r("onsendan", PAST_PL, "send away"),
  },
  46: {
    aenne: a("ān", "Acc", "Masc", "alone, unaccompanied"), ofer: OVER, yþe: n("ȳþ", "Acc", "Fem", "wave, surge"),
    // Slade joins umbor ‘child’ and wesende ‘being’; the participial construction is not visibly inflected for case.
    umborwesende: r("umborwesende", "VERB Tense=Pres|VerbForm=Part", "being a child, while still an infant"),
  },
  47: {
    þa: THEN, gyt: r("gȳt", "ADV", "yet, further"), hie: HI, him: HIM,
    asetton: r("āsettan", PAST_PL, "set up, place"), segen: n("segn", "Acc", "Masc", "banner, standard"),
    gyldenne: a("gylden", "Acc", "Masc", "golden, made of gold"),
  },
  48: {
    heah: r("hēah", "ADV", "high, aloft"), ofer: OVER, heafod: n("hēafod", "Acc", "Neut"),
    leton: r("lǣtan", PAST_PL), holm: n("holm", "Acc", "Masc", "sea, ocean"), beran: r("beran", INF, "bear, carry"),
  },
  49: {
    geafon: r("giefan", PAST_PL, "give over, entrust"), on: ON, garsecg: n("gārsecg", "Acc", "Masc", "ocean, open sea"),
    him: r("hē", "PRON Case=Dat|Number=Plur|Person=3|PronType=Prs"), waes: WAS,
    geomor: a("geōmor", "Nom", "Masc", "sad, sorrowful"), sefa: n("sefa", "Nom", "Masc", "heart, spirit, mind"),
  },
  50: {
    murnende: r("murnan", "VERB Case=Nom|Gender=Neut|Number=Sing|Tense=Pres|VerbForm=Part", "mourn, grieve"),
    mod: n("mōd", "Nom", "Neut", "mind, heart, spirit"), men: n("mann", "Nom", "Masc", undefined, "Plur"), ne: NOT,
    cunnon: r("cunnan", "VERB Mood=Ind|Number=Plur|Person=3|Tense=Pres|VerbForm=Fin", "know how to, be able to"),
  },
  51: {
    secgan: r("secgan", INF), to: TO, soþe: n("sōþ", "Dat", "Neut", "truth; tō sōþe means ‘for certain’"),
    // Slade keeps the manuscript’s -rædenne but translates it as the plural -rǣdende of many editions.
    seleraedenne: n("selerǣdend", "Nom", "Masc", "hall-counsellor (the usual interpretation of this manuscript spelling)", "Plur"),
  },
  52: {
    haeleþ: n("hæleþ", "Nom", "Masc", "hero, warrior", "Plur"), under: r("under", "ADP"),
    heofenum: n("heofon", "Dat", "Masc", "heaven, sky", "Plur"),
    hwa: r("hwā", "PRON Case=Nom|Number=Sing|PronType=Int"),
    þaem: r("se", "DET Case=Dat|Gender=Masc,Neut|Number=Sing|PronType=Dem"),
    hlaeste: n("hlæst", "Dat", "Masc,Neut", "freight, cargo"), onfeng: r("onfōn", PAST_SG, "receive, take possession of"),
  },
};

export function funeralReading(line: string, surface: string): Reading | undefined {
  if (!Object.hasOwn(READINGS, line)) return undefined;
  const words = READINGS[line]!;
  const word = fold(surface).replaceAll("æ", "ae");
  return Object.hasOwn(words, word) ? words[word] : undefined;
}
