// Where the Perseus texts of Herodotus or GLAUx's annotation of them need repair (corpora/grc/greek/prose.ts ProseAnnotation).
// Every entry is keyed by section ("Hdt. 1.1.1") and the build throws on one it does not use, and on a token with no
// lemma or tag that is not listed here. GLAUx annotates an older state of the same Perseus text, so where the two
// differ, either Perseus has since made a slip (TEXT_FIXES, checked against GLAUx and Godley's English) or GLAUx's
// copy had one (VARIANTS); where GLAUx's slip made it read another word, its annotation is repaired (TAG_PATCHES).
import type { ProseAnnotation } from "../prose";

/** A word GLAUx spells otherwise, whose tag is wrong for the printed word: [GLAUx's form, the repair]. */
const MISREAD: Readonly<Record<string, readonly [string, { lemma?: string; postag?: string }]>> = {
  "Hdt. 1.82.2 ἐούσας": ["ἐοῦσα", { postag: "v-pppafa-" }], // Θυρέας ταύτας ἐούσας
  "Hdt. 1.136.2 ἱππεύειν": ["ἰχνεύειν", { lemma: "ἱππεύω", postag: "v--pna---" }], // to ride, not to track
  "Hdt. 2.41.5 ὦν": ["ὦ", { lemma: "οὖν", postag: "g--------" }], // the particle, as GLAUx tags it elsewhere
  "Hdt. 2.68.4 φορέει": ["φονέει", { lemma: "φορέω", postag: "v3spia---" }], // the crocodile carries its mouth full of leeches
  "Hdt. 2.90.2 οἱ": ["αἱ", { postag: "l-p---mn-" }], // οἱ ἱρέες
  "Hdt. 2.118.4 λόγον": ["λόγου", { postag: "n-s---ma-" }], // τὸν αὐτὸν λόγον
  "Hdt. 2.169.3 περιεῖπε": ["περιεῖτε", { lemma: "περιέπω", postag: "v3siia---" }], // Amasis treated him well
  "Hdt. 2.182.1 εἰκόνα": ["εἰκόνας", { postag: "n-s---fa-" }], // one likeness of himself
  "Hdt. 4.9.2 τὸν": ["τό", { postag: "l-s---ma-" }], // τὸν δὲ Ἡρακλέα
  "Hdt. 4.50.1 ἐς": ["ἴσος", { lemma: "ἐς", postag: "r--------" }], // ἐς γὰρ δὴ τοῦτον: GLAUx reads ἴσος δέ (EXTRA)
  "Hdt. 4.118.1 ἀπικόμενοι": ["ἀπικόμενος", { postag: "v-papmmn-" }], // οἱ ἄγγελοι
  "Hdt. 4.126.1 στάς": ["τάς", { lemma: "ἵστημι", postag: "v-sapamn-" }], // σὺ δὲ στάς τε
  "Hdt. 4.133.3 ποιεῦντες": ["πολεῦντες", { lemma: "ποιέω", postag: "v-pppamn-" }],
  "Hdt. 4.134.3 δόξαι": ["δόξας", { postag: "v--ana---" }], // ἢ καί τι Ἴωσι δόξαι
  "Hdt. 4.141.1 τοῦ": ["τῦ", { lemma: "ὁ", postag: "l-s---mg-" }], // τοῦ Ἴστρου
  "Hdt. 4.147.2 Προκλέι": ["Προκλές", { postag: "n-s---md-" }], // Εὐρυσθένεϊ καὶ Προκλέι
  "Hdt. 4.149.2 Θήρῃ": ["Θήῃ", { lemma: "Θήρα", postag: "n-s---fd-" }], // the island
  "Hdt. 4.150.2 Θήρα": ["Ψήρα", { lemma: "Θήρας", postag: "n-s---mg-" }], // Theras's descendant
  "Hdt. 4.163.3 ἐξοπτήσεις": ["ἐξοπτήσῃς", { postag: "v2sfia---" }], // εἰ δὲ ἐξοπτήσεις
  "Hdt. 5.104.1 ἦν": ["ἦ", { lemma: "εἰμί", postag: "v3siia---" }], // ἦν Ὀνήσιλος
  "Hdt. 7.8.1 ἐπίκλητον": ["ἐπίκητον", { lemma: "ἐπίκλητος", postag: "a-s---ma-" }], // σύλλογον ἐπίκλητον
  "Hdt. 7.220.3 τὸν": ["τὴν", { postag: "l-s---ma-" }], // τὸν βασιλέα
  "Hdt. 8.12.1 ἐξεφέροντο": ["ἐξεφέποντο", { lemma: "ἐκφέρω" }], // the wrecks were carried to Aphetae
  "Hdt. 8.96.2 εἰρημένον": ["εἰρημένοι", { postag: "v-srpmma-" }], // τὸν (χρησμὸν) εἰρημένον
  "Hdt. 8.115.2 ἡμέρων": ["ἡμέρωι", { postag: "a-p---ng-" }], // τῶν τε ἡμέρων καὶ τῶν ἀγρίων
  "Hdt. 9.41.2 ἔνθα": ["ἔθα", { lemma: "ἔνθα", postag: "d--------" }],
  "Hdt. 9.57.3 Ἀμομφάρετόν": ["Ἀμομφάρετός", { postag: "n-s---ma-" }], // ἀμφὶ τὸν Ἀμομφάρετον
};

export const ANNOTATION: ProseAnnotation = {
  TEXT_FIXES: {
    "Hdt. 1.74.2": [["τῇ ἡμέρης", "τῆς ἡμέρης"]],
    "Hdt. 1.133.4": [["δὲμὴ", "δὲ μὴ"]],
    "Hdt. 1.136.2": [["ἰππεύειν", "ἱππεύειν"]], // the breathing
    "Hdt. 1.153.1": [["μέσῃ ἑωυτῷ προαγορεύουσι· τῇ", "μέσῃ τῇ"]], // repeated from the sentence before
    "Hdt. 1.165.1": [["Φωκαίες", "Φωκαιέες"]],
    "Hdt. 1.170.3": [["περ ἐς δῆμοι", "περ εἰ δῆμοι"]],
    "Hdt. 1.176.3": [["ἐκδημέουσι", "ἐκδημέουσαι"]], // ἱστίαι αὗται
    "Hdt. 1.205.1": [["Μασαγετέων", "Μασσαγετέων"]],
    "Hdt. 3.14.11": [["Αἴγυπτους", "Αἴγυπτον"]],
    "Hdt. 4.54.1": [["Ὑβλαίην", "Ὑλαίην"]],
    "Hdt. 4.73.2": [["Σκύψαι", "Σκύθαι"]],
    "Hdt. 4.201.1": [["Βορκαίους", "Βαρκαίους"]],
    "Hdt. 4.203.3": [["Ἀρυνάνδεω", "Ἀρυάνδεω"]],
    "Hdt. 5.5.1": [["ἕκαστος πολλά", "ἕκαστος πολλάς"]],
    "Hdt. 5.17.2": [["Μακεδονίν", "Μακεδονίῃ"]],
    "Hdt. 5.23.1": [["Ἑλλήποντον", "Ἑλλήσποντον"]],
    "Hdt. 6.71.2": [["Δευτυχίδης", "Λευτυχίδης"]],
    "Hdt. 6.100.3": [["φράξει", "φράζει"]],
    "Hdt. 6.119.4": [["φυλάσοντες", "φυλάσσοντες"]],
    "Hdt. 7.8.1": [["ἐπίκητον", "ἐπίκλητον"]],
    "Hdt. 7.50.2": [["ἐρίξων", "ἐρίζων"]],
    "Hdt. 7.82.1": [["περεἰρέαται", "περ εἰρέαται"]],
    "Hdt. 7.123.1": [["πάρης", "πάσης"]],
    "Hdt. 7.146.1": [["Ξάρδις", "Σάρδις"]],
    "Hdt. 7.164.1": [["Κάδυος", "Κάδμος"]],
    "Hdt. 7.182.1": [["Ἀθηναῖοις", "Ἀθηναῖος"]],
    "Hdt. 7.205.3": [["Ἑλλήνωι", "Ἑλλήνων"]],
    "Hdt. 8.12.1": [["ἐξεφέποντο", "ἐξεφέροντο"]],
  },
  VARIANTS: {
    "Hdt. 1.46.2 μαντείων": "μαντηίων",
    "Hdt. 1.63.1 τρέπουσι": "τράπουσι",
    "Hdt. 1.167.3 Οἰνωτρίης": "Οἰνωτπίης",
    "Hdt. 2.135.1 Ξάνθεω": "Ἐάνθεω",
    "Hdt. 4.78.4 ἐγκλῄσειε": "ἐγκληίσειε",
    ...Object.fromEntries(Object.entries(MISREAD).map(([key, [form]]) => [key, form])),
  },
  TAG_PATCHES: {
    ...Object.fromEntries(Object.entries(MISREAD).map(([key, [, patch]]) => [key, [patch]])),
    "Hdt. 6.128.1 συνεστίῃ": [{ lemma: "συνεστία", postag: "n-s---fd-" }], // ἐν τῇ συνεστίῃ, the feast, not a verb
  },
  LEMMA_FIXES: {
    "Ἀμάν": "Ἄμασις",
    "ἰόω": "ἰάομαι", // μὴ τῷ κακῷ τὸ κακὸν ἰῶ (3.53.4)
    "Ἀριστεύς": "Ἀριστέας", // Ἀριστέω, the poet of Proconnesus (4.15)
    "σταθμάομαι": "σταθμάω",
    "εἰσσώζω": "ἑσσόομαι", // μάχῃ ἐσσωθέντας, defeated (7.154.3)
    // GLAUx's lemmas that are not a dictionary's headword: an Ionic or Attic spelling the dictionaries list otherwise
    // (ἀπέργνυμι for ἀπείργω), a form or a substantive for its word (εἴωθα, ναυτικόν), or a verb guessed from an
    // unusual form (ἐπεξᾴδω for ἐπεξῇσαν, of ἐπέξειμι).
    "δούλη": "δοῦλος",
    "εἴωθα": "ἔθω",
    "ἐγχειρίδιον": "ἐγχειρίδιος",
    "ἐκπεμπέσκω": "ἐκπέμπω",
    "ἐπιτηδής": "ἐπιτήδειος",
    "ἄγχιστα": "ἄγχι",
    "ἀγχότατα": "ἄγχι",
    "πετεινόν": "πετεινός",
    "διαχράω": "διαχράομαι",
    "σέω": "σῴζω",
    "χώσκω": "χόω",
    "μεσαμβρία": "μεσημβρία",
    "συναράζω": "συναράσσω",
    "χαυλιόδων": "χαυλιόδους",
    "ἀπέργνυμι": "ἀπείργω",
    "ἐξέργνυμι": "ἐξείργω",
    "περιέργνυμι": "περιείργω",
    "κατέργνυμι": "κατείργω",
    "αὐθημερόν": "αὐθήμερος",
    "λύκων": "λύκος",
    "κατοράω": "καθοράω",
    "ἐκχώνδω": "ἐκχόω",
    "σύν-λέγω": "συλλέγω",
    "ὡυτός": "αὐτός",
    "τὠυτός": "αὐτός",
    "προσσχάω": "προσέχω",
    "καταπορροίζω": "καταπροΐξομαι",
    "καταπορροίζομαι": "καταπροΐξομαι",
    "παριέω": "παρίημι",
    "περιίημι": "περίειμι",
    "σμύρνη": "σμύρνα",
    "λάρνακας": "λάρναξ",
    "καθήδομαι": "κάθημαι",
    "ἀνείκω": "φέρω",
    "ἐνείκω": "φέρω",
    "ἀμφιαμφισβητέω": "ἀμφισβητέω",
    "ἱστιητόριον": "ἑστιατόριον",
    "νοονεχόντως": "νουνεχόντως",
    "πλάγιον": "πλάγιος",
    "τόσιδ’": "ὅδε",
    "βαίτης": "βαίτη",
    "ἰτεΐνη": "ἰτέϊνος",
    "συμφράζω": "συμφράσσω",
    "πλησίον": "πλησίος",
    "ἱκετηρία": "ἱκετήριος",
    "μύριοι": "μυρίος",
    "ἀποτίνυμαι": "ἀποτίνω",
    "ἱκνεομένως": "ἱκνέομαι",
    "ἐπειρώτησις": "ἐπερώτησις",
    "ἀρεστῶς": "ἀρεστός",
    "παντοίως": "παντοῖος",
    "πυθιονίκη": "πυθιονίκης",
    "ἀναγνοέω": "ἀναγιγνώσκω",
    "διασκεδάω": "διασκεδάννυμι",
    "μεταπέμπομαι": "μεταπέμπω",
    "σιδήριος": "σιδήρεος",
    "καταστόρνυμι": "καταστορέννυμι",
    "βαλλέσκω": "βάλλω",
    "ἀναστάσιος": "ἀνάστασις",
    "ὑπίσχω": "ὑπισχνέομαι",
    "Οἰνωτπία": "Οἰνωτρία", // GLAUx's slip (VARIANTS)
    "Ἐάνθης": "Ξάνθης", // GLAUx's slip (VARIANTS)
  },
  NO_ENTRY: {
    "ἀποδοκέω": "ἀπέδοξε, “it was resolved not to”: neither dictionary lists the verb",
    "ἄριμα": "a Scythian word, “one”, which Herodotus explains (4.27)",
    "λωτοφάγος": "the Lotus-eaters, whom neither dictionary lists as a common noun",
    "ἐκχόω": "ἐξεχώσθη, “was silted up”: a compound neither dictionary lists",
    "συνεστία": "the feast (6.128.1), which neither dictionary lists",
    "ἀντεμπίμπρημι": "ἀντενεπίμπρασαν, “burned in return”: a compound neither dictionary lists",
  },
  MISSING: {},
  EXTRA: {
    "Hdt. 4.50.1 δὲ": "GLAUx reads ἴσος δέ for ἐς",
    "Hdt. 7.26.1 ἐκ": "GLAUx repeats the word",
  },
  // The English skips a number where the Greek's sections run on.
  SECTION_NUMBERS: {
    "Hdt. 6.11.3": "4", "Hdt. 6.49.2": "3", "Hdt. 6.58.3": "6", "Hdt. 7.19.2": "3", "Hdt. 7.37.3": "4", "Hdt. 7.41.2": "3",
    "Hdt. 7.67.2": "3", "Hdt. 7.83.2": "3",
  },
  // Godley's section numbers stand late or early here.
  ENGLISH_SPLITS: {
    "Hdt. 1.164.3": "but while they were deliberating", "Hdt. 1.203.1": "This is a sea by itself",
    "Hdt. 4.163.3": "“For the lifetimes", "Hdt. 6.8.2": "near these in the line",
    "Hdt. 9.93.1": "The Greeks waited through that day",
  },
  ENGLISH_JOINS: {},
  SKIPPED: {},
};
