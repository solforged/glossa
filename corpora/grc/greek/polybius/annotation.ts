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
