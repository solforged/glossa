// Nineteenth-century German scholarship on antiquity beside new English translations.
import type { ReaderSite, WorkInfo } from "../../../src/sites/types";
import { meyerCollection } from "./meyer/site";

const BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
const BY_NC_SA = '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>';

const STAATSRECHT_GROUP = "Römisches Staatsrecht";
const ROMAN_GROUP = "Der griechische Roman";
const EROTIK_GROUP = "I. Die erotische Erzählung der hellenistischen Dichter";
const UTOPIEN_GROUP = "II. Ethnographische Utopien, Fabeln und Romane";
const SOPHISTIK_GROUP = "III. Die griechische Sophistik der Kaiserzeit";
const ROMANE_GROUP = "IV. Die einzelnen sophistischen Liebesromane";
const USENER_GROUP = "Götternamen";
const USENER_GREEK_GROUP = "Griechische sondergötter";
/** Sections 15–22 have no heading of the book's own; the library lists them after the Greek special gods. */
const USENER_LATE_GROUP = "Götternamen, §§15–22";
const HELLENISMUS_GROUP = "Geschichte des Hellenismus";
const ALEXANDER_1_GROUP = "I. Geschichte Alexanders des Großen, Erstes Buch";
const ALEXANDER_2_GROUP = "I. Geschichte Alexanders des Großen, Zweites Buch";
const ALEXANDER_3_GROUP = "I. Geschichte Alexanders des Großen, Drittes Buch";
const ALEXANDER_4_GROUP = "I. Geschichte Alexanders des Großen, Viertes Buch";
const ALEXANDER_BEILAGEN_GROUP = "I. Geschichte Alexanders des Großen, Beilagen";
const DIADOCHEN_1_GROUP = "II. Geschichte der Diadochen, Erstes Buch";
const DIADOCHEN_2_GROUP = "II. Geschichte der Diadochen, Zweites Buch";
const DIADOCHEN_3_GROUP = "II. Geschichte der Diadochen, Drittes Buch";
const DIADOCHEN_4_GROUP = "II. Geschichte der Diadochen, Viertes Buch";
const DIADOCHEN_BEILAGE_GROUP = "II. Geschichte der Diadochen, Beilage";
const EPIGONEN_1_GROUP = "III. Geschichte der Epigonen, Erstes Buch";
const EPIGONEN_2_GROUP = "III. Geschichte der Epigonen, Zweites Buch";
const EPIGONEN_3_GROUP = "III. Geschichte der Epigonen, Drittes Buch";
const EPIGONEN_BEILAGEN_GROUP = "III. Geschichte der Epigonen, Beilagen";
const EDITION = "Theodor Mommsen, Römisches Staatsrecht, Bd. 1 (3rd ed., Leipzig: S. Hirzel, 1887)";
const ROHDE_EDITION = "Erwin Rohde, Der griechische Roman und seine Vorläufer (Leipzig: Breitkopf und Härtel, 1876)";
const MORPH_NOTE = "Morphology: UDPipe 2 (german-gsd-ud-2.17-251125), machine-tagged.";
const ENGLISH_EDITION = "A new English translation drafted for this reader directly from the German, with Mommsen’s " +
  "footnotes in German and English. It is not a published translation.";
const ROHDE_ENGLISH = "A new English translation drafted for this reader directly from the German, with Rohde’s " +
  "footnotes in German and English. It is not a published translation.";
const USENER_EDITION = "Hermann Usener, Götternamen: Versuch einer Lehre von der religiösen Begriffsbildung (Bonn: " +
  "Friedrich Cohen, 1896)";
const USENER_ENGLISH = "A new English translation drafted for this reader directly from the German, with Usener’s " +
  "footnotes in German and English. It is not a published translation.";
const DROYSEN_EDITION = "Johann Gustav Droysen, Geschichte des Hellenismus, Theil 1: Geschichte Alexanders des Großen " +
  "(2nd ed., Gotha: F. A. Perthes, 1877)";
const DROYSEN_EDITION_II = "Johann Gustav Droysen, Geschichte des Hellenismus, Theil 2: Geschichte der Diadochen " +
  "(2nd ed., Gotha: F. A. Perthes, 1878)";
const DROYSEN_EDITION_III = "Johann Gustav Droysen, Geschichte des Hellenismus, Theil 3: Geschichte der Epigonen " +
  "(2nd ed., Gotha: F. A. Perthes, 1878)";
const DROYSEN_EDITIONS = { I: DROYSEN_EDITION, II: DROYSEN_EDITION_II, III: DROYSEN_EDITION_III } as const;
const DROYSEN_ENGLISH = "A new English translation drafted for this reader directly from the German, with Droysen’s " +
  "footnotes in German and English. Names take their usual English forms (Ptolemy, Seleucus, Phoenicia), where " +
  "Droysen writes the Greek ones (Ptolemaios, Seleukos, Phoinikien). It is not a published translation.";

/** A section of the Staatsrecht: rows are cut at the 1887 page breaks and cited page.part (StR I³ 4.1). */
const section = (work: Pick<WorkInfo, "slug" | "abbr" | "title" | "english" | "summary">, pages: string): WorkInfo => ({
  ...work,
  collection: "mommsen",
  group: STAATSRECHT_GROUP,
  levels: [{ name: "Page" }, { name: "Part" }],
  paragraphMarks: true,
  sources: { de: `${EDITION}, ${pages}. ${MORPH_NOTE}`, en: ENGLISH_EDITION },
});

/** A section of Der griechische Roman: rows are cut at the 1876 page breaks and cited page.part (Gr. Rom. 4.1). */
const romanSection = (work: Pick<WorkInfo, "slug" | "title" | "english" | "summary" | "group">, pages: string): WorkInfo => ({
  ...work,
  abbr: "Gr. Rom.",
  collection: "rohde",
  levels: [{ name: "Page" }, { name: "Part" }],
  paragraphMarks: true,
  sources: { de: `${ROHDE_EDITION}, ${pages}. ${MORPH_NOTE}`, en: ROHDE_ENGLISH },
});

/**
 * A section of Götternamen: rows are cut at the 1896 page breaks and cited page.part (Götternamen 11.2). Sections 9–14
 * stand under the book's own group heading, Griechische sondergötter.
 */
const usenerSection = (
  work: Pick<WorkInfo, "slug" | "title" | "english" | "summary">,
  pages: string,
  group = USENER_GROUP,
): WorkInfo => ({
  ...work,
  abbr: "Götternamen",
  collection: "usener",
  group,
  levels: [{ name: "Page" }, { name: "Part" }],
  paragraphMarks: true,
  sources: { de: `${USENER_EDITION}, ${pages}. ${MORPH_NOTE}`, en: USENER_ENGLISH },
});

/** A half-volume of the Geschichte des Hellenismus: volume (Theil) and half-volume (Halbband), each paginated from 1. */
type HalfVolume = "I.1" | "I.2" | "II.1" | "II.2" | "III.1" | "III.2";

/**
 * A chapter of the Geschichte des Hellenismus: rows are cut at the 1877–1878 page breaks and cited page.part; the
 * abbreviation names the volume and half-volume (Hell.² I.1 4.1, Hell.² II.2 3.1, Hell.² III.1 3.1).
 */
const hellenismusChapter = (
  work: Pick<WorkInfo, "slug" | "title" | "english" | "summary" | "group">,
  pages: string,
  part: HalfVolume = "I.1",
): WorkInfo => {
  const [volume, half] = part.split(".") as [keyof typeof DROYSEN_EDITIONS, string];
  return {
    ...work,
    abbr: `Hell.² ${part}`,
    collection: "droysen",
    levels: [{ name: "Page" }, { name: "Part" }],
    paragraphMarks: true,
    sources: {
      de: `${DROYSEN_EDITIONS[volume]}, Halbband ${half}, ${pages}. ${MORPH_NOTE}`,
      en: DROYSEN_ENGLISH,
    },
  };
};

const meyer = meyerCollection(MORPH_NOTE);

export const site: ReaderSite = {
  id: "altertum",
  name: "German Scholarship on Antiquity",
  shortName: "German Scholarship",
  eyebrow: "Römisches Staatsrecht · Der griechische Roman · Götternamen · Geschichte des Hellenismus · " +
    "Geschichte des alten Aegyptens",
  lede: "Read nineteenth-century scholarship in German beside new English translations. Theodor Mommsen studies " +
    "the Roman constitution, Erwin Rohde the origins of the Greek novel, and Hermann Usener the names of gods. " +
    "Johann Gustav Droysen’s <i>Geschichte des Hellenismus</i> follows Alexander and his successors. Eduard Meyer’s " +
    "<i>Geschichte des alten Aegyptens</i> opens with Johannes Dümichen’s account of Egypt’s geography, writing " +
    "and language. Click a German word for its lemma, grammar and available glossary and Wiktionary entries.",
  credits: `German text: ${EDITION}, transcribed from the University of Michigan copy scanned by Google ` +
    `(Internet Archive), ${ROHDE_EDITION}, transcribed from a copy scanned by Google (Internet Archive), ` +
    `${USENER_EDITION}, transcribed from the Harvard copy scanned by Google (Internet Archive), and ` +
    `${DROYSEN_EDITION}, ${DROYSEN_EDITION_II} and ${DROYSEN_EDITION_III}, each transcribed from the University of ` +
    `California copy scanned by Google (Internet Archive). All checked against the page images. ${meyer.credits} ` +
    "Lemmas and morphology: " +
    `<a href="https://lindat.mff.cuni.cz/services/udpipe/">UDPipe 2</a> (<code>german-gsd-ud-2.17-251125</code>, ${BY_NC_SA}). ` +
    `Dictionary: Wiktionary’s German entries via <a href="https://kaikki.org/">kaikki.org</a> (${BY_SA} and GFDL), ` +
    "with a glossary of selected terms, people, places and gods. The English translations are drafts made " +
    "for this reader directly from the German, not published translations.",
  corpus: "the scholarship texts",
  searchHint: "Umlauts, capitals and <i>ß</i>/<i>ss</i> are optional: <i>romisch</i> finds <i>römisch</i>. " +
    "Try the printed spellings <i>Theil</i>, <i>Litteratur</i>, <i>Competenz</i>, <i>Königthum</i> and " +
    "<i>Aegypten</i>. For Akhenaten, search Meyer’s <i>Chuenaten</i>. Usener writes nouns in lower case; " +
    "search finds them either way.",
  searchPlaceholder: "e.g. Imperium, Novelle, Göttername, Königthum, Aegypten",
  countNote: "Counts use UDPipe 2’s German GSD lemmas, repaired where it misreads the older spelling. " +
    "Preposition-article contractions (<i>im</i> = <i>in</i> + <i>dem</i>) count once for each word. Glosses come from " +
    "the reader’s glossary and Wiktionary’s German entries.",
  sides: [
    { id: "de", role: "source", label: "German" },
    { id: "en", role: "translation", label: "English", lang: "en" },
  ],
  collections: [
    {
      id: "mommsen",
      title: "Theodor Mommsen",
      subtitle: "Theodor Mommsen (1817–1903)",
      intro: "Historian, jurist, and epigrapher, editor of the <i>Corpus Inscriptionum Latinarum</i> and Nobel laureate " +
        "for his <i>Römische Geschichte</i>. His <i>Römisches Staatsrecht</i> (1871–1888) treats the Roman state not as " +
        "a sequence of periods but as a legal system, deriving every office from the single concept of the magistracy. " +
        "Included here are the prefaces to the three editions and the opening of Part One, <i>Die Magistratur</i>: " +
        "office and magisterial power, magistratus and imperium, equal and unequal power, collegiality, and the " +
        "urban and military spheres of office.",
    },
    {
      id: "rohde",
      title: "Erwin Rohde",
      subtitle: "Erwin Rohde (1845–1898)",
      intro: "Philologist, friend of Nietzsche, and later the author of <i>Psyche</i>. His first book, <i>Der " +
        "griechische Roman und seine Vorläufer</i> (1876), asks how the Greek love novel of the imperial age " +
        "(Heliodorus, Achilles Tatius, Longus) came to be, and finds its forerunners in the erotic poetry of the " +
        "Hellenistic poets and in fabulous travel tales and utopias. It has no English translation. Included here is " +
        "the whole text: the preface, the introduction, Part One, on the erotic narrative of the Hellenistic poets " +
        "(how the Greeks lost their mythical way of feeling, where the love stories of Hellenistic poetry came from, " +
        "and how they prepared the late Greek love novel), Part Two, on the fabulous travel tales and utopias that " +
        "gave the novel its adventures by land and sea, Part Three, on the Greek sophists of the imperial age, whose " +
        "rhetoric gave the novel its form, and Part Four, on the individual sophistic love novels from Iamblichus " +
        "and Xenophon of Ephesus to Heliodorus, Longus and their Byzantine imitators.",
      notes: {
        credit: "Rohde’s footnote, in his German and in English.",
        introLabel: "About this text",
      },
    },
    {
      id: "usener",
      title: "Hermann Usener",
      subtitle: "Hermann Usener (1834–1905)",
      intro: "Classical philologist at Bonn, editor of Epicurus, and a founder of the comparative study of religion. " +
        "<i>Götternamen</i> (1896) asks how peoples came to have gods with names of their own, and finds the answer " +
        "in language: the gods of a single moment and the special gods of a single activity came before the personal " +
        "gods, and a god’s name became a proper name once its meaning was no longer understood. The book has no English " +
        "translation. Included here is the whole book, its preface and twenty-two sections: word and concept; how the names " +
        "of gods multiply by formal and conceptual proliferation and by renewal of the concept; names of gods whose " +
        "meaning is still transparent, the special gods of the Roman indigitamenta; the Lithuanian gods, with Usener’s " +
        "alphabetical list of them; the Christian saints of popular belief; the six sections on Greek special gods: " +
        "the Attic gods of birth and growth, the divine physician, the gods who preserve the city, the light of the " +
        "sky, epithets of the gods taken from special gods, and daemons and heroes as former special gods; and the eight " +
        "sections of Usener’s theory: a survey, momentary gods, the origin of personal gods, the facts of language that " +
        "confirm it, the conclusions against comparative mythology, the elaboration of personal gods, the names of " +
        "gods in human proper names, and abstract concepts of god.",
      notes: {
        credit: "Usener’s footnote, in his German and in English.",
        introLabel: "About this text",
      },
    },
    {
      id: "droysen",
      title: "Johann Gustav Droysen",
      subtitle: "Johann Gustav Droysen (1808–1884)",
      intro: "Historian of Prussia and theorist of historical method (<i>Historik</i>), translator of Aeschylus and " +
        "Aristophanes. His <i>Geschichte des Hellenismus</i> (1836–1843, revised 1877–1878) made the centuries " +
        "between Alexander and Rome a period of their own, the age in which Greek culture spread over the East and " +
        "mixed with it, and gave it the name it still has. The work has never been translated into English as a " +
        "whole. Included here, from the second edition, are the preface, the four books and the two appendices of the " +
        "<i>Geschichte Alexanders des Großen</i>: the task of the history and the course of Greek development to " +
        "Philip II, the Macedonian land, people and kingship and Alexander’s youth to his father’s murder, the " +
        "first years of his reign to the destruction of Thebes, the conquest of the Persian empire from the " +
        "crossing into Asia through the Granicus, Issus and Gaugamela to the death of Darius, the campaigns in " +
        "the East, from the pursuit of Bessus through Bactria and Sogdiana and the Indian war to the voyage down the " +
        "Indus to the Ocean, and the last years, from the march through the Gedrosian desert and the weddings at " +
        "Susa through the mutiny at Opis and Alexander’s policy for the empire to his death in Babylon. The " +
        "appendices treat the chronology of Alexander’s death and of Diodorus, and the sources for his history. " +
        "From the second volume, the <i>Geschichte der Diadochen</i> (1878), follow all four books: Alexander’s " +
        "death, the struggle between the cavalry and the infantry over the " +
        "succession, and the distribution of the satrapies at Babylon; the Lamian War, from the rising of the " +
        "Greeks after Alexander’s death through the siege of Lamia and the battle of Crannon to the capitulation of " +
        "Athens and Demosthenes’ death; Perdiccas’ regency, from his campaigns in Cappadocia and Pisidia and " +
        "Craterus’ death in battle against Eumenes to the failed invasion of Egypt, Perdiccas’ murder and " +
        "Antipater’s election as regent; Antipater’s regency, from the new partition of the satrapies at " +
        "Triparadeisus through Antigonus’ war against Eumenes and the Perdiccans in Asia Minor and the affairs of " +
        "Athens under Phocion and Demades to Antipater’s death; Polysperchon’s regency, from Eumenes’ escape from " +
        "Nora and the struggle for Athens and Phocion’s death to Olympias’ death and Cassander’s mastery of " +
        "Macedonia; Eumenes’ war against Antigonus in the east, from the battles of Paraetacene and Gabiene to his " +
        "betrayal by the Argyraspids, his death and Antigonus’ distribution of the satrapies; the war of the " +
        "coalition against Antigonus, from the alliance of 315 through the battle of Gaza and Seleucus’ return to " +
        "Babylon to the peace of 311; the murders of the young king Alexander and of Heracles, the last of " +
        "Alexander’s house, with Agathocles’ war in Africa and Ophellas’ death before Carthage; Demetrius’ " +
        "liberation of Athens, his victory at Salamis in Cyprus and Antigonus’ assumption of the royal title; the " +
        "year of the kings, from the failed invasion of Egypt and the siege of Rhodes to Demetrius’ campaigns in " +
        "Greece; the last coalition against Antigonus, from Seleucus’ return to the west to the battle of Ipsus, " +
        "Antigonus’ death and the partition of the empire; Demetrius after Ipsus, from his recapture of Athens to " +
        "his kingship in Macedonia and his armaments against Asia; and the end of the Diadochi, from Demetrius’ " +
        "fall, captivity and death through the last war between Lysimachus and Seleucus at Corupedium and " +
        "Seleucus’ murder to the Celtic invasion and Antigonus Gonatas’ kingship in Macedonia, with Droysen’s " +
        "conclusion. Its appendix gives and explains six inscriptions of the period, from the return of the exiles " +
        "under Alexander and the tyrants of Eresus to the Ilian league of cities and the year of the archon Nicias; " +
        "the Greek of the inscriptions stands untranslated in both columns, one printed line to a row. From the " +
        "third volume, the <i>Geschichte der Epigonen</i> (1878), follow its three books: Droysen’s survey of the " +
        "Hellenistic world, from its geographical foundation and Greek culture through Alexander’s city foundations, " +
        "the Lagid and Seleucid kingdoms, India, Asia Minor and the Galatians to Macedonia, the Greek leagues, " +
        "Epirus and the Greeks of Sicily and Italy; Pyrrhus’ war in Italy and Sicily, from the coalition of Tarentum " +
        "through Heraclea, Asculum and the siege of Lilybaeum to his defeat at Beneventum and all Italy Roman; and " +
        "the years from the Gallic invasion of Asia Minor through Antigonus Gonatas’ mastery of Macedonia, Pyrrhus’ " +
        "death before Argos and the Chremonidean War to the First Syrian War and Antiochus’ death; the western system " +
        "of states and the First Punic War, the Second Syrian War and the rise of Bactria and Parthia; the Third " +
        "Syrian War, Aratus and the Achaean League, and Agis’ reforms and death; Seleucus II’s march to the east, the " +
        "Demetrian War and Rome’s first war against Illyria; and Cleomenes’ reform of Sparta, his war against the " +
        "Achaeans and Antigonus Doson, and the battle of Sellasia, with Droysen’s closing remarks on the age.",
      notes: {
        credit: "Droysen’s footnote, in his German and in English.",
        introLabel: "About this text",
      },
    },
    meyer.info,
  ],
  groups: [
    STAATSRECHT_GROUP, ROMAN_GROUP, EROTIK_GROUP, UTOPIEN_GROUP, SOPHISTIK_GROUP, ROMANE_GROUP, USENER_GROUP,
    USENER_GREEK_GROUP, USENER_LATE_GROUP, HELLENISMUS_GROUP, ALEXANDER_1_GROUP, ALEXANDER_2_GROUP, ALEXANDER_3_GROUP,
    ALEXANDER_4_GROUP, ALEXANDER_BEILAGEN_GROUP, DIADOCHEN_1_GROUP, DIADOCHEN_2_GROUP, DIADOCHEN_3_GROUP,
    DIADOCHEN_4_GROUP, DIADOCHEN_BEILAGE_GROUP, EPIGONEN_1_GROUP, EPIGONEN_2_GROUP, EPIGONEN_3_GROUP,
    EPIGONEN_BEILAGEN_GROUP,
    ...meyer.groups,
  ],
  works: [
    {
      slug: "staatsrecht-vorwort",
      abbr: "StR I³ Vorw.",
      title: "Römisches Staatsrecht — Vorworte",
      english: "Roman Constitutional Law — Prefaces",
      summary: "Mommsen’s prefaces to the three editions (1871, 1876, 1887): the Staatsrecht as a new work in place of " +
        "Becker’s handbook, constitutional law as a system of concepts like private law, and why the state’s organs " +
        "need an account of their own beside the histories of its functions.",
      collection: "mommsen",
      group: STAATSRECHT_GROUP,
      levels: [{ name: "Paragraph" }],
      sources: { de: `${EDITION}, pp. VII–XVI. ${MORPH_NOTE}`, en: ENGLISH_EDITION },
    },
    section({
      slug: "staatsrecht-amt",
      abbr: "StR I³",
      title: "Amt und Amtsgewalt",
      english: "Office and Magisterial Power",
      summary: "Why an account of Roman law must begin with the magistrates, how the Roman jurists treated public law " +
        "office by office, and the plan of the general part: a single concept of imperium behind king, consul, " +
        "dictator and praetor.",
    }, "pp. 3–7"),
    section({
      slug: "staatsrecht-magistratus",
      abbr: "StR I³",
      title: "Magistratus. Pro magistratu. Imperium. Potestas.",
      english: "Magistratus. Pro magistratu. Imperium. Potestas.",
      summary: "What makes an office a magistratus: popular election and competence in the city; who acts pro " +
        "magistratu without being a magistrate; and the two words for magisterial power, imperium and potestas, " +
        "in their wider and narrower senses.",
    }, "pp. 8–24"),
    section({
      slug: "staatsrecht-gewalt",
      abbr: "StR I³",
      title: "Gleiche und ungleiche Beamtengewalt",
      english: "Equal and Unequal Magisterial Power",
      summary: "How the single royal power split into many magistrates, and the three relations between them that " +
        "Roman law recognizes: greater power (maior potestas), equal power (par potestas), and power neither " +
        "greater nor equal.",
    }, "pp. 24–27"),
    section({
      slug: "staatsrecht-collegialitaet",
      abbr: "StR I³",
      title: "Die Collegialität",
      english: "Collegiality",
      summary: "The Republic’s answer to the single king: two or more holders of the same full power, each able to act " +
        "alone and to stop the other. How colleagues shared the work by rotation, lot and agreement, and how the " +
        "principle shaped every office from the consulship down.",
    }, "pp. 27–61"),
    section({
      slug: "staatsrecht-domi-militiae",
      abbr: "StR I³",
      title: "Die städtische und die militärische Amtsgewalt",
      english: "Urban and Military Magisterial Power",
      summary: "Domi and militiae as places, not kinds of business: the commander’s solemn crossing of the pomerium, " +
        "the first milestone as the limit of the city’s sphere, where provocatio and intercession hold, and the " +
        "magistracies that act only in the city or only outside it.",
    }, "pp. 61–75"),
    {
      slug: "roman-vorrede",
      abbr: "Gr. Rom. Vorr.",
      title: "Der griechische Roman — Vorrede",
      english: "The Greek Novel — Preface",
      summary: "Rohde’s preface of March 1876: why a book on the genre lingers with its forerunners, why it treats even " +
        "sterile literature exhaustively, why the evidence goes into the notes, and the hours of trouble the book " +
        "consoled.",
      collection: "rohde",
      group: ROMAN_GROUP,
      levels: [{ name: "Paragraph" }],
      sources: { de: `${ROHDE_EDITION}, pp. VII–X. ${MORPH_NOTE}`, en: ROHDE_ENGLISH },
    },
    romanSection({
      slug: "roman-einleitung",
      title: "Einleitung",
      english: "Introduction",
      summary: "The Greek novel as a riddle: prose poetry about love, without myth, born old. Why it cannot come from " +
        "Oriental fables, the novella or New Comedy, and why its first germ lies in the love stories of the " +
        "Hellenistic poets.",
      group: ROMAN_GROUP,
    }, "pp. 1–10"),
    romanSection({
      slug: "roman-mythos",
      title: "Auflösung der mythischen Empfindungsweise der Griechen",
      english: "The Dissolution of the Greeks’ Mythical Way of Feeling",
      summary: "Part One, section 1: why the older poets kept to inherited myth, and how science, a new piety, " +
        "allegory and Euripides ended the living belief that had sustained mythical poetry.",
      group: EROTIK_GROUP,
    }, "pp. 11–15"),
    romanSection({
      slug: "roman-individualismus",
      title: "Individualistischer Zug der hellenistischen Culturepoche",
      english: "The Individualist Bent of the Hellenistic Age",
      summary: "Part One, section 2: the Hellenistic monarchies, the great new cities and the split between the " +
        "educated and the people loosen the individual from the faith and customs of his tribe.",
      group: EROTIK_GROUP,
    }, "pp. 15–19"),
    romanSection({
      slug: "roman-mythische-stoffe",
      title: "Stellung der Dichter hellenistischer Zeit zu mythischen Stoffen",
      english: "The Hellenistic Poets and Mythical Material",
      summary: "Part One, section 3: the learned poets of the Hellenistic courts still told the old myths, but as " +
        "scholars and artists rather than believers; Apollonius’ Medea shows what feeling they could still give them.",
      group: EROTIK_GROUP,
    }, "pp. 19–22"),
    romanSection({
      slug: "roman-legenden",
      title: "Neue Stoffe erzählender Dichtung. Legenden; im Besonderen erotische Legenden",
      english: "New Material for Narrative Poetry: Legends, and Erotic Legends in Particular",
      summary: "Part One, section 4: the poets turn to local legends of out-of-the-way places, and above all to " +
        "legends of love.",
      group: EROTIK_GROUP,
    }, "pp. 22–27"),
    romanSection({
      slug: "roman-tragiker",
      title: "Erotische Sagen dichterisch ausgeführt von Stesichorus; von Sophokles und Euripides",
      english: "Erotic Legends in the Poetry of Stesichorus, Sophocles and Euripides",
      summary: "Part One, section 5: epic and older tragedy shunned love as a passive affliction; Stesichorus’ lyric " +
        "narratives, Sophocles’ Phaedra, the first love tragedy, and above all Euripides brought it on stage.",
      group: EROTIK_GROUP,
    }, "pp. 27–35"),
    romanSection({
      slug: "roman-pantomimus",
      title: "Von den jüngeren Tragikern und vom Pantomimus",
      english: "In the Younger Tragedians and the Pantomime",
      summary: "Part One, section 6: the later tragedians follow Euripides with Scylla, Myrrha, Byblis and Harpalyke, " +
        "and the love fables survive in the pantomime.",
      group: EROTIK_GROUP,
    }, "pp. 35–38"),
    romanSection({
      slug: "roman-historiker",
      title: "Erotische Sagen, gesammelt von Historikern und Antiquaren",
      english: "Erotic Legends Collected by Historians and Antiquarians",
      summary: "Part One, section 7: Ctesias, the general historians and the local histories of Miletus, Ephesus and " +
        "Bithynia gathered love legends before the poets; the Persian dream-love of Zariadres and Odatis and its " +
        "Eastern kin; Antiochus and Stratonice.",
      group: EROTIK_GROUP,
    }, "pp. 38–55"),
    romanSection({
      slug: "roman-philosophen",
      title: "Schriften der Philosophen über Liebe und Liebesabenteuer",
      english: "Writings of the Philosophers on Love and Love Adventures",
      summary: "Part One, section 8: after Euripides the Peripatetics, Clearchus of Soli above all, wrote on love in " +
        "anecdotes and pedantic questions that already sound like the novelists’ gallant sophistry.",
      group: EROTIK_GROUP,
    }, "pp. 55–59"),
    romanSection({
      slug: "roman-frauen",
      title: "Thatsächliche Lebensverhältnisse der griechischen Frauen in hellenistischer Zeit",
      english: "The Actual Conditions of Greek Women’s Lives in the Hellenistic Age",
      summary: "Part One, section 9: love becomes the supreme passion of poetry, yet only at the courts did women’s " +
        "real position change; the new erotic poetry voices a longing, not the life of secluded wives.",
      group: EROTIK_GROUP,
    }, "pp. 59–72"),
    romanSection({
      slug: "roman-erotiker",
      title: "Erotische Erzählungen der hellenistischen Dichter",
      english: "Erotic Narratives of the Hellenistic Poets",
      summary: "Part One, section 10: from Mimnermus and Antimachus to the love stories of Philetas, Hermesianax, " +
        "Alexander Aetolus, Phanocles, Callimachus, Euphorion, Nicander and Parthenius.",
      group: EROTIK_GROUP,
    }, "pp. 72–97"),
    romanSection({
      slug: "roman-parthenius",
      title: "Urkundlichkeit dieser erotischen Erzählungen",
      english: "The Sources of These Erotic Narratives",
      summary: "Part One, section 11: the poets took their love stories from attested legend, carried sentimental love " +
        "into heroic myth and even Olympus (Medea, Oenone and Paris), drew on the historians’ collections, and " +
        "Parthenius gathered them, with source notes added by a later scholar.",
      group: EROTIK_GROUP,
    }, "pp. 97–116"),
    romanSection({
      slug: "roman-vorlaeufer",
      title: "Die erotische Erzählung der hellenistischen Dichter als Vorläufer des spätgriechischen Liebesromanes",
      english: "The Erotic Narrative of the Hellenistic Poets as Forerunner of the Late Greek Love Novel",
      summary: "Part One, section 12: Hellenistic love poetry, a poetry of feeling, reconstructed from Catullus, Ovid, " +
        "Nonnus and Musaeus; the festival meeting, love at first sight and its symptoms make these tales the " +
        "oldest Greek love novels in miniature.",
      group: EROTIK_GROUP,
    }, "pp. 116–166"),
    romanSection({
      slug: "roman-reisefabel",
      title: "Der griechische Roman äusserlich zusammengesetzt aus einer erotischen Fabel und einer Masse " +
        "phantastischer Abenteuer zu Land und See",
      english: "The Greek Novel Outwardly Composed of an Erotic Fable and a Mass of Fantastic Adventures by Land and Sea",
      summary: "Part Two, section 1: prose should have made the novel an inward, psychological genre; the Greek " +
        "novel instead piles up outward adventures by land and sea and joins its stock love story to a second " +
        "element, the fabulous travel tale.",
      group: UTOPIEN_GROUP,
    }, "pp. 167–172"),
    romanSection({
      slug: "roman-reisemaerchen",
      title: "Ethnographische Phantasien und Märchen in der Odyssee — den Argonautenabenteuern — dem Gedichte des " +
        "Aristeas — den Reiseberichten des Pytheas, Ktesias, Megasthenes u. A.",
      english: "Ethnographic Fantasies and Fairy Tales in the Odyssey, the Argonauts’ Adventures, the Poem of Aristeas " +
        "and the Travel Reports of Pytheas, Ctesias, Megasthenes and Others",
      summary: "Part Two, section 2: the poetry of the strange, from sailors’ legends, the Odyssey and the Argonauts " +
        "to the wonder reports of Aristeas, Ctesias and Megasthenes; Indian travel tales, Sindbad and the Alexander " +
        "romance; Lucian’s True Stories as the parody of a large literature.",
      group: UTOPIEN_GROUP,
    }, "pp. 172–194"),
    romanSection({
      slug: "roman-utopien",
      title: "Verbindung ethnographischer Fabulistik mit philosophischen und politischen Idealvorstellungen",
      english: "The Joining of Ethnographic Fable-Telling with Philosophical and Political Ideals",
      summary: "Part Two, section 3: utopias set among distant, virtuous peoples: Plato’s Atlantis, Theopompus’ " +
        "Meropis, Hecataeus’ Hyperboreans, the blessed islands of the west, Euhemerus’ Panchaea and the island of " +
        "Iambulus, which Rohde reads as the Stoic and Cynic ideal rather than a real Sunda island.",
      group: UTOPIEN_GROUP,
    }, "pp. 194–242"),
    romanSection({
      slug: "roman-antonius-diogenes",
      title: "Verbindung ethnographischer Phantastik mit einer erotischen Fabel zum Roman",
      english: "The Joining of Ethnographic Fantasy with an Erotic Fable into the Novel",
      summary: "Part Two, section 4: Antonius Diogenes’ Wonders beyond Thule, known from Photius, dated to the first " +
        "century and the Pythagorean revival: a repertory of travellers’ wonders with a thin love story, and the " +
        "model of the later novels, whose ruling power is Tyche, chance.",
      group: UTOPIEN_GROUP,
    }, "pp. 242–287"),
    romanSection({
      slug: "roman-rhetorik",
      title: "Aeussere und innere Gründe der erneuten Blüthe griechischer Rhetorik in der Kaiserzeit",
      english: "Outward and Inner Causes of the Renewed Flowering of Greek Rhetoric under the Empire",
      summary: "Part Three, section 1: from Attic oratory through the Asianic school and Rome to the “second " +
        "sophistic” of the second century, revived by imperial favour, the need for finished prose, rhetoric’s place " +
        "in education, and a Hellenic pride that found its last form in the art of speech.",
      group: SOPHISTIK_GROUP,
    }, "pp. 288–301"),
    romanSection({
      slug: "roman-sophisten",
      title: "Wirksamkeit der Sophisten als Lehrer und als Prunkredner",
      english: "The Work of the Sophists as Teachers and as Display Orators",
      summary: "Part Three, section 2: imperial and civic chairs of rhetoric; the sophists of Smyrna and Athens and " +
        "their improvised display speeches, with claque, sing-song delivery, tours and fame; their vanity and " +
        "rivalries, in Herodes Atticus, Polemo, Aristides and others.",
      group: SOPHISTIK_GROUP,
    }, "pp. 301–318"),
    romanSection({
      slug: "roman-sophistenlitteratur",
      title: "Litterarische Thätigkeit der Sophisten",
      english: "The Literary Activity of the Sophists",
      summary: "Part Three, section 3: sophistic oratory annexes history and philosophy, turns to the glorified past " +
        "and to fantasy, and imitates Gorgias and the Asianists; grammarians supply an Attic vocabulary; rhetoric " +
        "seeks its own poetry in prose, from which the love novel came.",
      group: SOPHISTIK_GROUP,
    }, "pp. 318–336"),
    romanSection({
      slug: "roman-schulthemen",
      title: "Phantastische Schulthemen der Sophisten",
      english: "The Sophists’ Fantastic School Themes",
      summary: "Part Three, section 4: violent and erotic school themes in Seneca and Quintilian; love letters, " +
        "erotic progymnasmata and novelists known only by name; the novel as the rhetorical school’s “dramatic " +
        "narrative”; the three periods of the sophistic, from Hadrian to Gaza.",
      group: SOPHISTIK_GROUP,
    }, "pp. 336–360"),
    romanSection({
      slug: "roman-jamblichus",
      title: "Des Jamblichus Babylonische Geschichten",
      english: "Iamblichus’ Babylonian Stories",
      summary: "Part Four, section 1: Iamblichus, a Syrian schooled in Babylonian lore, wrote under King Soaemus " +
        "after the Parthian war; the story of Rhodanes and Sinonis from Photius’ excerpt; a chain of outward " +
        "adventures ruled by Tyche, on Antonius Diogenes’ pattern, with sophistic speeches and descriptions.",
      group: ROMANE_GROUP,
    }, "pp. 361–381"),
    romanSection({
      slug: "roman-xenophon",
      title: "Des Xenophon von Ephesus Ephesische Geschichten",
      english: "Xenophon of Ephesus’ Ephesian Stories",
      summary: "Part Four, section 2: Habrocomes and Anthia, parted, captured and reunited at Rhodes; an early date " +
        "from Xenophon’s settings, offices and borrowings; puppet characters, a dry and compressed narrative that " +
        "may be an epitome, and plain, unrhetorical language.",
      group: ROMANE_GROUP,
    }, "pp. 381–408"),
    romanSection({
      slug: "roman-apollonius",
      title: "Geschichte des Apollonius von Tyrus",
      english: "The Story of Apollonius of Tyre",
      summary: "Part Four, section 3: the Latin Story of Apollonius of Tyre, a chapbook coarsened by a Christian " +
        "reviser from a Greek sophistic novel of the third century or later, whose Antiochus prologue and stay at " +
        "Tarsus are clumsy additions.",
      group: ROMANE_GROUP,
    }, "pp. 408–424"),
    romanSection({
      slug: "roman-heliodor",
      title: "Des Heliodor Aethiopische Geschichten",
      english: "Heliodorus’ Ethiopian Stories",
      summary: "Part Four, section 4: Theagenes and Chariclea book by book; not the Christian bishop of Tricca but a " +
        "devout Neopythagorean of the sun cult of Emesa, after Apollonius of Tyana; a bookish Ethiopia, a masterly " +
        "plan and a bombastic style; probably of Aurelian’s age.",
      group: ROMANE_GROUP,
    }, "pp. 424–467"),
    romanSection({
      slug: "roman-achilles-tatius",
      title: "Des Achilles Tatius Geschichte von Leucippe und Klitophon",
      english: "Achilles Tatius’ Story of Leucippe and Clitophon",
      summary: "Part Four, section 5: the plot; dated after Musaeus and before Aristaenetus, a contemporary of " +
        "Nonnus’ school and probably a Christian; hollow gods, a spiteful Tyche, soulless characters and a story " +
        "overgrown by speeches, letters and descriptions: the most pronounced sophistic.",
      group: ROMANE_GROUP,
    }, "pp. 467–485"),
    romanSection({
      slug: "roman-chariton",
      title: "Des Chariton Geschichte von Chaereas und Kallirrhoë",
      english: "Chariton’s Story of Chaereas and Callirhoe",
      summary: "Part Four, section 6: the plot; Chariton of Aphrodisias, a rhetor behind an allegorical name, writes " +
        "a naive “historical” novel driven by Aphrodite on Xenophon’s machinery; the plainest design of the " +
        "sophistic novels, with tearful figures and a clear, purer, Homer-inlaid style.",
      group: ROMANE_GROUP,
    }, "pp. 485–498"),
    romanSection({
      slug: "roman-longus",
      title: "Des Longus Hirtengeschichte von Daphnis und Chloë",
      english: "Longus’ Pastoral Story of Daphnis and Chloe",
      summary: "Part Four, section 7: the four books; date and home uncertain; the pastoral novel grown from the " +
        "Hellenistic love of country life, comedy and the sophists’ idyllic descriptions; the Greek feeling for " +
        "nature; borrowed adventures and a studied, thoroughly sophistic naivety of style.",
      group: ROMANE_GROUP,
    }, "pp. 498–521"),
    romanSection({
      slug: "roman-byzantiner",
      title: "Byzantinische Liebesromane",
      english: "Byzantine Love Novels",
      summary: "Part Four, section 8: the Byzantine imitations of the Comnenian age, Eustathius’ Hysmine and " +
        "Hysminias, Theodorus Prodromus, Nicetas Eugenianus and Constantine Manasses; traces of late Greek novels " +
        "in Western romance, and Boccaccio’s Cimone and Efigenia, which ends the book.",
      group: ROMANE_GROUP,
    }, "pp. 521–542"),
    {
      slug: "goetternamen-vorwort",
      abbr: "Götternamen Vorw.",
      title: "Götternamen — Vorwort",
      english: "The Names of the Gods — Preface",
      summary: "Usener’s preface of November 1895: mythology as hitherto practised only gathers material; its task as a " +
        "science is a theory of the forms of religious ideas, beginning with religious concept formation, the part " +
        "this book attempts.",
      collection: "usener",
      group: USENER_GROUP,
      levels: [{ name: "Paragraph" }],
      sources: { de: `${USENER_EDITION}, pp. V–VII. ${MORPH_NOTE}`, en: USENER_ENGLISH },
    },
    usenerSection({
      slug: "goetternamen-wort-und-begriff",
      title: "Wort und begriff",
      english: "Word and Concept",
      summary: "Section 1, after the book’s motto: a thing’s name settles out of the impressions it makes, so the words " +
        "of a language are the only record of how its concepts were formed, and the names of gods the only record of " +
        "how the ideas of gods were.",
    }, "pp. 2–5"),
    usenerSection({
      slug: "goetternamen-formale-wucherung",
      title: "Formale wucherung",
      english: "Formal Proliferation",
      summary: "Section 2: how suffixes multiply one stem into parallel names of the same meaning, in Latin and Greek " +
        "names of gods (Πέρσης, Νηλεύς, Ἀχιλλεύς, Ἠλέκτωρ, the patronymics, Ὑπερίων, Κρονίων), and what follows for " +
        "figures of myth that a change of form split in two.",
    }, "pp. 6–29"),
    usenerSection({
      slug: "goetternamen-weibliche-goetternamen",
      title: "Bildung weiblicher götternamen",
      english: "Formation of Feminine Names of Gods",
      summary: "Section 3: feminine names of gods formed beside masculine ones in the Rigveda, in Latin and in Greek " +
        "(Ἀταλάντη, Δίκτη and Δίκτυννα, Θυιάς and Θυώνη, Σάβαι and Ὕας).",
    }, "pp. 29–47"),
    usenerSection({
      slug: "goetternamen-begriffliche-wucherung",
      title: "Begriffliche wucherung",
      english: "Conceptual Proliferation",
      summary: "Section 4: a concept multiplied by synonyms in the language of poetry and in mythological names: " +
        "Ἀρίστη, Καλλίστη, Ἄλκιμος and Ἀλκιμέδων.",
    }, "pp. 48–56"),
    usenerSection({
      slug: "goetternamen-erneuerung",
      title: "Erneuerung des begriffs",
      english: "Renewal of the Concept",
      summary: "Section 5: a concept that has faded in an old name is renewed in a new one of the same meaning: the " +
        "‘all-illuminator’, the ‘all-seer’, names in παν-, Sanskrit sam- and Greek ἐν (Ἔνδιος), homonyms and synonyms.",
    }, "pp. 56–73"),
    usenerSection({
      slug: "goetternamen-durchsichtige-goetternamen",
      title: "Begrifflich durchsichtige götternamen",
      english: "Conceptually Transparent Names of Gods",
      summary: "Section 6: names of gods whose meaning was still understood, the special gods each assigned to a single " +
        "act, and the indigitamenta of Roman religion, which list them by the stages of ploughing, sowing and birth.",
    }, "pp. 73–79"),
    usenerSection({
      slug: "goetternamen-litauische-goetter",
      title: "Litauische götter",
      english: "Lithuanian Gods",
      summary: "Section 7: the history and sources of the old Lithuanian religion, Usener’s alphabetical list of the " +
        "Lithuanian gods and of the Latvian ones, what kind of gods they were, a survey of them, and how their names " +
        "are formed.",
    }, "pp. 79–115"),
    usenerSection({
      slug: "goetternamen-heilige",
      title: "Die christlichen heiligen des volksglaubens",
      english: "The Christian Saints of Popular Belief",
      summary: "Section 8: how the saints of the Catholic litanies took the place of the old special gods, each called " +
        "on against one ill or for one task, with an alphabetical list of saints and their patronages.",
    }, "pp. 116–122"),
    usenerSection({
      slug: "goetternamen-attische-sondergoetter",
      title: "Attische",
      english: "Attic Special Gods",
      summary: "Section 9, the first on Greek special gods: the Attic gods of birth, nursing and growth, Καλλιγένεια, " +
        "Κουροτρόφος and Nutrix, Damia and Auxesia, the Charites and the Horai, the daughters of Kekrops, Erichthonios " +
        "and Erechtheus, Kekrops himself, and gods like them in other regions.",
    }, "pp. 122–147", USENER_GREEK_GROUP),
    usenerSection({
      slug: "goetternamen-goettlicher-arzt",
      title: "Der göttliche arzt",
      english: "The Divine Physician",
      summary: "Section 10: the healing gods, Iatros and Paian, the Elean brothers of Herakles, Cheiron, Akesidas and " +
        "others, Medeia, and the family of Asklepios.",
    }, "pp. 147–171", USENER_GREEK_GROUP),
    usenerSection({
      slug: "goetternamen-stadterhaltende-goetter",
      title: "Stadterhaltende götter",
      english: "Gods Who Preserve the City",
      summary: "Section 11: the gods who keep a city safe, Sosipolis, Orthopolis and Sozon, and Alexandra.",
    }, "pp. 172–177", USENER_GREEK_GROUP),
    usenerSection({
      slug: "goetternamen-licht-des-himmels",
      title: "Das licht des himmels",
      english: "The Light of the Sky",
      summary: "Section 12: how the idea of the light of the sky branched out and was applied to life, its survival in " +
        "Christianity, the times of day and ideas of space, Zeus, and the root luk- in Lykos, Lycia and the Lycians, " +
        "the Danaoi, compounds in Λυκ- and Κυν-, the Lykeion, and Lykos as a god of the law court.",
    }, "pp. 177–216", USENER_GREEK_GROUP),
    usenerSection({
      slug: "goetternamen-beinamen",
      title: "Beinamen der götter",
      english: "Epithets of the Gods",
      summary: "Section 13: epithets of the great gods that were once special gods of their own, the ‘ruler’, Δέσποινα, " +
        "Πότνια and Βασίλεια, epithets taken from places, how names of places relate to names of gods, and old special " +
        "gods of the field surviving as epithets.",
    }, "pp. 216–247", USENER_GREEK_GROUP),
    usenerSection({
      slug: "goetternamen-daemonen-und-heroen",
      title: "Dämonen und heroen",
      english: "Daemons and Heroes",
      summary: "Section 14: daemons and heroes as former special gods, the animist theory, gods of the kitchen and the " +
        "mill, of growth, of success, of averting evil and of keeping watch, Hesychos and Euphemos, gods of news and " +
        "messages, and how widely such figures spread.",
    }, "pp. 247–273", USENER_GREEK_GROUP),
    usenerSection({
      slug: "goetternamen-umblick",
      title: "Umblick",
      english: "Survey",
      summary: "Section 15: Welcker’s and Schelling’s views of how polytheism relates to monotheism, the nature of the " +
        "original concepts of gods, and the historical testimony: the Iberians, a Thracian tribe on Athos, the " +
        "‘godless’ (ἄθεοι), and Herodotos on the origin of Greek religion.",
    }, "pp. 273–279", USENER_LATE_GROUP),
    usenerSection({
      slug: "goetternamen-augenblicksgoetter",
      title: "Augenblicksgötter",
      english: "Momentary Gods",
      summary: "Section 16: momentary gods among the Lithuanians and in harvest customs, the Eiresione, the spear, " +
        "Keraunos, moon and sun, momentary feelings, the daemon, the genius, Iunones and Veneres, Eileithyia, and the " +
        "deified concepts of the Roman imperial age.",
    }, "pp. 279–301", USENER_LATE_GROUP),
    usenerSection({
      slug: "goetternamen-persoenliche-goetter",
      title: "Entstehung persönlicher götter",
      english: "The Origin of Personal Gods",
      summary: "Section 17: the stages before personal gods, Apollon and how his name became a proper name, the renewal " +
        "of the concept, and what follows from it.",
    }, "pp. 301–317", USENER_LATE_GROUP),
    usenerSection({
      slug: "goetternamen-sprachgeschichte",
      title: "Thatsachen der sprachgeschichte",
      english: "Facts from the History of Language",
      summary: "Section 18: facts of language that confirm the theory: the language of hunters, and how specific and " +
        "generic concepts arise.",
    }, "pp. 317–323", USENER_LATE_GROUP),
    usenerSection({
      slug: "goetternamen-folgerungen",
      title: "Folgerungen",
      english: "Conclusions",
      summary: "Section 19: conclusions against comparative mythology: parallels between Indians and Greeks, " +
        "Graeco-Italic parallels, Mutinus and Μυτίων, Faunus and Θαύων, and the result for method.",
    }, "pp. 323–330", USENER_LATE_GROUP),
    usenerSection({
      slug: "goetternamen-ausgestaltung",
      title: "Ausgestaltung persönlicher götter",
      english: "The Elaboration of Personal Gods",
      summary: "Section 20: how personal gods take shape through myth and by drawing in neighbouring concepts (Apollon), " +
        "polyonymy, the subordination of concepts still transparent, the monotheistic heightening of personal gods, " +
        "syncretism, general concepts of god, the gathering of ‘all the gods’ into one concept, and the goal of " +
        "polytheistic religious development.",
    }, "pp. 330–349", USENER_LATE_GROUP),
    usenerSection({
      slug: "goetternamen-eigennamen",
      title: "Menschliche eigennamen",
      english: "Human Proper Names",
      summary: "Section 21: names of gods in the proper names of men: Klearchos’ division of Greek names into " +
        "theophoric and godless, names taken from cults, names formed from names of gods by suffix, the compound " +
        "elements of such names (-αγορας, -δικος … -φιλος), Roman names, names of gods borne by men, names taken " +
        "from former special gods, and the names of a family as evidence of its cult.",
    }, "pp. 349–364", USENER_LATE_GROUP),
    usenerSection({
      slug: "goetternamen-abstracte-begriffe",
      title: "Abstracte gottesbegriffe",
      english: "Abstract Concepts of God",
      summary: "Section 22: abstract concepts personified and worshipped as gods, Δημοκρατία, Εὐτυχία, Ὑγίεια and " +
        "their kin, their subordination to personal gods, their origin in adjectives, the word formation of " +
        "abstract nouns in Greek and Latin, and in closing animation, or personification, as the root of symbol " +
        "and myth.",
    }, "pp. 364–375", USENER_LATE_GROUP),
    {
      slug: "hellenismus-vorwort",
      abbr: "Hell.² I Vorw.",
      title: "Geschichte des Hellenismus — Vorwort",
      english: "History of Hellenism — Preface",
      summary: "Droysen’s preface of May 1877 to the new edition: neither a reprint nor the larger work the preface " +
        "of 1836 had promised, but the old idea set out more precisely; the notes and appendices weigh the evidence " +
        "the narrative cannot; and why the whole now bears the name Hellenism.",
      collection: "droysen",
      group: HELLENISMUS_GROUP,
      levels: [{ name: "Paragraph" }],
      sources: { de: `${DROYSEN_EDITION}, Halbband 1, pp. IX–X. ${MORPH_NOTE}`, en: DROYSEN_ENGLISH },
    },
    hellenismusChapter({
      slug: "hellenismus-aufgabe",
      title: "Die Aufgabe — Der Gang der griechischen Entwickelung",
      english: "The Task — The Course of Greek Development",
      summary: "Book One, chapter 1: Alexander as the end of one epoch and the beginning of another; the course of " +
        "Greek history from the heroic age through the Persian Wars, Athens and Sparta to the fourth century; " +
        "Philip II’s policy and the Corinthian League of 338; and the Persian empire down to Darius III.",
      group: ALEXANDER_1_GROUP,
    }, "pp. 1–66"),
    hellenismusChapter({
      slug: "hellenismus-makedonien",
      title: "Das makedonische Land, Volk, Königthum",
      english: "The Macedonian Land, People and Kingship",
      summary: "Book One, chapter 2: the Macedonian land, people and kingship; Philip II’s policy at home, the nobility " +
        "and the court; Olympias and Alexander’s youth; the rift in the royal house over Attalus; and Philip’s murder.",
      group: ALEXANDER_1_GROUP,
    }, "pp. 67–102"),
    hellenismusChapter({
      slug: "hellenismus-gefahren",
      title: "Gefahren von Außen — Der Zug nach Griechenland 336",
      english: "Dangers from Without — The March into Greece, 336",
      summary: "Book One, chapter 3: the dangers at Alexander’s accession; his march into Greece in 336 and the renewal " +
        "of the Corinthian League; the end of Attalus; the campaign against the Thracians, to the Danube and against " +
        "the Illyrians; the second march into Greece, the destruction of Thebes, and the league renewed again.",
      group: ALEXANDER_1_GROUP,
    }, "pp. 103–147"),
    hellenismusChapter({
      slug: "hellenismus-granikos",
      title: "Die Vorbereitungen zum Kriege — Schlacht am Granikos",
      english: "The Preparations for War — The Battle of the Granicus",
      summary: "Book Two, chapter 1: the preparations for the war, the coinage, the king’s relations to the league and " +
        "the army; the crossing into Asia and the battle of the Granicus; the occupation of the west coast of Asia " +
        "Minor, the conquest of Halicarnassus, the march through Lycia, Pamphylia and Pisidia, and the organisation of " +
        "the new territories.",
      group: ALEXANDER_2_GROUP,
    }, "pp. 149–236"),
    hellenismusChapter({
      slug: "hellenismus-issos",
      title: "Persische Rüstungen — Schlacht bei Issos",
      english: "Persian Armaments — The Battle of Issus",
      summary: "Book Two, chapter 2: the Persian armaments, Memnon’s fleet and the Greeks; Alexander’s march over the " +
        "Taurus and the occupation of Cilicia; the battle of Issus and the manifesto; the stir in Greece; the siege of " +
        "Tyre, the capture of Gaza and the occupation of Egypt.",
      group: ALEXANDER_2_GROUP,
    }, "pp. 237–307"),
    hellenismusChapter({
      slug: "hellenismus-gaugamela",
      title: "Die persischen Rüstungen — Schlacht bei Gaugamela",
      english: "The Persian Armaments — The Battle of Gaugamela",
      summary: "Book Two, chapter 3: the Persian armaments; Alexander’s march through Syria, over the Euphrates and to " +
        "the Tigris; the battle of Gaugamela; the march to Babylon, the occupation of Susa, the march into Persis and " +
        "the burning of Persepolis.",
      group: ALEXANDER_2_GROUP,
    }, "pp. 308–366"),
    hellenismusChapter({
      slug: "hellenismus-dareios",
      title: "Aufbruch aus Persepolis — Dareios Rückzug aus Ekbatana",
      english: "The Departure from Persepolis — Darius’ Retreat from Ecbatana",
      summary: "Book Two, chapter 4: the departure from Persepolis; Darius’ retreat from Ecbatana and his murder; " +
        "Alexander in Parthia and Hyrcania; Zopyrion’s expedition, the Thracian revolt and Agis’ rising in Greece, its " +
        "defeat and the pacification of Greece.",
      group: ALEXANDER_2_GROUP,
    }, "pp. 367–400"),
    hellenismusChapter({
      slug: "hellenismus-bessos",
      title: "Verfolgung des Bessos — Die entdeckte Verschwörung",
      english: "The Pursuit of Bessus — The Conspiracy Discovered",
      summary: "Book Three, chapter 1: the pursuit of Bessus and the rising in Areia; the army’s march south through " +
        "Areia, Drangiana and Arachosia to the southern slope of the Indian Caucasus; Alexander’s idea and Aristotle’s " +
        "theory; the conspiracy discovered, and the new organisation of the army.",
      group: ALEXANDER_3_GROUP,
    }, "pp. 1–32", "I.2"),
    hellenismusChapter({
      slug: "hellenismus-sogdiana",
      title: "Alexander nach Baktra — Empörung in Sogdiana",
      english: "Alexander to Bactra — The Revolt in Sogdiana",
      summary: "Book Three, chapter 2: Alexander to Bactra; the pursuit of Bessus and his surrender; the march against " +
        "the Scythians on the Jaxartes; the revolts in Sogdiana and their subjection; the winter quarters in Zariaspa " +
        "and Nautaca; the murder of Cleitus; the barons’ strongholds; the marriage with Roxane; the conspiracy of the " +
        "pages and the punishment of Callisthenes.",
      group: ALEXANDER_3_GROUP,
    }, "pp. 33–94", "I.2"),
    hellenismusChapter({
      slug: "hellenismus-hydaspes",
      title: "Das indische Land — Schlacht am Hydaspes",
      english: "The Land of India — The Battle of the Hydaspes",
      summary: "Book Three, chapter 3: the land of India; the fighting west of the Indus and its crossing; the march " +
        "to the Hydaspes and the prince of Taxila; the war against King Porus and the battle of the Hydaspes; the " +
        "fighting against the free tribes; the army at the Hyphasis, and the turn back.",
      group: ALEXANDER_3_GROUP,
    }, "pp. 95–165", "I.2"),
    hellenismusChapter({
      slug: "hellenismus-indus",
      title: "Die Rückkehr — Der Kampf gegen die Maller",
      english: "The Return — The Fight against the Malli",
      summary: "Book Three, chapter 4: the return; the fleet on the Acesines; the fight against the Malli and " +
        "Alexander’s mortal danger; the fighting on the lower Indus and Craterus’ departure; the fighting in the Indus " +
        "delta, Alexander’s voyage into the Ocean, and his departure from India.",
      group: ALEXANDER_3_GROUP,
    }, "pp. 166–210", "I.2"),
    hellenismusChapter({
      slug: "hellenismus-gedrosien",
      title: "Der Zug durch Gedrosien — Die Hochzeitfeier in Susa",
      english: "The March through Gedrosia — The Wedding Feast at Susa",
      summary: "Book Four, chapter 1: the departure from India; the fighting in the land of the Oreitae; the army’s " +
        "march through the Gedrosian desert and the arrival of its remnants in Carmania; Nearchus in Harmozia; " +
        "disorder in the empire and the punishments; the return to Persia; the second flight of Harpalus; the " +
        "wedding feast at Susa; the new organisation of the army, and the departure for Opis.",
      group: ALEXANDER_4_GROUP,
    }, "pp. 211–254", "I.2"),
    hellenismusChapter({
      slug: "hellenismus-opis",
      title: "Der Soldatenaufruhr in Opis — Die Politik Alexanders",
      english: "The Mutiny at Opis — Alexander’s Policy",
      summary: "Book Four, chapter 2: the mutiny of the soldiers at Opis and the veterans sent home; Harpalus in " +
        "Greece and the breaking-up of the parties at Athens; the order for the return of the exiles; Harpalus’ " +
        "intrigues at Athens and the Harpalus trial; Alexander’s internal policy and its effects.",
      group: ALEXANDER_4_GROUP,
    }, "pp. 255–305", "I.2"),
    hellenismusChapter({
      slug: "hellenismus-tod",
      title: "Hephaistions Tod — Alexanders Tod",
      english: "Hephaestion’s Death — Alexander’s Death",
      summary: "Book Four, chapter 3: Alexander’s march to Media and Hephaestion’s death; the campaign against the " +
        "Cossaeans; the return to Babylon and the embassies; expeditions into the southern sea, armaments and new " +
        "plans; Alexander’s illness and death.",
      group: ALEXANDER_4_GROUP,
    }, "pp. 306–340", "I.2"),
    hellenismusChapter({
      slug: "hellenismus-chronologie",
      title: "Beilage I: Die Chronologie des Todes Alexanders",
      english: "Appendix I: The Chronology of Alexander’s Death",
      summary: "Appendix I: the Attic and the Macedonian calendar in the dates of Alexander’s history; Plutarch’s " +
        "equations of the months; the dates of Nearchus’ voyage and of Alexander’s death; then the chronology of " +
        "Diodorus, his archon years set against the Attic ones in tables, and the confusion it brings into his " +
        "account of Alexander and the Successors.",
      group: ALEXANDER_BEILAGEN_GROUP,
    }, "pp. 341–374", "I.2"),
    hellenismusChapter({
      slug: "hellenismus-materialien",
      title: "Beilage II: Die Materialien zur Geschichte Alexanders",
      english: "Appendix II: The Materials for the History of Alexander",
      summary: "Appendix II: the ancient accounts of Alexander that survive and the sources behind them; the " +
        "earliest writers on Alexander, from the court journals and Callisthenes to Ptolemy, Aristobulus and " +
        "Clitarchus; the documents, letters and speeches handed down, and how far they can be trusted.",
      group: ALEXANDER_BEILAGEN_GROUP,
    }, "pp. 375–420", "I.2"),
    hellenismusChapter({
      slug: "hellenismus-babylon",
      title: "Alexanders Tod — Vertheilung der Satrapien",
      english: "Alexander’s Death — The Distribution of the Satrapies",
      summary: "Volume II, Book One, chapter 1: Alexander’s death; the generals’ arrangement of the regency; " +
        "Arrhidaeus proclaimed king by the infantry; the struggle between the cavalry and the infantry and the " +
        "agreement between them; the lustration of the army and Meleager’s death; the distribution of the satrapies.",
      group: DIADOCHEN_1_GROUP,
    }, "pp. 1–39", "II.1"),
    hellenismusChapter({
      slug: "hellenismus-lamia",
      title: "Der lamische Krieg — Demosthenes Tod",
      english: "The Lamian War — Demosthenes’ Death",
      summary: "Volume II, Book One, chapter 2: the peoples of Asia at Alexander’s death and the rising of the Greeks " +
        "settled in Upper Asia; Athens at Alexander’s death, its preparations for war and the Greeks who joined it; " +
        "Antipater’s preparations, the engagement at Heraclea and his siege in Lamia; Leosthenes’ death and " +
        "Antiphilus’ command; Demosthenes’ return; Leonnatus’ approach and fall; the war at sea; the battle of " +
        "Crannon, the negotiations and the capitulation of Athens; Demosthenes’ death; Antipater’s position and the " +
        "war with the Aetolians.",
      group: DIADOCHEN_1_GROUP,
    }, "pp. 40–88", "II.1"),
    hellenismusChapter({
      slug: "hellenismus-perdikkas",
      title: "Perdikkas Zug gegen Aegypten — Perdikkas Tod",
      english: "Perdiccas’ Expedition against Egypt — Perdiccas’ Death",
      summary: "Volume II, Book One, chapter 3: Leonnatus and Eumenes; Perdiccas and Eumenes against Cappadocia and " +
        "Perdiccas against the Pisidians; Neoptolemus and Eumenes; Nicaea, Cleopatra, Cynane and Eurydice; " +
        "Antigonus’ flight; Ptolemy, and Perdiccas’ armaments; Antipater sets out and the war in Asia Minor, with " +
        "the deaths of Craterus and Neoptolemus; the Aetolians against Polysperchon; Ptolemy’s power and his " +
        "winning of Cyrene; Perdiccas’ expedition against Egypt and his death; Ptolemy with the imperial army, the " +
        "judgement on the Perdiccans, Eurydice’s intrigues, the rebellion of the army, and Antipater made regent.",
      group: DIADOCHEN_1_GROUP,
    }, "pp. 89–139", "II.1"),
    hellenismusChapter({
      slug: "hellenismus-triparadeisos",
      title: "Die Theilung von Triparadeisos — Antipatros Tod",
      english: "The Partition of Triparadeisus — Antipater’s Death",
      summary: "Volume II, Book One, chapter 4: a retrospect on the empire since Alexander’s death; the partition of " +
        "the satrapies at Triparadeisus; the Aetolians against Polysperchon; the Perdiccans in Asia Minor and " +
        "Antipater’s return through it; Eumenes in his winter quarters; Antipater’s crossing to Europe and " +
        "Antigonus as strategus in Asia Minor; Eumenes’ retreat and his siege in Nora; Ptolemy occupies " +
        "Phoenicia; Antigonus against Alcetas and Attalus, and master of Asia Minor; Greek affairs under Phocion " +
        "and Demades; Demades’ death and Antipater’s death.",
      group: DIADOCHEN_1_GROUP,
    }, "pp. 140–178", "II.1"),
    hellenismusChapter({
      slug: "hellenismus-polysperchon",
      title: "Polysperchon Reichsverweser — Kassandros Herr von Makedonien",
      english: "Polysperchon Regent — Cassander Master of Macedonia",
      summary: "Volume II, Book Two, chapter 1: a survey of the empire and the royal house; Polysperchon regent and " +
        "Cassander’s flight to Antigonus; Eumenes’ escape from Nora, his command of the Argyraspids in Cilicia and " +
        "the plots against him; Antigonus against Arrhidaeus and his occupation of Lydia; Polysperchon’s decree of " +
        "freedom for the Greeks, the party struggle in Athens and Phocion’s death; Cassander in the Piraeus and " +
        "Polysperchon before Megalopolis; the war at sea between Cleitus and Antigonus; Cassander wins Athens, and " +
        "Nicanor’s death; Eurydice’s alliance with Cassander, Olympias’ return and the deaths of Philip Arrhidaeus " +
        "and Eurydice; Cassander’s march into Macedonia, Aeacides driven from Epirus, the siege of Pydna, " +
        "Olympias’ death, and Cassander master of Macedonia.",
      group: DIADOCHEN_2_GROUP,
    }, "pp. 179–252", "II.1"),
    hellenismusChapter({
      slug: "hellenismus-eumenes",
      title: "Eumenes Zug gen Osten — Eumenes Tod",
      english: "Eumenes’ March to the East — Eumenes’ Death",
      summary: "Volume II, Book Two, chapter 2: the position of the eastern satrapies and Peithon against the " +
        "satraps; Eumenes in Phoenicia, his march to the east and his alliance with the satraps; Antigonus’ march " +
        "to the east, his defeat on the Coprates and his march into Media; the allies in Persis; the battle in " +
        "Paraetacene and the winter quarters in Gabiene; the winter campaign, the conspiracy against Eumenes and " +
        "the battle in Gabiene; Eumenes handed over by the Argyraspids, his death and his character; Peithon’s " +
        "defection and death and the rising of his followers; Antigonus’ distribution of the satrapies, Antigonus " +
        "in Susa and Seleucus’ flight; Antigonus’ character, and a retrospect on the new alignment against him.",
      group: DIADOCHEN_2_GROUP,
    }, "pp. 253–324", "II.1"),
    hellenismusChapter({
      slug: "hellenismus-gaza",
      title: "Bündniß gegen Antigonos — Frieden von 311",
      english: "The Alliance against Antigonus — The Peace of 311",
      summary: "Volume II, Book Three, chapter 1: the alliance of Ptolemy, Cassander, Lysimachus and Asander against " +
        "Antigonus and the negotiations; Antigonus’ armaments and his new fleet; the first years of the war in Asia " +
        "Minor, Syria, Greece, Euboea, Cyprus and Cyrene, Antigonus’ capture of Tyre and Asander’s capitulation; the " +
        "struggle for Epirus and the Peloponnese; the battle of Gaza and Ptolemy’s occupation of Syria; Seleucus’ " +
        "return to Babylon and Nicanor’s defeat; Demetrius’ victory at Myus and Ptolemy’s withdrawal from Syria; the " +
        "campaigns against the Nabataeans and against Babylon; the peace of 311.",
      group: DIADOCHEN_3_GROUP,
    }, "pp. 1–68", "II.2"),
    hellenismusChapter({
      slug: "hellenismus-herakles",
      title: "Der junge König Alexander von Kassandros ermordet — Kleopatras Tod",
      english: "The Young King Alexander Murdered by Cassander — Cleopatra’s Death",
      summary: "Volume II, Book Three, chapter 2: the young king Alexander in Cassander’s custody and his murder; the " +
        "presumed war between Antigonus and Seleucus; Ptolemy as liberator of the Greeks and the defection of the " +
        "strategus Ptolemy; the migration of the Autariatae; Heracles as pretender to the empire and his murder; " +
        "Ptolemy’s vengeance on Nicocles of Cyprus and his campaigns on the coast of Asia Minor and in Greece; the " +
        "foundation of Lysimachia; Agathocles of Syracuse in Africa and the death of Ophellas of Cyrene before " +
        "Carthage; Cyrene subdued by Magas; Cleopatra’s death.",
      group: DIADOCHEN_3_GROUP,
    }, "pp. 69–100", "II.2"),
    hellenismusChapter({
      slug: "hellenismus-salamis",
      title: "Die griechischen Staaten — Antigonos König",
      english: "The Greek States — Antigonus King",
      summary: "Volume II, Book Three, chapter 3: the Greek states and the Aetolian, Boeotian and Arcadian leagues; the " +
        "Peloponnese; Athens under Demetrius of Phalerum; Antigonus’ plan to free Greece, and Demetrius’ character; " +
        "Demetrius’ landing, the sieges of Megara and Munychia and the restoration of Athenian freedom; Demetrius in " +
        "Athens; the breach between Antigonus and Ptolemy and the Cyprian war; the siege of Salamis and the sea " +
        "battle; Demetrius victorious, and Antigonus king.",
      group: DIADOCHEN_3_GROUP,
    }, "pp. 101–138", "II.2"),
    hellenismusChapter({
      slug: "hellenismus-rhodos",
      title: "Das Jahr der Könige — Demetrios in Athen",
      english: "The Year of the Kings — Demetrius in Athens",
      summary: "Volume II, Book Three, chapter 4: the year of the kings and Antigonus’ position; the expedition of the " +
        "army and the fleet against Egypt and Antigonus’ retreat; the Rhodian state, its quarrel with Antigonus, " +
        "Demetrius’ landing and the siege of Rhodes, and the peace with the Rhodians; Pyrrhus king in Epirus; the " +
        "restored democracy of Athens, Demochares and the law of Sophocles; Cassander’s attack on Athens; Demetrius’ " +
        "landing at Aulis, his winter in Athens, and his campaign in the Peloponnese and to Corcyra.",
      group: DIADOCHEN_3_GROUP,
    }, "pp. 139–193", "II.2"),
    hellenismusChapter({
      slug: "hellenismus-ipsos",
      title: "Die Schlacht bei Ipsos — Theilung des Reiches",
      english: "The Battle of Ipsus — The Partition of the Empire",
      summary: "Volume II, Book Three, chapter 5: Demetrius’ armaments against Cassander and the coalition against " +
        "Antigonus; Seleucus’ power and the allies’ plan of war; Lysimachus and Antigonus in Asia Minor and the " +
        "winter quarters; Ptolemy in Phoenicia; Demetrius against Macedonia and his march to Asia Minor; Seleucus in " +
        "Asia Minor; Pyrrhus driven out of Epirus; Pleistarchus’ march; the battle of Ipsus and Demetrius’ flight; " +
        "the defection of Athens; the partition of the empire; the native princes of Asia Minor; a retrospect.",
      group: DIADOCHEN_3_GROUP,
    }, "pp. 194–229", "II.2"),
    hellenismusChapter({
      slug: "hellenismus-demetrios",
      title: "Demetrios in Griechenland — Demetrios, König in Makedonien",
      english: "Demetrius in Greece — Demetrius, King in Macedonia",
      summary: "Volume II, Book Four, chapter 1: Demetrius after Ipsus; Ptolemy and Lysimachus allied, Seleucus and " +
        "Demetrius at the congress of Rhosus; Agathocles and Cassander against Corcyra; Demetrius’ breach with " +
        "Seleucus and Cassander’s intrigues in Greece; the tyrant Lachares, Demetrius’ siege and capture of Athens; " +
        "Demetrius against Sparta; Pyrrhus king in Epirus; Cassander’s sons Alexander and Antipater, and " +
        "Alexander’s murder; Demetrius king in Macedonia, against Thebes and Athens; Lysimachus’ capture by the " +
        "Getae; the Pythian games in Athens; Demetrius’ alliance with Agathocles, his campaign against Pyrrhus and " +
        "his pomp; Pyrrhus’ invasion of Macedonia; Demetrius’ armaments for the war against Asia.",
      group: DIADOCHEN_4_GROUP,
    }, "pp. 233–289", "II.2"),
    hellenismusChapter({
      slug: "hellenismus-korupedion",
      title: "Coalition gegen Demetrios — Antigonos König von Makedonien",
      english: "The Coalition against Demetrius — Antigonus King of Macedonia",
      summary: "Volume II, Book Four, chapter 2: the Egyptian, Seleucid and Thracian kingdoms; the coalition against " +
        "Demetrius, his expulsion from Macedonia and its partition; Demetrius in Greece, his peace with Pyrrhus, " +
        "his expedition to Asia, his captivity and death; Pyrrhus driven out by Lysimachus; the heirs to the " +
        "thrones of Syria and Egypt; Lysimachus’ character, his war against Heraclea and the murder of his son " +
        "Agathocles; the war between Seleucus and Lysimachus and the battle of Corupedium; Seleucus’ plan and his " +
        "murder; Ptolemy Ceraunus king in Macedonia; Areus against the Aetolians; Antigonus’ position; Arsinoe’s " +
        "sons murdered; the Celts on the Danube and Brennus’ march on Delphi; Antigonus king of Macedonia; " +
        "Droysen’s conclusion.",
      group: DIADOCHEN_4_GROUP,
    }, "pp. 290–358", "II.2"),
    hellenismusChapter({
      slug: "hellenismus-inschriften",
      title: "Beilage: Die Rückkehr der Verbannten — Das Jahr des Archonten Nikias",
      english: "Appendix: The Return of the Exiles — The Year of the Archon Nicias",
      summary: "Volume II, appendix: six inscriptions, given line by line in Greek, with Droysen’s commentary: a " +
        "Samian decree on the return of the exiles under Alexander; the Eresian stone on the tyrants of Eresus; " +
        "the Nasiotes’ honorary decree for Thersippus; the letters of Meleager and Antiochus to Ilium on royal " +
        "land and free cities; the Ilian league of cities; and the year of the archon Nicias, with the Attic " +
        "archons from 301 to 292 and Lachares’ tyranny.",
      group: DIADOCHEN_BEILAGE_GROUP,
    }, "pp. 359–399", "II.2"),
    hellenismusChapter({
      slug: "hellenismus-grundlagen",
      title: "Geographische Grundlage — Die Griechen in Sicilien und Italien",
      english: "The Geographical Foundation — The Greeks in Sicily and Italy",
      summary: "Volume III, Book One, chapter 1: Droysen’s survey of the Hellenistic world after the Diadochi: the " +
        "two circles of East and West and their meeting; development out of the local; Greek culture, its " +
        "enlightenment, monarchy and federal constitution, religion and philosophy; Alexander’s position and the " +
        "city foundations; the kingdom of the Lagids, its court, administration, army, revenues and Alexandria; " +
        "the kingdom of the Seleucids and its satrapies; India from Chandragupta to Asoka; Atropatene; Asia Minor, " +
        "its dynasts and the Galatians; Macedonia; the Greeks and their leagues; Epirus; a retrospect; the Greeks " +
        "in Sicily and Italy, Tarentum and Rome.",
      group: EPIGONEN_1_GROUP,
    }, "pp. 3–115", "III.1"),
    hellenismusChapter({
      slug: "hellenismus-tarent",
      title: "Tarent und die Coalition der Italiker — Ganz Italien römisch",
      english: "Tarentum and the Coalition of the Italians — All Italy Roman",
      summary: "Volume III, Book One, chapter 2: the coalition of Tarentum and the Italian peoples against Rome and " +
        "Rome’s victories; Tarentum’s negotiations with Pyrrhus and his arrival in Italy; the first year of the " +
        "war, the victory at Heraclea, Pyrrhus before Rome and the negotiations of Cineas and Fabricius; the second " +
        "year and the battle of Asculum; Sicily and the Carthaginians, Pyrrhus in Sicily, the siege of Lilybaeum and " +
        "the revolts; Pyrrhus’ return, the battle of Beneventum and his homecoming; Romans and Carthaginians before " +
        "Tarentum; all Italy Roman.",
      group: EPIGONEN_1_GROUP,
    }, "pp. 116–184", "III.1"),
    hellenismusChapter({
      slug: "hellenismus-chremonides",
      title: "Die gallische Invasion — Der chremonideische Krieg",
      english: "The Gallic Invasion — The Chremonidean War",
      summary: "Volume III, Book One, chapter 3: the Gallic invasion of Asia Minor; Antigonus and Nicomedes against " +
        "Antiochus; Antigonus wins and orders Macedonia; Pyrrhus’ victory over Antigonus, his campaign against " +
        "Sparta and his death before Argos; Greece pacified; the Chremonidean War; Macedonia a great power; " +
        "Antiochus’ victory over the Galatians; Ptolemy Philadelphus; the Cyrenaean war; the First Syrian War; " +
        "Antiochus’ death; a survey of the lesser states.",
      group: EPIGONEN_1_GROUP,
    }, "pp. 185–284", "III.1"),
    hellenismusChapter({
      slug: "hellenismus-karthago",
      title: "Das westliche Staatensystem — Gründung Baktriens, Parthiens",
      english: "The Western System of States — The Founding of Bactria and Parthia",
      summary: "Volume III, Book Two, chapter 1: the western system of states, Rome and Carthage; Sicily, Hiero and " +
        "the Mamertines; the First Punic War; the eastern powers’ policy; Egypt’s wars in the south; Magas’ death; " +
        "Antiochus II; the Bithynian war of succession; Antiochus in Thrace; the Second Syrian War, Demetrius the " +
        "Fair in Cyrene, the affairs of Greece, the freedom of Ionia, Megalopolis and Sicyon, Demetrius’ death and " +
        "the peace; the Seleucid east, Asoka’s kingdom, Atropatene, the founding of Bactria and Parthia.",
      group: EPIGONEN_2_GROUP,
    }, "pp. 287–373", "III.1"),
    hellenismusChapter({
      slug: "hellenismus-agis",
      title: "Der dritte syrische Krieg — Agis Tod",
      english: "The Third Syrian War — Agis’ Death",
      summary: "Volume III, Book Two, chapter 2: the death of Antiochus II and Berenice’s murder; the Third Syrian " +
        "War and the shattering of the Seleucid kingdom; Antiochus Hierax in Asia Minor and the war of the brothers " +
        "to the peace of 239; freedom in Cyrene; the Macedonian-Egyptian war and Rhodes; the Achaean League, " +
        "Aratus’ first generalship and the taking of Corinth; Agis’ reforms, his campaign with Aratus and his " +
        "death; peace in Greece; Antigonus’ death; a political survey.",
      group: EPIGONEN_2_GROUP,
    }, "pp. 374–452", "III.1"),
    hellenismusChapter({
      slug: "hellenismus-illyrien",
      title: "Seleukos Zug gen Osten — Rom gegen Illyrien",
      english: "Seleucus’ March to the East — Rome against Illyria",
      summary: "Volume III, Book Three, chapter 1: Seleucus’ march to the east and the revolt in Antioch; Attalus’ " +
        "victory over the Galatians; the second war between Seleucus and Antiochus Hierax and Antiochus’ end; " +
        "Acarnania appeals to Rome; the monarchy in Epirus overthrown; Demetrius against the Dardanians and the " +
        "Demetrian War; Lydiadas; the Illyrians and their raids, Rome against Illyria; Demetrius’ death; the spread " +
        "of the Achaeans and the constitution of their confederacy; the beginnings of Antigonus II; Caria.",
      group: EPIGONEN_3_GROUP,
    }, "pp. 3–73", "III.2"),
    hellenismusChapter({
      slug: "hellenismus-sellasia",
      title: "Kleomenes König in Sparta — Schlacht bei Sellasia",
      english: "Cleomenes King in Sparta — The Battle of Sellasia",
      summary: "Volume III, Book Three, chapter 2: Cleomenes king in Sparta, his first war against the Achaeans, the " +
        "battles at the Lycaeum and of Leuctra, his plan and his reform; discord in the confederacy and Aratus’ " +
        "negotiations with Antigonus; the battle at the Hecatombaeum and the defection of the Achaean cities; " +
        "Antigonus’ campaigns, Cleomenes’ alliance with Egypt and the fall of Megalopolis; the revolts in Media and " +
        "Persis and the Coele-Syrian war; the battle of Sellasia, the restoration in Sparta, the unity of Greece and " +
        "Cleomenes in Egypt; Droysen’s closing remarks.",
      group: EPIGONEN_3_GROUP,
    }, "pp. 74–186", "III.2"),
    hellenismusChapter({
      slug: "hellenismus-staedte",
      title: "Beilage I: Die Städtegründungen Alexanders und seiner Nachfolger",
      english: "Appendix I: The City Foundations of Alexander and His Successors",
      summary: "Volume III, appendix I: Droysen’s essay of 1843, reprinted with H. Kiepert’s remarks in brackets, " +
        "on the cities founded by Alexander and his successors, region by region: Alexander’s foundations from " +
        "Egypt to the Jaxartes and the Indus; then the successors’ in Asia Minor, the Syrian lands, the lands on " +
        "the Euphrates and Tigris, the Iranian plateau with India and Bactria, and Africa and Arabia; with the " +
        "ancient sources in Greek and Latin and the evidence of coins, itineraries and modern travellers.",
      group: EPIGONEN_BEILAGEN_GROUP,
    }, "pp. 187–358", "III.2"),
    hellenismusChapter({
      slug: "hellenismus-zeittafel",
      title: "Beilage II: Zur Chronologie — Makedonische Zeittafel",
      english: "Appendix II: On Chronology — Macedonian Chronological Table",
      summary: "Volume III, appendix II: on the era of Aradus, with Theodor Mommsen’s letter on Trajan’s titles; the " +
        "Macedonian king-list after Alexander in Eusebius and Jerome, reign by reign from Philip Arrhidaeus to " +
        "Perseus; and the Macedonian chronological table from 337 to 146, one row per year: the years BC and of " +
        "Abraham, the Olympiad years (real, Eusebius’, Jerome’s), the Attic archons, the Macedonian kings as " +
        "Eusebius counts them, and their true dates.",
      group: EPIGONEN_BEILAGEN_GROUP,
    }, "pp. 359–391", "III.2"),
    ...meyer.works,
  ],
  sourceNotes: {},
  notes: {
    credit: "Mommsen’s footnote, in his German and in English.",
    introLabel: "About this text",
  },
};
