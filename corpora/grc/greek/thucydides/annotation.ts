// Where the Perseus texts of Thucydides or GLAUx's annotation of them need repair (corpora/grc/greek/prose.ts
// ProseAnnotation). Every entry is keyed by section ("Thuc. 1.1.1") and the build throws on one it does not use, and on
// a token with no lemma or tag that is not listed here.
import type { ProseAnnotation } from "../prose";

export const ANNOTATION: ProseAnnotation = {
  TEXT_FIXES: {
    "Thuc. 3.26.4": [["προσεδέχοντο κὰ", "προσεδέχοντο καὶ"]],
    "Thuc. 5.77.7": [["τ〈ῷ", "〈τῷ"]], // the supplement opens inside the word
    "Thuc. 4.126.6": [["ἀφίζεσθε", "ἀφίξεσθε"]],
    "Thuc. 7.77.4": [["φθόνοθυ", "φθόνου"]],
  },
  VARIANTS: {
    "Thuc. 4.126.6 ἀφίξεσθε": "ἀφίζεσθε",
    "Thuc. 4.47.2 προσποιῆσαι": "προσποιῆαι",
    "Thuc. 8.90.4 ἐπʼ": "·ἐπ’",
  },
  TAG_PATCHES: {
    "Thuc. 4.126.6 ἀφίξεσθε": [{ lemma: "ἀφικνέομαι", postag: "v2pfim---" }], // θᾶσσον ἀφίξεσθε
    "Thuc. 2.40.5 πιστῷ": [{ postag: "a-s---nd-" }], // τῆς ἐλευθερίας τῷ πιστῷ; GLAUx's tag has no part of speech
    "Thuc. 4.47.2 προσποιῆσαι": [{ postag: "v--ana---" }], // the aorist infinitive
    "Thuc. 8.90.4 ἐπʼ": [{ lemma: "ἐπί", postag: "r--------" }], // GLAUx's form has a stray point
  },
  LEMMA_FIXES: {
    "ἀντιπροᾴδω": "ἀντιπρόσειμι", // ἀντιπροῇσαν (6.66.3)
    // GLAUx's lemmas that are not a dictionary's headword: an Ionic or Attic spelling the dictionaries list otherwise
    // (ἀπέργνυμι for ἀπείργω), a form or a substantive for its word (εἴωθα, ναυτικόν), or a verb guessed from an
    // unusual form (ἐπεξᾴδω for ἐπεξῇσαν, of ἐπέξειμι).
    "εἴωθα": "ἔθω",
    "ἐγχειρίδιον": "ἐγχειρίδιος",
    "αὐθημερόν": "αὐθήμερος",
    "κατοράω": "καθοράω",
    "ἀντί-καθέζομαι": "ἀντικαθέζομαι",
    "προσσχάω": "προσέχω",
    "λάρνακας": "λάρναξ",
    "πλάγιον": "πλάγιος",
    "πλησίον": "πλησίος",
    "ἀπαχθέω": "ἀπεχθάνομαι",
    "ἄμεικτος": "ἄμικτος",
    "μεσόγεια": "μεσόγαιος",
    "παραβάζω": "παραβαίνω",
    "συμβάζω": "συμβαίνω",
    "ἐπεξᾴδω": "ἐπέξειμι",
    "ὑπαπᾴδω": "ὑπάπειμι",
    "συνεξᾴδω": "συνέξειμι",
    "ἀντεπαείδω": "ἀντεπέξειμι",
    "δηλοῦσθαι": "δηλόω",
    "χεῖρον": "χείρων",
    "ναυτικόν": "ναυτικός",
    "ὑπενδέω": "ὑπενδίδωμι",
    "προσάττω": "προσάγω",
    "προυσσω": "προέχω",
    "ἱππικόν": "ἱππικός",
    "περαιτέρω": "περαίτερος",
    "ὁστισοῦν": "ὅστις",
    "οἵασπηρ": "οἷος",
    "ὁσάσπηρ": "ὅσος",
    "ὑπερφανάω": "ὑπερφαίνω",
    "συνηθέω": "συνήθης",
    "ἀνανεόω": "ἀνανεόομαι",
    "ἀνέζομαι": "ἀνίημι",
    "ἀναγάζω": "ἀνάγω",
    "καταβάω": "καταβαίνω",
    "περιειστήκω": "περιίστημι",
    "κασσόδε": "ὅδε",
    "ἐξεκβάω": "ἐκβαίνω",
    "εἰσσέω": "εἰμί",
    "συγγενειάω": "συγγένεια",
    "συνεπιθέω": "συνεπιτίθημι",
    "τοσῶνδός": "τοσόσδε",
    "τοσάσδε": "τοσόσδε",
    "διαγνέω": "διαγιγνώσκω",
    "συλλογόω": "σύλλογος",
    "ἀπεοικότως": "ἀπέοικα",
    "προιόω": "πρόειμι",
    "διαπεπολεμανθάνω": "διαπολεμέω",
    "κακοπαθία": "κακοπάθεια",
    "διαδιαιτάω": "διαιτάω",
    "ἀφρίστημι": "ἀφίστημι",
    "ὑπεισχάω": "ὑπισχνέομαι",
  },
  NO_ENTRY: {
    "ἀντικαθέζομαι": "ἀντικαθεζόμενοι, “encamped against each other”: a compound neither dictionary lists",
    "προσπεριαγγέλλω": "προσπεριήγγειλαν, “sent round orders as well”: a compound neither dictionary lists",
  },
  MISSING: {},
  EXTRA: {},
  SECTION_NUMBERS: {},
  // Where the English's section marks stand a clause or a sentence off.
  ENGLISH_SPLITS: {
    "Thuc. 3.59.4": "And at the same time we adjure", "Thuc. 3.98.2": "A great many were overtaken",
    "Thuc. 4.126.5": "Thus the present enemy", "Thuc. 5.65.5": "He accordingly stayed",
    "Thuc. 6.40.1": "even now, if it is not a case", "Thuc. 7.31.1": "Demosthenes, whom we left",
    "Thuc. 7.57.11": "These all lived on the Hellenic side", "Thuc. 8.23.4": "Informed of this by the Eresians",
  },
  ENGLISH_JOINS: {},
  SKIPPED: {},
};
