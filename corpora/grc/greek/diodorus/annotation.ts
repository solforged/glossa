// Where the Perseus text of Diodorus or GLAUx's annotation of it needs repair (corpora/grc/greek/prose.ts ProseAnnotation).
// Every entry is keyed by section ("Diod. 1.10.1") and the build throws on one it does not use. GLAUx's lemmas that no
// dictionary lists take the dictionaries' headword (LEMMA_FIXES), or are glossed here (NO_ENTRY).
import type { ProseAnnotation } from "../prose";

export const ANNOTATION: ProseAnnotation = {
  // Perseus keeps stray bars (|) from its digitization, a word broken at the end of a line, two words run together, and
  // a misprint.
  TEXT_FIXES: {
    "Diod. 1.26.8": [["ἀνῃρέ- θησαν", "ἀνῃρέθησαν"]],
    "Diod. 1.32.2": [["ἐκκλίνων|·", "ἐκκλίνων·"]],
    "Diod. 1.39.13": [["ὁρῶναὐτὸν", "ὁρῶν αὐτὸν"]],
    "Diod. 1.63.7": [["καὶ |τὸ", "καὶ τὸ"], ["ὥσπερ |ὑπὸ", "ὥσπερ ὑπὸ"]],
    "Diod. 1.63.8": [["ἁλῶν| καὶ", "ἁλῶν καὶ"]],
    "Diod. 1.74.7": [["σνντρέχοντες", "συντρέχοντες"]],
    "Diod. 1.91.6": [["τοῦ |σώματος", "τοῦ σώματος"]],
  },
  VARIANTS: {
    "Diod. 1.74.7 συντρέχοντες": "σνντρέχοντες", // Perseus's misprint
    "Diod. 1.98.7 μερίσαντες": "μερίσντες", // GLAUx's slip
  },
  TAG_PATCHES: {
    "Diod. 1.11.3 τούνεκά": [{ lemma: "τοὔνεκα" }], // not ἕνεκα
    "Diod. 1.19.2 κατενεχθέντος": [{ lemma: "καταφέρω" }],
    "Diod. 1.34.7 περσαῖαι": [{ lemma: "περσέα", postag: "n-p---fn-" }], // the persea tree
    "Diod. 1.74.7 συντρέχοντες": [{ lemma: "συντρέχω" }],
    "Diod. 1.84.1 ῥηθησόμενα": [{ lemma: "ἐρῶ" }], // future passive participle, to be said; not ῥέω
    "Diod. 1.98.7 μερίσαντες": [{ lemma: "μερίζω", postag: "v-papamn-" }],
    "Diod. 1.98.10 ῤηθέντα": [{ lemma: "ἐρῶ" }],
  },
  LEMMA_FIXES: {
    "βώλον": "βῶλος", "ἀνανεόω": "ἀνανεόομαι", "χαυλιόδων": "χαυλιόδους", "στύππινος": "στυππέϊνος", "ἱστορίη": "ἱστορία",
    "καθέπομαι": "καθέψω", // καθέψεσθαι, boil down; not καθέπομαι, follow
    "περίστυλον": "περίστυλος", "συστραεύω": "συστρατεύω", "διεκπίτνω": "διεκπίπτω", "μακαρίως": "μακάριος",
    "τοιγαροῦν": "τοιγάρ", "δάκετος": "δακετόν", "διαλάζω": "διαλλάσσω", "ἡμικύκλιον": "ἡμικύκλιος", "συμφώνως": "σύμφωνος",
  },
  NO_ENTRY: {
    "προαφανίζω": "destroy beforehand, efface first",
    "παστοφόρος": "pastophorus, one of the Egyptian priests who carried the shrines of the gods in procession",
    "ἐπιδελεάζω": "put bait on (a hook)",
  },
  MISSING: {},
  EXTRA: {},
  SECTION_NUMBERS: {},
  ENGLISH_SPLITS: {},
  ENGLISH_JOINS: {},
  SKIPPED: {},
};
