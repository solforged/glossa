// Aristophanes: the eleven comedies, in Greek (the Perseus text of Hall and Geldart as GLAUx gives it, with its speakers
// and annotation) beside published English translations. A collection of the Ancient Greek reader
// (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";
import type { AristophanesWork } from "./sources";

const GROUPS = ["Comedies"] as const;

const CC_BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';

const HICKIE = "William James Hickie (1853), Perseus Digital Library (CC BY-SA 4.0)";
const PERSEUS = "Anonymous (1912), Perseus Digital Library (CC BY-SA 4.0)";
const ONEILL = "Anonymous (1912), revised by Eugene O’Neill, Jr. (1938), Perseus Digital Library (CC BY-SA 4.0)";
const ELEVEN = "Anonymous, The Eleven Comedies (1912), via Project Gutenberg";

/** [slug, abbreviation, title, translation, the GLAUx annotation was checked by hand, summary]. */
const PLAYS: readonly (readonly [AristophanesWork, string, string, string, boolean, string])[] = [
  ["acharnians", "Ar. Ach.", "Acharnians", PERSEUS, true,
    "Sick of the war and of an Assembly that will not hear of peace, the farmer Dicaeopolis buys a private treaty with " +
    "Sparta for his own household. The old charcoal-burners of Acharnae want him stoned as a traitor; in rags borrowed " +
    "from Euripides he talks half of them round, sees off the general Lamachus, opens his own market and feasts while " +
    "Lamachus limps home wounded."],
  ["knights", "Ar. Eq.", "Knights", ONEILL, false,
    "Old Demos, the people of Athens, is under the thumb of his new steward, the Paphlagonian tanner who stands for " +
    "Cleon. Two of the household slaves find an oracle that a sausage-seller will oust him, and with the Knights behind " +
    "him the sausage-seller outshouts, outbribes and outflatters the tanner until Demos is boiled young again."],
  ["clouds", "Ar. Nub.", "Clouds", HICKIE, false,
    "Ruined by his son’s passion for horses, Strepsiades goes to Socrates’ Thinkery to learn the argument that will " +
    "beat his creditors. Too slow to learn it, he sends the son, who listens to the Worse Argument get the better of the " +
    "Better, then beats his father and proves it right. Strepsiades sets the Thinkery on fire."],
  ["wasps", "Ar. Vesp.", "Wasps", ONEILL, false,
    "Philocleon cannot stop sitting on juries, and his son Bdelycleon has locked him in the house. The other old jurors, " +
    "dressed as wasps, come to free him. The son argues them out of their trade, holds a trial at home for a dog that " +
    "stole a cheese, and takes his father to a party, from which the old man comes home drunk, riotous and dancing."],
  ["peace", "Ar. Pax", "Peace", ONEILL, false,
    "The vine-grower Trygaeus flies to heaven on a dung beetle to ask Zeus why he is destroying Greece. The gods have " +
    "moved out, and War has buried Peace in a pit. With a chorus of farmers Trygaeus hauls her up, and comes home to " +
    "marry Harvest while the arms-makers go out of business."],
  ["birds", "Ar. Av.", "Birds", PERSEUS, false,
    "Two Athenians, tired of lawsuits, go to live among the birds. Peisetaerus persuades them to wall in the sky and " +
    "starve the gods of the smoke of sacrifice. Cloudcuckooland rises, cranks of every kind come to it and are thrown " +
    "out, and the gods send envoys to surrender Zeus’s sceptre and give Peisetaerus a bride."],
  ["lysistrata", "Ar. Lys.", "Lysistrata", ELEVEN, false,
    "Lysistrata gets the women of Athens and Sparta to swear to refuse their husbands until they make peace, while the " +
    "older women seize the Acropolis and the treasury. The old men try to burn them out and a magistrate to order them " +
    "home. The strike is hard on both sides, and the men give in first."],
  ["thesmophoriazusae", "Ar. Thesm.", "Women at the Thesmophoria", ONEILL, true,
    "The women, keeping the festival of Demeter, mean to condemn Euripides for slandering them. He sends an old kinsman, " +
    "shaved and dressed as a woman, to speak for him. Found out and held, the kinsman acts scenes from Euripides’ plays " +
    "to summon the poet, who plays rescuer in one disguise after another until he makes a truce."],
  ["frogs", "Ar. Ran.", "Frogs", ELEVEN, false,
    "With the good tragedians dead, Dionysus goes down to Hades to bring back Euripides, dressed as Heracles and " +
    "attended by his slave Xanthias. Past the frogs of the lake and the chorus of initiates, he is made judge of a " +
    "contest between Euripides and Aeschylus, weighs their verses in a pair of scales, and takes Aeschylus home."],
  ["ecclesiazusae", "Ar. Eccl.", "Assemblywomen", ONEILL, false,
    "Led by Praxagora and disguised as men, the women pack the Assembly and vote the government to themselves. All " +
    "property is to be held in common, and love too, with the old and ugly served first. The play shows how it works " +
    "out, and ends with a call to a great public supper."],
  ["plutus", "Ar. Plut.", "Wealth", ONEILL, false,
    "Chremylus, an honest man and poor, follows a blind old beggar home on Apollo’s advice and finds he is Wealth. " +
    "Poverty argues that she is mankind’s benefactor and is driven off. Wealth recovers his sight, the just grow rich, " +
    "and informers, old lovers and finally the gods come to complain."],
];

const ENGLISH_TITLES: Readonly<Partial<Record<AristophanesWork, string>>> = {
  thesmophoriazusae: "Thesmophoriazusae",
  ecclesiazusae: "Ecclesiazusae",
  plutus: "Plutus",
};

export const aristophanes: Collection = {
  info: {
    id: "aristophanes",
    title: "Aristophanes",
    subtitle: "Ἀριστοφάνης · Ἀχαρνῆς · Ἱππῆς · Νεφέλαι · Σφῆκες · Εἰρήνη · Ὄρνιθες · Λυσιστράτη · Θεσμοφοριάζουσαι · " +
      "Βάτραχοι · Ἐκκλησιάζουσαι · Πλοῦτος",
    group: "Drama",
  },
  groups: GROUPS,
  credits: "Aristophanes: the Greek texts of the eleven comedies as the Perseus Digital Library gives them (F. W. Hall " +
    `and W. M. Geldart’s Oxford text, 1906–07, public domain), tokenized and annotated by GLAUx 2.1 (${CC_BY_SA}). ` +
    "The English: the <i>Clouds</i> in William James Hickie’s translation (1853); the other plays in the anonymous " +
    "translation of <i>The Eleven Comedies</i> (1912), the <i>Lysistrata</i> and <i>Frogs</i> as Project Gutenberg " +
    "publishes it and the rest as the Perseus Digital Library does, in places revised by Eugene O’Neill, Jr. (1938); " +
    "the few lines of the <i>Frogs</i> it leaves out are in the reader’s own English.",
  works: PLAYS.map(([slug, abbr, title, translation, checked, summary]) => ({
    slug,
    abbr,
    title,
    english: ENGLISH_TITLES[slug] ?? title,
    summary,
    collection: "aristophanes",
    group: GROUPS[0],
    levels: [{ name: "Line" }],
    sources: {
      grc: `Perseus (Hall and Geldart, 1906–07); annotation: GLAUx 2.1${checked ? ", checked by hand" : ""} (CC BY-SA 4.0)`,
      en: translation,
    },
  })),
};
