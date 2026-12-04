// Where the Perseus texts of Epictetus or GLAUx's annotation of them need repair (corpora/grc/greek/prose.ts
// ProseAnnotation). Every entry is keyed by section ("Epict. Diss. 1.2.3") and the build throws on one it does not use,
// and on a token with no lemma or tag that is not listed here.
import type { ProseAnnotation } from "../prose";
import { ENGLISH_SPLITS } from "./splits";

/** Words GLAUx's copy of the text spells otherwise, with the repair of the token's annotation for the printed word. */
const MISREAD: Readonly<Record<string, readonly [string, { lemma?: string; postag?: string }]>> = {
  "Epict. Diss. 1.4.13 ὄψει": ["ἄπιθι", { lemma: "ὁράω", postag: "v2sfim---" }], // ὄψει σὺ καὶ οἱ ἁλτῆρες
  "Epict. Diss. 1.9.26 ὅτι": ["ὅτε", { lemma: "ὅτι", postag: "c--------" }], // Schenkl's ὅτι φοβούμεθα, ὅτι ἐπιθυμοῦμεν
  "Epict. Diss. 3.22.9 σὺ": ["σὺβούλευσαι", { lemma: "σύ", postag: "p-s---cn-" }], // GLAUx joins σὺ βούλευσαι
  "Epict. Ench. 7.1 ὑδρεύσασθαι": ["ὑθρεύσασθαι", { lemma: "ὑδρεύω", postag: "v--anm---" }],
};

/** The last two sections of the Enchiridion, which GLAUx leaves out: Socrates in the Crito and the Apology. */
const ENDING: Readonly<Record<string, readonly [string, string, string]>> = Object.fromEntries([
  ["53.3", "ἀλλʼ", "ἀλλά", "c--------"], ["53.3", "ὦ", "ὦ", "i--------"], ["53.3", "Κρίτων", "Κρίτων", "n-s---mv-"],
  ["53.3", "εἰ", "εἰ", "c--------"], ["53.3", "ταύτῃ", "ταύτῃ", "d--------"], ["53.3", "τοῖς", "ὁ", "l-p---md-"],
  ["53.3", "θεοῖς", "θεός", "n-p---md-"], ["53.3", "φίλον", "φίλος", "a-s---nn-"], ["53.3", "γενέσθω", "γίγνομαι", "v3samm---"],
  ["53.4", "ἐμὲ", "ἐγώ", "p1s---ca-"], ["53.4", "δὲ", "δέ", "c--------"], ["53.4", "Ἄνυτος", "Ἄνυτος", "n-s---mn-"],
  ["53.4", "καὶ", "καί", "c--------"], ["53.4", "Μέλιτος", "Μέλητος", "n-s---mn-"], ["53.4", "ἀποκτεῖναι", "ἀποκτείνω", "v--ana---"],
  ["53.4", "μὲν", "μέν", "g--------"], ["53.4", "δύνανται", "δύναμαι", "v3ppim---"], ["53.4", "βλάψαι", "βλάπτω", "v--ana---"],
  ["53.4", "οὔ", "οὐ", "d--------"],
].map(([section, word, lemma, postag]) => [`Epict. Ench. ${section} ${word}`, [word!, lemma!, postag!]]));

/** Words GLAUx breaks in two, most where Schenkl adds or corrects a letter: their lemma and tag. */
const BROKEN: Readonly<Record<string, readonly [string, string]>> = {
  "Epict. Diss. 1.19.16 θεραπεύειν": ["θεραπεύω", "v--pna---"],
  "Epict. Diss. 1.23.8 ἀπολείπουσιν": ["ἀπολείπω", "v3ppia---"],
  "Epict. Diss. 1.24.13 τοῦτον": ["οὗτος", "p-s---ma-"],
  "Epict. Diss. 1.25.10 πορεύομαι": ["πορεύω", "v1spim---"],
  "Epict. Diss. 2.17.20 ἐμαυτὴν": ["ἐμαυτοῦ", "p-s---fa-"], // GLAUx keeps Perseus's ἐμα υτὴν
  "Epict. Diss. 2.2.15 τοι": ["τοι", "g--------"],
  "Epict. Diss. 2.10.7 υἱὸς": ["υἱός", "n-s---mn-"],
  "Epict. Diss. 3.1.19 προσιόντας": ["πρόσειμι", "v-pppama-"],
  "Epict. Diss. 4.8.22 ἐλάνθανε": ["λανθάνω", "v3siia---"],
  "Epict. Diss. 2.17.24 αὐτάς": ["αὐτός", "p-p---fa-"],
  "Epict. Diss. 2.17.39 ὡς": ["ὡς", "c--------"],
  "Epict. Diss. 2.21.18 τοιαῦτα": ["τοιοῦτος", "p-p---na-"],
  "Epict. Diss. 3.19.3 προεκόψαμεν": ["προκόπτω", "v1paia---"],
  "Epict. Diss. 3.24.29 στρατείαν": ["στρατεία", "n-s---fa-"],
  "Epict. Diss. 4.1.21 στρατείας": ["στρατεία", "n-p---fa-"],
  "Epict. Diss. 4.1.159 εὐπειθείᾳ": ["εὐπείθεια", "n-s---fd-"],
  "Epict. Diss. 4.4.35 εἴπῃς": ["λέγω", "v2sasa---"],
  "Epict. Diss. 4.4.47 ὑπατεία": ["ὑπατεία", "n-s---fn-"],
  "Epict. Diss. 4.9.10 οὖν": ["οὖν", "g--------"],
  "Epict. Diss. 4.9.15 ἰσχυροποιηθῇς": ["ἰσχυροποιέω", "v2sasp---"],
};

export const ANNOTATION: ProseAnnotation = {
  TEXT_FIXES: {
    "Epict. Diss. 1.2.23": [["περὶ στάσει", "περιστάσει"]],
    "Epict. Diss. 1.9.5": [["ἐπι πεπλεγμένα", "ἐπιπεπλεγμένα"]],
    "Epict. Diss. 2.17.37": [["1εἰς", "εἰς"]], // a stray footnote number
    "Epict. Diss. 2.2.15": [["ἐπεί τ οι", "ἐπεί τοι"]],
    "Epict. Diss. 2.10.7": [["υ ἱὸς", "υἱὸς"]],
    "Epict. Diss. 2.17.20": [["ἐμα υτὴν", "ἐμαυτὴν"]],
    "Epict. Diss. 2.19.1": [["τῷ ** δυνατὸν", "τῷ δυνατὸν"]], // Schenkl's asterisks, printed as deleted
    "Epict. Diss. 3.1.19": [["προσιό ντας", "προσιόντας"]],
    "Epict. Diss. 3.22.9": [["καὶ σὺμβούλευσαι", "καὶ σὺ μβούλευσαι"]], // Schenkl deletes the μ of σύμβουλευσαι
    "Epict. Diss. 4.8.22": [["ἐλάνθα νε", "ἐλάνθανε"]],
  },
  VARIANTS: Object.fromEntries(Object.entries(MISREAD).map(([key, [form]]) => [key, form])),
  TAG_PATCHES: {
    ...Object.fromEntries(Object.entries(MISREAD).map(([key, [, patch]]) => [key, [patch]])),
    // What lacunas left of words, which GLAUx tags as fragments
    "Epict. Diss. 1.18.10 ἐ̣": [], "Epict. Diss. 1.18.10 π̣ῃς": [], "Epict. Diss. 1.18.10 φ": [],
    "Epict. Diss. 1.18.10 των": [], "Epict. Diss. 1.18.10 ν̣": [], "Epict. Diss. 4.5.5 ἱκ": [], "Epict. Diss. 4.5.5 ος": [],
    // Perseus parts χαλεπω|τέραν between two sections; the first part takes the word's annotation
    "Epict. Diss. 4.1.35 χαλεπω": [{ lemma: "χαλεπός", postag: "a-s---fac" }], "Epict. Diss. 4.1.36 τέραν": [],
    // Whole words before a lacuna, which GLAUx joins to it
    "Epict. Diss. 1.22.13 δεῖ": [{ lemma: "δεῖ", postag: "v3spia---" }],
    "Epict. Diss. 1.25.4 σόν": [{ lemma: "σός", postag: "a-s---nn-" }],
    // Words GLAUx breaks in two, most at Schenkl's corrections
    ...Object.fromEntries(Object.entries(BROKEN).map(([key, [lemma, postag]]) => [key, [{ lemma, postag }]])),
  },
  LEMMA_FIXES: {
    "βουλεύομαι": "βουλεύω", "γηράω": "γηράσκω", "δείξιͅσμι": "δείκνυμι", "διακατακάθημαι": "διακάθημαι",
    "δούλη": "δοῦλος", "εἴθισμαι": "ἐθίζω", "εἴωθα": "ἔθω", "εὐπατριδοῦς": "εὐπατρίδης", "εὐρούσος": "εὔρους",
    "εὔρουν": "εὔρους", "εὐτάκτως": "εὔτακτος", "ζημιώςζω": "ζημιόω", "κακόρυγχος": "κακόρρυγχος",
    "καταπροίημι": "καταπροΐεμαι", "καταφθινέω": "καταφθίνω", "κενῶς": "κενός", "κραβάττιον": "κραβάτιον",
    "λεξείδιον": "λεξίδιον", "λεξειδίον": "λεξίδιον", "λόω": "λούω", "μαχέζω": "μάχομαι", "μεγαλόφρον": "μεγαλόφρων",
    "μεταληπτέος": "μεταληπτέον", "μητα": "μήτε", "μορμολυκεία": "μορμολύκειον", "οἱονανεί": "οἱονεί", "οἷον": "οἷος",
    "παρακεκαθίκημι": "παρακαθίζω", "πιστευτέος": "πιστευτέον", "προσλάβω": "προσλαμβάνω", "προσσχάω": "προσέχω",
    "προτετρ́επω": "προτρέπω", "σεσαμάγκω": "σημαίνω", "στενοχωρέομαι": "στενοχωρέω", "συγχράω": "συγχράομαι",
    "συμπεριένειμι": "συμπεριφέρω", "συμφώνως": "σύμφωνος", "σύμφωνον": "σύμφωνος", "συνετῶς": "συνετός",
    "συνορέγω": "συνορέγομαι", "τεταπείνω": "ταπεινόω", "τηλίκαυτος": "τηλικοῦτος",
    "τοιγαροῦν": "τοιγάρ", "τρίγωνον": "τρίγωνος", "ἀκαταληκτικός": "ἀκατάληκτος",
    "ἀνέχομαι": "ἀνέχω", "ἀναγνῳάω": "ἀναγιγνώσκω", "ἀναλάομαι": "ἀναληθής", "ἀναστάζω": "ἀνίστημι",
    "ἀντεράομαι": "ἀντεράω", "ἀπάγχομαι": "ἀπάγχω", "ἀπεκλέγω": "ἀπεκλέγομαι", "ἀποπαγάομαι": "ἀποπήγνυμι",
    "ἀποτεύχω": "ἀποτυγχάνω", "ἀρεστῶς": "ἀρεστός", "ἀφρόνως": "ἄφρων", "ἁλτήρ": "ἁλτῆρες", "ἁρπάστιος": "ἁρπαστός",
    "ἁρπαστής": "ἁρπαστός", "ἐγκαλλωπίζω": "ἐγκαλλωπίζομαι", "ἐγκοιμάω": "ἐγκοιμάομαι", "ἐδύναμαι": "δύναμαι",
    "ἐμπιπράω": "ἐμπίμπρημι", "ἐνεχθέω": "φέρω", "ἐνθυμόω": "ἐνθυμέομαι", "ἐπείτοι": "ἐπεί", "ἐπιγινώσκω": "ἐπιγιγνώσκω",
    "ἐπιμέλω": "ἐπιμελητέος", "ἐπιφανάω": "ἐπιφαίνω", "ἐσμάγω": "σμήχω", "ἐφιρρωννύω": "ἐπιρρώννυμι",
    "ἐφοδάω": "ἐφοδεύω", "ἠνίγνυοι": "ἀνοίγνυμι", "ἠνοίσκω": "ἀνοίγνυμι", "ὀξόγαρος": "ὀξύγαρον",
    "ὀσόγαρος": "ὀξύγαρον", "ὑποθάζω": "ὑποτίθημι", "ᾀδοντός": "ᾄδω", "ᾁδω": "ᾄδω",
  },
  NO_ENTRY: {
    "γύναιον": "a diminutive of γυνή, a little woman",
    "κακαύστηρος": "badly harsh, a rare compound of κακός and αὐστηρός",
    "κακοηθίζομαι": "to behave maliciously, from κακοήθης",
    "κακόχρους": "of bad colour, sallow",
    "καλλωπιστικός": "of embellishing, from καλλωπίζω",
    "κατάγλωσσος": "talkative, given to the tongue",
    "κουκκούμιον": "a little pot, from the Latin cucuma",
    "κτησίδιον": "a little property, diminutive of κτῆσις",
    "κωδίκελλος": "a codicil, the Latin codicillus",
    "λυμαντικός": "destructive, from λυμαίνομαι",
    "περισκέπτομαι": "to look around carefully",
    "περιτραχήλιον": "a necklace, what goes round the neck",
    "προυφίστημι": "to come into being beforehand, προϋφίστημι",
    "συνέρπω": "to creep along with",
    "χηνίδιον": "a gosling, diminutive of χήν",
    "ἀναποχωρέω": "to withdraw back again",
    "ἀπαύριον": "from tomorrow, ἀπ’ αὔριον",
    "ἀποκωφόω": "to make quite deaf",
    "ἀποσοφόω": "to become wise suddenly (ἀπεσοφώθης)",
    "ἐπεκθύω": "to sacrifice in addition",
    "ὀρδινατίον": "an appointment to office, the Latin ordinatio",
    "ὀρθοστρῶτος": "paved upright, of a floor laid flat",
    "ὀψωνητής": "a buyer of provisions, from ὀψωνέω",
    "ὑπομενητικός": "able to endure, from ὑπομένω",
  },
  MISSING: {
    ...Object.fromEntries(Object.entries(ENDING).map(([key, [, lemma, postag]]) => [key, { lemma, postag }])),
    "Epict. Diss. 3.22.9 βούλευσαι": { lemma: "βουλεύω", postag: "v2samm---" }, // see σὺ in MISREAD
  },
  EXTRA: {
    "Epict. Diss. 1.6.10 οὕτω": "GLAUx's copy reads ἀλλὰ ταῦτα μὲν οὕτω·",
    "Epict. Diss. 1.6.10 μὴ": "GLAUx's copy reads πρὸς τὸ μὴ ἀπολιπεῖν",
  },
  SECTION_NUMBERS: {},
  ENGLISH_SPLITS,
  ENGLISH_JOINS: {},
  SKIPPED: {},
};
