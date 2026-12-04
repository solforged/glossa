// Where the Perseus text or GLAUx's annotation of it needs repair. Every entry is keyed by citation ("P. 2.82") and
// the build throws on one it does not use, and on a token with no lemma or tag that is not listed here.
import type { AgdtWord } from "../../../../packs/grc/build/agdt";

/**
 * Slips in Perseus's Greek, by line: [as Perseus has it, as printed]. Where Perseus sets off supplied letters or a
 * sling inside a word with a space (<add>μέ</add> γας), the word is joined as GLAUx joins it; a final sigma inside the
 * joined word becomes σ.
 */
export const TEXT_FIXES: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  "O. 2.76": [["μέ γας", "μέγας"]],
  "P. 2.16": [["ἐφίλασ᾽", "ἐφίλασʼ"]], // a koronis for the elision mark
  "N. 3.32": [["type=\"unspecified\" ", ""]], // an attribute of the markup, left in the text
  "N. 9.18": [["ἐς λὸν", "ἐσλὸν"]],
  "I. 3.9": [["διδύμωνἀέθλων", "διδύμων ἀέθλων"]], // the sling opens the word, so its space stays
  "I. 6.56": [["ἀν αγήσασθʼ", "ἀναγήσασθʼ"]],
};

/** Printed words that GLAUx spells otherwise, by "citation word": GLAUx's form, whose token annotates the word. */
export const VARIANTS: Readonly<Record<string, string>> = {
  "P. 2.16 ἐφίλασʼ": "ἐφίλησ’", // GLAUx writes the Attic η
  "P. 2.82 ἀγὰν": "ἄταν", // Heyne's conjecture; Sandys prints the manuscripts' ἀγάν (TAG_PATCHES)
};

/** A repair to one token: the fields it replaces. */
export interface Patch {
  lemma?: string;
  postag?: string;
}

/**
 * Tokens GLAUx leaves untagged or tags wrongly, by "citation printed-word": one patch per token of the printed word
 * (null: the token is fine). A tag is nine positions (packs/grc/build/agdt.ts). GLAUx's annotation is automatic and is
 * not reviewed word by word here: these are the words whose lemma no dictionary knows, where the lemma was a guess
 * from the form and the part of speech was wrong too. The LSJ's citation of the line settles most of them.
 */
export const TAG_PATCHES: Readonly<Record<string, readonly (Patch | null)[]>> = {
  // Doric ταύταν, τοιαύταν, given lemmas of their own (ταῦτος, ταιαυτός)
  ...Object.fromEntries(["O. 3.34", "O. 6.26", "O. 8.57", "O. 9.25", "P. 4.168", "N. 6.13", "N. 6.55", "N. 9.29", "N. 9.54"]
    .map((cite) => [`${cite} ταύταν`, [{ lemma: "οὗτος", postag: "p-s---fa-" }]])),
  "P. 1.67 τοιαύταν": [{ lemma: "τοιοῦτος", postag: "p-s---fa-" }],
  "P. 3.24 τοιαύταν": [{ lemma: "τοιοῦτος", postag: "p-s---fa-" }],
  // A crasis of the article and αὐτός, whose second word GLAUx calls τωὐτός
  "O. 1.45 τωὔτʼ": [null, { lemma: "αὐτός", postag: "p-s---na-" }],
  "O. 13.38 τωὐτοῦ": [null, { lemma: "αὐτός", postag: "p-s---mg-" }],
  // ἐσλῶν, the Doric genitive plural of ἐσθλός, read as a verb (εἰσλάω)
  "O. 2.97 ἐσλῶν": [{ lemma: "ἐσθλός", postag: "a-p---mg-" }],
  "N. 8.22 ἐσλῶν": [{ lemma: "ἐσθλός", postag: "a-p---mg-" }],
  "N. 10.20 ἐσλῶν": [{ lemma: "ἐσθλός", postag: "a-p---ng-" }],
  "P. 1.52 ἔσανεν": [{ lemma: "σαίνω", postag: "v3saia---" }], // εἰσάνω
  "P. 2.82 ἀγὰν": [{ lemma: "ἄγαν", postag: "d--------" }], // annotated as GLAUx's ἄταν
  "P. 3.52 προσανέα": [{ lemma: "προσηνής", postag: "a-p---na-" }], // a verb προσανεάω
  "P. 4.62 ἄμφανεν": [{ lemma: "ἀναφαίνω", postag: "v3saia---" }], // ἀνέφανεν; ἀμφιάνω
  "P. 11.41 συνέθευ": [{ lemma: "συντίθημι", postag: "v2saim---" }], // συνέθου; συνέθω
  "I. 6.74 πίσω": [{ lemma: "πιπίσκω", postag: "v1sfia---" }], // a noun πίσον
  "O. 7.65 ἀντεῖναι": [{ lemma: "ἀνατείνω", postag: "v--ana---" }], // ἀνατεῖναι; ἄντειμι
  "O. 13.51 ἡρωΐαις": [{ lemma: "ἡρώιος", postag: "a-p---fd-" }], // a noun ἡρωΐα
  "O. 13.81 καρταίποδʼ": [{ lemma: "καρταίπους", postag: "n-s---ma-" }], // a plural καρταίποδα
  "N. 6.33 ἐπικώμια": [{ lemma: "ἐπικώμιος", postag: "a-p---na-" }], // a noun ἐπικώμιον
  "O. 3.13 γλαυκόχροα": [{ lemma: "γλαυκόχροος", postag: "a-s---ma-" }], // a noun γλαυκόχρως
  "O. 9.30 σκύταλον": [{ lemma: "σκύταλον", postag: "n-s---na-" }], // a masculine σκύταλος
  "P. 3.28 εὐθυτάτῳ": [{ lemma: "εὐθύς", postag: "a-s---mds" }], // a lemma εὐθύτατος
};

/**
 * Lemmas GLAUx gets wrong (a stray mark, an Ionic or Doric spelling, a verb made up from a Pindaric form), by GLAUx's
 * lemma: the lemma the dictionaries know. Applied to every token with that lemma.
 */
export const LEMMA_FIXES: Readonly<Record<string, string>> = {
  "σχέθω%": "σχέθω",
  "καλλιγύναιξ%": "καλλιγύναιξ",
  "̓ἐνψύω": "ἐντύνω", // ἔντυεν
  "τύνω": "ἐντύνω", // ἔντυʼ (O. 3.28)
  "μιμνῄσκω": "μιμνήσκω",
  "ἀποθνῄσκω": "ἀποθνήσκω",
  "ἀναναμιμνήσκω": "ἀναμιμνήσκω", // ἀμνάσει
  "ἐπίπτω": "πίτνω", // ἐπίτνει (O. 2.23)
  "φρίνω": "φρίσσω", // πεφρίκοντας
  "μεταλάζω": "μεταλλάω", // μετάλλασεν
  // Pindar's aorist and future of βαίνω in the sense "make to go" (ἄμβασε, προβάσει); the LSJ lists them so
  "ἀναβάζω": "ἀναβαίνω",
  "προβάζω": "προβαίνω",
  "μεταβάζω": "μεταβαίνω",
  "ἀποσκίμπτομαι": "ἀποσκίμπτω",
  "ἀποδρέπτομαι": "ἀποδρέπω",
  "ἐγκιρνάω": "ἐγκίρνημι",
  "κυλινδέομαι": "κυλίνδω", // κυλινδέσκοντο
  "παραγοράομαι": "παρηγορέω",
  "διασωπάω": "διασιωπάω",
  "ἐπηκοόω": "ἐπακούω", // ἐπακοοῖτε
  "ἀναρύω": "ἀναρρύω",
  "ἀριστέας": "ἀριστεύς",
  "αἱμακουρία": "αἱμακουρίαι",
  "ἁγησίχορος": "ἀγησίχορος",
  "ἑκατοντακάρανος": "ἑκατοντακάρηνος",
  "ὁμαγερής": "ὁμηγυρής",
  "ἐύδματος": "εὔδμητος",
  "ἐρίκλαγκτος": "ἐρικλάγκτης",
  "ἐνδομάχης": "ἐνδομάχας",
  "ἀπειρομάχης": "ἀπειρομάχας",
  "ἀρχεδίκης": "ἀρχεδίκας",
  "βιατης": "βιατάς",
  "ἔμπην": "ἔμπας", // ἔμπαν
  "ἔπιβδαν": "ἐπίβδα",
  "κρουνοί": "κρουνός",
  "βρότεος": "βρότειος",
  "παρθενήϊος": "παρθένειος",
  "δωδεκάδρομος": "δυωδεκάδρομος",
  "ηὔκομος": "εὔκομος", // ἠΰκομοι
  "γυιόδαμος": "γυίδαμος",
  "ἀγακτίμενος": "ἀγακτιμένη",
  "ἀργυρόπεζος": "ἀργυρόπεζα", // Aphrodite's epithet (P. 9.9): the dictionaries list the feminine
  "εὔζοια": "εὐζωΐα",
  "εὐρυβίη": "εὐρυβίας",
  "βαθυπέδιος": "βαθύπεδος",
  "βαθυμήτης": "βαθύμητα",
  "ὀρσοτριαίνης": "ὀρσοτρίαινα",
  "ἀργεννόεις": "ἀργινόεις", // ἀργεννόεντι (P. 4.8), which the LSJ cites there
};

/**
 * Lemmas that no dictionary here lists, with the reason; the build throws on any other, and on one that is listed.
 * Names are not listed: the dictionaries have few, and a name without an entry is only counted (lookup.ts).
 */
export const NO_ENTRY: Readonly<Record<string, string>> = {
  "δαιτικλυτός": "“famed for feasts” (O. 8.52), which the LSJ does not list",
  "ἀπείραντος": "“boundless” (P. 9.35), which the LSJ does not list",
};

/** True when the token has no usable lemma or part of speech. */
export const untagged = (token: AgdtWord): boolean => !token.lemma || token.postag[0] === "-" || token.postag[0] === "x";
