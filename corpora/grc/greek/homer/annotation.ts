// Where GLAUx's annotation of Homer is incomplete or wrong, or its text differs from the printed edition. The build
// throws on a token with no lemma or tag that is not listed here, and on an entry that is never used. The tag repairs
// come from tools/review.ts: each word where GLAUx and AGDT disagree was read in its line, and GLAUx's analysis kept
// unless it is wrong. Its conventions are kept: Homer's ὁ is an article, πατρίς in πατρίδα γαῖαν a noun, a nominative
// that addresses (Ἠέλιος) a vocative, an ethnic (Ἀχαιοί, Θρῇκες) or an epithet an adjective, and a Homeric form of a
// word stands under the common one (ἄχνυμαι under ἀχεύω, γλυκερός under γλυκύς, οἰνοχοέω under οἰνοχοεύω).
import type { GlauxWord } from "../../../../packs/grc/build/glaux";

/** A repair to one token: the fields it replaces. */
export interface Patch {
  lemma?: string;
  postag?: string;
}

/**
 * Tokens GLAUx tags wrongly, by "poem book.line printed-word": one patch per token of the printed word (null: the
 * token is fine). A tag is nine positions (packs/grc/build/agdt.ts).
 */
export const TAG_PATCHES: Readonly<Record<string, readonly (Patch | null)[]>> = {
  // Iliad 1
  "Il. 1.8 σφωε": [{ postag: "p3d---ca-" }], // dual: the two, Agamemnon and Achilles
  "Il. 1.114 χερείων": [{ postag: "a-s---fnc" }], // comparative: Chryseis is not inferior to her
  "Il. 1.418 αἴσῃ": [{ lemma: "αἶσα" }], // κακῇ αἴσῃ, an evil lot, not the goddess Αἶσα
  "Il. 1.576 χερείονα": [{ postag: "a-p---nnc" }], // τὰ χερείονα νικᾷ
  // Iliad 2
  "Il. 2.8 βάσκʼ": [{ lemma: "βάσκω" }], // βάσκʼ ἴθι
  "Il. 2.143 πᾶσι": [{ postag: "a-p---md-" }], // the men, ὅσοι οὐ βουλῆς ἐπάκουσαν
  "Il. 2.165 ἀμφιελίσσας": [{ postag: "a-p---fa-" }], // the epithet of νῆας
  "Il. 2.181 ἀμφιελίσσας": [{ postag: "a-p---fa-" }],
  "Il. 2.226 πλεῖαί": [{ lemma: "πλέως" }], // the huts are full of bronze
  "Il. 2.679 Θεσσαλοῦ": [{ postag: "n-s---mg-" }], // Thessalus, son of Heracles
  "Il. 2.809 ὠΐγνυντο": [{ postag: "v3piip---" }], // the gates were opened
  "Il. 2.832 οὓς": [{ lemma: "ἑός", postag: "a-p---ma-" }], // οὐδὲ οὓς παῖδας ἔασκε: his own sons
  "Il. 2.837 Ἄσιος": [{ postag: "n-s---mn-" }], // Asius son of Hyrtacus
  "Il. 2.838 Ἄσιος": [{ postag: "n-s---mn-" }],
  // Iliad 3
  "Il. 3.49 αἰχμητάων": [{ postag: "n-p---mg-" }],
  "Il. 3.163 πρότερόν": [{ postag: "a-s---mac" }], // πρότερόν τε πόσιν: her former husband
  "Il. 3.248 Ἰδαῖος": [{ postag: "n-s---mn-" }], // the herald Idaeus
  "Il. 3.305 Ἴλιον": [{ postag: "n-s---fa-" }], // Ἴλιον ἠνεμόεσσαν
  "Il. 3.385 ἑανοῦ": [{ postag: "n-s---mg-" }], // the robe, νεκταρέου ἑανοῦ
  "Il. 3.446 ἔραμαι": [{ lemma: "ἔραμαι" }],
  // Odyssey 1
  "Od. 1.6 ἐρρύσατο": [{ lemma: "ῥύομαι" }], // he could not save his companions
  "Od. 1.34 σφῇσιν": [{ lemma: "σφός", postag: "a-p---fd-" }], // σφῇσιν ἀτασθαλίῃσιν
  "Od. 1.60 τʼ": [{ lemma: "σύ", postag: "p2s---cd-" }], // τοι: did not Odysseus please you?
  "Od. 1.87 ταλασίφρονος": [{ postag: "a-s---mg-" }], // Ὀδυσσῆος ταλασίφρονος
  "Od. 1.161 πύθεται": [{ lemma: "πύθω", postag: "v3spip---" }], // the bones rot in the rain
  "Od. 1.168 φῇσιν": [{ postag: "v3spsa---" }], // εἴ πέρ τις … φῇσιν
  "Od. 1.356 σʼ": [{ postag: "a-p---na-" }], // τὰ σʼ αὐτῆς ἔργα
  "Od. 1.424 κακκείοντες": [{ lemma: "κατακείω" }], // they went to lie down
  // Odyssey 2
  "Od. 2.53 Ἰκαρίου": [{ postag: "n-s---mg-" }], // Icarius, Penelope's father
  "Od. 2.133 Ἰκαρίῳ": [{ postag: "n-s---md-" }],
  "Od. 2.148 πνοιῇς": [{ postag: "n-p---fd-" }], // μετὰ πνοιῇς ἀνέμοιο
  "Od. 2.182 οὐδέ": [{ postag: "d--------" }, null], // οὐ, not a conjunction
  "Od. 2.206 οὐδὲ": [{ postag: "d--------" }, null],
  "Od. 2.363 φίλε": [{ postag: "a-s---mv-" }], // φίλε τέκνον: the masculine vocative
  // Odyssey 3
  "Od. 3.44 δαίτης": [{ lemma: "δαίτη" }],
  "Od. 3.184 φίλε": [{ postag: "a-s---mv-" }],
  "Od. 3.269 ἐπέδησε": [{ lemma: "πεδάω" }], // fate bound her: as πέδησε elsewhere, not ἐπιδέω
  "Od. 3.396 κακκείοντες": [{ lemma: "κατακείω" }],
  // Iliad 4
  "Il. 4.51 φίλταταί": [{ postag: "a-p---fns" }], // τρεῖς … φίλταταί εἰσι πόληες: nominative
  "Il. 4.138 ἔρυτο": [{ lemma: "ῥύομαι" }], // the belt guarded him
  "Il. 4.162 σφῇσιν": [{ lemma: "σφός", postag: "a-p---fd-" }], // σὺν σφῇσιν κεφαλῇσι
  "Il. 4.174 πύσει": [{ lemma: "πύθω" }], // the earth will rot your bones
  "Il. 4.262 πλεῖον": [{ lemma: "πλέως", postag: "a-s---nn-" }], // σὸν δὲ πλεῖον δέπας: your cup stands full
  "Il. 4.294 οὓς": [{ lemma: "ἑός", postag: "a-p---ma-" }], // οὓς ἑτάρους: his own companions
  "Il. 4.383 λεχεποίην": [{ lemma: "λεχεποίης" }], // the Asopus: masculine
  "Il. 4.406 ἑπταπύλοιο": [{ postag: "a-s---fg-" }], // seven-gated, an adjective, not a numeral
  // Iliad 5
  "Il. 5.20 Ἰδαῖος": [{ postag: "n-s---mn-" }], // Idaeus, son of Dares
  "Il. 5.23 ἔρυτο": [{ lemma: "ῥύομαι" }], // Hephaestus saved him
  "Il. 5.49 Σκαμάνδριον": [{ postag: "n-s---ma-" }], // Scamandrius, son of Strophius
  "Il. 5.138 χραύσῃ": [{ lemma: "χραύω" }], // the lion that the shepherd grazes
  "Il. 5.209 αἴσῃ": [{ lemma: "αἶσα" }], // κακῇ αἴσῃ
  "Il. 5.538 ἔρυτο": [{ lemma: "ῥύομαι" }], // the shield did not keep the spear off
  // Iliad 6
  "Il. 6.79 ἰθύν": [{ lemma: "ἰθύς", postag: "n-s---fa-" }], // πᾶσαν ἐπʼ ἰθύν: in every undertaking
  "Il. 6.321 ἕποντα": [{ lemma: "ἕπω" }], // busy about his armour
  "Il. 6.403 ἐρύετο": [{ lemma: "ῥύομαι" }], // Hector alone guarded Ilios
  // Iliad 7
  "Il. 7.276 Ἰδαῖος": [{ postag: "n-s---mn-" }], // the herald Idaeus
  "Il. 7.278 Ἰδαῖος": [{ postag: "n-s---mn-" }],
  "Il. 7.316 ἕπον": [{ lemma: "ἕπω", postag: "v3piia---" }], // τὸν δέρον ἀμφί θʼ ἕπον: they busied themselves about it
  "Il. 7.372 Ἰδαῖος": [{ postag: "n-s---mn-" }],
  "Il. 7.381 Ἰδαῖος": [{ postag: "n-s---mn-" }],
  "Il. 7.405 Ἰδαῖον": [{ postag: "n-s---ma-" }],
  "Il. 7.406 Ἰδαῖʼ": [{ postag: "n-s---mv-" }],
  "Il. 7.413 Ἰδαῖος": [{ postag: "n-s---mn-" }],
  "Il. 7.416 Ἰδαῖος": [{ postag: "n-s---mn-" }],
  // Iliad 8
  "Il. 8.162 πλείοις": [{ lemma: "πλέως" }], // full cups
  // Iliad 9
  "Il. 9.36 ἴσασʼ": [{ postag: "v3pria---" }], // the Argives know
  "Il. 9.71 πλεῖαί": [{ lemma: "πλέως" }], // your huts are full of wine
  "Il. 9.378 αἴσῃ": [{ lemma: "αἶσα" }], // ἐν καρὸς αἴσῃ
  // Iliad 10
  "Il. 10.252 πλέων": [{ postag: "a-s---fnc" }], // πλέων νύξ: the greater part of the night
  "Il. 10.262 ποιητήν": [{ lemma: "ποιητός", postag: "a-s---fa-" }], // a cap made of leather, not a poet
  "Il. 10.579 πλείου": [{ lemma: "πλέως" }], // from the full bowl
  // Iliad 11
  "Il. 11.76 σφοῖσιν": [{ lemma: "σφός" }], // σφοῖσιν ἐνὶ μεγάροισι: in their own halls
  "Il. 11.330 οὓς": [{ lemma: "ἑός", postag: "a-p---ma-" }], // οὓς παῖδας: his own sons
  "Il. 11.395 πύθεται": [{ lemma: "πύθω" }], // he rots
  "Il. 11.483 ἕπον": [{ lemma: "ἕπω", postag: "v3piia---" }], // ἀμφʼ Ὀδυσῆα … ἕπον: they beset Odysseus
  "Il. 11.637 πλεῖον": [{ lemma: "πλέως", postag: "a-s---na-" }], // the cup when it was full
  "Il. 11.818 ἀργέτι": [{ postag: "a-s---md-" }], // ἀργέτι δημῷ: with white fat
  // Iliad 12
  "Il. 12.311 πλείοις": [{ lemma: "πλέως" }], // as Il. 8.162
  // Iliad 13
  "Il. 13.555 ἔρυτο": [{ lemma: "ῥύομαι" }], // Poseidon guarded Nestor's son
  "Il. 13.807 προβιβῶντι": [{ postag: "v-sppamd-" }], // striding forward: present, not future
  // Iliad 14
  "Il. 14.124 κέκαστο": [{ postag: "v3slim---" }], // he excelled: a verb, not an adverb
  "Il. 14.202 σφοῖσι": [{ lemma: "σφός", postag: "a-p---md-" }], // in their own house
  "Il. 14.303 σφοῖσι": [{ lemma: "σφός", postag: "a-p---md-" }],
  "Il. 14.317 Ἰξιονίης": [{ lemma: "Ἰξιόνιος", postag: "a-s---fg-" }], // Ἰξιονίης ἀλόχοιο: Ixion's wife
  "Il. 14.438 πλῆτο": [{ lemma: "πελάζω" }], // he sank back to the earth (πλῆτο χθονί): not filled
  // Iliad 15
  "Il. 15.146 σφὼ": [{ postag: "p2d---ca-" }], // you two
  "Il. 15.249 οὓς": [{ lemma: "ἑός", postag: "a-p---ma-" }], // οὓς ἑτάρους: his own companions
  "Il. 15.518 Κυλλήνιον": [{ lemma: "Κυλλήνιος", postag: "a-s---ma-" }], // Otus of Cyllene
  "Il. 15.555 ἕπουσιν": [{ lemma: "ἕπω" }], // περὶ τεύχεʼ ἕπουσιν: busy about the armour
  // Iliad 16
  "Il. 16.408 ἤνοπι": [{ postag: "a-s---md-" }], // ἤνοπι χαλκῷ: gleaming bronze
  "Il. 16.609 προβιβῶντος": [{ postag: "v-sppamg-" }], // as Il. 13.807
  // Iliad 17
  "Il. 17.518 ἔρυτο": [{ lemma: "ῥύομαι" }], // the shield did not keep off the spear
  // Iliad 18
  "Il. 18.231 σφοῖς": [{ lemma: "σφός" }], // ἀμφὶ σφοῖς ὀχέεσσι: by their own chariots
  "Il. 18.349 ἤνοπι": [{ postag: "a-s---md-" }],
  // Iliad 19
  "Il. 19.402 ἕωμεν": [{ lemma: "ἕωμεν" }], // when we have had our fill of war: not ἵημι; the dictionaries list the form
  // Iliad 21
  "Il. 21.127 ἀργέτα": [{ postag: "a-s---ma-" }], // as Il. 11.818
  "Il. 21.229 ἀργυρότοξε": [{ postag: "a-s---mv-" }], // Apollo
  "Il. 21.303 ἰθύν": [{ lemma: "ἰθύς", postag: "n-s---fa-" }], // ἀνʼ ἰθύν, as Od. 8.377
  // Iliad 22
  "Il. 22.251 δίον": [{ lemma: "δίω", postag: "v1siia---" }], // I fled thrice about the city: GLAUx has δείξω
  "Il. 22.477 αἴσῃ": [{ lemma: "αἶσα" }], // ἰῇ … αἴσῃ: to one fate
  "Il. 22.507 ἔρυσο": [{ lemma: "ῥύομαι" }], // you alone guarded their gates
  // Iliad 23
  "Il. 23.58 κακκείοντες": [{ lemma: "κατακείω" }],
  "Il. 23.315 μήτι": [{ lemma: "μῆτις", postag: "n-s---fd-" }], // by skill, not by strength
  "Il. 23.316 μήτι": [{ lemma: "μῆτις", postag: "n-s---fd-" }],
  "Il. 23.318 μήτι": [{ lemma: "μῆτις", postag: "n-s---fd-" }],
  "Il. 23.709 ἂν": [{ lemma: "ἀνά", postag: "d--------" }], // ἂν … ἀνίστατο: up rose Odysseus
  "Il. 23.819 ἔρυτο": [{ lemma: "ῥύομαι" }], // the corslet kept it off
  // Iliad 24
  "Il. 24.144 βάσκʼ": [{ lemma: "βάσκω" }], // as Il. 2.8
  "Il. 24.202 ἔκλεʼ": [{ postag: "v2siim---" }], // ἔκλεο: you were famed
  "Il. 24.325 Ἰδαῖος": [{ postag: "n-s---mn-" }], // the herald Idaeus
  "Il. 24.336 βάσκʼ": [{ lemma: "βάσκω" }],
  "Il. 24.470 Ἰδαῖον": [{ postag: "n-s---ma-" }],
  // Odyssey 4
  "Od. 4.89 θῆσθαι": [{ lemma: "θάω" }], // to suck milk (θάομαι is to gaze)
  "Od. 4.319 πλεῖος": [{ lemma: "πλέως" }], // the house is full of enemies
  "Od. 4.434 ἰθύν": [{ lemma: "ἰθύς", postag: "n-s---fa-" }],
  "Od. 4.452 οὐδέ": [{ postag: "d--------" }, null],
  "Od. 4.477 Αἰγύπτοιο": [{ postag: "n-s---mg-" }], // the river, διιπετέος ποταμοῖο
  "Od. 4.493 οὐδὲ": [{ postag: "d--------" }, null],
  "Od. 4.539 οὐδέ": [{ postag: "d--------" }, null],
  "Od. 4.581 Αἰγύπτοιο": [{ postag: "n-s---mg-" }],
  "Od. 4.596 οὐδὲ": [{ postag: "d--------" }, null],
  // Odyssey 5
  "Od. 5.94 ἦσθε": [{ postag: "v3siia---" }], // he ate: active
  "Od. 5.211 χερείων": [{ postag: "a-s---fnc" }],
  "Od. 5.489 πάρα": [{ lemma: "πάρειμι", postag: "v3ppia---" }], // ᾧ μὴ πάρα γείτονες ἄλλοι: πάρεισι
  // Odyssey 6
  "Od. 6.249 ἦσθε": [{ postag: "v3siia---" }],
  // Odyssey 7
  "Od. 7.80 Ἀθήνην": [{ lemma: "Ἀθῆναι" }], // εὐρυάγυιαν Ἀθήνην: the city
  "Od. 7.107 καιρουσσέων": [{ lemma: "καιροσέων", postag: "a-p---fg-" }], // close-woven, which the LSJ lists as it stands
  "Od. 7.177 ἦσθε": [{ postag: "v3siia---" }],
  "Od. 7.188 κατακείετε": [{ lemma: "κατακείω" }], // go home to rest, as at Od. 3.396
  "Od. 7.229 κακκείοντες": [{ lemma: "κατακείω" }],
  // Odyssey 8
  "Od. 8.61 ἕπον": [{ lemma: "ἕπω", postag: "v3piia---" }], // as Il. 7.316
  "Od. 8.377 ἰθὺν": [{ lemma: "ἰθύς", postag: "n-s---fa-" }], // ἀνʼ ἰθύν: straight up
  "Od. 8.585 χερείων": [{ postag: "a-s---mnc" }],
  // Odyssey 9
  "Od. 9.503 εἴρηται": [{ lemma: "ἔρομαι", postag: "v3spsm---" }], // αἴ κέν τίς σε … εἴρηται: if any man asks
  // Od. 9.522–535, which AGDT lacks: GLAUx's own tagging, brought to its usage elsewhere
  "Od. 9.522 ὣς": [{ postag: "d--------" }],
  "Od. 9.522 αὐτὰρ": [{ postag: "g--------" }],
  "Od. 9.522 ἐγώ": [{ postag: "p1s---cn-" }],
  "Od. 9.523 τε": [{ postag: "b--------" }],
  "Od. 9.523 καὶ": [{ postag: "b--------" }],
  "Od. 9.523 σε": [{ postag: "p2s---ca-" }],
  "Od. 9.525 οὐδʼ": [null, { postag: "b--------" }],
  "Od. 9.526 ὣς": [{ postag: "d--------" }],
  "Od. 9.526 δʼ": [{ postag: "b--------" }],
  "Od. 9.529 δʼ": [{ postag: "b--------" }],
  "Od. 9.532 οἱ": [{ postag: "p3s---cd-" }],
  "Od. 9.532 τʼ": [{ postag: "b--------" }],
  "Od. 9.532 καὶ": [{ postag: "b--------" }],
  "Od. 9.533 καὶ": [{ postag: "b--------" }],
  "Od. 9.534 πάντας": [{ postag: "a-p---ma-" }],
  "Od. 9.535 δʼ": [{ postag: "b--------" }],
  // Odyssey 10
  "Od. 10.360 ἤνοπι": [{ postag: "a-s---md-" }],
  // Odyssey 11
  "Od. 11.263 ἑπταπύλοιο": [{ postag: "a-s---fg-" }], // as Il. 4.406
  "Od. 11.359 πλειοτέρῃ": [{ lemma: "πλέως" }], // with a fuller hand
  // Odyssey 12
  "Od. 12.46 πυθομένων": [{ lemma: "πύθω" }], // rotting men
  "Od. 12.92 πλεῖοι": [{ lemma: "πλέως" }], // full of black death
  // Odyssey 13
  "Od. 13.17 κακκείοντες": [{ lemma: "κατακείω" }], // as Od. 7.229
  "Od. 13.299 μήτι": [{ lemma: "μῆτις", postag: "n-s---fd-" }], // μήτι τε κλέομαι: I am famed for wisdom
  // Odyssey 14
  "Od. 14.257 Αἴγυπτον": [{ postag: "n-s---ma-" }], // the river, as Od. 4.477
  "Od. 14.258 Αἰγύπτῳ": [{ postag: "n-s---md-" }], // ἐν Αἰγύπτῳ ποταμῷ
  "Od. 14.424 ὅνδε": [{ lemma: "ἑός", postag: "a-s---ma-" }], // ὅνδε δόμονδε: to his own house
  // Odyssey 15
  "Od. 15.446 πλείη": [{ lemma: "πλέως" }], // when the ship is full of goods
  // Odyssey 16
  "Od. 16.247 Δουλιχίοιο": [{ postag: "n-s---ng-" }], // Dulichium, neuter
  "Od. 16.304 ἰθύν": [{ lemma: "ἰθύς", postag: "n-s---fa-" }], // the women's purpose
  "Od. 16.362 μεταΐζειν": [{ lemma: "μεταΐζω" }], // to sit among them: not μεθίημι
  // Odyssey 17
  "Od. 17.27 προβιβάς": [{ postag: "v-sppamn-" }], // as Il. 13.807
  "Od. 17.32 καστορνῦσα": [{ postag: "v-sppafn-" }], // spreading: present
  "Od. 17.427 Αἰγύπτῳ": [{ postag: "n-s---md-" }], // ἐν Αἰγύπτῳ ποταμῷ, as Od. 14.258
  "Od. 17.583 βασίλεια": [{ postag: "n-s---fv-" }], // ὦ βασίλεια: feminine
  "Od. 17.605 πλεῖον": [{ lemma: "πλέως", postag: "a-s---na-" }], // full of feasters
  // Odyssey 18
  "Od. 18.246 Ἴασον": [{ postag: "a-s---na-" }], // Ἴασον Ἄργος: Iasian Argos
  "Od. 18.408 κατακείετε": [{ lemma: "κατακείω" }], // as Od. 7.188
  "Od. 18.419 κατακείομεν": [{ lemma: "κατακείω" }],
  // Odyssey 19
  "Od. 19.58 ὅθʼ": [{ lemma: "ὅθι", postag: "d--------" }], // on which a fleece was thrown: not ὅτε
  "Od. 19.259 αἴσῃ": [{ lemma: "αἶσα" }], // κακῇ αἴσῃ
  "Od. 19.421 ἕπον": [{ lemma: "ἕπω", postag: "v3piia---" }], // as Il. 7.316
  // Odyssey 20
  "Od. 20.355 πλέον": [{ lemma: "πλέως" }], // the porch is full of ghosts
  "Od. 20.355 πλείη": [{ lemma: "πλέως" }],
  // Odyssey 22
  "Od. 22.382 ὑποκλοπέοιτο": [{ postag: "v3spom---" }], // present optative
  // Odyssey 23
  "Od. 23.17 ἐπέδησε": [{ lemma: "πεδάω" }], // sleep that bound me, as Od. 3.269
  // Odyssey 24
  "Od. 24.1 Κυλλήνιος": [{ lemma: "Κυλλήνιος", postag: "a-s---mn-" }], // Cyllenian Hermes, as Il. 15.518
  "Od. 24.252 δούλειον": [{ lemma: "δούλειος" }], // slavish: the adjective
  "Od. 24.524 ἔρυτο": [{ lemma: "ῥύομαι" }], // the helmet did not keep off the spear
};

/**
 * GLAUx's tokens where its text differs from the printed one, by "poem book.line GLAUx-form", repaired before they
 * are aligned: the printed spelling (with the analysis it needs), or null for a token the printed text lacks.
 */
export const TOKEN_FIXES: Readonly<Record<string, (Patch & { form?: string }) | null>> = {
  "Il. 8.374 σὰ": { form: "σὺ", lemma: "σύ", postag: "p2s---cn-" }, // GLAUx's typo: ἀλλὰ σὺ μὲν νῦν νῶϊν ἐπέντυε
  "Il. 13.60 κεκόπων": { form: "κεκοπὼς" }, // GLAUx's reading
  "Il. 16.54 ὅτε": { form: "ὅ", lemma: "ὅτι", postag: "c--------" }, // ὅ τε κράτεϊ προβεβήκῃ, because he excels in power
  "Od. 3.187 κα-": null, // GLAUx reads κοὐδέ (καὶ οὐδέ), Murray οὐδέ
  "Od. 3.187 κοὐ": { form: "οὐ" },
  "Od. 3.373 ὀφθαλμοῖς": { form: "ὀφθαλμοῖσι" },
  "Od. 4.332 προσέθη": { form: "προσέφη", lemma: "πρόσφημι", postag: "v3siia---" }, // GLAUx's typo
  "Od. 8.299 ὅτ’": { form: "ὅ" }, // ὅ τʼ, printed as two words: ὅ (that) and τε
  "Od. 11.286 Χρόνιον": { form: "Χρόμιον", lemma: "Χρόμιος", postag: "n-s---ma-" }, // GLAUx's typo: Nestor's brother Chromius
  "Od. 18.381 ὑβρίξεις": { form: "ὑβρίζεις", postag: "v2spia---" }, // GLAUx's typo: ἀλλὰ μάλʼ ὑβρίζεις, you are insolent
  "Od. 19.10 ἔβαλε": { form: "ἔμβαλε", lemma: "ἐμβάλλω" }, // the text reads ἔμβαλε, GLAUx ἔβαλε
  "Od. 19.134 ἐμπάξομαι": { form: "ἐμπάζομαι", postag: "v1spim---" }, // GLAUx's typo: I heed not
  "Od. 19.182 ἴσω": { form: "εἴσω" }, // GLAUx's spelling
  "Od. 20.174 μετέρεπον": { form: "μετέπρεπον" }, // GLAUx's typo
  "Od. 22.499 ἀγαπαξόμεναι": { form: "ἀγαπαζόμεναι", postag: "v-pppmfn-" }, // GLAUx's typo, which it tags future
  "Od. 24.18 Πηλεΐδαο": { form: "Πηλεΐωνα", lemma: "Πηλείων" }, // the text reads Πηλεΐωνα, GLAUx Πηλεΐδαο
  "Od. 24.493 ἔσιδε": { form: "εἴσιδε" }, // GLAUx's spelling
  "Od. 24.501 ἄρχε": { form: "ἦρχε" }, // the text reads ἦρχε, GLAUx ἄρχε
};

/** Printed words GLAUx leaves out (its text lacks them), by "poem book.line printed-word": their analysis. */
export const MISSING: Readonly<Record<string, Required<Patch>>> = {
  "Il. 16.54 τε": { lemma: "τε", postag: "b--------" }, // ὅ τε (ὅτε in GLAUx)
  // Il. 18.604–605: μετὰ δέ σφιν ἐμέλπετο θεῖος ἀοιδὸς φορμίζων, which Allen adds from Athenaeus and GLAUx lacks
  "Il. 18.604 μετὰ": { lemma: "μετά", postag: "d--------" },
  "Il. 18.604 δέ": { lemma: "δέ", postag: "b--------" },
  "Il. 18.604 σφιν": { lemma: "σφεῖς", postag: "p3p---cd-" },
  "Il. 18.604 ἐμέλπετο": { lemma: "μέλπω", postag: "v3siim---" },
  "Il. 18.604 θεῖος": { lemma: "θεῖος", postag: "a-s---mn-" },
  "Il. 18.604 ἀοιδὸς": { lemma: "ἀοιδός", postag: "n-s---mn-" },
  "Il. 18.605 φορμίζων": { lemma: "φορμίζω", postag: "v-sppamn-" },
  "Od. 3.139 δʼ": { lemma: "δέ", postag: "b--------" }, // οἱ δʼ ἦλθον
  "Od. 5.312 με": { lemma: "ἐγώ", postag: "p1s---ca-" }, // νῦν δέ με λευγαλέῳ θανάτῳ εἵμαρτο ἁλῶναι
  "Od. 8.299 τʼ": { lemma: "τε", postag: "b--------" }, // ὅ τʼ οὐκέτι φυκτὰ πέλοντο (ὅτʼ in GLAUx)
  "Od. 14.325 κεν": { lemma: "ἄν", postag: "g--------" }, // καί νύ κεν ἐς δεκάτην γενεὴν, as GLAUx files κεν
  "Od. 24.530 δʼ": { lemma: "δέ", postag: "b--------" }, // κατὰ δʼ ἔσχεθε
};

/** GLAUx lemmas no dictionary here lists under that spelling, by GLAUx's lemma: the headword. Applied to every token. */
export const LEMMA_FIXES: Readonly<Record<string, string>> = {
  "Ἀϊδόσδε": "Ἄϊδόσδε",
  "μεταλέγω": "μετεῖπον", // Epic μετέειπε, as in Hesiod: the dictionaries list the aorist
  "ἀπρίατος": "ἀπριάτην", // the adverb (ἀπριάτην ἀνάποινον, Il. 1.99), which the dictionaries list under this form
  "συμφράζω": "συμφράζομαι", // the dictionaries list the middle, as in Hesiod
  "καλλιγύναικος": "καλλιγύναιξ", // a form for the lemma
  "ἐλίκωψ": "ἑλίκωψ", // the breathing
  "ϝέκταρ": "νέκταρ", // GLAUx's typo
  "Δηϊοπυρός": "Δηΐπυρος", // the name (Il. 9.83)
  "Αἰαία": "Αἰαῖος", // see CLASS_FIXES
  "εἰσανέρχομαι": "εἰσάνειμι", // εἰσανιών (Il. 7.423): the dictionaries list the εἶμι compound
  "πετεινόν": "πετεινός", // πετεηνά, birds: the dictionaries list the adjective
  "̓ἐνψύω": "ἐντύω", // ἔντυεν (Il. 8.382), she made ready: GLAUx's lemma is garbled
  "μέροπες": "μέροψ", // a form for the lemma
  "ἔκτοσθεν": "ἔκτοσθε", // the dictionaries' spelling
  "ἡμέτερονδε": "ἡμέτερος", // ἡμέτερόνδε, to our house, which the dictionaries give under ἡμέτερος
  "καθέζω": "καθέζομαι", // καθεζόμενος (Il. 11.397): the dictionaries list the middle
  "ἐξβλώσκω": "ἐκβλώσκω", // the prefix's spelling
  "περιστεναχίζω": "περιστεναχίζομαι", // the dictionaries list the middle
  "οὖδάσδε": "οὖδας", // to the ground, which the dictionaries give under οὖδας
  "ἀνέζομαι": "ἀνέζω", // ἀνέσαντες, having set him up: the dictionaries list the active
  "ὑπεξαλεύω": "ὑπεξαλέομαι", // ὑπεξαλέασθαι (Il. 15.180)
  "οἷον": "οἷος", // οἷόν (Od. 14.392), which the dictionaries give under οἷος
  "δασυπλῆτις": "δασπλῆτις", // the text's and the dictionaries' spelling (Od. 15.234)
  "ἀμφράζομαι": "ἀμφιφράζομαι", // ἀμφράσσαιτο (Od. 19.391), syncopated
  "θάνατόνδε": "θάνατος", // as GLAUx files θάλαμόνδε (Il. 22.297)
  "καταστόρνυμι": "καταστορέννυμι", // κατεστόρεσαν (Il. 24.798)
  "ἀγκυλχείλης": "ἀγκυλοχείλης", // GLAUx's typo (Od. 22.302)
  "εἰσανοράω": "εἰσανεῖδον", // εἰσανιδών: the dictionaries list the aorist
  "μεταμείγνυμι": "μεταμίγνυμι", // the dictionaries' spelling
  "ἐκκατοράω": "ἐκκατεῖδον", // ἐκκατιδών: the dictionaries list the aorist
  "καταβρόχω": "καταβρόξειε", // the one form, which the LSJ lists as it stands (Od. 4.222)
  "ἐπαμάω": "ἐπαμάομαι", // the dictionaries list the middle
  "νηνέμιος": "νηνεμία", // γαλήνη … νηνεμίη, a windless calm: the dictionaries list the noun
};

/**
 * Words GLAUx files under a lemma they do not belong to, or tags with the wrong degree, wherever they stand, by GLAUx's
 * lemma: a pattern for the forms (unaccented, as searchKey writes them), the lemma they take and their degree.
 */
export const FORM_FIXES: Readonly<Record<string, readonly [RegExp, string, string?]>> = {
  "γίγνομαι": [/^ε?γειν/u, "γείνομαι"], // γείνατο, (she) bore, (he) begot: not became
  "χάλκεος": [/^χαλκ[οω]/u, "χαλκός"], // the noun, bronze (ὀξέϊ χαλκῷ)
  "ἀτιμάζω": [/^[αη]τιμ(?:η|α$|ων$)/u, "ἀτιμάω"], // ἠτίμησε, ἀτιμᾷ, ἀτίμων: ἀτιμάζω makes ἠτίμασε, ἀτιμάζει
  "ἄθλιος": [/^αεθλι/u, "ἀέθλιον"], // ἀέθλια, prizes or contests: not wretched
  "ἆθλον": [/^αεθλι/u, "ἀέθλιον"], // the same word beside it (Il. 9.124, 127)
  "θεῖος": [/^θεει/u, "θέειον"], // θεείου, brimstone: not divine
  "ἐρύω": [/^(?:ρ|ερρ)υ/u, "ῥύομαι"], // ῥύεται, ἐρρύσατο, guards, saved: ἐρύω, drag, makes ἔρυσσε, εἰρύσατο
  "βράσσω": [/^ε?βραχ/u, "βράχω"], // ἔβραχε, rang, roared
  "προβιβάζω": [/^προβιβ/u, "προβαίνω"], // προβιβάς, striding forward, as βιβάς goes under βαίνω
  "Τελαμώνιος": [/^τελαμων(?:οσ|ι|α)$/u, "Τελαμών"], // Telamon himself, not his son
  "φέρτατος": [/^φερτερ/u, "φέρτερος", "c"], // the comparative, which GLAUx files under the superlative
  "πρότερος": [/^πρωτ/u, "πρότερος", "s"], // πρῶτος, πρώτιστος: superlatives, which GLAUx mostly tags comparative
};

/** Lemmas that GLAUx files under the wrong word class wherever they stand, by lemma: the class (its tag's first letter). */
export const CLASS_FIXES: Readonly<Record<string, string>> = {
  "Ἴλιος": "n", // Troy, which GLAUx tags as an adjective
  "ἀσπιστής": "n", // shield-bearer
  "ἀέθλιον": "n", // prize, from ἄθλιος by FORM_FIXES
  "θέειον": "n", // brimstone, from θεῖος by FORM_FIXES
  "Αἰαῖος": "a", // Aeaean (νῆσος Αἰαίη, Κίρκη Αἰαίη), which GLAUx files as a name, Αἰαία
  "νηνεμία": "n", // which GLAUx's νηνέμιος tags as an adjective
};

/** Lemmas that no dictionary here lists, with the reason; the build throws on any other, and on one that is listed. */
export const NO_ENTRY: Readonly<Record<string, string>> = {
  "ἐκκλύω": "ἐξέκλυες, “did you hear” (Il. 16.13), which none of the dictionaries lists",
};

/** True when the token has no usable lemma or part of speech. */
export const untagged = (token: GlauxWord): boolean => !token.lemma || token.postag[0] === "-" || token.postag[0] === "x";
