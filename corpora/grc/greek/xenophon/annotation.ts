// Where the Perseus texts of the Hellenica and the Anabasis or GLAUx's annotation of them need repair
// (corpora/grc/greek/prose.ts ProseAnnotation). Every entry is keyed by section ("Xen. Hell. 1.1.1", "Xen. Anab. 1.1.1")
// and the build throws on one it does not use, and on a token with no lemma or tag that is not listed here.
import type { ProseAnnotation } from "../prose";

export const ANNOTATION: ProseAnnotation = {
  TEXT_FIXES: {
    "Xen. Hell. 1.1.23": [["\"ἔρρει", "“ἔρρει"], ["δρᾶν.\"", "δρᾶν.”"]], // the only straight quotation marks
    "Xen. Hell. 1.4.4": [["Ἀθημαίων", "Ἀθηναίων"]],
    "Xen. Hell. 3.1.7": [["ἐκθένοντες", "ἐκθέοντες"]], // “they made frequent sallies”; GLAUx has the slip too
  },
  VARIANTS: {
    "Xen. Hell. 3.1.7 ἐκθέοντες": "ἐκθένοντες",
    "Xen. Hell. 6.4.37 λαβεῖν": "ἀναλαβεῖν", // Marchant deletes the prefix of the manuscripts' word
  },
  TAG_PATCHES: {
    "Xen. Hell. 4.1.4 Εἰπέ": [{ lemma: "λέγω", postag: "v2sama---" }], // read as a pronoun, lemma Ἐπές
    "Xen. Hell. 5.4.8 ἀνάκειον": [{ lemma: "ἀνάκειον", postag: "n-s---na-" }], // the prison, read as a verb
    "Xen. Hell. 5.4.14 ἀνακείου": [{ lemma: "ἀνάκειον", postag: "n-s---ng-" }],
    "Xen. Hell. 5.4.21 Θριᾶσι": [{ lemma: "Θρῖα", postag: "d--------" }], // “at Thria”, read as a verb
    "Xen. Hell. 6.4.37 λαβεῖν": [{ lemma: "λαμβάνω" }],
  },
  // GLAUx's lemmas that are not a dictionary's headword: a form or a substantive for its word (εἴωθα, πλησίον), a
  // spelling the dictionaries list otherwise (δεκαπέντε, listed as πεντεκαίδεκα), or a verb guessed from an unusual
  // form (εἰσαείδω for εἰσῇσαν, of εἴσειμι).
  LEMMA_FIXES: {
    // the Hellenica
    "συμφράζω": "συμφράσσω", // συμφράξαντες (1.1.7)
    "προσδέομαι": "προσδέω",
    "ἀντεμπίμπλημι": "ἀντεμπίπλημι", // ἀντενέπλησαν (2.4.12)
    "ἐκθένω": "ἐκθέω", // ἐκθένοντες, a slip for ἐκθέοντες (3.1.7)
    "ἐπιθαλαττίδιος": "ἐπιθαλασσίδιος",
    "προσακέω": "προσακούω", // προσακούσας (3.4.1)
    "ἐξενόω": "ξενόω", // ἐξενωμένοις (4.1.34)
    "οἵασπερ": "οἷος",
    "σύν-λέγω": "συλλέγω",
    "ἐπιμέλω": "ἐπιμελητέος", // ἐπιμελητέον
    "ἀφρόνως": "ἄφρων",
    "μηδένης": "μηδείς",
    "ἐκστρατευτέος": "ἐκστρατεύω",
    "διαπορρήγνυμι": "διαπράσσω", // διαπράξαιτο (7.3.5)
    "ἐλλιπάω": "ἐλλείπω", // ἐλλιπεῖν (7.5.8)
    // the Anabasis
    "οἵᾳπερ": "οἷος",
    "ὁσάσπηρ": "ὅσος",
    "ὁσόυσπηρ": "ὅσος",
    "παλτόν": "παλτός",
    "πλησίον": "πλησίος",
    "ἱππικόν": "ἱππικός",
    "ποτόν": "ποτός",
    "ἐγχειρίδιον": "ἐγχειρίδιος",
    "αὐθημερόν": "αὐθήμερος",
    "μεσόγεια": "μεσόγαιος",
    "εὐτάκτως": "εὔτακτος",
    "τοιγαροῦν": "τοιγάρ",
    "γήλοφον": "γήλοφος",
    "σκύταλος": "σκύταλον",
    "κυζικηνός": "Κυζικηνός",
    "ἕκπηχυς": "ἑξάπηχυς", // ἕξπηχυ (5.4.12)
    "εἴωθα": "ἔθω",
    "δεκαπέντε": "πεντεκαίδεκα",
    "εἰσαείδω": "εἴσειμι", // εἰσῇσαν (1.7.8, 7.3.33)
    "ἐπιπαραείδω": "ἐπιπάρειμι", // ἐπιπαρῇσαν (3.4.23)
    "ἀντιπαραείδω": "ἀντιπάρειμι", // ἀντιπαρῇσαν (4.3.17)
    "διαβάω": "διαβαίνω", // διαβαῖεν
    "ἐνθυμόω": "ἐνθυμέομαι", // ἐνθυμοῦνται (3.1.24)
    "ἐνεσθίω": "ἐμφαγεῖν", // ἐμφαγόντας, ἐμφάγοιεν
    "διαγκυλόω": "διαγκυλόομαι", // διηγκυλωμένους
    "ἀντεμπλέω": "ἀντεμπίπλημι", // ἀντεμπλήσαντες (4.5.28)
    "περισίζω": "περσίζω", // περσίζοντος, “speaking Persian” (4.5.34)
    "μαχέομαι": "μάχομαι", // μαχοῦνται
    "προίδημαι": "προοράω", // προΐδηται (6.1.8)
    "ὀρχέω": "ὀρχέομαι", // ὠρχεῖτο
    "ἐπιλίπτομαι": "ἐπιλείπω", // ἐπέλιπεν (6.4.16)
    "κατοράω": "καθοράω",
    "ἐξενίζω": "ξενίζω", // ἐξένιζε (7.6.3)
    "ἀπαχθέω": "ἀπεχθάνομαι", // ἀπηχθημένος, ἀπήχθημαι
    "προνοόω": "προνοέω", // προυνοούμην (7.7.37)
  },
  NO_ENTRY: {},
  MISSING: {},
  EXTRA: {},
  SECTION_NUMBERS: {},
  // Where the English's section marks stand a clause or a sentence off.
  ENGLISH_SPLITS: {
    "Xen. Anab. 1.2.11": "Thence he marched two stages, twelve parasangs, to the inhabited city of Ceramon",
    "Xen. Anab. 7.7.21": "that you were wrong in getting angry",
    "Xen. Hell. 1.7.2": "As for those generals who had taken part", "Xen. Hell. 1.7.7": "and many of the citizens rose",
    "Xen. Hell. 2.3.41": "I objected, also, when they said", "Xen. Hell. 7.1.29": "But when, as he was",
  },
  ENGLISH_JOINS: {},
  SKIPPED: {},
};
