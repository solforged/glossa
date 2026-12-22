// Where the Perseus text of Strabo or GLAUx's annotation of it needs repair (corpora/grc/greek/prose.ts ProseAnnotation).
// Every entry is keyed by section ("Strab. 17.1.1") and the build throws on one it does not use. GLAUx's lemmas that no
// dictionary lists take the dictionaries' headword (LEMMA_FIXES), or are glossed here (NO_ENTRY).
import type { ProseAnnotation } from "../prose";

export const ANNOTATION: ProseAnnotation = {
  // Perseus prints a capital that opens a section as a rough breathing before the small letter (̔η for Ἡ), Meineke's
  // crux as an asterisk, which GLAUx's text has as a dagger, two words broken in two, and Ptolemy without his capital.
  TEXT_FIXES: {
    "Strab. 17.1.4": [["ἑκατέρωθεν *", "ἑκατέρωθεν †"], ["κειρία *", "κειρία †"]],
    "Strab. 17.1.7": [["̔η δʼ", "Ἡ δʼ"]],
    "Strab. 17.1.11": [["πτολεμαῖος γὰρ", "Πτολεμαῖος γὰρ"]],
    "Strab. 17.1.10": [["̔εξῆς", "Ἑξῆς"]],
    "Strab. 17.1.12": [["καὶ *", "καὶ †"]],
    "Strab. 17.1.19": [["τὰς ὁ δοὺς", "τὰς ὁδοὺς"]],
    "Strab. 17.1.23": [["̔υπὲρ", "Ὑπὲρ"]],
    "Strab. 17.1.28": [["τοῦ *", "τοῦ †"]],
    "Strab. 17.1.34": [["̔̀εν", "Ἓν"]],
    "Strab. 17.1.37": [["̔η δʼ", "Ἡ δʼ"]],
    "Strab. 17.1.40": [["̔εξῆς", "Ἑξῆς"]],
    "Strab. 17.1.42": [["αὐτὴν *", "αὐτὴν †"]],
    "Strab. 17.1.48": [["̔η δὲ", "Ἡ δὲ"], ["σημείων *", "σημείων †"]],
    "Strab. 17.1.51": [["γεννώσης, *", "γεννώσης, †"]],
  },
  VARIANTS: {},
  TAG_PATCHES: {
    "Strab. 17.1.19 ὁδοὺς": [{ lemma: "ὁδός", postag: "n-p---fa-" }], // GLAUx's text breaks it in two, as Perseus does
    "Strab. 17.1.23 νιτρίαι": [{ postag: "n-p---fn-" }], // δύο νιτρίαι, two soda pits
  },
  LEMMA_FIXES: {
    "Ἡρώ": "ἥρως",
    "ἐρατοσθένης": "Ἐρατοσθένης", "τρίγωνον": "τρίγωνος", "πλάγιον": "πλάγιος", "πρόναον": "πρόναος", "νιτρίαι": "νιτρία",
    "πλοίζομαι": "πλοΐζω", "ἰσοῧψυς": "ἰσοϋψής", "ὀξύρυγχος": "ὀξύρρυγχος", "διαχράω": "διαχράομαι",
    "κατοράω": "καθοράω", // κατιδεῖν
    "ερυωτής": "καρυωτός", // τοῦ καρυωτοῦ, the date palm
    "ζευκταίω": "ζεύγνυμι", // ἔζευκται
    "περισίζω": "Περσίζω", // περσισάντων, who took the Persians' side
    "κατιμιχῴσκομαι": "καταχώννυμι", // κατεχώσθη
  },
  NO_ENTRY: {
    "ἰδιόλογος": "idiologus, the Roman official in Egypt who claims for Caesar ownerless property and whatever falls to him",
    "ποικίλτρια": "embroideress; fem. of ποικιλτής",
    "καρυωτός": "nut-like: of the date palm whose fruit is the best date; as a noun, that palm or its date",
  },
  MISSING: {},
  EXTRA: {},
  SECTION_NUMBERS: {},
  ENGLISH_SPLITS: {},
  ENGLISH_JOINS: {},
  SKIPPED: {},
};
