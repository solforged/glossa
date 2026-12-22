// Where the Perseus text of Polybius, LacusCurtius's pages of Paton or GLAUx's annotation need repair
// (corpora/grc/greek/prose.ts ProseAnnotation). Every entry is keyed by section ("Polyb. 1.1.1") and the build throws on
// one it does not use.
import type { ProseAnnotation } from "../prose";

/**
 * Perseus's digitization in the text (never in tags): digits and straight marks for the quotation marks Paton's Greek
 * repeats down the margin of a quoted document, a question mark after each letter the editor dots, "#2#" for stigma.
 */
const mendText = (text: string): string => text
  .replaceAll("#2#", "ϛʹ").replaceAll("#", "")
  .replace(/(?<=\p{L}\p{M}*)\?/gu, "")
  .replace(/(?<![0-9])(?:1|3+)(?![0-9])\.?/gu, "")
  .replace(/(?<=\p{L})‘(?=\p{L})/gu, "")
  .replace(/(?<=\p{L}\s*\n)‘/gu, "")
  .replace(/(?<=\s)"(?=\s)/gu, "")
  .replace(/σ(?=")/gu, "ς")
  .replace(/"(?=\p{L})/gu, "“").replaceAll('"', "”");

/**
 * Words that Perseus's digitization breaks in two, many across the end of a section; GLAUx reads each whole, in the
 * first of the two.
 */
const BROKEN: readonly string[] = [
  "λό γον", "τού του", "λαν θάνουσαν", "ἐπι γραφή", "κα τέλιπον", "ἐξ ίκοντο", "ὀρεγό μενος", "ἐκωλύ θησαν", "πα ρασκευῇ", "καθωρμί σθησαν", "τοιαύ την",
  "Ἀσπί δος", "Καρχηδο νίων", "εἴς πλου", "γρα φῆς", "ἀντίπρωρ ρον", "ἐσο μένης", "βού λεσθαι", "τηλι κούτων",
  "ὁλοσχε ρεῖς", "παρα πλήσια", "πραγ μάτων", "Κερ κύρας", "ἐπι μενούσης", "ἐποι ήσαντο", "ἐμπε σούσης",
  "Με διόλανον", "εἰς όδου", "φιλαν θρωπίαν", "ἀρ χὴν", "λέ γεσθαι", "ἐνειρ γάσατο", "ἑκα τοστῆς", "ἀπό βασιν",
  "χει μῶνος", "Ῥω μαίοις", "ἐμ πορεύεσθαι", "Ῥω μαῖος", "ὡσαύ τως", "ἔξ εστιν", "αὑ τῶν", "συμ μάχους",
  "δοῦ ναι", "δια βαίνειν", "πάν τες", "προ ϋπάρχον", "στα δίους", "στε νῶν", "προς πεπτωκότας", "τοῦ τον",
  "Φι λίππου", "θρέ ψασαν", "θεω ρίας", "παρ αγωγιάζειν", "προθέ σεως", "εὐ σχήμονα", "Μακε δονίαν",
  "κατεστρατο πέδευσε", "συνα θροίζεσθαι", "ἐμμε νόντων", "παρακει μένας", "ἀπαγα γεῖν", "διέ κειντο",
  "ποιησό μεθα", "ἀναγκαιό τατον", "αἰ τίαν", "Συ ρίαν", "ἀκο λουθήσων", "ἀσφα λείας", "κίν δυνον", "δυ νάμεως",
  "ἐπιθή σοντας", "ἀνε χώρησε", "προ εστώτων", "ἡγε μονίαν", "ἀτυχή μασιν", "πολι τεύματος", "ἀνα πεπταμένους",
  "Καρ χηδονίοις", "εἰς πλέοντι",  "μά λιστα", "μεγά λων", "ἐπι στρέφειν", "ἐπιφαί νειν",
  "εἰρή κει", "ε μαι", "μει ράκιον", "καθά περ", "ἀμφό τεροι", "εἰσπο ρεύεσθαι", "ἀπε σιώπησαν", "διά βασιν",
  "τη ροῦντες", "διετε οι", "εστιν ν", "εναιρομ ν", "παρασκευ άζωμεν", "ἐλ πίδα", "ἐπι καλούμενος", "ἀδελ φοί",
  "γενέ σθαι", "ταρα χώδους", "πρ εξετοι", "ἀν φρ", "εχ ῶς", "δ ντες", "χρ ὴ", "το εινε", "φυλα οι",
  "δεγεπονειδιστως ηδε", "επω λενων", "το σ", "ν ον", "αυ τοισα", "επεισαγαγο δε", "δι νι", "ευ ρων",
];
/** Between a broken word's halves: space, markup and the quotation marks of the margin. */
const BETWEEN = "((?:[”‘\\s]|<[^>]*>)+)";
const HALVES = new RegExp(`(?<!\\p{L})(?:${BROKEN.map((pair) => pair.replace(" ", BETWEEN)).join("|")})(?!\\p{L})`, "gu");

/** A broken word's first half, its second, and then what stood between them. */
const whole = (match: string): string => {
  const [first, ...rest] = match.split(/((?:[”‘\s]|<[^>]*>)+)/u);
  return first! + rest.pop()! + rest.join("").replace(/[”‘]/gu, "");
};

/** Mends the Greek file's text nodes; the editors' headings and Latin glosses are not Polybius's words. */
export const mendGreek = (xml: string): string => xml
  // Perseus numbers Book 13's tenth chapter's fifth section "d5".
  .replace('subtype="section" n="d5"', 'subtype="section" n="5"')
  .replace(/<head[^>]*>[\s\S]*?<\/head>/gu, "")
  .replace(/<p>\s*<foreign xml:lang="lat">(?:(?!<\/p>)[\s\S])*<\/foreign>\s*(?:—\s*)?<\/p>/gu, "")
  // A bracketed reference after a sentence takes its own point with it.
  .replace(/([.;·]\s*)\[(?:(?!\]|\[|<\/p>)[\s\S])*?<foreign xml:lang="lat">(?:(?!\]|\[|<\/p>)[\s\S])*\]\./gu, "$1")
  .replace(/\[(?:(?!\]|\[|<\/p>)[\s\S])*?<foreign xml:lang="lat">(?:(?!\]|\[|<\/p>)[\s\S])*\]/gu, "")
  .replace(/<foreign xml:lang="lat">[\s\S]*?<\/foreign>/gu, "")
  .replace(/(?<=>)[^<]+/gu, mendText)
  .replace(HALVES, whole);

/** The anchors of a chapter and of its sections from 2 to `last`, under the number the Greek gives it. */
const renumber = (from: string, to: string, last: number): (readonly [string, string])[] =>
  [`${from}"`, ...Array.from({ length: Math.max(0, last - 1) }, (_, i) => `${from}.${i + 2}"`)]
    .map((anchor) => [`NAME="${anchor}`, `NAME="${anchor.replace(from, to)}`]);

/** Slips in the markup of LacusCurtius's pages, by book: [as a page has it, as meant] (lib/thayer.ts). */
export const PAGE_FIXES: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  "1": [['NAME="5.8">8<', 'NAME="5.3">3<']],
  "3": [['NAME="103103.', 'NAME="103.'],
    // The page skips from one "eight hundred and" to the next.
    ['thirteen thousand eight hundred and <SPAN CLASS="whole">seventy</SPAN> Balearians',
      'thirteen thousand eight hundred and fifty foot, and also eight hundred and <SPAN CLASS="whole">seventy</SPAN> Balearians']],
  "11": renumber("19a", "18a", 3),
  "12": [...renumber("26e", "27a", 4), ...renumber("28a", "28b", 10)],
  "14": [['NAME="6.1">1</A>\u00a0The Carthaginians', 'NAME="6.6">6</A>\u00a0The Carthaginians']],
  "15": [['NAME="32.19">19</A>\u00a0When the king', 'NAME="32.9">9</A>\u00a0When the king']],
  "18": renumber("40a", "41a", 1),
  "30": [['NAME="9.8">8</A>\u00a0When Aemilius', 'NAME="9.18">18</A>\u00a0When Aemilius']],
  "4": [["— n owing", "— owing"]],
  "9": [['military preparations.\xa0.\xa0.<SPAN CLASS="emend">.</SPAN>', 'military preparations.\xa0.\xa0.\xa0<SPAN CLASS="emend">.</SPAN>']],
};

export const ANNOTATION: ProseAnnotation = {
  // Perseus's misreadings, and fragments it spaces or marks apart that GLAUx reads as one word.
  TEXT_FIXES: {
    "Polyb. 22.17.2": [["ἐχρή- σατο", "ἐχρήσατο"]],
    "Polyb. 1.59.1": [["ὁμοίως δὲ Ῥωμαῖοι", "ὅμως δὲ Ῥωμαῖοι"]],
    "Polyb. 7.14d.1": [["εἰς2πλέοντι", "εἰσπλέοντι"]],
    "Polyb. 8.10.4": [["[ἐπι]γραφή", "ἐπιγραφή"]],
    // Paton's English goes on where Perseus's Greek stops: Athenaeus on Timaeus, and the rest of the treaty.
    "Polyb. 12.6.6": [["Λοκροῖς.", "Λοκροῖς. […]"]],
    "Polyb. 21.43.5": [["καὶ χώρας", "καὶ χώρας […]"]],
    "Polyb. 21.47.1": [["… δι …", "…"], ["… ς πράξεις", "… πράξεις"]],
    "Polyb. 22.16.1": [["〈ανου〉ς", "ανθρώπους"], ["ανους … τα του", "ανουστατου"]],
    "Polyb. 29.12.10": [["οιον ει τ", "οιονειτ"]],
    "Polyb. 38.20.11": [["το!εινε", "τοεινε"], ["ου … τει λασα", "ουτειλασα"]],
    "Polyb. 38.21.1": [["… ς επεισαγαγοδε", "… επεισαγαγοδε"], ["… σδ … αυ …", "…"], ["τιν〈ο〉 … ραν", "τινοραν"], ["επι … αν", "επια"]],
  },
  // GLAUx runs the article into "δὲ", and cuts a damaged word short.
  VARIANTS: {
    "Polyb. 6.9.11 δὲ": "τόδε", "Polyb. 6.15.10 δὲ": "τόδε",
    "Polyb. 29.12.6 ἡμεῖσ": "ἡμ", "Polyb. 21.47.1 ησαμενους": "ησα", "Polyb. 38.21.1 εγων": "λέγων", "Polyb. 38.21.1 καλλιον": "καλλιο",
  },
  TAG_PATCHES: {
    "Polyb. 3.29.4 συμμάχοις": [{ lemma: "σύμμαχος", postag: "a-p---md-" }],
    "Polyb. 6.9.11 δὲ": [{ lemma: "δέ", postag: "g--------" }],
    "Polyb. 6.15.10 δὲ": [{ lemma: "δέ", postag: "g--------" }],
    "Polyb. 29.12.6 ἡμεῖσ": [{ lemma: "ἐγώ", postag: "p-p---cn-" }],
    "Polyb. 38.21.1 και": [{ lemma: "καί", postag: "c--------" }],
    "Polyb. 22.16.1 ονων": [], "Polyb. 22.16.1 και": [{ lemma: "καί", postag: "c--------" }], "Polyb. 21.47.1 ησαμενους": [],
    // What the lacunae of damaged passages leave of words.
    "Polyb. 38.21.1 τινοραν": [], "Polyb. 38.21.1 επια": [], "Polyb. 38.21.1 καλλιον": [],
    "Polyb. 22.16.1 π": [], "Polyb. 22.16.1 νους": [], "Polyb. 22.16.1 υπ": [], "Polyb. 22.16.1 ανουστατου": [],
    "Polyb. 22.16.1 ορ": [], "Polyb. 22.16.2 ς": [], "Polyb. 29.12.10 οιονειτ": [], "Polyb. 38.20.11 τοεινε":
    [], "Polyb. 38.20.11 ουτειλασα": [],
    "Polyb. 1.2.8 μεντολαδιατ": [], "Polyb. 12.25d.3 εμαι": [], "Polyb. 12.25k.9 μενον": [],
    "Polyb. 21.32c.4 περιεβα": [], "Polyb. 21.40.1 η": [], "Polyb. 21.40.1 π": [], "Polyb. 21.40.1 διετεοι": [],
    "Polyb. 21.47.1 ναρ": [], "Polyb. 21.47.1 στρατιω": [], "Polyb. 21.47.1 κα": [], "Polyb. 21.47.1 φυλα": [],
    "Polyb. 21.47.1 βαιν": [], "Polyb. 21.47.1 εστινν": [], "Polyb. 21.47.1 ν": [],
    "Polyb. 21.47.1 εναιρομν": [], "Polyb. 22.16.1 σασθαι": [], "Polyb. 22.16.1 ων": [], "Polyb. 22.16.1 ς": [],
    "Polyb. 23.12.6 Μετ": [], "Polyb. 29.12.7 ε": [], "Polyb. 29.12.7 οῦ": [], "Polyb. 36.17.13 γεύ": [],
    "Polyb. 36.17.13 φιλ": [], "Polyb. 36.17.13 πρεξετοι": [], "Polyb. 36.17.13 διῄτ": [],
    "Polyb. 36.17.13 ἀνφρ": [], "Polyb. 36.17.13 βασι": [], "Polyb. 36.17.13 εχῶς": [],
    "Polyb. 36.17.13 αι": [], "Polyb. 36.17.13 ὑβρίζ": [], "Polyb. 36.17.13 βρ": [], "Polyb. 36.17.13 ἀδικ": [],
    "Polyb. 38.3.8 εῖς": [], "Polyb. 38.3.11 στέ": [], "Polyb. 38.3.11 δντες": [], "Polyb. 38.3.11 ἐθελο": [],
    "Polyb. 38.20.11 γε": [], "Polyb. 38.20.11 δ": [], "Polyb. 38.20.11 φυλαοι": [],
    "Polyb. 38.20.11 δεγεπονειδιστωςηδε": [], "Polyb. 38.20.11 ρω": [], "Polyb. 38.20.11 κα": [],
    "Polyb. 38.20.11 επωλενων": [], "Polyb. 38.20.11 τοσ": [], "Polyb. 38.20.11 νον": [],
    "Polyb. 38.20.11 υ": [], "Polyb. 38.20.11 πο": [], "Polyb. 38.20.11 αυτοισα": [], "Polyb. 38.20.11 η": [],
    "Polyb. 38.20.11 ας": [], "Polyb. 38.20.11 ν": [], "Polyb. 38.20.11 διαμ": [], "Polyb. 38.21.1 χ": [],
    "Polyb. 38.21.1 επεισαγαγοδε": [], "Polyb. 38.21.1 της": [], "Polyb. 38.21.1 επειμιαν": [],
    "Polyb. 38.21.1 παρ": [], "Polyb. 38.21.1 δινι": [], "Polyb. 38.21.1 τὸ": [], "Polyb. 38.21.1 ευρων": [],
    "Polyb. 38.21.1 ουτ": [],
  },
  LEMMA_FIXES: {
    "Πύλης": "Πύλαι", "χει": "χειρισμός",
    "μέγῃ’": "μέγας",
    "εἴωθα": "ἔθω", "συστραεύω": "συστρατεύω", "τοιγαροῦν": "τοιγάρ", "προνοοῦμαι": "προνοέω",
    "τηλίκαυτος": "τηλικοῦτος", "μεταμελέω": "μεταμέλομαι", "μεταμελέομαι": "μεταμέλομαι", "παρασχάω": "παρέχω",
    "ἀποκλῄζω": "ἀποκλείω", "μετεπιμελέομαι": "μεταμέλομαι", "ἐπίχειρα": "ἐπίχειρον", "δεκαδύο": "δώδεκα",
    "συγκλῄζω": "συγκλείω", "παρανοχλέω": "παρενοχλέω", "ἱκετηρία": "ἱκετήριος", "δεκαπέντε": "πεντεκαίδεκα",
    "ἐπικυλίω": "κυλίνδω", "καταφορεύω": "καταπορεύομαι", "φεψάλυξ": "φέψαλος", "ἐμπιπράω": "ἐμπίμπρημι",
    "καταπροίημι": "καταπροΐεμαι", "τράνς": "τρανής", "κρεαφαγεῖν": "κρεοφαγέω", "διΐληψις": "διάληψις",
    "’κ́ες": "ἐκεῖνος", "συμπεριένειμι": "συμπεριφέρω", "ἐξηρτύω": "ἐξαρτύω", "ἀντεφέζομαι": "ἀντιπίπτω",
    "ἀναθετέω": "ἀνατίθημι", "κεχΐιριμι": "χειρίζω", "συμμίχω": "συμμίγνυμι", "διακλῄζω": "διακλείω",
    "ὀίζω": "οἴομαι", "ἀπολόω": "ἀπόλλυμι", "χειρίω": "χειρίζω", "τοιγαροῦνέ": "τοιγάρ", "ἀφρίστημι": "ἀφίστημι",
    "αὔθαδες": "αὐθάδης", "ἑπτακαιδεκαέτηʹ": "ἑπτακαιδεκαέτης", "ἐξανεγκέω": "ἐκφέρω",
    "ἐγχωστίθημι": "ἐγχώννυμι", "χωστίθημι": "χώννυμι", "ἀφεταί": "ἀφέτης", "ἀπελλ́γω": "ἀπολείπω",
    "κία": "κίων", "συνυποδεικτέον": "συνυποδείκνυμι", "φιλαπεχθής": "φιλαπεχθήμων", "ἄτταλος": "Ἄτταλος",
    "ὑποθ́ψσκω": "ὑποτύφω", "πρασηρεικότω": "προσερείδω", "καταπεριίημι": "καταπερίειμι",
    "δυσμύριοι": "δισμύριοι", "ἱέρων": "Ἱέρων", "στλύππιον": "στυππεῖον", "δεκατέσσαρος": "τεσσαρεσκαίδεκα",
    "ἕκκαιδεκαπηχος": "ἑκκαιδεκάπηχυς", "ὀκάπηχος": "ὀκτάπηχυς", "μητα": "μηδέ", "δυσηρεστέω": "δυσαρεστέω",
    "ὀλυμπιάδος": "Ὀλυμπιάς", "ἐνδίδημι": "ἐνδίδωμι", "φοινικιοῦς": "φοινικοῦς", "ἀπακτείνω": "ἀποκτείνω",
    "μολίβδινος": "μολύβδινος", "προυφαίνω": "προφαίνω", "διεμπίτνω": "διεμπίπτω", "παρῳχακίσκω": "παροίχομαι",
    "καταντίπεραν": "καταντιπέρας", "ἀπικτάσκω": "ἀποκτείνω", "ψυγαγωγέω": "ψυχαγωγέω",
    "δυσηρεστάομαι": "δυσαρεστέω", "κά̓κες": "ἐκεῖνος", "παλαία": "παλαιός", "πιστευτέος": "πιστεύω",
    "παραλείβω": "παραλείπω", "βυβλιακός": "βιβλιακός", "τεταρφῄσκω": "τρέφω", "ζανκάνω": "ζάω",
    "ἀναλανθάνω": "ἀληθής", "πηρασχίστος": "παρασχίστης", "η̅": "ἤ", "προνοόω": "προνοέω",
    "έ̔πτακαιδεκαετος": "ἑπτακαιδεκαέτης", "ἐπανακέω": "ἐπανήκω", "ἐμπεπτωκεπ́ω": "ἐμπίπτω",
    "ἁκεῖνος": "ἐκεῖνος", "ρισμός": "ὁρισμός", "ὀκταρέω": "ὀκτήρης", "ἑπταρέω": "ἑπτήρης",
    "ἔμπρωρρος": "ἔμπρῳρος", "συμμεμιχ́ημι": "συμμίγνυμι", "ἐπείτοι": "ἐπεί", "κηπίων": "κηπίον",
    "ἀναζύχω": "ἀναζεύγνυμι", "τογιθλίσφω": "θλίβω", "προεμπίτνω": "προεμπίπτω", "εἰσένειμι": "εἰσφέρω",
    "κατάπειμι": "καταπίνω", "ἀντικαθιστάω": "ἀντικαθίστημι", "ἀπoδηλόω": "ἀποδηλόω", "τοε": "ὁ",
    "δημότις": "δημότης", "καλοκαγαθία": "καλοκἀγαθία", "βυβλίδιον": "βιβλίδιον", "δαμιουργός": "δημιουργός",
    "ἐκκλῄζω": "ἐκκλείω", "οἰκονέω": "οἰκονομέω", "πεντηκοντηρικός": "πεντηκόντορος", "κεχιγιιρίτκω": "χειρίζω",
    "ἀχαϊκός": "Ἀχαιϊκός", "ὁπουδήποτε": "ὅπου", "προέομαι": "προΐημι", "ἀντωφθαλμίσκω": "ἀντοφθαλμέω",
    "ἐνδεικ́ομαι": "ἐνδείκνυμι", "ἐπιτογιτράσφω": "ἐπιτρέφω", "θύρετρον": "θύρετρα",
    "ἐπιστολίαγραφος": "ἐπιστολαγράφος", "ἐπίτινα": "ἐπί", "ᾨκοδομάω": "οἰκοδομέω", "φιλαπεχθός": "φιλαπεχθήμων",
    "προυπέχω": "προϋπισχνέομαι", "φιλαπεχθῶς": "φιλαπεχθήμων", "παραπετάζω": "παραπέτασμα",
    "ἀπανακέω": "ἀπαντάω", "ὁμιχλόδερος": "ὀμιχλώδης", "συσταλάω": "συστέλλω", "ταυτολογέω": "ταὐτολογέω",
    "ἅπαντε": "ἅπας", "το": "ὁ", "ἀτ": "ἅτε", "σύμμεμιχεμι": "συμμίγνυμι", "μαχέομαι": "μάχομαι",
    "περπετεία": "περιπέτεια", "μηθενός": "μηδείς",
  },
  NO_ENTRY: {
    "ϛʹ": "a numeral",
    "εἰδεχθής": "ugly to look at", "ἀντιπερισπάω": "to draw off by a diversion",
    "καθοπλισμός": "arming, equipment", "ληʹ": "a numeral", "ιβʹ": "a numeral",
    "συναποχωρέω": "to withdraw together", "κατανίστημι": "to rise up against", "μεσόγαια": "the inland parts",
    "δυσηνάγνωστος": "hard to read", "συνεξίστημι": "to stir up or be stirred up together",
    "σιτοβόλιον": "a granary", "καινοποιΐα": "innovation", "ἐπιπολαστικός": "on the surface, superficial",
    "πολιδυνάστης": "one of many petty rulers", "λό": "a broken word in a damaged passage",
    "γος": "a broken word in a damaged passage", "προπεριλαμβάνω": "to surround beforehand",
    "πρίγκιψ": "one of the principes, the second line of the Roman legion",
    "δεκουρίων": "a decurion, a Roman cavalry officer",
    "πραίφεκτος": "a prefect, an officer of Rome’s allied troops",
    "ἐκτραορδινάριος": "one of the extraordinarii, picked allied troops of a Roman army", "ηʹ": "a numeral",
    "πρεπίος": "a proper name", "ιαʹ": "a numeral", "ιγʹ": "a numeral",
    "βίαχον": "a place in Bruttium or Sicily", "ιϚʹ": "a numeral", "ιηʹ": "a numeral",
    "σάλιος": "one of the Salii, the leaping priests of Mars at Rome",
    "πεντηκοντακισμύριοι": "five hundred thousand", "μʹ": "a numeral", "ρʹ": "a numeral",
    "προσδιαμαρτύρομαι": "to protest further", "ἀφρακτίτης": "one of the men of the undecked ships",
    "διοικονομέω": "to manage throughout", "προνύσσω": "to goad forward",
    "λιβέρτος": "a freedman (Latin libertus)", "λίβερτος": "a freedman (Latin libertus)",
    "ἀμαράκιν": "of marjoram", "ἐνθουσίασις": "inspiration, enthusiasm",
  },
  // Words GLAUx's text passes over (Stephanus of Byzantium on Atella) or runs into the next.
  MISSING: {
    "Polyb. 6.2.9 καὶ": { lemma: "καί", postag: "c--------" }, // GLAUx has it after πρὸς
    "Polyb. 6.9.11 τὸ": { lemma: "ὁ", postag: "l-s---nn-" },
    "Polyb. 6.15.10 τὸ": { lemma: "ὁ", postag: "l-s---nn-" },
    "Polyb. 9.9.10a τὸ": { lemma: "ὁ", postag: "l-s---nn-" },
    "Polyb. 9.9.10a ἐθνικὸν": { lemma: "ἐθνικός", postag: "a-s---nn-" },
    "Polyb. 9.9.10a Ἀτελλανός": { lemma: "Ἀτελλανός", postag: "a-s---mn-" },
    "Polyb. 9.9.10a ὡς": { lemma: "ὡς", postag: "d--------" },
    "Polyb. 9.9.10a Πολύβιος": { lemma: "Πολύβιος", postag: "n-s---mn-" },
    "Polyb. 9.9.10a ἐνάτῃ": { lemma: "ἔνατος", postag: "a-s---fd-" },
    "Polyb. 9.9.10a Ἀτελλανοὶ": { lemma: "Ἀτελλανός", postag: "a-p---mn-" },
    "Polyb. 9.9.10a παρέδοσαν": { lemma: "παραδίδωμι", postag: "v3paia---" },
    "Polyb. 9.9.10a αὑτούσʼ": { lemma: "ἑαυτοῦ", postag: "p-p---ma-" },
  },
  EXTRA: {
    "Polyb. 6.2.9 καὶ": "printed before πρὸς, not after it",
    "Polyb. 7.14d.1 τὴν#2": "not printed",
  },
  // Paton counts these sections one short.
  SECTION_NUMBERS: {
    "Polyb. 2.23.11": "10", "Polyb. 2.23.12": "11", "Polyb. 2.23.13": "12", "Polyb. 2.23.14": "13",
    "Polyb. 14.12.5": "6",
  },
  // LacusCurtius sets these sections' numbers late or early, or not at all.
  ENGLISH_SPLITS: {
    "Polyb. 6.19.3": "all of whom are employed in naval", "Polyb. 6.19.4": "No one is eligible for any political office",
    "Polyb. 6.40.6": "and it is followed by the second legion", "Polyb. 9.1.5": "As I have confined my attention", "Polyb. 38.16.11": "but I think that as the", "Polyb. 8.12.2": "It was not long before through",
    "Polyb. 1.78.6": "The Carthaginians looked on in mixed", "Polyb. 1.51.5": "For if any ships found themselves",
    // A sentence or clause the edition's section marks leave with the neighbour.
    "Polyb. 1.39.6": "As they were rashly crossing the", "Polyb. 34.11.4": "Polybius in his Thirty-Fourth Book says",
    "Polyb. 16.12.3": "It is reported and believed that", "Polyb. 28.13.6": "but Polybius remained and assisted in",
    "Polyb. 1.70.3": "The Libyans, however, had not yet", "Polyb. 29.13.2": "Having put to death his brother",
    "Polyb. 36.16.5": "At the age of ninety, the", "Polyb. 20.10.11": "He said that he and the",
    "Polyb. 12.11.8": "Timaeus says that the worst vice", "Polyb. 3.53.8": "for the enemy never dared to",
    "Polyb. 5.47.4": "But Molon now, either as a", "Polyb. 3.11.1": "but the anecdote I am about",
    "Polyb. 4.43.1": "The channel connecting the Pontus and", "Polyb. 21.44.3": "He then sent dispatches to Quintus",
    "Polyb. 4.14.9": "what follows falls in the 140th.", "Polyb. 27.15.15": "He resolved, in consequence, to take",
    "Polyb. 2.24.9": "In Rome itself there was a", "Polyb. 2.33.5": "Upon the Gauls slashing first at",
    "Polyb. 18.39.2": "For it was the spark of", "Polyb. 12.6a.2": "For it is foolish to suppose",
    "Polyb. 29.3.5": "The envoys started at once, and", "Polyb. 1.11.13": "Leading out his forces he drew",
    "Polyb. 3.8.11": "for so far were they from", "Polyb. 11.12.7": "Machanidas, when he saw this, was",
    "Polyb. 11.28.7": "Yes, that, I think, would have", "Polyb. 14.4.5": "and, therefore, this being his purpose",
    "Polyb. 1.74.6": "Many of them were mangled and", "Polyb. 30.2.5": "while as to the future he",
    "Polyb. 1.51.3": "but the Carthaginians gradually began to", "Polyb. 12.25f.7": "For where they give a summary",
    "Polyb. 9.28.2": "There was once a group of", "Polyb. 1.51.4": "They much surpassed the Romans in",
    "Polyb. 23.5.14": "However, he appeared now in Greece", "Polyb. 1.39.4": "However, as the tide unexpectedly rose",
    "Polyb. 5.52.3": "Advancing hence and marching continuously for", "Polyb. 2.9.8": "Upon this the Corcyreans, in the",
    "Polyb. 7.14.1": "so that there is not a", "Polyb. 30.3.8": "It is difficult to state what",
    "Polyb. 18.45.7": "But Flamininus, moving from Elatea with", "Polyb. 23.5.13": "He then for a time appeared",
    "Polyb. 3.46.1": "The way they got the elephants", "Polyb. 1.38.5": "The Romans, on receiving full information",
    "Polyb. 30.3.6": "But when, after receiving all these", "Polyb. 3.26.4": "and the Carthaginians from the whole of Italy",
    "Polyb. 2.49.2": "For it was perfectly evident to", "Polyb. 1.81.10": "Of such a condition the origin",
    "Polyb. 1.27.10": "When the Carthaginians thought they had", "Polyb. 38.17.2": "He had previously circulated a report",
    "Polyb. 3.29.3": "for there was no conditioning clause", "Polyb. 4.27.4": "When the Lacedaemonians gained possession of",
    "Polyb. 6.23.9": "Of the stout ones some are", "Polyb. 14.10.4": "The Carthaginians had got ready in",
    "Polyb. 27.3.3": "For Hagesilochus, their prytanis, a man", "Polyb. 3.61.5": "Publius had very much the same",
    "Polyb. 36.9.12": "For, they said, if before the", "Polyb. 9.7.2": "and most important of all",
    "Polyb. 15.10.5": "Now that Fortune offers us a", "Polyb. 2.60.5": "for not only did they inflict",
    "Polyb. 3.58.3": "We must therefore by no means", "Polyb. 18.32.4": "For either in following up a",
    "Polyb. 1.17.6": "Meanwhile the Roman Consuls who had",
    "Polyb. 1.36.3": "for brilliant and exceptional",
    "Polyb. 2.43.5": "In the same term of office", "Polyb. 2.43.6": "These events took place",
    "Polyb. 2.43.7": "Having in so short a space",
    "Polyb. 2.61.6": "praise and honourable mention",
    "Polyb. 3.33.10": "Iberian Oretes", "Polyb. 3.33.11": "a popular appellation",
    "Polyb. 3.72.9": "while he divided his cavalry", "Polyb. 3.72.10": "Tiberius now recalled",
    "Polyb. 3.72.11": "He drew up his infantry",
    "Polyb. 5.34.4": "showing himself as regards",
    "Polyb. 5.84.3": "The way in which these animals", "Polyb. 5.84.4": "and then, when he has once",
    "Polyb. 14.9.10": "They also advised", "Polyb. 14.9.11": "There were several debates",
    "Polyb. 18.50.2": "Their arrival was at once", "Polyb. 18.50.3": "Hegesianax and Lysias",
    "Polyb. 18.50.4": "In the unofficial interviews", "Polyb. 18.50.5": "For Lucius Cornelius",
    "Polyb. 20.6.3": "the populace thus learning",
    // Here the page's numbers stand a clause or a sentence off.
    "Polyb. 1.4.2": "Indeed it was this chiefly that invited", "Polyb. 1.27.4": "and reached shoreward", "Polyb. 1.27.5": "Their right wing was under",
    "Polyb. 1.29.6": "The Romans, after making themselves masters",
    "Polyb. 1.37.4": "for the captains had repeatedly urged", "Polyb. 1.48.4": "who approved it and made all",
    "Polyb. 1.58.4": "However, here again both sides", "Polyb. 1.70.4": "This aroused their anger",
    "Polyb. 1.74.8": "he took no precaution", "Polyb. 2.12.6": "for the Illyrians were not then",
    "Polyb. 2.14.2": "I think the story is not only", "Polyb. 2.23.14": "but every man considered",
    "Polyb. 2.35.6": "that those who live after us", "Polyb. 2.39.10": "for they were then almost",
    "Polyb. 2.58.11": "so that had they suffered", "Polyb. 2.61.3": "as if it were rather the proper",
    "Polyb. 2.62.8": "from which it would seem", "Polyb. 3.8.4": "upon which Hasdrubal",
    "Polyb. 3.60.4": "many having fallen into", "Polyb. 3.68.10": "some of them putting down",
    "Polyb. 3.82.11": "and had also observed a position", "Polyb. 4.8.12": "I say this in order that",
    "Polyb. 4.24.9": "He himself broke up his camp", "Polyb. 4.44.2": "but nevertheless it is not easy",
    "Polyb. 4.52.9": "Prusias is to compel any", "Polyb. 4.65.11": "and surrounding the harbour",
    "Polyb. 5.5.6": "but to sail back again", "Polyb. 5.19.3": "and contains a temple of Apollo",
    "Polyb. 5.71.8": "After this they kept delivering", "Polyb. 5.98.4": "For in such enterprises it is not",
    "Polyb. 6.4.6": "the three above mentioned which", "Polyb. 6.11.8": "and if he finds any falsehood",
    "Polyb. 6.24.9": "They wish the centurions", "Polyb. 6.33.6": "Each of these maniples in turn",
    "Polyb. 6.33.9": "the task is a light one", "Polyb. 6.46.2": "to the extent of their power",
    "Polyb. 6.46.11": "and I will now give my reasons", "Polyb. 8.19.9": "ordering one of his friends",
    "Polyb. 8.37.11": "and when they reached Hexapyli", "Polyb. 11.4.1": "“I consider, men of Aetolia",
    "Polyb. 11.20.8": "but leaving the actual fighting", "Polyb. 11.24.2": "As for the infantry the wings",
    "Polyb. 11.30.4": "a common assurance that no one", "Polyb. 12.15.9": "Regarding all this a historian",
    "Polyb. 12.27a.4": "but in some matters we know", "Polyb. 15.25.21": "by appointing from the body",
    "Polyb. 15.27.11": "without saying a word", "Polyb. 16.5.3": "but finally Autolycus",
    "Polyb. 16.20.6": "as I do not think it right", "Polyb. 18.9.5": "but if possible to come to an agreement",
 "Polyb. 21.22.2": "After him they wished",
    "Polyb. 21.32.10": "each of more than twelve", "Polyb. 21.41.7": "and replied to the Gauls",
    "Polyb. 22.8.2": "to which it was to be applied", "Polyb. 23.5.17": "they replied that they would do so",
    "Polyb. 23.10.9": "referring chiefly to Admetus", "Polyb. 29.24.14": "but the favours which the Achaeans",
    "Polyb. 30.16.2": "They also set free Menalcidas", "Polyb. 30.19.17": "whom they dismissed with ambiguous",
    "Polyb. 30.30.3": "and to weaken by every means", "Polyb. 30.31.15": "you who are considered",
    "Polyb. 31.20.2": "They all entered the house", "Polyb. 31.30.3": "nor depriving the man himself",
    "Polyb. 33.10.10": "but arriving after all was over", "Polyb. 34.3.12": "And what happens in the island",
    "Polyb. 34.7.6": "Again, he is right", "Polyb. 34.7.11": "and Polybius has given a better",
    "Polyb. 36.1.4": "but it will now be made clear", "Polyb. 36.10.2": "As for the false Philip",
    "Polyb. 38.10.9": "not only as the proverb",
  },
  ENGLISH_JOINS: {
    "Polyb. 3.50.9": "printed with section 8", "Polyb. 10.11.9": "printed with section 8",
    ...Object.fromEntries(["30.26.6", "30.26.7", "30.26.8", "30.26.9"].map((s) => [`Polyb. ${s}`, "printed with section 5"])),
    "Polyb. 33.2.10": "of the same passage as section 9",
    ...Object.fromEntries(["34.15.2", "34.15.3", "34.15.4", "34.15.5", "34.15.6", "34.15.7", "34.15.8", "34.15.9",
      "34.16.2", "34.16.3"].map((s) => [`Polyb. ${s}`, "a Latin passage of the same chapter"])),
    "Polyb. 27.12.2": "printed with section 1", "Polyb. 27.12.3": "printed with section 1",
  },
  SKIPPED: {},
  ENGLISH_ONLY: {
    "Polyb. 30.26.5": "Perseus's Greek stops at section 3",
    "Polyb. 33.2.1": "from Aulus Gellius, in Latin", "Polyb. 33.2.9": "from Aulus Gellius, in Latin",
    "Polyb. 34.15.1": "from the elder Pliny, in Latin", "Polyb. 34.16.1": "from the elder Pliny, in Latin",
  },
};
