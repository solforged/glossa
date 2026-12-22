// Citations as dictionaries and translators' notes print them ("A. Ag. 16", "Cic. Sen. 4, 12", "Gn 12:6",
// "Iliade, XXIII, 221"), and as the library's own names and notes print them ("Vsp 25", "Muq. 1.6.2"), read as a
// passage of a text in the library. This file maps each source's abbreviations and numbering to a catalogue
// abbreviation; cite.ts says whether the passage exists. A wrong link is worse than none, so whatever leaves the work
// or the number in doubt is left as text.

import { abbrNumber, abbrStem, resolveCite, roman, type CiteWork } from "./cite";
import { unescapeHtml } from "./entry-html";

/** Whose abbreviations a text uses: LSJ's, Lewis & Short's, BDB's, those of running prose, or Bellows's notes. */
export type CiteStyle = "lsj" | "lewis" | "bdb" | "prose" | "edda";

/** A citation in a text: the words that cite, and the passage they name before anyone has checked that it exists. */
export interface Citation {
  start: number;
  end: number;
  reader: string;
  /** A catalogue abbreviation without its number, naming the works `locator` is read in. */
  stem: string;
  locator: string;
  /** The locator without its section, for a text printed a chapter to a row ("Sall. C. 57, 3" is in chapter 57). */
  chapter?: string;
  /** A stanza numbered as Bellows numbers it, which is not always the original's number. */
  bellows?: true;
}

const DICT_STYLES: Readonly<Record<string, CiteStyle>> = { grc: "lsj", lat: "lewis", hbo: "bdb" };

export const dictStyle = (packCode: string): CiteStyle => DICT_STYLES[packCode] ?? "prose";

export const noteStyle = (readerId: string): CiteStyle => (readerId === "edda" ? "edda" : "prose");

/** A note's words, block elements apart and markup gone. */
export const htmlText = (html: string): string =>
  unescapeHtml(html.replace(/<\/?(?:p|div|li|br|section|tr|td|th|h\d|blockquote|ul|ol|table)\b[^>]*>/g, "\n").replace(/<[^>]+>/g, ""));

/**
 * How a work is numbered where it is cited: the parts a citation must have, a page letter it needs, and what of the
 * parts the library keeps (null when they name a passage it does not hold).
 */
interface Form {
  min: number;
  max: number;
  page?: "stephanus" | "bekker";
  read?: (parts: readonly string[]) => readonly string[] | null;
  /** Chapter and verse stand with a colon (BDB). */
  colon?: boolean;
  /** A book of one chapter is cited by verse alone. */
  oneChapter?: boolean;
  /** Printed (mostly) a chapter to a row, so that a section is found in its chapter. */
  chapterRows?: boolean;
}

const LINE: Form = { min: 1, max: 1 };
const TWO: Form = { min: 2, max: 2 };
const BOOK_CHAPTER: Form = { min: 2, max: 3 };
const CHAPTER: Form = { min: 1, max: 2 };
const CHAPTER_ROWS: Form = { ...CHAPTER, chapterRows: true };
const SECTIONS_OF_THREE: Form = { min: 2, max: 3 };
const PAGE: Form = { min: 1, max: 2, page: "stephanus" };
const BEKKER: Form = { min: 1, max: 1, page: "bekker" };
/** Cicero by chapter and section: the section alone numbers the text. */
const CICERO: Form = { min: 2, max: 2, read: (p) => [p[1]!] };
/** Catilinarians by speech, chapter and section. */
const SPEECHES: Form = { min: 3, max: 3, read: (p) => [p[0]!, p[2]!] };
const FIRST_SPEECH: Form = { min: 2, max: 2, read: (p) => (p[0] === "1" ? [p[1]!] : null) };
const ATH_POL: Form = { min: 1, max: 2, read: (p) => [p[0]!] };

interface Work {
  reader: string;
  stem: string;
  form: Form;
  author?: string;
  /** The author's one work, so that "id. 2, 4" after it is the same text. */
  self?: boolean;
}

/** Names by style, "|"-separated; one marked "=" stands without its author. */
interface Names {
  lsj?: string;
  lewis?: string;
  bdb?: string;
  prose?: string;
  edda?: string;
}

const AUTHORS: Readonly<Record<string, Names>> = {
  polybius: { lsj: "Plb.", lewis: "Polyb.", prose: "Polyb.|Polybius|Polybe" },
  arrian: { lsj: "Arr.", lewis: "Arr.", prose: "Arr.|Arrian|Arrien" },
  homer: { lsj: "Hom.", lewis: "Hom.", prose: "Hom.|Homer|Homère" },
  hesiod: { lsj: "Hes.", lewis: "Hes.", prose: "Hes.|Hesiod|Hésiode" },
  aeschylus: { lsj: "A.", lewis: "Aesch.", prose: "Aesch.|Aeschyl.|Aeschylus|Aeschylos|Æsch.|Äsch.|Aischyl.|Aischylos|Eschyle" },
  sophocles: { lsj: "S.", lewis: "Soph.", prose: "Soph.|Sophocl.|Sophocles|Sophokles|Sophocle" },
  euripides: { lsj: "E.", lewis: "Eur.", prose: "Eur.|Eurip.|Euripides|Euripide" },
  plato: { lsj: "Pl.", lewis: "Plat.", prose: "Pl.|Plat.|Plato|Platon" },
  aristotle: { lsj: "Arist.", lewis: "Arist.|Aristot.", prose: "Arist.|Aristot.|Aristotle|Aristoteles|Aristote" },
  xenophon: { lsj: "X.", lewis: "Xen.", prose: "Xen.|Xenoph.|Xenophon|Xénophon" },
  pindar: { lsj: "Pi.", lewis: "Pind.", prose: "Pind.|Pindar|Pindare" },
  plutarch: { lsj: "Plu.", lewis: "Plut.", prose: "Plut.|Plutarch|Plutarque" },
  lucian: { lsj: "Luc.", prose: "Luc.|Lucian|Lucien" },
  epictetus: { lsj: "Arr.Epict.|Epict.", lewis: "Epict.", prose: "Arr. Epict.|Epict.|Epictetus|Épictète" },
  josephus: { lsj: "J.", lewis: "Joseph.|Jos.", prose: "Jos.|Joseph.|Josephus|Josèphe" },
  septuagint: { lsj: "LXX" },
  vulgate: { lewis: "Vulg." },
  vergil: { lewis: "Verg.|Virg.", prose: "Verg.|Virg.|Vergil|Virgil|Virgile" },
  horace: { lewis: "Hor.", prose: "Hor.|Horat.|Horace|Horaz" },
  ovid: { lewis: "Ov.", prose: "Ov.|Ovid|Ovide" },
  cicero: { lewis: "Cic.", prose: "Cic.|Cicero|Cicéron" },
  caesar: { lewis: "Caes.", prose: "Caes.|Cäs.|Cæs.|Caesar|César|Cäsar" },
  sallust: { lewis: "Sall.", prose: "Sall.|Sallust|Salluste" },
  seneca: { lewis: "Sen.", prose: "Sen.|Seneca|Sénèque" },
  tacitus: { lewis: "Tac.", prose: "Tac.|Tacit.|Tacitus|Tacite" },
  augustine: { lewis: "Aug.|August.", prose: "Aug.|August.|Augustine|Augustin" },
  "gregory of tours": { lewis: "Greg. Tur.", prose: "Greg. Tur.|Gregory of Tours|Grégoire de Tours|Grég. de Tours|Gregor. Tur.|Gregor von Tours" },
};

const WORKS: (readonly [work: Work, names: Names])[] = [];

function add(reader: string, stem: string, form: Form, names: Names, author?: string, self?: boolean): void {
  WORKS.push([{ reader, stem, form, ...(author ? { author } : {}), ...(self ? { self } : {}) }, names]);
}

const greek = (stem: string, form: Form, names: Names, author?: string, self?: boolean) => add("greek", stem, form, names, author, self);
const latin = (stem: string, form: Form, names: Names, author?: string, self?: boolean) => add("latin", stem, form, names, author, self);

// Homer and the archaic poets
greek("Il.", TWO, { lsj: "=Il.", lewis: "=Il.", prose: "=Il.|=Iliad|=Ilias|=Iliade" }, "homer");
greek("Od.", TWO, { lsj: "=Od.", lewis: "=Od.", prose: "=Od.|=Odyss.|=Odyssey|=Odyssee|=Odyssée" }, "homer");
greek("Op.", LINE, { lsj: "Op.", lewis: "Op.", prose: "Op.|Op. et D.|WD|W. D.|Works and Days|Erga" }, "hesiod");
greek("Theog.", LINE, { lsj: "Th.", lewis: "Th.|Theog.", prose: "Th.|Theog.|Theogony|Theogonie|Théogonie" }, "hesiod");
greek("h.Cer.", LINE, { lsj: "=h.Cer.", prose: "=h. Cer.|=h. in Cer.|=Hymn to Demeter" }, "homer");
greek("h.Merc.", LINE, { lsj: "=h.Merc.", prose: "=h. Merc.|=h. in Merc.|=Hymn to Hermes" }, "homer");
greek("h.Ven.", LINE, { lsj: "=h.Ven.", prose: "=h. Ven.|=h. in Ven.|=Hymn to Aphrodite" }, "homer");
for (const [stem, lsj, prose] of [
  ["O.", "O.", "O.|Ol.|Olymp.|Olympian|Olympiques"],
  ["P.", "P.", "P.|Py.|Pyth.|Pythian|Pythiques"],
  ["N.", "N.", "N.|Nem.|Nemean|Néméennes"],
  ["I.", "I.", "I.|Isth.|Isthm.|Isthmian|Isthmiques"],
] as const) greek(stem, TWO, { lsj, lewis: prose, prose }, "pindar");
greek("Theoc.", TWO, { lsj: "=Theoc.", lewis: "=Theocr.", prose: "=Theoc.|=Theocr.|=Theocritus|=Theokrit|=Théocrite" }, "theocritus", true);

// Drama
for (const [author, stem, lsj, prose] of [
  ["aeschylus", "Aesch. Pers.", "Pers.", "Pers.|Persae|Persians|Perser|Perses"],
  ["aeschylus", "Aesch. Ag.", "Ag.", "Ag.|Agam.|Agamemnon"],
  ["aeschylus", "Aesch. Cho.", "Ch.", "Ch.|Cho.|Choeph.|Choephori|Choephoroe|Choéphores"],
  ["aeschylus", "Aesch. Eum.", "Eu.", "Eu.|Eum.|Eumen.|Eumenides|Euménides"],
  ["aeschylus", "[Aesch.] PV", "Pr.", "PV|P. V.|Pr.|Prom.|Prometheus|Prométhée"],
  ["sophocles", "Soph. Trach.", "Tr.", "Tr.|Trach.|Trachin.|Trachiniae|Trachinierinnen|Trachiniennes"],
  ["sophocles", "Soph. Aj.", "Aj.", "Aj.|Ajax"],
  ["sophocles", "Soph. El.", "El.", "El.|Electr.|Electra|Elektra|Électre"],
  ["sophocles", "Soph. Ant.", "Ant.", "Ant.|Antig.|Antigone"],
  ["sophocles", "Soph. OT", "OT", "OT|O. T.|Oed. T.|Oed. Tyr.|Oed. R.|Oed. Rex|O. R.|Oedipus Tyrannus|Oedipus Rex"],
  ["sophocles", "Soph. Phil.", "Ph.", "Ph.|Phil.|Philoct.|Philoctetes|Philoktet|Philoctète"],
  ["sophocles", "Soph. OC", "OC", "OC|O. C.|Oed. C.|Oed. Col.|Oedipus Coloneus|Oedipus at Colonus"],
  ["euripides", "Eur. Med.", "Med.", "Med.|Medea|Médée"],
  ["euripides", "Eur. Hipp.", "Hipp.", "Hipp.|Hippol.|Hippolytus|Hippolyte"],
  ["euripides", "Eur. Tro.", "Tr.", "Tr.|Tro.|Troad.|Troades|Troiades|Troerinnen|Troyennes"],
  ["euripides", "Eur. Ba.", "Ba.", "Ba.|Bacch.|Bacchae|Bakchen|Bacchantes"],
] as const) greek(stem, LINE, { lsj, lewis: prose, prose }, author);

// Historians
greek("Hdt.", BOOK_CHAPTER, {
  lsj: "=Hdt.", lewis: "=Hdt.|=Herod.", prose: "=Hdt.|=Herod.|=Herodot.|=Herodot|=Herodotus|=Hérodote",
}, "herodotus", true);
greek("Thuc.", BOOK_CHAPTER, {
  lsj: "=Th.", lewis: "=Thuc.|=Thucyd.", prose: "=Thuc.|=Thucyd.|=Thuk.|=Thukyd.|=Thucydides|=Thukydides|=Thucydide",
}, "thucydides", true);
greek("Xen. Hell.", BOOK_CHAPTER, { lsj: "HG", lewis: "H.|Hell.", prose: "HG|Hell.|Hellen.|Hellenica|Helléniques" }, "xenophon");
greek("Xen. Anab.", BOOK_CHAPTER, { lsj: "An.", lewis: "An.|Anab.", prose: "An.|Anab.|Anabasis|Anabase" }, "xenophon");
greek("Polyb.", SECTIONS_OF_THREE, { lsj: "=Plb.", lewis: "=Polyb.", prose: "=Polyb.|=Polybius|=Polybe" }, "polybius", true);
greek("Arr. Anab.", BOOK_CHAPTER, { lsj: "An.", lewis: "An.|Anab.", prose: "An.|Anab.|Anabasis|Anabase" }, "arrian");
greek("Arr. Ind.", CHAPTER, { lsj: "Ind.", lewis: "Ind.", prose: "Ind.|Indica|Indike" }, "arrian");
greek("Diod.", SECTIONS_OF_THREE, {
  lsj: "=D.S.", lewis: "=Diod.", prose: "=Diod.|=Diodor.|=Diodorus|=Diodore|=Diod. Sic.",
}, "diodorus", true);
greek("Strab.", SECTIONS_OF_THREE, { lsj: "=Str.", lewis: "=Strab.", prose: "=Strab.|=Strabo|=Strabon" }, "strabo", true);
greek("Lys.", FIRST_SPEECH, { lsj: "=Lys.", lewis: "=Lys.", prose: "=Lys.|=Lysias" }, "lysias", true);

// Plato: page letters carry the citation, the book (of the Republic, Laws, letters or Alcibiades) is optional.
const DIALOGUES: readonly (readonly [stem: string, lsj: string, prose: string, bare?: string])[] = [
  ["Euthphr.", "Euthphr.", "Euthphr.|Euthyphr.|Euthyph.|Euthyphro", "Euthyphro"],
  ["Ap.", "Ap.", "Ap.|Apol.|Apology|Apologie", "Apol.|Apology"],
  ["Cri.", "Cri.", "Cri.|Crito|Criton", "Crito"],
  ["Phd.", "Phd.", "Phd.|Phaed.|Phaedo|Phédon", "Phaed.|Phaedo"],
  ["Cra.", "Cra.", "Cra.|Crat.|Cratyl.|Cratylus|Cratyle", "Cratyl.|Cratylus"],
  ["Tht.", "Tht.", "Tht.|Theaet.|Theaetetus|Théétète", "Theaet.|Theaetetus"],
  ["Soph.", "Sph.", "Sph.|Sophist|Sophistes|Sophiste", "Sophist"],
  ["Plt.", "Plt.", "Plt.|Polit.|Statesman|Politicus", "Statesman|Politicus"],
  ["Prm.", "Prm.", "Prm.|Parm.|Parmenides|Parménide", "Parm.|Parmenides"],
  ["Phlb.", "Phlb.", "Phlb.|Phil.|Phileb.|Philebus|Philèbe", "Phileb.|Philebus"],
  ["Symp.", "Smp.", "Smp.|Symp.|Sym.|Symposium|Banquet", "Symp.|Symposium"],
  ["Phdr.", "Phdr.", "Phdr.|Phaedr.|Phaedrus|Phèdre", "Phaedr.|Phaedrus"],
  ["Alc.", "Alc.", "Alc.|Alcib.|Alcibiades|Alcibiade"],
  ["Hipparch.", "Hipparch.", "Hipparch.|Hipparchus"],
  ["Amat.", "Amat.", "Amat.|Erast.|Lovers"],
  ["Thg.", "Thg.", "Thg.|Theag.|Theages"],
  ["Chrm.", "Chrm.", "Chrm.|Charm.|Charmides|Charmide", "Charm.|Charmides"],
  ["La.", "La.", "La.|Lach.|Laches|Lachès", "Laches"],
  ["Ly.", "Ly.", "Ly.|Lysis", "Lysis"],
  ["Euthd.", "Euthd.", "Euthd.|Euthyd.|Euthydemus|Euthydème", "Euthyd.|Euthydemus"],
  ["Prt.", "Prt.", "Prt.|Prot.|Protag.|Protagoras", "Protag.|Protagoras"],
  ["Grg.", "Grg.", "Grg.|Gorg.|Gorgias", "Gorg.|Gorgias"],
  ["Men.", "Men.", "Men.|Meno|Menon|Ménon", "Meno"],
  ["Hp. Ma.", "Hp.Ma.", "Hp. Ma.|Hipp. Ma.|Hipp. Mai.|Hipp. Maj.|Hippias Major"],
  ["Hp. Mi.", "Hp.Mi.", "Hp. Mi.|Hipp. Mi.|Hipp. Min.|Hippias Minor"],
  ["Ion", "Ion", "Ion"],
  ["Menex.", "Mx.", "Mx.|Menex.|Menexenus|Menexène", "Menex.|Menexenus"],
  ["Clit.", "Clit.", "Clit.|Clitopho|Cleitophon"],
  ["Resp.", "R.", "R.|Rp.|Resp.|Rep.|Republic|République|Republ.", "Resp.|Rep.|Republic"],
  ["Ti.", "Ti.", "Ti.|Tim.|Timaeus|Timée", "Tim.|Timaeus"],
  ["Criti.", "Criti.", "Criti.|Critias", "Critias"],
  ["Min.", "Min.", "Min.|Minos"],
  ["Leg.", "Lg.", "Lg.|Leg.|Legg.|Laws|Lois|Gesetze", "Leg.|Legg.|Laws"],
  ["Epin.", "Epin.", "Epin.|Epinomis", "Epinomis"],
  ["Ep.", "Ep.", "Ep.|Epp.|Letters|Lettres|Briefe"],
];
for (const [stem, lsj, prose, bare] of DIALOGUES) {
  greek(`Pl. ${stem}`, PAGE, { lsj, lewis: prose, prose }, "plato");
  // A dialogue named alone before a page and letter ("Laws 818 C") is Plato's.
  if (bare) greek(`Pl. ${stem}`, { ...PAGE, read: (p) => (/[a-e]$/.test(p.at(-1)!) ? p : null) }, { prose: bare.split("|").map((n) => `=${n}`).join("|") }, "plato");
}

// Aristotle, Plutarch and the later Greeks
for (const [stem, lsj, prose] of [
  ["Arist. Pol.", "Pol.", "Pol.|Polit.|Politics|Politik|Politique"],
  ["Arist. EN", "EN", "EN|E. N.|N. E.|Eth. N.|Eth. Nic.|Nic. Eth.|Nicomachean Ethics"],
  ["Arist. EE", "EE", "EE|E. E.|Eth. Eud.|Eud. Eth.|Eudemian Ethics"],
  ["Arist. Met.", "Metaph.", "Met.|Metaph.|Metaphys.|Metaphysics|Metaphysik|Métaphysique"],
  ["Arist. Rh.", "Rh.", "Rh.|Rhet.|Rhetoric|Rhetorik|Rhétorique"],
  ["Arist. Oec.", "Oec.", "Oec.|Oecon.|Economics"],
] as const) greek(stem, BEKKER, { lsj, lewis: prose, prose }, "aristotle");
greek("Arist. Ath. Pol.", ATH_POL, { lsj: "Ath.", lewis: "Ath.|Ath. Pol.", prose: "Ath.|Ath. Pol.|Const. Ath.|Resp. Ath.|Ath. Resp.|Ath. Const." }, "aristotle");

const LIVES: readonly (readonly [stem: string, names: string])[] = [
  ["Thes.", "Thes.|Theseus|Thésée"], ["Rom.", "Rom.|Romul.|Romulus"], ["Lyc.", "Lyc.|Lycurg.|Lycurgus|Lykurg|Lycurgue"],
  ["Num.", "Num.|Numa"], ["Sol.", "Sol.|Solon"], ["Pub.", "Publ.|Pub.|Popl.|Poplic.|Publicola"],
  ["Them.", "Them.|Themist.|Themistocles|Themistokles|Thémistocle"], ["Cam.", "Cam.|Camill.|Camillus|Camille"],
  ["Per.", "Per.|Pericl.|Pericles|Perikles|Périclès"], ["Fab.", "Fab.|Fab. Max.|Fabius"],
  ["Alc.", "Alc.|Alcib.|Alcibiades|Alkibiades|Alcibiade"], ["Cor.", "Cor.|Coriol.|Coriolanus|Coriolan"],
  ["Tim.", "Tim.|Timol.|Timoleon"], ["Aem.", "Aem.|Aemil.|Aem. Paul.|Aemil. Paul.|Aemilius"], ["Pel.", "Pel.|Pelop.|Pelopidas"],
  ["Marc.", "Marc.|Marcell.|Marcellus"], ["Arist.", "Arist.|Aristid.|Aristides|Aristide"], ["Cat. Mai.", "Cat.Ma.|Cat. Mai.|Cat. Maj."],
  ["Phil.", "Phil.|Philop.|Philopoemen"], ["Flam.", "Flam.|Flamin.|Flamininus"], ["Pyrrh.", "Pyrrh.|Pyrrhus"], ["Mar.", "Mar.|Marius"],
  ["Lys.", "Lys.|Lysand.|Lysander|Lysandre"], ["Sull.", "Sull.|Sulla|Sylla"], ["Cim.", "Cim.|Cimon"], ["Luc.", "Luc.|Lucull.|Lucullus"],
  ["Nic.", "Nic.|Nicias|Nikias"], ["Crass.", "Crass.|Crassus"], ["Sert.", "Sert.|Sertor.|Sertorius"], ["Eum.", "Eum.|Eumen.|Eumenes"],
  ["Ages.", "Ages.|Agesil.|Agesilaus|Agésilas"], ["Pomp.", "Pomp.|Pompey|Pompeius|Pompée"], ["Alex.", "Alex.|Alexand.|Alexander|Alexandre"],
  ["Caes.", "Caes.|Caesar|César"], ["Phoc.", "Phoc.|Phocion"], ["Cat. Min.", "Cat.Mi.|Cat. Min."], ["Agis", "Agis"],
  ["Cleom.", "Cleom.|Cleomenes|Kleomenes|Cléomène"], ["Ti. Gracch.", "TG|Ti.Gracch.|Tib. Gracch."],
  ["C. Gracch.", "CG|C. Gracch.|Caius Gracch."], ["Dem.", "Dem.|Demosth.|Demosthenes|Démosthène"], ["Cic.", "Cic.|Cicero|Cicéron"],
  ["Demetr.", "Demetr.|Demetrius|Démétrius"], ["Ant.", "Ant.|Anton.|Antony|Antonius|Antoine"], ["Dion", "Dio|Dion"],
  ["Brut.", "Brut.|Brutus"], ["Arat.", "Arat.|Aratus"], ["Art.", "Art.|Artax.|Artaxerxes"], ["Galb.", "Galb.|Galba"], ["Oth.", "Oth.|Otho"],
];
for (const [stem, names] of LIVES) greek(`Plut. ${stem}`, CHAPTER, { lsj: names, lewis: names, prose: names }, "plutarch");

greek("Luc. VH", TWO, { lsj: "VH", prose: "VH|V. H.|Ver. Hist.|True Histories|Vera Historia" }, "lucian");
greek("Epict. Diss.", BOOK_CHAPTER, { lsj: "=Arr.Epict.|=Epict.", prose: "Diss.|Dissertations|Discourses|=Arr. Epict.|=Epict. Diss." }, "epictetus", true);
greek("Epict. Ench.", CHAPTER, { lsj: "Ench.", prose: "Ench.|Enchir.|Enchiridion|Manual|Manuel" }, "epictetus");
// LSJ numbers Against Apion by the old chapters, which are not the library's sections.
greek("Joseph. Ap.", TWO, { lewis: "Ap.|c. Ap.", prose: "Ap.|c. Ap.|C. Ap.|Contra Apionem|Against Apion" }, "josephus");
greek("M. Ant.", SECTIONS_OF_THREE, {
  lsj: "=M.Ant.", lewis: "=M. Ant.", prose: "=M. Ant.|=M. Antonin.|=M. Aurel.|=M. Aurelius|=Marc. Aurel.|=Marcus Aurelius|=Meditations",
}, "marcus", true);
greek("[Longin.] Subl.", CHAPTER_ROWS, { lsj: "=Longin.", lewis: "=Longin.", prose: "=Longin.|=Longinus|=de Subl.|=de Sublim.|=De Sublimitate" }, "longinus", true);

// The Greek New Testament and the Septuagint
const bible = (reader: string, stem: string, names: Names, author?: string, form: Form = TWO) => add(reader, stem, form, names, author);
const VERSE_OF_ONE: Form = { ...TWO, oneChapter: true };

/** LSJ's and running prose's names of the New Testament's books. */
const NEW_TESTAMENT: readonly (readonly [stem: string, lsj: string, prose: string, form?: Form])[] = [
  ["Matt", "Ev.Matt.", "Matt.|Matth.|Matthew|Matthieu|Matthäus|Mt."], ["Mark", "Ev.Marc.", "Mark|Mk.|Marc|Markus"],
  ["Luke", "Ev.Luc.", "Luke|Lk.|Lukas"], ["John", "Ev.Jo.", "John|Joh.|Jn."], ["Acts", "Act.Ap.", "Acts|Actes|Apg."],
  ["Rom", "Ep.Rom.", "Rom.|Romans|Römer"], ["1 Cor", "1 Ep.Cor.", "1 Cor.|I Cor.|1 Corinthians|1 Kor."],
  ["2 Cor", "2 Ep.Cor.", "2 Cor.|II Cor.|2 Corinthians|2 Kor."], ["Gal", "Ep.Gal.", "Galatians"], ["Eph", "Ep.Eph.", "Eph.|Ephesians"],
  ["Phil", "Ep.Phil.", "Philippians"], ["Col", "Ep.Col.", "Colossians"], ["1 Thess", "1 Ep.Thess.", "1 Thess.|I Thess.|1 Thessalonians"],
  ["2 Thess", "2 Ep.Thess.", "2 Thess.|II Thess.|2 Thessalonians"], ["1 Tim", "1 Ep.Ti.", "1 Tim.|I Tim.|1 Timothy"],
  ["2 Tim", "2 Ep.Ti.", "2 Tim.|II Tim.|2 Timothy"], ["Titus", "Ep.Tit.", "Titus"], ["Phlm", "Ep.Phlm.", "Philemon", VERSE_OF_ONE],
  ["Heb", "Ep.Hebr.|Ep.Heb.", "Heb.|Hebr.|Hebrews"], ["Jas", "Ep.Jac.", "Jas.|James"], ["1 Pet", "1 Ep.Pet.", "1 Pet.|I Pet.|1 Peter"],
  ["2 Pet", "2 Ep.Pet.", "2 Pet.|II Pet.|2 Peter"], ["1 John", "1 Ep.Jo.", "1 John|I John|1 Joh."],
  ["2 John", "2 Ep.Jo.", "2 John|2 Joh.", VERSE_OF_ONE], ["3 John", "3 Ep.Jo.", "3 John|3 Joh.", VERSE_OF_ONE],
  ["Jude", "Ep.Jud.", "Jude", VERSE_OF_ONE], ["Rev", "Apoc.", "Rev.|Revelation|Apoc.|Apocalypse|Offenb."],
];
for (const [stem, lsj, prose, form] of NEW_TESTAMENT) {
  bible("greek-bible", stem, { lsj: lsj.split("|").map((n) => `=${n}`).join("|"), prose: prose.split("|").map((n) => `=${n}`).join("|") }, undefined, form);
}

/** LSJ's Septuagint books; the books it cites in two Greek texts (Susanna, Daniel, Bel) are left out. */
const SEPTUAGINT: readonly (readonly [stem: string, lsj: string])[] = [
  ["Gen", "Ge."], ["Exod", "Ex."], ["Lev", "Le."], ["Num", "Nu."], ["Deut", "De."], ["Josh", "Jo."], ["Judg B", "Jd."], ["Ruth", "Ru."],
  ["1 Kgdms", "1 Ki."], ["2 Kgdms", "2 Ki."], ["3 Kgdms", "3 Ki."], ["4 Kgdms", "4 Ki."], ["1 Chr", "1 Ch."], ["2 Chr", "2 Ch."],
  ["1 Esd", "1 Es."], ["2 Esd", "2 Es."], ["Esth", "Es."], ["Jdt", "Ju."], ["Tob BA", "To."], ["1 Macc", "1 Ma."], ["2 Macc", "2 Ma."],
  ["3 Macc", "3 Ma."], ["4 Macc", "4 Ma."], ["Ps", "Ps."], ["Prov", "Pr."], ["Eccl", "Ec."], ["Song", "Ca."], ["Job", "Jb."], ["Wis", "Wi."],
  ["Sir", "Si."], ["Hos", "Ho."], ["Amos", "Am."], ["Mic", "Mi."], ["Joel", "Jl."], ["Obad", "Ob."], ["Jonah", "Jn."], ["Nah", "Na."],
  ["Hab", "Hb."], ["Zeph", "Ze."], ["Hag", "Hg."], ["Zech", "Za."], ["Mal", "Ma."], ["Isa", "Is."], ["Jer", "Je."], ["Bar", "Ba."],
  ["Lam", "La."], ["Ezek", "Ez."],
];
/**
 * Books LSJ's edition does not number as the library's does: 1 Esdras and Nahum drift by a verse or more in some
 * chapters, and Esther's additions stand under their verse's number with a letter.
 */
const SEPTUAGINT_FORMS: Readonly<Record<string, Form>> = {
  "1 Esd": { ...TWO, read: (p) => (["3", "4", "7", "8", "9"].includes(p[0]!) ? p : null) },
  Nah: { ...TWO, read: (p) => (p[0] === "2" ? null : p) },
  Esth: { ...TWO, read: (p) => (["1.1", "3.13", "4.17", "8.12", "8.13", "10.3"].includes(p.join(".")) ? null : p) },
};
for (const [stem, lsj] of SEPTUAGINT) bible("greek-bible", `LXX ${stem}`, { lsj }, "septuagint", SEPTUAGINT_FORMS[stem]);
// LSJ cites Nehemiah by itself; the library prints it after Ezra, as chapters 11–23 of 2 Esdras.
bible("greek-bible", "LXX 2 Esd", { lsj: "Ne." }, "septuagint", { ...TWO, read: (p) => [String(Number(p[0]) + 10), p[1]!] });

/** Lewis & Short's Vulgate books. */
const VULGATE: readonly (readonly [stem: string, lewis: string, form?: Form])[] = [
  ["Gen", "Gen."], ["Ex", "Exod."], ["Lev", "Lev."], ["Num", "Num."], ["Deut", "Deut."], ["Jos", "Jos."], ["Judg", "Judic."], ["Ruth", "Ruth"],
  ["1 Kgs", "1 Reg."], ["2 Kgs", "2 Reg."], ["3 Kgs", "3 Reg."], ["4 Kgs", "4 Reg."], ["1 Par", "1 Par."], ["2 Par", "2 Par."],
  ["1 Esd", "1 Esdr."], ["2 Esd", "2 Esdr.|Neh."], ["Tob", "Tob."], ["Jdt", "Judith"], ["Esth", "Esth."], ["Job", "Job"],
  ["Ps", "Psa.|Psalm."], ["Prov", "Prov."], ["Eccles", "Eccl.|Eccles."], ["Cant", "Cant."], ["Wis", "Sap."], ["Ecclus", "Eccli.|Ecclus."],
  ["Is", "Isa."], ["Jer", "Jer."], ["Lam", "Lam.|Thren."], ["Bar", "Bar."], ["Ezech", "Ezech."], ["Dan", "Dan."], ["Os", "Os.|Osee"],
  ["Joel", "Joel"], ["Amos", "Amos"], ["Abd", "Abd.", VERSE_OF_ONE], ["Jon", "Jon."], ["Mich", "Mich."], ["Nah", "Nah."], ["Hab", "Hab."],
  ["Soph", "Soph."], ["Agg", "Agg."], ["Zach", "Zach."], ["Mal", "Mal."], ["1 Mach", "1 Macc."], ["2 Mach", "2 Macc."], ["Mt", "Matt."],
  ["Mk", "Marc."], ["Lk", "Luc."], ["Jn", "Joan.|Johan."], ["Acts", "Act."], ["Rom", "Rom."], ["1 Cor", "1 Cor."], ["2 Cor", "2 Cor."],
  ["Gal", "Gal."], ["Eph", "Eph."], ["Phil", "Phil."], ["Col", "Col."], ["1 Thess", "1 Thess."], ["2 Thess", "2 Thess."],
  ["1 Tim", "1 Tim."], ["2 Tim", "2 Tim."], ["Tit", "Tit."], ["Heb", "Heb.|Hebr."], ["Jas", "Jac."], ["1 Pet", "1 Pet."],
  ["2 Pet", "2 Pet."], ["1 Jn", "1 Joan.|1 Johan."], ["Apoc", "Apoc."],
];
for (const [stem, lewis, form] of VULGATE) bible("vulgate", `Vulg. ${stem}`, { lewis }, "vulgate", form);

/** BDB's books of the Hebrew Bible. */
const TANAKH: readonly (readonly [stem: string, bdb: string, form?: Form])[] = [
  ["Gen", "Gn"], ["Exod", "Ex"], ["Lev", "Lv"], ["Num", "Nu"], ["Deut", "Dt"], ["Josh", "Jos"], ["Judg", "Ju"], ["1 Sam", "1 S|I S"],
  ["2 Sam", "2 S|II S"], ["1 Kgs", "1 K|I K"], ["2 Kgs", "2 K|II K"], ["Isa", "Is"], ["Jer", "Je"], ["Ezek", "Ez"], ["Hos", "Ho"],
  ["Joel", "Jo"], ["Amos", "Am"], ["Obad", "Ob", VERSE_OF_ONE], ["Jonah", "Jon"], ["Mic", "Mi"], ["Nah", "Na"], ["Hab", "Hb"],
  ["Zeph", "Zp"], ["Hag", "Hg"], ["Zech", "Zc"], ["Mal", "Mal"], ["Ps", "ψ"], ["Prov", "Pr"], ["Job", "Jb"], ["Song", "Ct"],
  ["Ruth", "Ru"], ["Lam", "La"], ["Eccl", "Ec"], ["Esth", "Est"], ["Dan", "Dn"], ["Ezra", "Ezr"], ["Neh", "Ne"], ["1 Chr", "1 Ch|I Ch"],
  ["2 Chr", "2 Ch|II Ch"],
];
for (const [stem, names, form] of TANAKH) {
  bible("tanakh", stem, { bdb: names.split("|").map((n) => `=${n}`).join("|") }, undefined, { ...(form ?? TWO), colon: true });
}

// Latin
latin("Aen.", TWO, { lewis: "A.|=Aen.", prose: "=Aen.|=Aeneid|=Æneid|=Aeneis|=Énéide|En.|Én.|Eneide" }, "vergil");
latin("G.", TWO, { lewis: "G.|Georg.", prose: "Georg.|Georgics|Georgica|Géorgiques" }, "vergil");
latin("Ecl.", TWO, { lewis: "E.|Ecl.", prose: "Ecl.|Eclogue|Eclogues|Bucolics|Bucoliques|Buc." }, "vergil");
latin("Carm.", { min: 3, max: 3 }, { lewis: "C.|Carm.", prose: "C.|Carm.|Od.|Odes|Oden" }, "horace");
latin("Ars P.", LINE, { lewis: "A. P.", prose: "A. P.|Ars P.|Ars Poet.|Ars Poetica|Art poétique|=Ars Poetica" }, "horace");
latin("Ov. Met.", TWO, { lewis: "M.", prose: "M.|Met.|Metam.|Metamorphoses|Métamorphoses|Metamorphosen" }, "ovid");
latin("Lucr.", TWO, { lewis: "=Lucr.", lsj: "=Lucr.", prose: "=Lucr.|=Lucret.|=Lucretius|=Lucrèce" }, "lucretius", true);
latin("Catull.", TWO, { lewis: "=Cat.|=Catull.", prose: "=Catull.|=Catullus|=Catulle" }, "catullus", true);
latin("Tib.", { min: 3, max: 3 }, { lewis: "=Tib.", prose: "=Tib.|=Tibull.|=Tibullus|=Tibulle" }, "tibullus", true);
latin("Prop.", { min: 3, max: 3 }, { lewis: "=Prop.", prose: "=Prop.|=Propert.|=Propertius|=Properce" }, "propertius", true);
latin("Juv.", TWO, { lewis: "=Juv.", prose: "=Juv.|=Juvenal|=Juvénal" }, "juvenal", true);
latin("Sen.", CICERO, { lewis: "Sen.", prose: "Sen.|de Sen.|de senectute|de Senectute|Cato M.|Cato Maior|=de Senectute|=de senectute" }, "cicero");
latin("Amic.", CICERO, { lewis: "Lael.|Am.", prose: "Lael.|Amic.|de Amic.|de amicitia|de Amicitia|Laelius|=de Amicitia|=de amicitia" }, "cicero");
latin("Arch.", CICERO, { lewis: "Arch.", prose: "Arch.|pro Arch.|pro Archia|=pro Archia" }, "cicero");
latin("Cat.", SPEECHES, { lewis: "Cat.|Catil.", prose: "Cat.|Catil.|in Cat.|in Catil.|in Catilinam|Catilin.|=in Catilinam" }, "cicero");
// Caesar is cited by book, chapter and section; one number would name no book.
latin("Caes. BGall.", { ...BOOK_CHAPTER, chapterRows: true }, {
  lewis: "B. G.", prose: "B. G.|BG|Bell. Gall.|B. Gall.|de Bello Gall.|de Bello Gallico|de bello Gallico|de B. G.|de b. Gall.|Gallic War|Guerre des Gaules|=de Bello Gallico|=de bello Gallico|=Bell. Gall.",
}, "caesar");
latin("Sall. Cat.", CHAPTER_ROWS, { lewis: "C.|Cat.", prose: "C.|Cat.|Catil.|Catilina|=Catilina" }, "sallust");
latin("Sen. Ep.", CHAPTER, { lewis: "Ep.", prose: "Ep.|Epist.|Epp.|ad Lucil.|ad Lucilium|Letters|Lettres" }, "seneca");
latin("Tac. Agr.", CHAPTER_ROWS, { lewis: "Agr.", prose: "Agr.|Agric.|Agricola" }, "tacitus");
latin("Tac. Germ.", CHAPTER_ROWS, { lewis: "G.", prose: "G.|Germ.|Germania|Germanie|German." }, "tacitus");
latin("Tac. Dial.", CHAPTER_ROWS, { lewis: "Or.", prose: "Dial.|Dialogus" }, "tacitus");
add("latin-prose", "Liv.", BOOK_CHAPTER,
  { lewis: "=Liv.", prose: "=Liv.|=Livy|=Livius|=Tit. Liv.|=Tit.-Liv.|=T. Live|=Tite-Live" }, "livy", true);
add("latin-prose", "August. Conf.", BOOK_CHAPTER, { lewis: "Conf.", prose: "Conf.|Confess.|Confessions" }, "augustine");
add("latin-prose", "Greg. Tur. Hist.", BOOK_CHAPTER, {
  lewis: "=Greg. Tur.|H.|Hist.",
  prose: "=Greg. Tur.|=Gregory of Tours|=Grégoire de Tours|=Grég. de Tours|=Gregor. Tur.|=Gregor von Tours|Hist.|Hist. Franc.|"
    + "Historia Francorum|H. F.|Histories",
}, "gregory of tours", true);

// The Poetic Edda as Bellows names its poems.
const EDDA: readonly (readonly [stem: string, names: string])[] = [
  ["Vsp", "Voluspo"], ["Háv", "Hovamol"], ["Vm", "Vafthruthnismol"], ["Grm", "Grimnismol"], ["Skm", "Skirnismol"], ["Hrbl", "Harbarthsljoth"],
  ["Hym", "Hymiskvitha"], ["Ls", "Lokasenna"], ["Þrk", "Thrymskvitha"], ["Alv", "Alvissmol"], ["Bdr", "Baldrs Draumar"], ["Rþ", "Rigsthula"],
  ["Hdl", "Hyndluljoth"], ["Svipd", "Svipdagsmol"], ["Grt", "Grottasongr"], ["Vkv", "Völundarkvitha"], ["HHv", "Helgakvitha Hjorvarthssonar"],
  ["HH", "Helgakvitha Hundingsbana I"], ["HH II", "Helgakvitha Hundingsbana II"], ["Grp", "Gripisspo"], ["Rm", "Reginsmol"],
  ["Fm", "Fafnismol"], ["Sd", "Sigrdrifumol"], ["Gðr I", "Guthrunarkvitha I"], ["Gðr II", "Guthrunarkvitha II"],
  ["Gðr III", "Guthrunarkvitha III"], ["Sg", "Sigurtharkvitha en skamma"], ["Hlr", "Helreith Brynhildar"], ["Od", "Oddrunargratr"],
  ["Akv", "Atlakvitha"], ["Am", "Atlamol"], ["Ghv", "Guthrunarhvot"], ["Hm", "Hamthesmol"],
];
for (const [stem, name] of EDDA) add("edda", stem, LINE, { edda: `=${name}` });

/** What a name can be: an author, and the works it names after one author or alone (""). */
interface Entry {
  author?: string;
  works: Map<string, Work>;
}

interface Grammar {
  names: RegExp;
  entries: Map<string, Entry>;
}

const grammars = new Map<CiteStyle, Grammar>();

const MARKER = /^(?:[Ii]b|[Ii]bid|[Ii]d)\.$/;

function grammar(style: CiteStyle): Grammar {
  let built = grammars.get(style);
  if (built) return built;
  const entries = new Map<string, Entry>();
  const written = new Set<string>(["ib.", "ibid.", "id.", "Ib.", "Ibid.", "Id."]);
  const entry = (name: string) => {
    written.add(name);
    const key = name.replace(/\s+/g, "");
    let found = entries.get(key);
    if (!found) entries.set(key, found = { works: new Map() });
    return found;
  };
  for (const [author, names] of Object.entries(AUTHORS)) {
    for (const name of names[style]?.split("|") ?? []) entry(name).author = author;
  }
  for (const [work, names] of WORKS) {
    for (const marked of names[style]?.split("|") ?? []) {
      const alone = marked.startsWith("=");
      const found = entry(alone ? marked.slice(1) : marked);
      if (alone && !found.works.has("")) found.works.set("", work);
      if (work.author && !found.works.has(work.author)) found.works.set(work.author, work);
    }
  }
  const pattern = [...written]
    .sort((a, b) => b.length - a.length)
    .map((name) => {
      const body = name.replace(/[.[\]()*+?^$|\\{}]/g, "\\$&").replace(/\\\. ?/g, "\\.\\s?").replace(/ /g, "\\s+");
      return /\p{L}$/u.test(name) ? `${body}(?!\\p{L})` : body.replace(/\\s\?$/, "");
    })
    .join("|");
  built = { names: new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${pattern})`, "gu"), entries };
  grammars.set(style, built);
  return built;
}

/** Words that may stand before a bare title without being the name of its author. */
const PLAIN_BEFORE = /^(?:[Cc]f|[Vv]gl|See|Comp|Cp|Voy|Voir|V|Att|Ep|Ion|Dor|Aeol|Trag|Com|Med|Pass|Act|Adv|Adj|Subst|Prose|Hence|Also|Thus|So)\.$/;
/** Titles that other authors' works share ("Nic. Th.", "Thphr. Od.", "Cic. Rep."), so a bare one needs a clear start. */
const SHARED_TITLE = /^(?:Th\.|Od\.|Cat\.|Tib\.|Prop\.|Tim\.|Rep\.|Resp\.|Leg\.|Laws|Ant\.|Rom\.|Mark|John|Titus|James|Jude|Marc|Mt\.|Apoc\.|Symp\.|Lys\.|Ep\.)$/;
/** A name just before "Ep." inside Seneca, other than the words that open a reference. */
const OTHERS_LETTERS = /(?!(?:Cf|See|In|Compare|Also|And|So|On)\b)(?<!\p{L})\p{Lu}[\p{L}]*[.,]?\s+$/u;
/** A scholiast or commentator on a passage is not the passage. */
const COMMENTARY_BEFORE = /(?:\b(?:Sch|Schol|Scholl|Serv|Porph|Donat|Arg)\b\.?(?:\s?[A-Z][a-z]{0,3}\.)?\s*(?:ad\s*)?|\bad\s+)$/;
/** An abbreviation with a number after it: a citation of something, which "ib." and "id." would then refer to. */
const OTHER_CITATION = /(?:\p{Lu}[\p{L}]{0,10}\.(?:\s?\p{Lu}[\p{L}]{0,6}\.)*|\p{Lu}{2,})\s*(?:\d|[IVXL]+[.,]?\s*\d)/u;
/** One such citation and no more, as stands right after an author's name ("Cic. Tusc. 1, 29 fin.; "). */
const ONE_CITATION = /^\s*\p{Lu}[\p{L}]{0,10}\.(?:\s?\p{L}{1,6}\.)*\s*[\dIVXL§][\dIVXLivxl§.,:\s]*(?:(?:al|fin|init|med|sqq?)\.?)?[;:,.—\s]*$/u;

const LEAD = /[\s,]*(?:(?:(?:lib|liv|l|ll|Book|book|Bk|bk|Buch|cap|chap|ch|c|vv|v|verse|lines|line|stanza|st|str)(?:\.\s*|\s+)|§\s*)(?=[\dIVXLivxlΑ-Ωα-ω]))?/y;
const PAGE_LEAD = /[\s,]*(?:(?:p|S)\.\s*(?=\d))?/y;
/** A first number, Arabic or Roman (not the "l" of "l.c."); those after it are Arabic ("Th. 5.13, X. Cyr." is no line X). */
const NUMBER = /(\d{1,4}|(?:[IVXL]{1,7}|[ivxl]{1,7})(?!\.\p{L}))(?![\p{L}\d])/uy;
const ARABIC = /(\d{1,4})(?![\p{L}\d])/uy;
const GREEK_BOOK = /[Α-Ωα-ω](?![\p{L}\p{M}])/uy;
const PAGE_NUMBER = /(\d{1,4})\s?([a-eA-E])(?![\p{L}])|(\d{1,4}|(?:[IVXL]{1,7}|[ivxl]{1,7})(?!\.\p{L}))(?![\p{L}\d])/uy;
/** A Bekker page and column, after the book and chapter some print first ("Pol. I, 2 p. 1253a10"). */
const BEKKER_PAGE = /(?:(?:\d{1,2}|[IVX]{1,4})[.,]\s*(?:\d{1,2}[.,]?\s*)?(?:p\.\s*)?)?(\d{3,4})\s?([ab])(?:\s?\d{1,2})?(?![\p{L}\d])/uy;
const PART_BREAK = /(\s*([.,:])\s*(?:(?:p|l|v|ch|c|cap|§)\.\s*)?|\s+(?:p\.\s*)?(?=\d))/y;
/** An edition's page ("Strab. XVII p. 800"), which is no division of the text. */
const EDITION_PAGE = /(?<!\p{L})p\./u;
const RANGE = /\s?[–—-]\s?\d{1,4}[a-e]?(?:[.:]\d{1,4}[a-e]?)?/y;
/** A number that is a count or a person, not a passage ("2 pl.", "29 t."). */
const GRAMMAR_AFTER = /\s*(?:pl|sg|pers|t|times)\b\.?/y;

function match(re: RegExp, text: string, at: number): RegExpExecArray | null {
  re.lastIndex = at;
  return re.exec(text);
}

interface Locator {
  parts: string[];
  end: number;
  /** The separators were commas ("XXIII, 221"), so a further comma cannot start a second line number. */
  commas: boolean;
}

/**
 * The numbers at `at`, as many as `form` takes; null when they are too few, or run on further. Where `commas` is not
 * given, the first separator decides whether a comma parts the levels or starts the next item of a list.
 */
function readLocator(text: string, at: number, form: Form, homer: boolean, commaJoins?: boolean): Locator | null {
  if (form.page === "bekker") {
    const page = match(BEKKER_PAGE, text, at);
    return page && { parts: [page[1]! + page[2]!], end: BEKKER_PAGE.lastIndex, commas: false };
  }
  const parts: string[] = [];
  let pos = at;
  let commas = false;
  for (;;) {
    let part: string | undefined;
    const letter = homer && parts.length === 0 ? match(GREEK_BOOK, text, pos) : null;
    if (letter) {
      part = letter[0];
      pos = GREEK_BOOK.lastIndex;
    } else if (form.page) {
      const page = match(PAGE_NUMBER, text, pos);
      if (page) {
        part = page[3] ?? page[1]! + page[2]!.toLowerCase();
        pos = PAGE_NUMBER.lastIndex;
      }
    } else {
      const re = parts.length === 0 ? NUMBER : ARABIC;
      const number = match(re, text, pos);
      if (number) {
        part = number[1]!;
        pos = re.lastIndex;
      }
    }
    if (part === undefined) return null;
    parts.push(part);
    // A page letter ends a Stephanus citation.
    if (parts.length === form.max || (form.page && /[a-e]$/.test(part))) break;
    const sep = match(PART_BREAK, text, pos);
    // Numbers set apart by space alone follow only a Roman numeral or a Greek letter ("XXIII 101", "Ψ 65").
    if (!sep || (!form.page && ((sep[2] === undefined && /^\d/.test(part)) || EDITION_PAGE.test(sep[0])))) break;
    if (form.colon && sep[2] !== ":") break;
    const comma = sep[2] === ",";
    commaJoins ??= comma;
    if (comma !== commaJoins && sep[2] !== undefined) break;
    const next = PART_BREAK.lastIndex;
    if (!match(form.page ? PAGE_NUMBER : ARABIC, text, next)) break;
    if (comma) commas = true;
    pos = next;
  }
  if (parts.length < (form.oneChapter ? 1 : form.min)) return null;
  // More numbers run on than the work has levels: not this work's numbering. A third after a chapter is its section.
  if (/^[.:]\d/.test(text.slice(pos, pos + 2))) return null;
  if (form.oneChapter && parts.length === 1) parts.unshift("1");
  return { parts, end: pos, commas };
}

interface Token {
  start: number;
  end: number;
  text: string;
}

export function findCitations(text: string, style: CiteStyle, own?: string): Citation[] {
  const { names, entries } = grammar(style);
  const tokens: Token[] = [];
  names.lastIndex = 0;
  for (let m = names.exec(text); m; m = names.exec(text)) tokens.push({ start: m.index, end: names.lastIndex, text: m[0].replace(/\s+/g, "") });

  const out: Citation[] = [];
  /** Adds a citation, covering a range ("1.1–5") if one follows, and returns where it ends. */
  const emit = (work: Work, start: number, end: number, parts: readonly string[], kept: readonly string[]): number => {
    if (match(RANGE, text, end)) end = RANGE.lastIndex;
    out.push({
      start, end, reader: work.reader, stem: work.stem, locator: kept.join("."),
      // A section is the last level: Caesar's is the third, the others' the second.
      ...(work.form.chapterRows && parts.length === work.form.max ? { chapter: kept.slice(0, -1).join(".") } : {}),
      ...(style === "edda" ? { bellows: true as const } : {}),
    });
    return end;
  };
  /** The last work cited and with how many numbers, and the last author named, for "ib." and "id.". */
  let last: { work: Work; parts: number } | undefined;
  let lastAuthor: string | undefined;
  /** Up to where the text has been accounted for, and whether that was an author's name whose work went unread. */
  let seen = 0;
  let unread = false;
  const adjacent = (a: Token, b: Token | undefined) => b !== undefined && /^[\s,]*$/.test(text.slice(a.end, b.start));

  for (let i = 0; i < tokens.length; i++) {
    const first = tokens[i]!;
    if (first.start < seen) continue;
    // A name run onto a longer abbreviation is part of it ("Test.Epict.", "D.H.").
    if (/\p{Lu}\p{L}*\.$/u.test(text.slice(Math.max(0, first.start - 8), first.start)) && tokens[i - 1]?.end !== first.start) continue;
    let ib = false;
    let idem = false;
    let token = first;
    while (MARKER.test(token.text)) {
      if (token.text.toLowerCase() === "id.") idem = true;
      else ib = true;
      const next = tokens[i + 1];
      if (!adjacent(token, next)) break;
      token = next!;
      i++;
    }
    const marked = ib || idem;
    // What "ib." and "id." point back to is lost once something else has been cited in between. An author stands
    // through one unread work of his own.
    const gap = marked ? text.slice(seen, first.start) : "";
    if (marked && (OTHER_CITATION.test(gap) || gap.length > 600)) {
      last = undefined;
      if (!unread || !ONE_CITATION.test(gap)) lastAuthor = undefined;
    }

    let work: Work | undefined;
    let author: string | undefined;
    let nameEnd = token.end;
    const before = /(\p{Lu}[\p{L}]{0,10}\.)\s*$/u.exec(text.slice(Math.max(0, first.start - 16), first.start))?.[1];
    const otherAuthor = !marked && before !== undefined && !PLAIN_BEFORE.test(before);
    if (!MARKER.test(token.text)) {
      const entry = entries.get(token.text)!;
      const next = tokens[i + 1];
      const nextEntry = adjacent(token, next) ? entries.get(next!.text) : undefined;
      if (entry.author && nextEntry?.works.has(entry.author)) {
        author = entry.author;
        work = nextEntry.works.get(author);
        nameEnd = next!.end;
        i++;
      } else if (marked) {
        // "id. Cat." names a work of the author just cited or nothing this can tell; never the bare title.
        author = entry.author ?? lastAuthor;
        work = lastAuthor ? entry.works.get(lastAuthor) : undefined;
      } else {
        work = entry.works.get("");
        author = work ? work.author : entry.author;
        if (otherAuthor && SHARED_TITLE.test(token.text)) work = undefined;
        // A title straight after another author's name is that author's ("Xenophon Eph." is no Ephesians).
        const previous = tokens[i - 1];
        const named = previous && /^\s*$/.test(text.slice(previous.end, token.start)) ? entries.get(previous.text)?.author : undefined;
        if (named && work && work.author !== named) work = undefined;
        // Seneca's translator cites the other letters by number alone; "Pliny, Ep." names whose letters are meant.
        if (!marked && own === "Sen. Ep." && style === "prose" && token.text === "Ep."
          && !OTHERS_LETTERS.test(text.slice(Math.max(0, first.start - 16), first.start))) {
          work = WORKS.find(([w]) => w.stem === "Sen. Ep.")![0];
        }
      }
    } else {
      // "ib. 331" repeats the work, "id. 2, 4" the author whose one work it was.
      if (last && (ib || (idem && last.work.self))) work = last.work;
      author = work?.author ?? lastAuthor;
    }

    seen = nameEnd;
    lastAuthor = author;
    unread = !work && !MARKER.test(token.text);
    if (!work) {
      last = undefined;
      continue;
    }
    if (COMMENTARY_BEFORE.test(text.slice(Math.max(0, first.start - 20), first.start))) {
      last = undefined;
      continue;
    }
    const lead = work.form.page === "stephanus" ? PAGE_LEAD : LEAD;
    match(lead, text, nameEnd);
    // LSJ's commas list; in prose a comma after a chapter lists chapters ("Agésilas, 10, 17").
    const commaJoins = style === "lsj" || (style === "prose" && work.form.min === 1 && !work.form.page) ? false : undefined;
    const found = readLocator(text, lead.lastIndex, work.form, work.stem === "Il." || work.stem === "Od.", commaJoins);
    const repeated = MARKER.test(token.text) && found && found.parts.length !== last?.parts;
    const kept = found && !repeated ? work.form.read?.(found.parts) ?? (work.form.read ? null : found.parts) : null;
    if (!found || !kept) {
      last = undefined;
      continue;
    }
    let end = emit(work, first.start, found.end, found.parts, kept);
    last = { work, parts: found.parts.length };
    seen = end;

    // Further numbers of the same work: "Il. 23.50, 111", "Ov. M. 1, 193; 4, 10", "Gn 24:5, 8 26:1".
    let previous = found.parts;
    for (;;) {
      const sep = match(work.form.colon ? /\s*[,;]?\s*/y : /\s*([,;])\s*/y, text, end);
      if (!sep || sep[0] === "") break;
      const at = end + sep[0].length;
      // A number that opens a name ("1 Ep.Cor.", "2 K") starts the next citation.
      if (match(names, text, at)?.index === at) break;
      const more = readLocator(text, at, { ...work.form, min: 1, colon: false, oneChapter: false }, false, found.commas);
      // A number before a lowercase word or a bracket numbers a sense ("; 2. of things").
      if (!more || match(GRAMMAR_AFTER, text, more.end) || /^(?:\.\s*\p{Ll}|\))/u.test(text.slice(more.end, more.end + 3))) break;
      // A page needs its letter, and in prose a page listed after a dialogue is as often another's.
      if (work.form.page && (style === "prose" || !/[a-e]$/.test(more.parts.at(-1)!))) break;
      // A lone number after a semicolon is as likely a sense as a line.
      if (previous.length === 1 && !sep[0].includes(",")) break;
      let parts: string[];
      if (more.parts.length === previous.length && (!work.form.colon || text.slice(at, more.end).includes(":"))) parts = more.parts;
      else if (sep[0].includes(",") && !found.commas && more.parts.length < previous.length) {
        parts = [...previous.slice(0, previous.length - more.parts.length), ...more.parts];
      } else break;
      // Without a colon or a comma between chapter and verse, a bare number is no new reference.
      if (work.form.colon && !/[,:;]/.test(sep[0] + text.slice(at, more.end))) break;
      const read = work.form.read ? work.form.read(parts) : parts;
      if (!read) break;
      end = emit(work, at, more.end, parts, read);
      previous = parts;
      seen = end;
    }
  }
  return out;
}

/** A reader of the library and the works it holds, as the catalogue lists them. */
export interface CiteReader {
  id: string;
  works: readonly CiteWork[];
}

const printed = new WeakMap<readonly CiteReader[], { forms: RegExp; readers: Map<string, string[]> }>();
/** Every shape a row id takes: "1.6.2", "169a", "2.121a.1", "1.m4.2", a prose link "4p", an introduction "intro2", "pr". */
const PRINTED_LOCATOR = "(?:intro|en)?\\d+[a-zAB]?(?:\\.[pm]?\\d+[a-z]?)*|intro|pr";

/**
 * Citations printed as the library prints them (cite.ts's formatCite): a catalogue abbreviation and its numbers ("Muq.
 * 1.6.2", "Vsp 25", "Got. Mk 5.3"), as the library's own names and notes write them. An abbreviation that several
 * readers share is read as the work of reader `here`.
 */
export function findPrinted(text: string, library: readonly CiteReader[], here: string): Citation[] {
  let built = printed.get(library);
  if (!built) {
    const readers = new Map<string, string[]>();
    for (const { id, works } of library) for (const work of works) {
      const stem = abbrStem(work.abbr);
      const holders = readers.get(stem);
      if (!holders) readers.set(stem, [id]);
      else if (!holders.includes(id)) holders.push(id);
    }
    const stems = [...readers.keys()].sort((a, b) => b.length - a.length)
      .map((stem) => stem.replace(/[.[\]()*+?^$|\\{}]/g, "\\$&")).join("|");
    const forms = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(${stems}) (${PRINTED_LOCATOR})(?![\\p{L}\\p{N}])`, "gu");
    printed.set(library, built = { forms, readers });
  }
  const out: Citation[] = [];
  for (const match of text.matchAll(built.forms)) {
    const [whole, stem, locator] = match as unknown as [string, string, string];
    const holders = built.readers.get(stem)!;
    const reader = holders.includes(here) ? here : holders.length === 1 ? holders[0]! : undefined;
    if (!reader) continue;
    let end = match.index + whole.length;
    RANGE.lastIndex = end;
    if (RANGE.test(text)) end = RANGE.lastIndex;
    out.push({ start: match.index, end, reader, stem, locator });
  }
  return out;
}

/**
 * The citations of a translator's note on work `slug` of reader `here`: in the abbreviations of its style, and in the
 * library's own where the style has no name for the text.
 */
export function noteCitations(text: string, here: string, slug: string, library: readonly CiteReader[]): Citation[] {
  const style = noteStyle(here);
  const { entries } = grammar(style);
  // Seneca's translator cites the other letters by number alone.
  const found = findCitations(text, style, here === "latin" && slug.startsWith("epistula") ? "Sen. Ep." : undefined);
  const more = findPrinted(text, library, here).filter((p) =>
    !entries.has(p.stem.replace(/\s+/g, "")) && !found.some((f) => p.start < f.end && f.start < p.end));
  return more.length ? [...found, ...more].sort((a, b) => a.start - b.start) : found;
}

/** A passage whose notes cite a place of a work; the pack keeps a work's, by row, in its note `CITED_BY`. */
export interface CitedBy {
  /** The numbered line cited, where the row has lines. */
  line?: number;
  readerId: string;
  slug: string;
  cite: string;
  /** "Quoted by Pl. Resp. 3.386d", or "Cited in a note to …" where the citing passage does not give the words. */
  label: string;
}

export const CITED_BY = "cited-by";

const byStem = new WeakMap<readonly CiteWork[], Map<string, CiteWork[]>>();

/** The work and row or line of `works` (the citation's reader) that a citation names, if one holds it. */
export function resolveCitation<W extends CiteWork>(citation: Citation, works: readonly W[]): { work: W; cite: string } | undefined {
  let stems = byStem.get(works) as Map<string, W[]> | undefined;
  if (!stems) {
    stems = new Map();
    for (const work of works) {
      const stem = abbrStem(work.abbr);
      const group = stems.get(stem);
      if (group) group.push(work);
      else stems.set(stem, [work]);
    }
    byStem.set(works, stems);
  }
  const group = stems.get(citation.stem);
  if (!group) return undefined;
  // Where the library holds one book of several ("Caes. BGall. 1"), a citation must name it: cite.ts would read
  // "B. G. 4, 12" as that book's chapter 4.
  const held = group.length === 1 ? abbrNumber(group[0]!.abbr) : undefined;
  if (held) {
    const locator = `${citation.locator}.`.toLowerCase();
    if (!locator.startsWith(`${held}.`) && !locator.startsWith(`${roman(Number(held)).toLowerCase()}.`)) return undefined;
  }
  const target = resolveCite(`${citation.stem} ${citation.locator}`, group)
    ?? (citation.chapter ? resolveCite(`${citation.stem} ${citation.chapter}`, group) : undefined);
  // A work without a span cannot say what it holds, unless it is prose headed only "intro" ("Sf intro").
  return target && target.cite && (target.work.span || citation.locator === "intro") ? target : undefined;
}
