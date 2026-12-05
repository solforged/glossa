// Where the Perseus text of Marcus Aurelius or GLAUx's annotation of it need repair (corpora/grc/greek/prose.ts
// ProseAnnotation). Every entry is keyed by section ("M. Ant. 4.3.1") and the build throws on one it does not use,
// and on a token with no lemma or tag that is not listed here.
import type { ProseAnnotation } from "../prose";
import { ENGLISH_SPLITS } from "./splits";

export const ANNOTATION: ProseAnnotation = {
  TEXT_FIXES: {
    "M. Ant. 1.16.3": [["συσταλῆναν", "συσταλῆναι"]],
    "M. Ant. 6.40.1": [["κατασκευάσοσα", "κατασκευάσασα"]],
    "M. Ant. 7.9.1": [["σύνὸεσις", "σύνδεσις"]],
    // Euripides' line ends at ἀνάγκη; Perseus breaks it inside the next word, τλῆναι.
    "M. Ant. 7.51.1": [["ἀνάγκη τ", "ἀνάγκη"], ["λῆναι καμάτοις", "τλῆναι καμάτοις"]],
    "M. Ant. 11.18.2": [["εἰ ὀ οὐκ", "εἰ δʼ οὐκ"]],
    "M. Ant. 12.17.1": [["ἔστω ιη′ εἰς", "ἔστω εἰς"]], // the number of Long's chapter 18, which Leopold deletes
  },
  VARIANTS: {
    "M. Ant. 1.16.3 συσταλῆναι": "συσταλῆναν",
    "M. Ant. 1.16.8 φελώνῃ": "τελώνῃ", // Leopold's cloak, GLAUx's toll collector (as Long translates)
    "M. Ant. 5.5.1 ἐμφιληδονοῦντι": "ἐμφιληδοῦντι",
    "M. Ant. 11.9.1 λειποτάκται": "λιποτάκται",
    // GLAUx's token takes the high stop before the word, and its lemma too (TAG_PATCHES).
    "M. Ant. 7.74.1 μὴ": "·μὴ",
    "M. Ant. 8.10.1 χρήσιμον": "·χρήσιμον",
    "M. Ant. 8.17.1 σοί": "·σοί",
  },
  TAG_PATCHES: {
    "M. Ant. 1.16.3 συσταλῆναι": [{ lemma: "συστέλλω", postag: "v--anp---" }],
    "M. Ant. 5.5.1 ἀπέρισσον": [{ lemma: "ἀπέρισσος", postag: "a-s---na-" }], // τὸ ἀπέρισσον, read as a verb
    "M. Ant. 10.10.1 ὑποχῇ": [{ lemma: "ὑποχή", postag: "n-s---fd-" }], // a net, read as a verb
    "M. Ant. 1.16.8 φελώνῃ": [{ lemma: "φελόνης", postag: "n-s---md-" }],
    "M. Ant. 7.74.1 μὴ": [{ lemma: "μή" }],
    "M. Ant. 8.10.1 χρήσιμον": [{ lemma: "χρήσιμος" }],
    "M. Ant. 8.17.1 σοί": [{ lemma: "σύ" }],
    "M. Ant. 6.15.1 παρέκαστον": [{ lemma: "ἕκαστος", postag: "d--------" }], // GLAUx's παρʼ ἕκαστον, one word
  },
  // GLAUx's lemmas that no dictionary knows: misread forms (παρῳχακίσκω for παροίχομαι), active forms of deponents,
  // and adverbs or particles the dictionaries give under another word.
  LEMMA_FIXES: {
    "αὔθαδες": "αὐθάδης",
    "γηράω": "γηράσκω",
    "διανοόω": "διανοέομαι",
    "διαπυίσχομαι": "διαπυΐσκομαι",
    "εἴωθα": "ἔθω",
    "εὐχαριεντίζω": "εὐχαριεντίζομαι",
    "καταφρυάσσομαι": "καταφρυάττομαι",
    "κατεπιδείκνυμι": "κατεπιδείκνυμαι",
    "κατοράω": "καθοράω",
    "κκεκαθείρω": "ἐκκαθαίρω",
    "μεμνέομαι": "μιμνῄσκω",
    "οἷον": "οἷος",
    "παντοίως": "παντοῖος",
    "παραφυλακτέω": "παραφυλάσσω",
    "παρειστήκω": "παρίστημι",
    "παρῳνχόνω": "παροίχομαι",
    "παρῳχ́οηκε": "παροίχομαι",
    "παρῳχακίσκω": "παροίχομαι",
    "ποτόν": "ποτός",
    "προσυφίστημι": "προσυφίσταμαι",
    "συγκαθείμαρται": "συγκαταμείρομαι",
    "συγκατατήκω": "συγκατατήκομαι",
    "συγχράω": "συγχράομαι",
    "συμπροσπίτνω": "συμπροσπίπτω",
    "συμφώνως": "σύμφωνος",
    "συνδύω": "συνδύομαι",
    "τεθνήγω": "θνῄσκω",
    "τοιγαροῦν": "τοιγάρ",
    "ἀνανίημι": "ἀνανεόομαι",
    "ἀντοργιάω": "ἀντοργίζομαι",
    "ἀπαναλάζω": "ἀπαναλίσκω",
    "ἀπαυδάζομαι": "ἀπαυδάω",
    "ἀφιέω": "ἀφίημι",
    "ἐνεχθέω": "φέρω",
    "ἐνυφίστημι": "ἐνυφίσταμαι",
    "ἐπιμέλω": "ἐπιμελητέος",
    "ὁπουδὴ": "ὅπου",
    "ὑπιδέω": "ὑφοράω",
    "ῥητορική": "ῥητορικός",
  },
  NO_ENTRY: {
    "ἀπαρενθύμητος": "not to be neglected, from παρενθυμέομαι",
    "εὐχαριεντίζομαι": "to jest gracefully, from χαριεντίζομαι",
    "θυμηδία": "delight, joy",
    "κατεντείνω": "to strain hard, from ἐντείνω",
    "οὐερνάκλος": "the Latin vernaculus, a home-bred slave, a buffoon",
    "προαποσβέννυμι": "to be quenched before, from ἀποσβέννυμι",
    "συγκαταμείρομαι": "to be allotted by fate together with, from μείρομαι",
    "συμμείρομαι": "to be fated together, from μείρομαι",
  },
  MISSING: {},
  EXTRA: {},
  SECTION_NUMBERS: {},
  ENGLISH_SPLITS,
  ENGLISH_JOINS: {
    "M. Ant. 12.18.1": "Leopold prints Long's chapter 18 as the end of 17, deleting its number",
  },
  SKIPPED: {},
};
