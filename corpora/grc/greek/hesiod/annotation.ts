import type { GlauxWord } from "../../../../packs/grc/build/glaux";

type Repair = Partial<Pick<GlauxWord, "form" | "lemma" | "postag">>;

/** Differences from the printed edition, by TLG work, verse label and the treebank's spelling. */
export const TOKEN_FIXES: Readonly<Record<string, Repair>> = {
  "001:77 Μελπομέενη": { form: "Μελπομένη" },
  "001:375 Εὐρυβίν": { form: "Εὐρυβίη" },
  "001:887 τε": { form: "θεῶν", lemma: "θεός", postag: "n-p---mg-" },
  "001:887 ἰδυῖαν": { form: "εἰδυῖαν" },
  "001:902 Εὐνουμίην": { form: "Εὐνομίην" },
  "002:66 γυιοβόρους": { form: "γυιοκόρους" }, // Perseus's differing spelling; the lexica cite γυιοβόρος.
  "002:105 ἐξαλέασθαι": { postag: "v--anm---" }, // Middle infinitive of ἐξαλέομαι, not passive.
  "002:150 ὧν": { form: "τῶν", lemma: "ὁ", postag: "p-p---mg-" }, // Epic demonstrative, not relative.
  "002:570 περταμνέμεν": { form: "περιταμνέμεν" },
  "002:799 θυμβορεῖ": { form: "θυμοβορῆ" },
};

/** Lexicon headwords for nonstandard or mistyped treebank lemmas. */
export const LEMMA_FIXES: Readonly<Record<string, string>> = {
  "δῆνος": "δήνεα", // LSJ cites Theog. 236 under the plural.
  "πέραϝ": "πέραν", // Epic πέρην, Theog. 294.
  "σφίξ": "Σφίγξ", // Boeotian Φίξ, Theog. 326.
  "συμφράζω": "συμφράζομαι",
  "μεταλέγω": "μετεῖπον", // Epic μετέειπε, Theog. 643.
  "ἔκτοσθεν": "ἔκτοσθε",
  "ἀνεραίπομαι": "ἀνερείπομαι",
  "πρῳαρότης": "πρωτηρότης", // LSJ cites Op. 490 and gives the edition's spelling as a variant.
  "ἐξαλέω": "ἐξαλέομαι",
  "πλψιάς": "Πλειάδες", // LSJ cites Op. 383.
  "βρότεος": "βρότειος",
};

export const NO_ENTRY: Readonly<Record<string, string>> = {
  "περιοίχομαι": "Epic περοίχεται, ‘runs around’ (Theog. 733)",
  "ἀμφοράω": "‘look all around’, the participle ἀμφιιδών at Op. 701",
};
