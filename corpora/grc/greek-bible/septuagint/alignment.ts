// How the Septuagint's three sources meet (corpora/grc/greek-bible/septuagint/build.ts): lxx-morph's verses and analysed
// words, the words Wikisource prints (lib/align.ts) and Brenton's verses (lib/brenton.ts). The build stops if a verse is
// out of place, if the page and lxx-morph differ where no entry below lists it, or if an entry goes unused.
import type { Difference } from "./lib/align";

/** Verses lxx-morph numbers in order that Rahlfs prints elsewhere, by file: [moved, printed after]. */
export const MOVES: Readonly<Record<string, readonly (readonly [readonly string[], string])[]>> = {
  // Rahlfs prints Jeremiah 10:5 after 10:9, and 23:7–8 at the end of the chapter, as the Greek orders them.
  "jeremiah-lxx": [[["10:5"], "10:9"], [["23:7", "23:8"], "23:40"]],
  daniel: [[["4:11"], "4:12"]],
  "daniel-theodotion": [[["3:54"], "3:55"], [["3:58"], "3:59"], [["3:69", "3:70"], "3:72"], [["3:77"], "3:78"]],
  odes: [[["9:68"], "9:68t"]],
  // The Greek orders the sayings of Agur and the poem of the capable wife otherwise than the Hebrew, whose numbers
  // Rahlfs keeps: 30:1–14 after 24:22e, 31:10–31 at the end (his 29:27, lxx-morph's 36:27).
  proverbs: [
    [Array.from({ length: 14 }, (_, i) => `30:${i + 1}`), "24:22e"],
    [Array.from({ length: 22 }, (_, i) => `31:${i + 10}`), "36:27"],
  ],
};

/**
 * lxx-morph numbers Proverbs 25–29 as 32–36, after the chapters Rahlfs prints before them (24, 30, 31 in parts): its
 * chapter → Rahlfs's.
 */
export const CHAPTERS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  proverbs: { 32: "25", 33: "26", 34: "27", 35: "28", 36: "29" },
};

/**
 * The Odes as Wikisource orders its chapters, in Rahlfs's order: its chapters 12 and 13 are the two halves of Rahlfs's
 * ninth ode, the Magnificat and the Benedictus.
 */
export const ODES_ORDER: readonly string[] = ["1", "2", "3", "9", "6", "4", "10", "11", "12", "13", "5", "7", "8", "14", "15"];

/**
 * Words lxx-morph gives that the text does not, by "file chapter:verse" → the word: the numbers of the stanzas of
 * Psalm 118, which stand beside the names of the Hebrew letters (αλφ, βηθ) that Rahlfs prints.
 */
export const UNPRINTED: Readonly<Record<string, string>> = {
  "psalms-lxx 118:1": "α᾿", "psalms-lxx 118:9": "β᾿", "psalms-lxx 118:17": "γ᾿", "psalms-lxx 118:25": "δ᾿",
  "psalms-lxx 118:33": "ε᾿", "psalms-lxx 118:41": "ϛ᾿", "psalms-lxx 118:49": "ζ᾿", "psalms-lxx 118:57": "η᾿",
  "psalms-lxx 118:65": "θ᾿", "psalms-lxx 118:73": "ι᾿", "psalms-lxx 118:81": "ια᾿", "psalms-lxx 118:89": "ιβ᾿",
  "psalms-lxx 118:97": "ιγ᾿", "psalms-lxx 118:105": "ιδ᾿", "psalms-lxx 118:113": "ιε᾿", "psalms-lxx 118:121": "ιϛ᾿",
  "psalms-lxx 118:129": "ιζ᾿", "psalms-lxx 118:137": "ιη᾿", "psalms-lxx 118:145": "ιθ᾿", "psalms-lxx 118:153": "κ᾿",
  "psalms-lxx 118:161": "κα᾿", "psalms-lxx 118:169": "κβ᾿",
};

/**
 * Misprints of Wikisource's transcription, by file: [as the page has it, as Rahlfs prints it]. Each must stand on the
 * page exactly once. lxx-morph has Rahlfs's word in each, and the reader prints it.
 */
export const REPAIRS: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  judges: [["κτήνην", "κτήνη"], ["τατρὸς", "πατρὸς"]],
  "1-kings": [["τῷ δούλῃ", "τῇ δούλῃ"]],
  "1-esdras": [["φυλύσσοντες", "φυλάσσοντες"]],
  "2-esdras": [["θυγετέρας", "θυγατέρας"]],
  tobit: [["πανεῦμα", "πνεῦμα"]],
  // The watchword “God’s victory”, between two sampis.
  "2-maccabees": [["ϡθεοῦ νίκηνϡ", "θεοῦ νίκην"]],
  "job-lxx": [["τῶν πρεσβυτέρῳ", "τῷ πρεσβυτέρῳ"]],
  isaiah: [["κηλθήσῃ", "κληθήσῃ"]],
  // Words broken across a line of the printed page.
  "letter-of-jeremiah": [["βασι λέως", "βασιλέως"]],
  daniel: [["μεγι στάνων", "μεγιστάνων"], ["καυ χώμενος", "καυχώμενος"]],
};

const titles = (list: Readonly<Record<string, string>>): Record<string, Difference[]> =>
  Object.fromEntries(Object.entries(list).map(([ref, printed]) => [ref, [{ printed, analysed: "", title: true }]]));

/**
 * Where the page and lxx-morph still differ, by file and the verse of the difference (lib/align.ts): words that
 * lxx-morph spells otherwise or leaves out.
 */
export const DIFFERENCES: Readonly<Record<string, Readonly<Record<string, readonly Difference[]>>>> = {
  // lxx-morph writes the uncontracted ὁρᾶς; Rahlfs prints ὁρᾷς.
  judges: { "9:36": [{ printed: "ὁρᾷς", analysed: "ὁρᾶς" }] },
  // lxx-morph has πάρεξ for ἐτάφη, “he was buried” (annotation.ts FIXES gives the analysis).
  "2-samuel": { "17:23": [{ printed: "ἐτάφη", analysed: "πάρεξ" }] },
  "2-chronicles": {
    "20:4": [{ printed: "Ιουδας", analysed: "Ιουδα" }],
    "36:8": [{ printed: "ἐτάφη", analysed: "πάρεξ" }],
  },
  // The titles of the Odes and of the Psalms of Solomon, which lxx-morph leaves out.
  odes: titles({
    "1:1": "Ὠιδὴ Μωυσέως ἐν τῇ Ἐξόδῳ.", "2:1": "Ὠιδὴ Μωυσέως ἐν τῷ Δευτερονομίῳ.", "3:1": "Προσευχὴ Αννας μητρὸς Σαμουηλ.",
    "5:9": "Προσευχὴ Ησαιου.", "6:3": "Προσευχὴ Ιωνα.", "7:26": "Προσευχὴ Αζαριου.", "8:52": "Ὕμνος τῶν τριῶν παίδων.",
    "9:46": "Προσευχὴ Μαριας τῆς θεοτόκου.", "10:1": "Ὠιδὴ Ησαιου.", "11:10": "Προσευχὴ Εζεκιου.",
    "12:1": "Προσευχὴ Μανασση.", "13:29": "Προσευχὴ Συμεων.", "14:1": "Ὕμνος ἑωθινός.",
  }),
  "psalms-of-solomon": titles({
    "2:1": "Ψαλμὸς τῷ Σαλωμων• περὶ Ιερουσαλημ.", "3:1": "Ψαλμὸς τῷ Σαλωμων• περὶ δικαίων.",
    "4:1": "Διαλογὴ τοῦ Σαλωμων• τοῖς ἀνθρωπαρέσκοις.", "5:1": "Ψαλμὸς τῷ Σαλωμων.", "6:1": "Ἐν ἐλπίδι• τῷ Σαλωμων.",
    "7:1": "Τῷ Σαλωμων• ἐπιστροφῆς.", "8:1": "Τῷ Σαλωμων• εἰς νεῖκος.", "9:1": "Τῷ Σαλωμων• εἰς ἔλεγχον.",
    "10:1": "Ἐν ὕμνοις• τῷ Σαλωμων.", "11:1": "Τῷ Σαλωμων• εἰς προσδοκίαν.", "12:1": "Τῷ Σαλωμων• ἐν γλώσσῃ παρανόμων.",
    "13:1": "Τῷ Σαλωμων ψαλμός• παράκλησις τῶν δικαίων.", "14:1": "Ὕμνος τῷ Σαλωμων.",
    "15:1": "Ψαλμὸς τῷ Σαλωμων μετὰ ᾠδῆς.", "16:1": "Ὕμνος τῷ Σαλωμων• εἰς ἀντίληψιν ὁσίοις.",
    "17:1": "Ψαλμὸς τῷ Σαλωμων μετὰ ᾠδῆς• τῷ βασιλεῖ.", "18:1": "Ψαλμὸς τῷ Σαλωμων• ἔτι τοῦ χριστοῦ κυρίου.",
  }),
  // The title of Psalm 31, which the page leaves out.
  "psalms-lxx": { "31:1": [{ printed: "", analysed: "τῷ Δαυιδ συνέσεως" }] },
  // The names of Hosea's children, Οὐκ-ἠλεημένη and Οὐ-λαός-μου, of which lxx-morph has the negative alone.
  hosea: {
    "1:6": [{ printed: "ἠλεημένη,", analysed: "" }],
    "1:8": [{ printed: "ἠλεημένην", analysed: "" }],
    "1:9": [{ printed: "λαός – μου,", analysed: "" }],
    "2:3": [{ printed: "μου", analysed: "" }],
    "2:25": [{ printed: "ἠλεημένην", analysed: "" }, { printed: "λαῷ – μου", analysed: "" }],
  },
  // The Greek's preface to Lamentations, the titles of the Letter of Jeremiah and of the Old Greek's Bel and the
  // Dragon, and the Old Greek's summary of Daniel 5 before it, which lxx-morph leaves out.
  lamentations: { "1:1": [{ printed: "Καὶ ἐγένετο μετὰ τὸ αἰχμαλωτισθῆναι τὸν Ισραηλ …", analysed: "" }] },
  "letter-of-jeremiah": { "1:1": [{ printed: "Ἀντίγραφον ἐπιστολῆς, ἧς ἀπέστειλεν Ιερεμιας …", analysed: "", title: true }] },
  "bel-and-the-dragon": { "1:2": [{ printed: "Ἐκ προφητείας Αμβακουμ υἱοῦ Ἰησοῦ ἐκ τῆς φυλῆς Λευι.", analysed: "", title: true }] },
  daniel: { "5:1": [{ printed: "ἐποίησε δοχὴν μεγάλην ἐν ἡμέρᾳ …", analysed: "" }] },
};

/**
 * Verses of Brenton that joining by words leaves standing alone, by file: his verse → the verse of Rahlfs it
 * translates.
 */
export const PLACED: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "1-esdras": { "8:93": "8.90" },
};

/**
 * The chapters where Brenton's verses are not numbered as Rahlfs's, by file, joined by their words (lib/brenton.ts);
 * elsewhere a verse of Brenton goes with the verse of Rahlfs of its number, and the build stops on one that has none.
 * Brenton follows the Sixtine edition, which orders and divides these passages otherwise, or numbers them after the
 * Hebrew: Proverbs, Sirach and 1 Esdras throughout.
 */
export const ENGLISH_ZONES: Readonly<Record<string, readonly number[] | "whole">> = {
  genesis: [31],
  exodus: [25, 39],
  numbers: [6, 7],
  deuteronomy: [14, 28, 29],
  "judges-vaticanus-b": [11],
  "1-samuel": [17, 18],
  "2-samuel": [23],
  "1-kings": [6],
  "1-chronicles": [16],
  "2-chronicles": [3],
  "1-esdras": "whole",
  "2-esdras": [13, 17, 22],
  "esther-greek": [1],
  judith: [15, 16],
  tobit: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
  "4-maccabees": [7, 8, 9, 10, 11, 12],
  "psalms-lxx": [115],
  proverbs: "whole",
  "job-lxx": [35],
  wisdom: [17],
  sirach: "whole",
  "jeremiah-lxx": [7, 10, 23, 31, 32],
  baruch: [3],
  lamentations: [3],
  "letter-of-jeremiah": [1],
  ezekiel: [11],
  "daniel-theodotion": [3],
  "bel-and-the-dragon-theodotion": [1],
};

/**
 * Brenton's Sirach numbers chapters 30–36 as the Latin orders them; Rahlfs prints them in the order of the Greek
 * manuscripts. Its verses, read in these blocks, follow Rahlfs's order (the last block runs to the end).
 */
export const ENGLISH_ORDER: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  sirach: [["1:1", "30:24"], ["33:12", "36:16"], ["30:25", "30:40"], ["31:1", "33:11"], ["36:17", ""]],
};
