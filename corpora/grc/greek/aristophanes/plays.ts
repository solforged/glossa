// Each play of Aristophanes: who the translation's speakers are in the Greek (`cast`, english.ts), where the
// reviewer pins a speech the alignment would set elsewhere (`pins`: the Greek line, the speech's opening words),
// lines that must share a row because the translation gives them in another order or in one sentence (`joined`: first
// and last), speeches the translation leaves out, in the reader's own English (`added`), and the play's parts with the
// line each begins at, the outline of the play.
import type { Cast } from "./english";
import type { AristophanesWork } from "./sources";

export interface Play {
  cast: Cast;
  /** The play's title in Gutenberg's "Eleven Comedies", for the plays read from it. */
  book?: string;
  pins?: readonly (readonly [line: number, opening: string])[];
  joined?: readonly (readonly [first: number, last: number])[];
  /** Each before the speech that opens with `before`. */
  added?: readonly { before: string; speaker: string; text: string }[];
  parts: readonly (readonly [line: string, title: string])[];
}

const CHORUS_OF_WOMEN = "ΧΟΡΟΣ ΓΥΝΑΙΚΩΝ";
const CHORUS_OF_MEN = "ΧΟΡΟΣ ΓΕΡΟΝΤΩΝ";
const WOMEN = ["ΓΥΝΗ", "ΓΥΝΗ Α", "ΓΥΝΗ Β", "ΓΥΝΗ Γ", "ΓΥΝΗ Δ", "ΓΥΝΗ Ξ", "ΑΛΛΗ", "ΠΑΣΑΙ", CHORUS_OF_WOMEN];
/** The translation swaps the two women of the Frogs' inn between them. */
const INNKEEPERS = ["ΠΑΝΔΟΚΕΥΤΡΙΑ", "ΠΛΑΘΑΝΗ"];
const ATHENIANS = ["ΑΘΗΝΑΙΟΣ", "ΑΘΗΝΑΙΟΣ Α", "ΑΘΗΝΑΙΟΣ Β"];

export const PLAYS: Readonly<Record<AristophanesWork, Play>> = {
  acharnians: {
    cast: {
      "DICAEOPOLIS": "ΔΙΚΑΙΟΠΟΛΙΣ", "HERALD": ["ΚΗΡΥΞ", "ΑΓΓΕΛΟΣ Α", "ΑΓΓΕΛΟΣ Β"], "AMPHITHEUS": "ΑΜΦΙΘΕΟΣ",
      "A PRYTANIS": "ΚΗΡΥΞ", "PRYTANIS": "ΚΗΡΥΞ", "AMBASSADOR": "ΠΡΕΣΒΥΣ", "AN AMBASSADOR": "ΠΡΕΣΒΥΣ",
      "AMBASSADOR (TO THE PRYTANES)": "ΠΡΕΣΒΥΣ", "PSEUDARTABAS": "ΨΕΥΔΑΡΤΑΒΑΣ", "THEORUS": "ΘΕΩΡΟΣ", "CHORUS": "ΧΟΡΟΣ",
      "FIRST SEMI-CHORUS": "ΧΟΡΟΣ", "SECOND SEMI-CHORUS": "ΧΟΡΟΣ", "DAUGHTER": "ΘΥΓΑΤΗΡ", "DAUGHTER OF DICAEOPOLIS": "ΘΥΓΑΤΗΡ",
      "DAUGHTERS": ["ΚΟΡΑ", "ΚΟΡΗ"], "GIRL": ["ΚΟΡΑ", "ΚΟΡΗ"], "WIFE OF DICAEOPOLIS": "ΘΥΓΑΤΗΡ",
      "SERVANT": ["ΚΗΦΙΣΟΦΩΝ", "ΘΕΡΑΠΩΝ ΛΑΜΑΧΟΥ"], "SLAVE": ["ΚΗΦΙΣΟΦΩΝ", "ΘΕΡΑΠΩΝ ΛΑΜΑΧΟΥ"],
      "A SERVANT OF LAMACHUS": "ΘΕΡΑΠΩΝ ΛΑΜΑΧΟΥ", "SLAVE OF LAMACHUS": "ΘΕΡΑΠΩΝ ΛΑΜΑΧΟΥ", "EURIPIDES": "ΕΥΡΙΠΙΔΗΣ",
      "LAMACHUS": "ΛΑΜΑΧΟΣ", "MEGARIAN": "ΜΕΓΑΡΕΥΣ", "A MEGARIAN": "ΜΕΓΑΡΕΥΣ", "AN INFORMER": "ΣΥΚΟΦΑΝΤΗΣ",
      "INFORMER": "ΣΥΚΟΦΑΝΤΗΣ", "BOEOTIAN": "ΒΟΙΩΤΟΣ", "A BOEOTIAN": "ΒΟΙΩΤΟΣ", "NICARCHUS": "ΝΙΚΑΡΧΟΣ",
      "HUSBANDMAN": "ΓΕΩΡΓΟΣ", "A HUSBANDMAN": "ΓΕΩΡΓΟΣ", "BRIDESMAID": "ΠΑΡΑΝΥΜΦΟΣ", "A BRIDESMAID": "ΠΑΡΑΝΥΜΦΟΣ",
    },
    pins: [
      [801, "Can you eat chick-pease?"],
      [802, "And Attic figs?"],
      [1122, "Slave, the bracings"],
      [1124, "My round buckler"],
      [1126, "What clumsy wit"],
      [1140, "Slave, take up the buckler"],
      [1143, "We wish you both joy"],
    ],
    joined: [[1107, 1112], [1136, 1139]],
    parts: [
      ["1", "Prologue: Dicaeopolis waits for the Assembly and buys a private peace"],
      ["204", "Parodos: the charcoal-burners of Acharnae hunt the man who made peace"],
      ["280", "Episodes: Dicaeopolis’ procession, the chorus’ attack and the visit to Euripides"],
      ["490", "Agon: Dicaeopolis pleads in rags and faces Lamachus"],
      ["626", "Parabasis: the chorus defends the poet and the old men"],
      ["719", "Episodes: the market: the Megarian, the Boeotian and the informers"],
      ["1143", "Choral ode: a soldier’s expedition and a drinker’s night"],
      ["1174", "Exodos: Lamachus comes home wounded, Dicaeopolis drunk"],
    ],
  },
  knights: {
    cast: {
      "Demosthenes": "ΔΗΜΟΣΘΕΝΗΣ", "Nicias": "ΝΙΚΙΑΣ", "Demosthenes and Nicias": "ΔΗΜΟΣΘΕΝΗΣ ΚΑΙ ΝΙΚΙΑΣ",
      "Sausage-Seller": "ΑΛΛΑΝΤΟΠΩΛΗΣ", "Cleon": "ΚΛΕΩΝ", "Kleon": "ΚΛΕΩΝ", "Demos": "ΔΗΜΟΣ",
      "Cleon and Sausage-Seller": "ΚΛΕΩΝ ΚΑΙ ΑΛΛΑΝΤΟΠΩΛΗΣ", "Chorus": "ΧΟΡΟΣ", "Leader of the Chorus": "ΧΟΡΟΣ",
      "First Semi-Chorus": "ΧΟΡΟΣ", "Second Semi-Chorus": "ΧΟΡΟΣ", "Leader of First Semi-Chorus": "ΧΟΡΟΣ",
      "Leader of Second Semi-Chorus": "ΧΟΡΟΣ",
    },
    parts: [
      ["1", "Prologue: two slaves steal an oracle and find a sausage-seller"],
      ["247", "Parodos: the Knights charge the Paphlagonian"],
      ["303", "Agon: the sausage-seller and the Paphlagonian shout each other down"],
      ["461", "Episode: the two rivals run to the Council"],
      ["498", "Parabasis: the Knights on the comic poets and their own fathers"],
      ["615", "Episode: the sausage-seller reports from the Council"],
      ["756", "Second agon: the rivals court Demos on the Pnyx"],
      ["943", "Episodes: the contest of oracles and of dainties"],
      ["1264", "Second parabasis: mockery of citizens, and the triremes’ protest"],
      ["1316", "Exodos: Demos is boiled young again"],
    ],
  },
  clouds: {
    cast: {
      "Strepsiades": "ΣΤΡΕΨΙΑΔΗΣ", "Phidippides": "ΦΕΙΔΙΠΠΙΔΗΣ", "Servant": "ΘΕΡΑΠΩΝ",
      "Disciple": ["ΜΑΘΗΤΗΣ", "ΜΑΘΗΤΗΣ Α", "ΜΑΘΗΤΗΣ Β", "ΜΑΘΗΤΗΣ Γ"], "1st Disciple": ["ΜΑΘΗΤΗΣ", "ΜΑΘΗΤΗΣ Α"],
      "2nd Disciple": ["ΜΑΘΗΤΗΣ", "ΜΑΘΗΤΗΣ Β"], "Socrates": "ΣΩΚΡΑΤΗΣ", "Chorus": "ΧΟΡΟΣ", "Just Cause": "ΔΙΚΑΙΟΣ ΛΟΓΟΣ",
      "Unjust Cause": "ΑΔΙΚΟΣ ΛΟΓΟΣ", "Pasias": "ΠΑΣΙΑΣ", "Witness": "ΜΑΡΤΥΣ", "Amynias": "ΑΜΥΝΙΑΣ",
      "Chaerephon": "ΧΑΙΡΕΦΩΝ", "Hermes": "ΕΡΜΗΣ",
    },
    parts: [
      ["1", "Prologue: Strepsiades’ debts and his first visit to the Thinkery"],
      ["263", "Parodos: Socrates calls the Clouds"],
      ["510", "Parabasis: the poet and the Clouds address the audience"],
      ["627", "Episodes: Socrates tries to teach Strepsiades"],
      ["889", "Agon: the Just and the Unjust Cause"],
      ["1105", "Episode: Phidippides is handed over"],
      ["1115", "Second parabasis: the Clouds address the judges"],
      ["1131", "Episodes: Strepsiades puts off his creditors"],
      ["1303", "Choral ode: the chorus foresees his punishment"],
      ["1321", "Second agon: a son proves he may beat his father"],
      ["1454", "Exodos: Strepsiades burns the Thinkery"],
    ],
  },
  wasps: {
    cast: {
      "Sosias": "ΣΩΣΙΑΣ", "Xanthias": "ΞΑΝΘΙΑΣ", "Bdelycleon": "ΒΔΕΛΥΚΛΕΩΝ", "Bdedycleon": "ΒΔΕΛΥΚΛΕΩΝ",
      "Philocleon": "ΦΙΛΟΚΛΕΩΝ", "Boy": "ΠΑΙΣ", "Dog": "ΚΥΩΝ", "Guest": "ΞΥΜΟΤΗΣ ΤΙΣ", "Baker's Wife": "ΑΡΤΟΠΩΛΙΣ",
      "Accuser": "ΚΑΤΗΓΟΡΟΣ", "Chorus": "ΧΟΡΟΣ", "Leader of the Chorus": "ΧΟΡΟΣ", "First Semi-Chorus": "ΧΟΡΟΣ",
      "Second Semi-Chorus": "ΧΟΡΟΣ", "Leader of the First Semi-Chorus": "ΧΟΡΟΣ", "Leader of the Second Semi-Chorus": "ΧΟΡΟΣ",
    },
    pins: [
      [24, "Alas! what ill does such a dream"],
      [27, "Nevertheless, it's a fatal omen"],
    ],
    parts: [
      ["1", "Prologue: two slaves guard a father with a passion for juries"],
      ["230", "Parodos: the old jurors arrive by lamplight"],
      ["316", "Episode: Philocleon tries to escape and the wasps attack"],
      ["526", "Agon: father and son dispute the worth of jury service"],
      ["736", "Episodes: the trial of the dog that stole a cheese"],
      ["1009", "Parabasis: the poet’s complaint and the old wasps’ sting"],
      ["1122", "Episodes: Bdelycleon dresses his father for a party"],
      ["1265", "Second parabasis: mockery of Amynias and others"],
      ["1292", "Episodes: Philocleon comes home drunk"],
      ["1474", "Exodos: the old man’s dancing contest"],
    ],
  },
  peace: {
    cast: {
      "First Servant": ["ΟΙΚΕΤΗΣ Α", "ΟΙΚΕΤΗΣ"], "Second Servant": ["ΟΙΚΕΤΗΣ Β", "ΟΙΚΕΤΗΣ"],
      "Servant": ["ΟΙΚΕΤΗΣ", "ΟΙΚΕΤΗΣ Α", "ΟΙΚΕΤΗΣ Β"], "Trygaeus": "ΤΡΥΓΑΙΟΣ", "Trygaius": "ΤΡΥΓΑΙΟΣ",
      "Little Daughter": "ΠΑΙΔΙΟΝ", "Hermes": "ΕΡΜΗΣ", "War": "ΠΟΛΕΜΟΣ", "Tumult": "ΚΥΔΟΙΜΟΣ", "Hierocles": "ΙΕΡΟΚΛΗΣ",
      "Sickle-maker": "ΔΡΕΠΑΝΟΥΡΓΟΣ", "Helmet Maker": "ΚΡΑΝΟΠΟΙΟΣ", "Armourer": ["ΘΩΡΑΚΟΠΩΛΗΣ", "ΘΩΡΑΚΟΠΩΛΗΣ", "ΛΟΦΟΠΟΙΟΣ"],
      "Maker of War Trumpets": "ΣΑΛΠΙΓΓΟΠΟΙΟΣ", "Spear Maker": "ΔΟΡΥΞΟΣ", "Son of Lamachus": "ΠΑΙΣ ΛΑΜΑΧΟΥ",
      "Son of Cleonymus": "ΠΑΙΣ ΚΛΕΩΝΥΜΟΥ", "Chorus": "ΧΟΡΟΣ", "Leader of the Chorus": "ΧΟΡΟΣ", "First Half Chorus": "ΧΟΡΟΣ",
      "Second Half Chorus": "ΧΟΡΟΣ", "First Semi-Chorus": "ΧΟΡΟΣ", "Second Semi-Chorus": "ΧΟΡΟΣ",
    },
    pins: [
      [253, "Oh! I beseech you! use some other honey"],
      [255, "Hi! Tumult, you slave there!"],
      [1057, "It's not roasted enough"],
      [1060, "The tongue is cut separately"],
    ],
    parts: [
      ["1", "Prologue: Trygaeus flies to heaven on a dung beetle"],
      ["301", "Parodos: the farmers come to haul Peace from the pit"],
      ["346", "Episodes: Peace is pulled up and brought home"],
      ["729", "Parabasis: the poet praises his own art"],
      ["819", "Episodes: the sacrifice to Peace and the oracle-monger"],
      ["1127", "Second parabasis: the joys of a farm in peacetime"],
      ["1191", "Exodos: the wedding of Trygaeus and Harvest"],
    ],
  },
  birds: {
    cast: {
      "Euelpides": "ΕΥΕΛΠΙΔΗΣ", "Pisthetaerus": "ΠΙΣΘΕΤΑΙΡΟΣ", "Trochilus": "ΘΕΡΑΠΩΝ ΕΠΟΠΟΣ", "Epops": "ΕΠΟΨ",
      "Chorus": "ΧΟΡΟΣ", "Leader of the Chorus": "ΧΟΡΟΣ", "First Semi-Chorus": "ΧΟΡΟΣ", "Second Semi-Chorus": "ΧΟΡΟΣ",
      "Leader of First Semi-Chorus": "ΧΟΡΟΣ", "Leader of Second Semi-Chorus": "ΧΟΡΟΣ", "A Bird": "ΟΡΝΙΣ ΤΙΣ",
      "Herald": "ΚΗΡΥΞ", "Priest": "ΙΕΡΕΥΣ", "Poet": "ΠΟΙΗΤΗΣ", "Oracle-Monger": "ΧΡΗΣΜΟΛΟΓΟΣ", "Meton": "ΜΕΤΩΝ",
      "Inspector": "ΕΠΙΣΚΟΠΟΣ", "Dealer in Decrees": "ΨΗΦΙΣΜΑΤΟΠΩΛΗΣ", "Messenger": ["ΑΓΓΕΛΟΣ", "ΑΓΓΕΛΟΣ Α", "ΑΓΓΕΛΟΣ Β"],
      "Second Messenger": ["ΑΓΓΕΛΟΣ Β", "ΑΓΓΕΛΟΣ"], "Iris": "ΙΡΙΣ", "Parricide": "ΠΑΤΡΑΛΟΙΑΣ", "Cinesias": "ΚΙΝΗΣΙΑΣ",
      "Informer": "ΣΥΚΟΦΑΝΤΗΣ", "Prometheus": "ΠΡΟΜΗΘΕΥΣ", "Poseidon": "ΠΟΣΕΙΔΩΝ", "Triballus": "ΤΡΙΒΑΛΛΟΣ",
      "Heracles": "ΗΡΑΚΛΗΣ",
    },
    joined: [[1565, 1572]],
    parts: [
      ["1", "Prologue: two Athenians find Tereus the hoopoe"],
      ["268", "Parodos: the birds assemble"],
      ["451", "Agon: Peisetaerus proves that the birds were kings before the gods"],
      ["639", "Episode: the friends are feasted and Procne appears"],
      ["676", "Parabasis: the birds’ account of the world’s beginning"],
      ["801", "Episodes: Cloudcuckooland is founded and besieged by cranks"],
      ["1058", "Second parabasis: the birds proclaim their laws"],
      ["1118", "Episodes: the wall, the newcomers and the gods’ embassy"],
      ["1706", "Exodos: the wedding of Peisetaerus"],
    ],
  },
  lysistrata: {
    book: "LYSISTRATA",
    pins: [
      [97, "I will tell you"], [352, "Ah, ha! here's something new"], [1216, "I say, you, open the door"],
      [1221, "Well and good, I've no objection"], [1242, "My dear, sweet friend"],
    ],
    cast: {
      "LYSISTRATA": "ΛΥΣΙΣΤΡΑΤΗ", "CALONICÉ": "ΚΑΛΟΝΙΚΗ", "MYRRHINÉ": "ΜΥΡΡΙΝΗ", "LAMPITO": "ΛΑΜΠΙΤΩ",
      "CHORUS OF OLD MEN": [CHORUS_OF_MEN, "ΧΟΡΟΣ"], "CHORUS OF WOMEN": [CHORUS_OF_WOMEN, "ΧΟΡΟΣ"], "CHORUS OF ATHENIANS": "ΧΟΡΟΣ", "CHORUS OF LACONIANS": "ΧΟΡΟΣ",
      "MAGISTRATE": ["ΠΡΟΒΟΥΛΟΣ", "ΚΙΝΗΣΙΑΣ"], "CINESIAS": "ΚΙΝΗΣΙΑΣ", "CHILD": "ΠΑΙΣ ΚΙΝΗΣΙΟΥ", "A CHILD": "ΠΑΙΣ ΚΙΝΗΣΙΟΥ",
      "HERALD": "ΚΗΡΥΞ ΛΑΚΕΔΑΙΜΟΝΙΩΝ", "A HERALD": "ΚΗΡΥΞ ΛΑΚΕΔΑΙΜΟΝΙΩΝ", "LACONIAN": ["ΛΑΚΩΝ", "ΚΗΡΥΞ ΛΑΚΕΔΑΙΜΟΝΙΩΝ"],
      "A LACONIAN": ["ΛΑΚΩΝ", "ΚΗΡΥΞ ΛΑΚΕΔΑΙΜΟΝΙΩΝ"], "ATHENIAN": ATHENIANS, "AN ATHENIAN": ATHENIANS,
      "AN ATHENIAN CITIZEN": ATHENIANS, "ATHENIANS": ATHENIANS, "MARKET-LOUNGER": ATHENIANS, "A MARKET-LOUNGER": ATHENIANS, "SERVANT": ATHENIANS,
      "A SERVANT": ATHENIANS, "SLAVE": ATHENIANS, "A SLAVE": ATHENIANS, "WOMAN": WOMEN, "A WOMAN": WOMEN, "OLD WOMAN": WOMEN,
      "FIRST WOMAN": WOMEN, "SECOND WOMAN": WOMEN, "THIRD WOMAN": WOMEN, "FOURTH WOMAN": WOMEN, "STRATYLLIS": WOMEN,
      "OLD MAN": ["ΓΕΡΩΝ", CHORUS_OF_MEN], "AN OLD MAN": ["ΓΕΡΩΝ", CHORUS_OF_MEN],
    },
    parts: [
      ["1", "Prologue: Lysistrata persuades the women to swear"],
      ["254", "Parodos: the old men with fire and the women with water"],
      ["387", "Episode: the magistrate comes for money"],
      ["476", "Agon: Lysistrata and the magistrate dispute the war"],
      ["614", "Parabasis: the two half-choruses quarrel"],
      ["706", "Episodes: deserters, and Cinesias with Myrrhine"],
      ["1014", "Choral ode: the old men and women are reconciled"],
      ["1072", "Episode: the ambassadors make peace"],
      ["1216", "Exodos: feasting and songs"],
    ],
  },
  thesmophoriazusae: {
    cast: {
      "Mnesilochus": "ΜΝΗΣΙΛΟΧΟΣ", "*mnhsi/loxos": "ΜΝΗΣΙΛΟΧΟΣ", "Euripides": "ΕΥΡΙΠΙΔΗΣ", "Servant": "ΘΕΡΑΠΩΝ",
      "Servant of Agathon": "ΘΕΡΑΠΩΝ", "Agathon": "ΑΓΑΘΩΝ", "Agathon's Chorus": "ΧΟΡΟΣ", "Chorus": "ΧΟΡΟΣ",
      "Leader of the Chorus": "ΧΟΡΟΣ", "Woman Herald": "ΚΗΡΥΚΑΙΝΑ", "First Woman": "ΓΥΝΗ Α",
      "Second Woman": ["ΓΥΝΗ Β", "ΓΥΝΗ Γ"], "Third Woman": ["ΓΥΝΗ Γ", "ΓΥΝΗ Β"], "Cleisthenes": "ΚΛΕΙΣΘΕΝΗΣ",
      "Magistrate": "ΠΡΥΤΑΝΙΣ", "Scythian Archer": "ΤΟΞΟΤΗΣ",
    },
    parts: [
      ["1", "Prologue: Euripides and his kinsman call on Agathon"],
      ["295", "Parodos: the women open their assembly with prayer"],
      ["372", "Agon: the women accuse Euripides and the kinsman answers"],
      ["574", "Episodes: the kinsman is unmasked"],
      ["785", "Parabasis: the women defend their sex"],
      ["846", "Episodes: Euripides tries to rescue him with scenes from his plays"],
      ["1160", "Exodos: Euripides makes a truce and tricks the archer"],
    ],
  },
  frogs: {
    book: "THE FROGS",
    pins: [
      [226, "May you perish with your coax"], [306, "Swear it again"], [307, "Oh! my god! how white"], [312, "Hist!"],
      [444, "And now do ye"], [559, "And then, alas! the fresh cheese"], [565, "By the gods, yes"], [569, "Run quick and call Cleon"],
      [570, "And you, should you run"], [574, "And I in hurling you"], [575, "And I in slitting"], [927, "There was no comprehending"],
      [948, "Then, starting with the very first verse"],
    ],
    joined: [[313, 315], [937, 945]],
    added: [
      { before: "Can I be the son of Alcmena", speaker: "XANTHIAS", text: "I know, I know what you are after; stop, stop that talk. I will not be Heracles again." },
      { before: "Can I be the son of Alcmena", speaker: "DIONYSUS", text: "Oh! don't say that, my dear little Xanthias." },
    ],
    cast: {
      "XANTHIAS": "ΞΑΝΘΙΑΣ", "DIONYSUS": "ΔΙΟΝΥΣΟΣ", "HERACLES": "ΗΡΑΚΛΗΣ", "DEAD MAN": "ΝΕΚΡΟΣ", "CHARON": "ΧΑΡΩΝ",
      "FROGS": "ΒΑΤΡΑΧΟΙ", "THE FROGS": "ΒΑΤΡΑΧΟΙ", "CHORUS": "ΧΟΡΟΣ", "AEACUS": "ΑΙΑΚΟΣ",
      "FEMALE ATTENDANT OF PERSEPHONÉ": "ΘΕΡΑΠΑΙΝΑ", "ATTENDANT": ["ΑΙΑΚΟΣ", "ΘΕΡΑΠΑΙΝΑ"],
      "FIRST INKEEPER'S WIFE": "ΠΑΝΔΟΚΕΥΤΡΙΑ", "SECOND INKEEPER'S WIFE": "ΠΛΑΘΑΝΗ", "FIRST WIFE": INNKEEPERS, "SECOND WIFE": INNKEEPERS, "EURIPIDES": "ΕΥΡΙΠΙΔΗΣ", "AESCHYLUS": "ΑΙΣΧΥΛΟΣ",
      "AESCHYLUS AND EURIPIDES": "ΑΙΣΧΥΛΟΣ ΚΑΙ ΕΥΡΙΠΙΔΗΣ", "PLUTO": "ΠΛΟΥΤΩΝ",
    },
    parts: [
      ["1", "Prologue: Dionysus and Xanthias visit Heracles and cross the lake"],
      ["316", "Parodos: the chorus of initiates"],
      ["460", "Episodes: at Pluto’s door, master and slave change places"],
      ["675", "Parabasis: restore the disfranchised and trust good citizens"],
      ["738", "Episode: the slaves explain the quarrel over the chair of tragedy"],
      ["895", "Agon: Euripides and Aeschylus attack each other’s art"],
      ["1119", "Episodes: prologues, songs and the weighing of verses"],
      ["1500", "Exodos: Aeschylus is sent up to the light"],
    ],
  },
  ecclesiazusae: {
    cast: {
      "Praxagora": "ΠΡΑΞΑΓΟΡΑ", "First Woman": "ΓΥΝΗ Α", "Second Woman": "ΓΥΝΗ Β", "Third Woman": "ΓΥΝΗ Γ",
      "Chorus": "ΧΟΡΟΣ", "Leader of the Chorus": "ΧΟΡΟΣ", "Blepyrus": "ΒΛΕΠΥΡΟΣ", "A Man": "ΑΝΗΡ",
      "Man": ["ΑΝΗΡ", "ΑΝΗΡ Α", "ΑΝΗΡ Β"], "Chremes": "ΧΡΕΜΗΣ", "First Man": ["ΑΝΗΡ Α", "ΑΝΗΡ"],
      "Second Man": ["ΑΝΗΡ Β", "ΑΝΗΡ"], "Herald": "ΚΗΡΥΚΑΙΝΑ", "First Old Woman": "ΓΡΑΥΣ Α", "Second Old Woman": "ΓΡΑΥΣ Β",
      "Third Old Woman": "ΓΡΑΥΣ Γ", "Young Girl": "ΝΕΑΝΙΣ", "Young Woman": "ΝΕΑΝΙΣ", "Young Man": "ΝΕΑΝΙΑΣ",
      "A Young Man": "ΝΕΑΝΙΑΣ", "Maid-Servant": "ΘΕΡΑΠΑΙΝΑ", "A Servant-Maid to Praxagora": "ΘΕΡΑΠΑΙΝΑ",
    },
    pins: [
      [374, "What's this? You have your wife"],
      [445, "By Hermes, he was not lying"],
      [924, "Sing as much as you please"],
      [1089, "It's clearly a case"],
    ],
    parts: [
      ["1", "Prologue: Praxagora rehearses the women"],
      ["285", "Parodos: the women set off for the Assembly"],
      ["311", "Episodes: Blepyrus hears what the Assembly has done"],
      ["478", "Choral ode: the women return and shed their disguise"],
      ["520", "Episode: Praxagora meets her husband"],
      ["571", "Agon: Praxagora sets out the community of goods"],
      ["730", "Episodes: goods handed in, and love by decree"],
      ["1112", "Exodos: the call to the public supper"],
    ],
  },
  plutus: {
    cast: {
      "Cario": "ΚΑΡΙΩΝ", "Chremylus": "ΧΡΕΜΥΛΟΣ", "Plutus": "ΠΛΟΥΤΟΣ", "Leader of the Chorus": "ΧΟΡΟΣ",
      "Blepsidemus": "ΒΛΕΨΙΔΗΜΟΣ", "Poverty": "ΠΕΝΙΑ", "Wife": "ΓΥΝΗ", "Chremylus' Wife": "ΓΥΝΗ", "Just Man": "ΔΙΚΑΙΟΣ",
      "Informer": "ΣΥΚΟΦΑΝΤΗΣ", "Old Woman": "ΓΡΑΥΣ", "Youth": "ΝΕΑΝΙΑΣ", "Hermes": "ΕΡΜΗΣ", "Priest": "ΙΕΡΕΥΣ",
    },
    pins: [
      [180, "That the tower of Timotheus"],
    ],
    parts: [
      ["1", "Prologue: Chremylus follows a blind man and learns he is Wealth"],
      ["253", "Parodos: Carion fetches the farmers"],
      ["322", "Episode: Blepsidemus suspects a theft"],
      ["487", "Agon: Poverty argues her own worth"],
      ["619", "Episodes: Wealth is healed, and the visitors arrive"],
      ["1208", "Exodos: the procession to install Wealth"],
    ],
  },
};
