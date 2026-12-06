// Where First1KGreek's text of Against Flaccus or GLAUx's annotation of it needs repair (corpora/grc/greek/prose.ts
// ProseAnnotation). Every entry is keyed by section ("Philo, Flacc. 1") and the build throws on one it does not use.
// GLAUx's lemmas that no dictionary lists take the dictionaries' headword (LEMMA_FIXES), or are glossed here (NO_ENTRY).
import type { ProseAnnotation } from "../prose";

/** The OCR's quotation marks, low or straight, made curly: each mark by the words around it. */
const QUOTES: Readonly<Record<string, readonly string[]>> = {
  "6": ["„σὺ", "μέμηνας;“"],
  "15": ["„μὴ", "διέζευξεν.“"],
  "22": ['"ἔρρει'],
  "23": ["προέμενος.“"],
  "30": ["„σὴ", "ἐστι“", "φάσκοντες „"],
  "31": ["ἀδοξῇ.“"],
  "49": ["„λελήθατε"],
  "50": ["αἰτίους.“"],
  "88": ['"ποῦ', "ὅπλα;“"],
  "98": ['"ἀποδέχομαι', 'ὑμᾶς"', "„τῆς"],
  "99": ["ἔπαινος“"],
  "121": ["„οὐκ", 'ἐφηδόμεθα"', "λέγοντες „", "ἐπικουφίσαντι.“"],
  "123": ["„γῆν"],
  "124": ["ἐπεξόδου.“"],
  "143": ["„ἐπεὶ", "πόθεν“", "ἔφασκον „", "πολέμιος.“"],
  "157": ['"ἄνδρες"', "„οἱ"],
  "159": ["ἐκδέξομαι.“"],
  "163": ["„ἐγὼ"],
  "165": ["ῥοπῇ.“"],
  "170": ["„βασιλεῦ"],
  "175": ["τελευταίου.“"],
  "178": ['"βουλεύεταί', "τι“", 'φησί "'],
  "180": ["δολοφονηθεῖσι.“"],
  "184": ['"ἀποδημία', 'ἐστιν"', 'ἔφασκεν "', "φιλόσοφον.“"],
};

/** A mark opens a quotation before a word, and closes it after one. */
const curly = (marked: string): [string, string] =>
  [marked, marked.replace(/^["„]/u, "“").replace(/(?<=\S)["“]/gu, "”").replace(/(?<=\s)["„]/gu, "“")];

const at = (section: string): string => `Philo, Flacc. ${section}`;

/** The OCR's other slips: a Greek ano teleia for the middle dot, articles read twice, stray bars, a word read thrice. */
const FIXES: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  "39": [["—\u0387", "—·"]],
  "41": [["συναισθόμενος ὁ†ὁ†", "συναισθόμενος ὁ"], ["οὐχ ὁ†ὁ†", "οὐχ ὁ"]],
  "66": [["ἀγριότητος | εἰς", "ἀγριότητος εἰς"]],
  "74": [["γενάρχου | τελευτὴν", "γενάρχου τελευτὴν"], ["[[ἀπʼ]π[ἀπʼ]]", "[ἀπʼ]"]],
  "80": [["ἄρχοντας, | τὴν", "ἄρχοντας, τὴν"]],
};

export const ANNOTATION: ProseAnnotation = {
  TEXT_FIXES: Object.fromEntries([...new Set([...Object.keys(QUOTES), ...Object.keys(FIXES)])].map((section) =>
    [at(section), [...(QUOTES[section] ?? []).map(curly), ...FIXES[section] ?? []]])),
  // GLAUx's text reads διὰ τὸ πέμψαντος φόβον, without ἐκ τοῦ.
  VARIANTS: { [at("32 τὸν#2")]: "τὸ" },
  TAG_PATCHES: {
    [at("32 τὸν#2")]: [{ postag: "l-s---ma-" }],
    [at("150 δημοπράτων")]: [{ postag: "a-p---fg-" }], // οὐσιῶν δημοπράτων γενομένων, estates confiscated and sold
  },
  LEMMA_FIXES: {
    "καλοκαγαθία": "καλοκἀγαθία", "ἐγχειρίδιον": "ἐγχειρίδιος", "προσεντάσσω": "προσεντάττω", "τοιγαροῦν": "τοιγάρ",
    "κλῃδόνες": "κληδών", "δάημοπρα": "δημόπρατος",
    "τυπτάω": "τύπτω", // τετυπτημένων
    "προυφαίνω": "προφαίνω", // προὐφαίνετο, appeared before him
  },
  NO_ENTRY: {
    "προσαναμάσσω": "wipe off upon besides; pass., of a stain, rub off on as well",
    "δημόπρατος": "sold by the state: confiscated and sold at public auction (cf. δημιόπρατα, confiscated goods)",
  },
  // Words GLAUx's text lacks: those two, and three that Cohn and Reiter print in brackets, as not Philo's.
  MISSING: {
    [at("32 ἐκ")]: { lemma: "ἐκ", postag: "r--------" },
    [at("32 τοῦ")]: { lemma: "ὁ", postag: "l-s---mg-" },
    [at("74 ἀπʼ")]: { lemma: "ἀπό", postag: "r--------" },
    [at("92 ἀλλʼ")]: { lemma: "ἀλλά", postag: "c--------" },
    [at("132 καὶ#2")]: { lemma: "καί", postag: "c--------" },
  },
  EXTRA: {},
  SECTION_NUMBERS: {},
  ENGLISH_SPLITS: {},
  ENGLISH_JOINS: {},
  SKIPPED: {},
};
