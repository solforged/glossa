// Repairs to lxx-morph's analyses, and the lemmas no dictionary lists (corpora/grc/greek-bible/septuagint/build.ts). The
// build stops if a repair goes unused.
import type { LxxWord } from "./lib/lxxmorph";

/** Analyses lxx-morph gets wrong, by "file chapter:verse surface" → the fields that replace its own. */
export const FIXES: Readonly<Record<string, Partial<Omit<LxxWord, "surface">>>> = {
  // The part of speech is given as the parsing again.
  "numbers 18:5 ἁγίων": { pos: "adjective" },
  "proverbs 33:9 ἀφρόνων": { pos: "adjective" },
  "job-lxx 36:12 ἀσεβεῖς": { pos: "adjective" },
  // ἄγε, “come!”, the imperative of ἄγω, tagged both adverb and verb.
  "2-kings 4:24 ἄγε": { lemma: "ἄγω", pos: "verb", parsing: "pres imperat act 2nd sg" },
  // The subjunctive of εἰμί, “if I be”, tagged as the interjection ὦ.
  "job-lxx 10:15 ὦ": { pos: "verb", parsing: "pres subj act 1st sg" },
  // The relative pronoun, lemmatized as the article or as the adverb οὗ, or tagged as the article.
  "1-esdras 5:45 οἵ": { lemma: "ὅς" },
  "daniel 12:11 οὗ": { lemma: "ὅς" },
  "2-maccabees 1:23 οἵ": { pos: "pronoun" },
  // ἐτάφη, “he was buried”, which lxx-morph has as πάρεξ (alignment.ts DIFFERENCES).
  "2-samuel 17:23 πάρεξ": { lemma: "θάπτω", pos: "verb", parsing: "aor ind pass 3rd sg" },
  "2-chronicles 36:8 πάρεξ": { lemma: "θάπτω", pos: "verb", parsing: "aor ind pass 3rd sg" },
};

/** Lemmas lxx-morph gives as two (one/other), or with the grave accent of the text → the lemma the reader shows. */
export const LEMMAS: Readonly<Record<string, string>> = {
  "ὀστοῦν/ὀστέον": "ὀστέον",
  "χάλκεος/χαλκοῦς": "χάλκεος",
  "ἀνάθημα/ἀνάθεμα": "ἀνάθημα",
  "χείμαρρος/χειμάρρους": "χείμαρρος",
  "γλωσσόκομον/γλωσσόκομος": "γλωσσόκομον",
  "Τωβιας/Τωβείας": "Τωβιας",
  "σοφίζω/σοφίζομαι": "σοφίζω",
  "γηράσκω/γηράω": "γηράσκω",
  // The indefinite pronoun; τίς is the interrogative.
  "τὶς": "τις",
  // The adverbs “round about”, datives written without the iota.
  "κύκλω": "κύκλῳ",
  "περικύκλω": "περικύκλῳ",
  // The Koine’s γηράω, which the dictionaries give under γηράσκω, as lxx-morph names it elsewhere.
  "γηράω": "γηράσκω",
  // Lemmas written wrong: a compound with its parts' accents and breathings, a Latin o, or a form of the verb.
  "ἀπoργίζω": "ἀποργίζω",
  "πρόἀναμέλπω": "προαναμέλπω",
  "ἀνάὀμβρέω": "ἀνομβρέω",
  "ὑπέρδυναμόω": "ὑπερδυναμόω",
  "ὑπέρἄγω": "ὑπεράγω",
  "ἐνεὐφραίνω": "ἐνευφραίνω",
  "ἀμφιἔννυμι": "ἀμφιέννυμι",
  "σύνζώννυμι": "συζώννυμι",
  "ἀπόπιάζω": "ἀποπιάζω",
  "συνεπίσταμη": "συνεπίσταμαι",
  "ἐπίσταμη": "ἐπίσταμαι",
  "μεταθέσεϊ": "μετάθεσις",
  "ἐπέβαλεν": "ἐπιβάλλω",
  "παραμυθούμενος": "παραμυθέομαι",
  "προσδοκᾶν": "προσδοκάω",
  "προνοοῦμαι": "προνοέω",
  "ἐπάξω": "ἐπάγω",
  // A wrong accent; ἠνομήσαμεν without its α; the interjection with a second paroxytone.
  "κατάσκοπεύω": "κατασκοπεύω",
  "νομέω": "ἀνομέω",
  "οἴμμος": "οἴμμοι",
};

/** A word of `file` at `ref` with its analysis repaired; `used` collects the repairs used. */
export function fixWord(file: string, ref: string, word: LxxWord, used?: Set<string>): LxxWord {
  const key = `${file} ${ref} ${word.surface}`;
  const fix = FIXES[key];
  if (fix) used?.add(key);
  const fixed = fix ? { ...word, ...fix } : word;
  if (Object.hasOwn(LEMMAS, fixed.lemma)) used?.add(fixed.lemma);
  return { ...fixed, lemma: LEMMAS[fixed.lemma] ?? fixed.lemma };
}

/**
 * Lemmas that neither the Middle Liddell nor the LSJ lists as a headword. Names need none, nor do the Hebrew words the
 * Septuagint transliterates (build.ts). These are words of the Septuagint and its age that the dictionaries lack, and
 * forms they give under another word: comparatives and superlatives, adverbs, compounds.
 */
const UNLISTED = `
  ἀγχιστευτής ἀδελφιδός ἀκιδωτός ἀκρόδρυον ἁλληλουϊά ἀμφίταπος ἀναλημπτέος ἀνάπειρος ἀναπηδύω ἀνατλάω ἀνδρογύναιος
  ἀνεμοφθορία ἀνεμόφθορος ἀντερέω ἀνωτέρω ἀποπαρθενόω ἀποπιάζω ἀποσκαρίζω ἀποστρεβλόω ἀποχύννω ἀρτάβα ἀρχιδεσμώτης
  ἀρχιοινοχοΐα ἀσιτί ἀττέλεβος αὐθωρί αὐλαρχία ἀφιστάω βαθύχειλος βαρυτέρως βροῦχος γαζαρηνός γασβαρηνός γαυριόω
  γλωσσοχαριτόω γνοφερός δανιστής δεκαέξ διαμαχίζομαι διατόνιον διαφαύω δισμύριος δοξικός δοξολογέω δύνω ἔγγιστα
  ἐγγύτατος ἐγκαίνωσις ἐγρήγορος ἐθνοπάτωρ ἐθνοπλήθης ἐκδεκτέος ἐκδικάω ἐκκεντάω ἐκκόλαμμα ἐκπιεζέω ἐκτίλω ἐλασσονόω
  ἔλαττον ἐνατενίζω ἔνιος ἐξοπλησία ἐξουδένημα ἐξώτατος ἐπαινεστός ἐπαίτησις ἐπακρόασις ἐπανίσταμαι ἐπήλυτος ἐπικυλίω
  ἐποζέω ἐπώπιον εὐιλατεύω ἐφέτιος ἔφισος ἧττον θιμωνία θιμωνιά θυίσκα ἰδία ἱκετηρία ἱλαρύνω ἰσοπολῖτις καθημερινός
  καρυωτός κατακυλίω καταμερισμός κατανίστημι καταπρίζω καταρρομβεύω καταχαλάω κατωτάτω κολοβόρρις κοσμοφορέω κροσσός
  λάφυρον λειποτακτέω λυτρών μακροημερεύω μαρσίππιον μεγαλορημονέω μεγαλοσύνη μέντοιγε μεσόγειος μεταγενέστερος
  μεταμελέομαι μήνισις μηρίον μιαροφαγία μίσγω μυξωτήρ ναζιραῖος ναθιναῖος οἰκτίρημα οἴμμοι ὀλίσθρημα
  ὁλορριζεί ὀπήτιον ὁστισοῦν ὀφιομάχης παράπλους πάρινος πάριος πέλειος πεντεκαιεικοσαετής περικύκλῳ περινίπτω
  περιπλήσσω πίννινος ποσαπλῶς πρεσβύτατος προαναμέλπω προμαχών προσεμπίμπρημι προσερυθριάω προσοίγω προσυψόω
  προϋφίστημι πτύελος πυκνότερον πυρόπνους ῥάγμα ῥάδαμνος ῥόαξ ῥοποπώλης σατανᾶς σειρήνιος σίελος σικυήρατον σιρών
  σκιάδιον στηθοδεσμίς στραγγαλώδης στρέβλα συνανάμειξις συνεπισκέπτομαι συνεταιρίς τάχιον τάχιστα τετρακισμύριος
  τετραπλῶς τοιγαροῦν τοπάζιον τοὐναντίον τυμπανίστρια ὑπερασπίστρια ὑπερδυναμόω ὑπέρθυρον ὑπερκεράννυμι ὑποκαλύπτω
  ὑπομαστίδιος φρουρόω φυγάδιον χρεοκοπέω χυτρόκαυλος ψευδοθύριον
`.trim().split(/\s+/u);

/** Lemmas that neither dictionary lists, with the reason (lookup.ts). */
export const NO_ENTRY: Readonly<Record<string, string>> = Object.fromEntries(
  UNLISTED.map((lemma) => [lemma, "not a headword of the Middle Liddell or the LSJ"]),
);
