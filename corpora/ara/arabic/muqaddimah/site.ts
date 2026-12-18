// The Arabic shelf (reader `muqaddimah`): three works of history and observation in Arabic, from OpenITI texts, with
// CAMeL Tools' lemma, root and morphology, beside a new English translation, one row per Arabic paragraph or section.
// The opening of Ibn Khaldūn's Muqaddima (the author's preface, the Introduction, the preface to Book One and the six
// prefatory discussions of its first chapter), from Khalīl Shaḥāda's edition; ʿAbd al-Laṭīf al-Baghdādī's Kitāb
// al-Ifāda wa-l-iʿtibār, his account of Egypt in 1200–1202, whole, from Tim Mackintosh-Smith's edition; and the first
// part of Ibn ʿAbd al-Ḥakam's Futūḥ Miṣr, Egypt before Islam, its conquest, the topography of al-Fusṭāṭ, and its
// government under ʿAmr ibn al-ʿĀṣ, from the Cairo edition of 1995. The Arabic reads right to left (LanguagePack.dir), with the English
// in the left column, as in the Hebrew Bible edition.
//
// Rows and outline. In the Muqaddimah a row is a paragraph of the edition, a verse passage or a heading (the work's
// title and the sub-headings inside it), numbered in order within its work: Muq. Pr. 3 is the third row of the author's
// preface. A paragraph of more than 250 words is cut at sentence ends into several rows; `paragraphMarks` makes the page
// open each row that begins a paragraph of the edition with ¶, and the rows cut from it carry on without. The edition's
// headings have no numbers of their own and a work has only a handful, so the outline lists every row: a heading by its
// text, a paragraph by its opening words (the CitationLevel's `list` with `opening`, which Genesis uses for chapters
// that have no heading text). The outline's numbers are then the citations. In the Ifāda a row is a numbered section
// of the edition, and its number is the row's: Ifāda 1.4.58 is the edition's [1.4.58] and the 58th row of chapter 1.4.
// In the Futūḥ a work is one of the book's sections (dhikr) and a row one of its paragraphs, mostly a single report
// with its chain of transmitters; a long paragraph is cut as the Muqaddimah's are. A section keeps its number in the
// book (lib/futuh.ts FUTUH_WORKS), from the preface (Futūḥ 1) through the digging of the canal (Futūḥ 40).
//
// Citations. An abbreviation that carries its outer divisions is how the six discussions are cited: "Muq. 1.2" is
// Book One's chapter 1, discussion 2, and src/lib/cite.ts continues it with a dot: Muq. 1.2.14 is that discussion's
// fourteenth row. Muq. 1.0 is the Book One preface (which ends with the heading of chapter 1), Muq. Pr. the author's
// preface and Muq. In. the Introduction; those two take a space, as Vsp 45 does. The Ifāda's chapters are cited by the
// edition's numbers (Ifāda 2.2, its preface Ifāda 0), and the Futūḥ's sections by their order (Futūḥ 22.14).
import type { ReaderSite } from "../../../../src/sites/types";
import { REVIEW_STATUS } from "./sources";

const arabic = (text: string) => `<span lang="ar" dir="rtl">${text}</span>`;
const BY_NC_SA = '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>';
const BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';

const reviewed = REVIEW_STATUS === "reviewed";
const tagging = reviewed ? "machine-tagged, then reviewed word by word" : "machine-tagged and not yet checked by hand";

const PREFACE_AND_INTRODUCTION = "Preface and Introduction";
const CHAPTER_ONE = "Book One, Chapter 1";
const IFADA_PREFACE = "The Author’s Preface";
const IFADA_BOOK_ONE = "Book One: Egypt Observed";
const IFADA_BOOK_TWO = "Book Two: The Nile and the Famine";

const ARABIC_EDITION = "Khalīl Shaḥāda’s edition, revised by Suhayl Zakkār (Beirut, 1988), in the OpenITI text from " +
  `al-Maktaba al-Shāmila (CC BY-NC-SA 4.0). Morphology: CAMeL Tools 1.6.0, ${tagging}.`;
const ENGLISH_EDITION = "A new translation made for this reader from the Arabic with AI assistance, reviewed by a second reader against the Arabic " +
  "and checked against William MacGuckin de Slane’s French (Les Prolégomènes d’Ibn Khaldoun, 1863–68). It is not a published translation.";
const IFADA_ARABIC = "Tim Mackintosh-Smith’s edition for the Library of Arabic Literature (New York University Press, 2021), " +
  `from the unique manuscript, quite possibly in the author’s hand (Bodleian Library, Arabic 960, Pococke 230), in the OpenITI text (CC BY-NC-SA 4.0). Morphology: CAMeL Tools 1.6.0, ${tagging}.`;
const IFADA_ENGLISH = "A new translation made for this reader from the Arabic with AI assistance, reviewed by a second reader against the Arabic " +
  "and checked against Silvestre de Sacy’s French (Relation de l’Égypte, 1810). It is not a published translation.";
const FUTUH_MERITS = "Preface and the Merits of Egypt";
const FUTUH_BEFORE_ISLAM = "Egypt before Islam";
const FUTUH_CONQUEST = "The Conquest";
const FUTUH_FUSTAT = "Al-Fusṭāṭ and Its Plots";
const FUTUH_GOVERNMENT = "Egypt under ʿAmr";
const FUTUH_ARABIC = "The Cairo edition (Maktabat al-Thaqāfa al-Dīniyya, 1995), which builds on Charles C. Torrey’s (Yale, 1922), " +
  `in the OpenITI text from al-Maktaba al-Shāmila (CC BY-NC-SA 4.0). Morphology: CAMeL Tools 1.6.0, ${tagging}.`;
const FUTUH_ENGLISH = "A new translation made for this reader from the Arabic with AI assistance, reviewed by a second reader against the Arabic. " +
  "No earlier translation of these chapters was used. It is not a published translation.";

export const site: ReaderSite = {
  id: "muqaddimah",
  name: "Arabic: Ibn Khaldūn, ʿAbd al-Laṭīf, Ibn ʿAbd al-Ḥakam",
  shortName: "Arabic",
  eyebrow: "Ibn Khaldūn · ʿAbd al-Laṭīf al-Baghdādī · Ibn ʿAbd al-Ḥakam",
  lede: "Three Arabic works of history and observation, paragraph by paragraph, with a new English translation beside the " +
    "Arabic: the opening of Ibn Khaldūn’s <i>Muqaddimah</i> (1377), the author’s preface, the Introduction on the science " +
    "of history, the preface to Book One and its six prefatory discussions; the whole of ʿAbd al-Laṭīf al-Baghdādī’s " +
    "<i>Kitāb al-Ifāda wa-l-iʿtibār</i> (1204), a physician’s account of Egypt’s plants, animals, monuments, buildings " +
    "and foods, of the Nile, and of the famine and plague of 1200–1202; and the first part of Ibn ʿAbd al-Ḥakam’s " +
    "<i>Futūḥ Miṣr</i> (9th century), Egypt before Islam, the Arab conquest, the laying out of al-Fusṭāṭ and ʿAmr’s government of the land, told " +
    "in reports with their chains of transmitters. Click any Arabic word for its vocalized form, " +
    `lemma, root and grammar and the entries of Lane’s Lexicon and Wiktionary. The grammar is from CAMeL Tools, ${tagging}.`,
  credits: "Arabic text of the <i>Muqaddimah</i>: Khalīl Shaḥāda’s edition, revised by Suhayl Zakkār (Dār al-Fikr, Beirut, 1988), as typed for " +
    '<a href="https://shamela.ws/book/12320">al-Maktaba al-Shāmila</a> and published by the ' +
    '<a href="https://openiti.org/">OpenITI</a> project (release 2025.1.9, ' +
    `<a href="https://doi.org/10.5281/zenodo.17767721">doi:10.5281/zenodo.17767721</a>), ${BY_NC_SA}. Arabic text of the ` +
    "<i>Ifāda</i>: Tim Mackintosh-Smith’s edition (Library of Arabic Literature, New York University Press, 2021) from the " +
    "unique manuscript, quite possibly in the author’s hand (Bodleian Library, Arabic 960, Pococke 230), as converted by the OpenITI project " +
    `(<a href="https://github.com/OpenITI/0650AH">OpenITI/0650AH</a>), ${BY_NC_SA}. Arabic text of the <i>Futūḥ Miṣr</i>: the ` +
    "Cairo edition (Maktabat al-Thaqāfa al-Dīniyya, 1415/1995), which builds on Charles C. Torrey’s (Yale University Press, 1922), " +
    '<a href="https://shamela.ws/book/11404">al-Maktaba al-Shāmila</a>’s text as converted by the OpenITI project ' +
    `(<a href="https://github.com/OpenITI/0275AH">OpenITI/0275AH</a>), ${BY_NC_SA}. The reader’s Arabic ` +
    "data is for non-commercial use only. Lemmas, roots and morphology: " +
    '<a href="https://github.com/CAMeL-Lab/camel_tools">CAMeL Tools</a> 1.6.0 (MIT), its BERT disambiguator over the ' +
    `calima-msa-r13 database (GPL-2), ${tagging}. Dictionaries: Lane’s <i>Arabic–English Lexicon</i>, ` +
    "“Text provided by Perseus Digital Library, with funding from The U.S. Department of Education and The Max Planck " +
    'Society”, as amended by <a href="https://github.com/laneslexicon/lexicon_xml">laneslexicon</a>; Wiktionary (via ' +
    `kaikki.org), ${BY_SA} and the GNU Free Documentation License. English: new translations made for this reader ` +
    "from the Arabic with AI assistance and reviewed by a second reader against the Arabic; the <i>Muqaddimah</i> also checked against de Slane’s French (1863–68), " +
    "consulted in the Classiques des sciences sociales transcription (Université du Québec à Chicoutimi), and the <i>Ifāda</i> " +
    "against Silvestre de Sacy’s French (1810), consulted in the Internet Archive’s scan; neither French translation is reproduced. " +
    "None of the English is a published translation.",
  corpus: "the Arabic shelf",
  searchHint: `Vowel marks and tatweel in a query are ignored (the text itself has none): ${arabic("العَصَبِيَّة")} finds ` +
    `${arabic("العصبية")}. Hamza seats fold together (${arabic("أ إ آ")} = ${arabic("ا")}), and ${arabic("ى")} = ${arabic("ي")}, ` +
    `${arabic("ة")} = ${arabic("ه")}: ${arabic("عصبيه")} finds ${arabic("العصبية")} too. A query matches inside a written ` +
    `word, so ${arabic("علم")} also finds ${arabic("والعلم")}.`,
  searchPlaceholder: "e.g. العمران, عصبية, dynasty",
  countNote: "Counts use CAMeL Tools’ lemmas, as reviewed by hand, in vocalized form. A written word with clitics (" + arabic("وبالعلم") + " = " +
    arabic("وَ") + " + " + arabic("بِ") + " + " + arabic("العِلْم") + ") counts once for each of its words, so the conjunction " +
    arabic("وَ") + ", the prepositions " + arabic("بِ") + " and " + arabic("لِ") + " and the pronoun suffix " + arabic("هُوَ") +
    " are among the most frequent. Glosses come from Lane’s Lexicon or Wiktionary.",
  sides: [
    { id: "ar", role: "source", label: "Arabic" },
    { id: "en", role: "translation", label: "English", lang: "en" },
  ],
  collections: [{
    id: "muqaddimah",
    title: "The Muqaddimah",
    subtitle: "al-Muqaddima · Ibn Khaldūn",
    intro: "Ibn Khaldūn’s <i>Muqaddima</i>, the introduction to his universal history <i>Kitāb al-ʿIbar</i> (1377). " +
      "It opens with the author’s preface and an introduction on the merit and method of history, then lays the " +
      "foundations of a new science of human civilization (<i>ʿilm al-ʿumrān</i>) in the first book. This reader " +
      "covers the preface, the Introduction, the preface to Book One and the six prefatory discussions that open " +
      "its first chapter.",
  }, {
    id: "ifada",
    title: "The Account of Egypt",
    subtitle: "Kitāb al-Ifāda wa-l-iʿtibār · ʿAbd al-Laṭīf al-Baghdādī",
    intro: "ʿAbd al-Laṭīf al-Baghdādī (1162–1231), physician, philosopher and grammarian, lived in Cairo through the " +
      "low Niles of 1200 and 1201 and the famine, plague and earthquake that followed. In 1204 he made this short book " +
      "out of a longer history of Egypt, keeping only what he had seen himself: in its first book the country, its plants " +
      "and animals, the pyramids, the Sphinx and the ruins of Memphis (with a dissection of the skeletons of the famine " +
      "dead that corrected Galen), its houses, boats and foods; in its second the Nile and its rise, and a year-by-year " +
      "chronicle of 1200–1202. This reader gives the whole book, section by section.",
  }, {
    id: "futuh",
    title: "The Conquest of Egypt",
    subtitle: "Futūḥ Miṣr · Ibn ʿAbd al-Ḥakam",
    intro: "Ibn ʿAbd al-Ḥakam (d. 871), of a family of Mālikī jurists in al-Fusṭāṭ, compiled the oldest surviving history " +
      "of Islamic Egypt from the reports of the city’s own transmitters (Ibn Lahīʿa, al-Layth ibn Saʿd, Yazīd ibn Abī " +
      "Ḥabīb and others), each with its chain. This reader gives the book’s first part: Egypt’s merits and its past " +
      "before Islam as the Arabic tradition told it (the Copts, Abraham and Hagar, Joseph and the Fayyum, the Exodus, " +
      "Queen Dalūka and her wall, Nebuchadnezzar, the Romans and the Persians, Alexandria), then the Prophet’s letter to " +
      "al-Muqawqis, ʿAmr ibn al-ʿĀṣ’s conquest of 639–642, and the reports on whether Egypt was taken by treaty or by " +
      "force. Next comes the topography of al-Fusṭāṭ: why ʿAmr settled there instead of Alexandria, the congregational " +
      "mosque and its enlargements, the plots marked out around it by the tribes and Companions, the plots of Giza, " +
      "the houses taken at Alexandria, and the later land grants. Then come the chapters on how ʿAmr governed the " +
      "conquered land: the army’s spring camps in the countryside and its pastures, the horses of Egypt, ʿUmar’s " +
      "taking half of his governors’ wealth, the Nile and ʿUmar’s letter to it, the poll tax, al-Muqaṭṭam and its " +
      "cemetery, ʿUmar’s letters on the slow land tax, the ban on soldiers farming, and the canal dug to carry Egypt’s " +
      "grain to Medina in the year of famine. The book’s later parts are not included.",
  }],
  groups: [PREFACE_AND_INTRODUCTION, CHAPTER_ONE, IFADA_PREFACE, IFADA_BOOK_ONE, IFADA_BOOK_TWO, FUTUH_MERITS, FUTUH_BEFORE_ISLAM,
    FUTUH_CONQUEST, FUTUH_FUSTAT, FUTUH_GOVERNMENT],
  works: [...[
    {
      slug: "preface",
      abbr: "Muq. Pr.",
      title: "مقدمة المؤلف",
      english: "The Author’s Preface",
      summary: "Ibn Khaldūn’s preface to his history in rhymed prose: praise of God, what the book takes in (the " +
        "beginnings of generations and dynasties, desert and town, crafts and sciences), a plea for the reader’s " +
        "indulgence, and the gift of this copy to the library of the Marinid sultan at the Qarawiyyīn in Fez.",
      collection: "muqaddimah",
      group: PREFACE_AND_INTRODUCTION,
    },
    {
      slug: "introduction",
      abbr: "Muq. In.",
      title: "المقدمة في فضل علم التاريخ",
      english: "Introduction: On the Merit of the Science of History",
      summary: "What makes history a noble art, the knowledge it demands of a historian, and the errors that " +
        "historians, exegetes and transmitters commonly fall into, with some of their causes.",
      collection: "muqaddimah",
      group: PREFACE_AND_INTRODUCTION,
    },
    {
      slug: "book-one",
      abbr: "Muq. 1.0",
      title: "الكتاب الأول في طبيعة العمران",
      english: "Book One: On Human Civilization",
      summary: "Why reports go wrong (partisanship, misplaced trust, tales that the nature of things rules out) and why " +
        "history needs a science of human civilization; the plan of the book’s six chapters, ending at the heading of the first.",
      collection: "muqaddimah",
      group: CHAPTER_ONE,
    },
    {
      slug: "discussion-1",
      abbr: "Muq. 1.1",
      title: "المقدمة الأولى",
      english: "First Discussion: Human Society Is Necessary",
      summary: "One man cannot win his own food or defend himself, so people must live together and cooperate: " +
        "the philosophers’ saying that man is political by nature.",
      collection: "muqaddimah",
      group: CHAPTER_ONE,
    },
    {
      slug: "discussion-2",
      abbr: "Muq. 1.2",
      title: "المقدمة الثانية",
      english: "Second Discussion: The Inhabited Part of the Earth",
      summary: "The share of the earth that is settled, with its mountains, rivers, seas and climes; the supplement " +
        "on why the northern quarter is more populated than the southern; and the long detailed description of the geography.",
      collection: "muqaddimah",
      group: CHAPTER_ONE,
    },
    {
      slug: "discussion-3",
      abbr: "Muq. 1.3",
      title: "المقدمة الثالثة",
      english: "Third Discussion: The Temperate Zones and the Effect of the Air on Skin Color",
      summary: "Which climes are temperate and which are not, and how the air shapes people’s complexions and conditions.",
      collection: "muqaddimah",
      group: CHAPTER_ONE,
    },
    {
      slug: "discussion-4",
      abbr: "Muq. 1.4",
      title: "المقدمة الرابعة",
      english: "Fourth Discussion: The Effect of the Air on Human Character",
      summary: "How climate bears on the character of the peoples who live in it.",
      collection: "muqaddimah",
      group: CHAPTER_ONE,
    },
    {
      slug: "discussion-5",
      abbr: "Muq. 1.5",
      title: "المقدمة الخامسة",
      english: "Fifth Discussion: Plenty and Hunger, and Their Effects on Bodies and Character",
      summary: "How the conditions of civilization differ between plenty and dearth, and what each does to " +
        "people’s bodies and characters.",
      collection: "muqaddimah",
      group: CHAPTER_ONE,
    },
    {
      slug: "discussion-6",
      abbr: "Muq. 1.6",
      title: "المقدمة السادسة",
      english: "Sixth Discussion: The Kinds of Human Perceivers, with Revelation and Dreams",
      summary: "The kinds of people who perceive what is hidden, by nature or by training: revelation and the " +
        "nature of prophecy, soothsaying, dreams and the other ways of knowing the unseen.",
      collection: "muqaddimah",
      group: CHAPTER_ONE,
    },
  ].map((work) => ({
    ...work,
    // Row numbers within the work, listed in the outline: a heading by its text, a paragraph by its opening words.
    levels: [{ name: "Paragraph", list: true, opening: true }],
    sources: { ar: ARABIC_EDITION, en: ENGLISH_EDITION },
    paragraphMarks: true as const,
  })), ...[
    {
      slug: "ifada-preface",
      abbr: "Ifāda 0",
      title: "مقدمة المؤلف",
      english: "The Author’s Preface",
      summary: "The title and the author’s name; why he drew this book out of his longer history of Egypt, keeping what " +
        "he had seen for himself; its dedication to the caliph al-Nāṣir li-Dīn Allāh; and the table of its two books.",
      group: IFADA_PREFACE,
    },
    {
      slug: "ifada-1-1",
      abbr: "Ifāda 1.1",
      title: "الفصل الأول في خواص مصر العامة لها",
      english: "Book One, Chapter 1: The Properties of Egypt in General",
      summary: "Egypt as a valley between two ranges of hills, watered by a river that rises in summer and brings no " +
        "rain; its air, soil and seasons, and what they do to the bodies and humours of its people.",
      group: IFADA_BOOK_ONE,
    },
    {
      slug: "ifada-1-2",
      abbr: "Ifāda 1.2",
      title: "الفصل الثاني فيما تختص به من النبات",
      english: "Book One, Chapter 2: The Plants of Egypt",
      summary: "The plants peculiar to Egypt, described by a physician who checks the herbalists: okra, colocasia, " +
        "the lebbakh tree, the balsam of ʿAyn Shams, the sycomore fig, bananas, sugar cane and many more.",
      group: IFADA_BOOK_ONE,
    },
    {
      slug: "ifada-1-3",
      abbr: "Ifāda 1.3",
      title: "الفصل الثالث فيما تختص به من الحيوان",
      english: "Book One, Chapter 3: The Animals of Egypt",
      summary: "The hatching of chickens in dung-heated ovens, the cattle, asses and horses of Egypt, the crocodile, " +
        "the hippopotamus, the skink and the Nile’s fishes.",
      group: IFADA_BOOK_ONE,
    },
    {
      slug: "ifada-1-4",
      abbr: "Ifāda 1.4",
      title: "الفصل الرابع في اقتصاص ما شوهد من آثارها القديمة",
      english: "Book One, Chapter 4: The Ancient Monuments",
      summary: "The pyramids of Giza, their stones, measurements and inscriptions, and the sultan’s attempt to pull one " +
        "down; the Sphinx and the art of its face; the ruins of Memphis and the green chapel; the temples of Alexandria " +
        "and the column of the pillars; ancient tombs, mummies and the treasure-hunters who rob them.",
      group: IFADA_BOOK_ONE,
    },
    {
      slug: "ifada-1-5",
      abbr: "Ifāda 1.5",
      title: "الفصل الخامس فيما شوهد بها من غرائب الأبنية والسفن",
      english: "Book One, Chapter 5: Remarkable Buildings and Boats",
      summary: "Egyptian houses, their wind-catchers and upper floors, the bathhouses and markets of Cairo, and the " +
        "shapes and building of the boats on the Nile.",
      group: IFADA_BOOK_ONE,
    },
    {
      slug: "ifada-1-6",
      abbr: "Ifāda 1.6",
      title: "الفصل السادس في غرائب أطعمتها",
      english: "Book One, Chapter 6: Remarkable Foods",
      summary: "The sweets and dishes of Egypt (nīda made from sprouted wheat, sugar confections, salted and pickled " +
        "fish) and the field mice that the people of the countryside eat.",
      group: IFADA_BOOK_ONE,
    },
    {
      slug: "ifada-2-1",
      abbr: "Ifāda 2.1",
      title: "الفصل الأول في النيل وكيفية زياداته وإعطاء علل ذلك وقوانينه",
      english: "Book Two, Chapter 1: The Nile and Its Rise",
      summary: "When and why the Nile rises, the rains of the south that feed it, the Nilometer and the cubits of a " +
        "sufficient flood, and the rules for forecasting the rise from the records of past years.",
      group: IFADA_BOOK_TWO,
    },
    {
      slug: "ifada-2-2",
      abbr: "Ifāda 2.2",
      title: "الفصل الثاني في حوادث سنة سبع وتسعين وخمس مائة",
      english: "Book Two, Chapter 2: The Events of the Year 597",
      summary: "The year that began in October 1200 with a failed flood: dearth, flight from the countryside, plague, " +
        "the eating of the dead and of children, and the counts of the dead that the author kept.",
      group: IFADA_BOOK_TWO,
    },
    {
      slug: "ifada-2-3",
      abbr: "Ifāda 2.3",
      title: "الفصل الثالث في حوادث سنة ثمان وتسعين وخمس مائة",
      english: "Book Two, Chapter 3: The Events of the Year 598",
      summary: "The second year of the famine, 1201–1202: the depopulated land, the sale of the free, the earthquake " +
        "of May 1202 felt from Egypt to Syria, and the flood that at last returned.",
      group: IFADA_BOOK_TWO,
    },
  ].map((work) => ({
    ...work,
    collection: "ifada",
    // The edition's numbered sections, listed in the outline by their opening words: Ifāda 1.4.58 is [1.4.58].
    levels: [{ name: "Section", list: true, opening: true }],
    sources: { ar: IFADA_ARABIC, en: IFADA_ENGLISH },
  })), ...[
    {
      slug: "futuh-1",
      abbr: "Futūḥ 1",
      title: "مقدمة ابن عبد الحكم",
      english: "Ibn ʿAbd al-Ḥakam’s Preface",
      summary: "The chain by which the book came down from its author to al-Silafī in Alexandria, and a report that " +
        "the world was made in the shape of a bird, its peoples the head, wings and tail.",
      group: FUTUH_MERITS,
    },
    {
      slug: "futuh-2",
      abbr: "Futūḥ 2",
      title: "ذكر وصية رسول الله صلى الله عليه وسلم بالقبط",
      english: "The Prophet’s Charge Concerning the Copts",
      summary: "The Prophet’s sayings that the Copts be treated well, for the Arabs are bound to them by kinship and " +
        "marriage: Hagar, mother of Ishmael, and Māriya, mother of the Prophet’s son Ibrāhīm, were Copts.",
      group: FUTUH_MERITS,
    },
    {
      slug: "futuh-3",
      abbr: "Futūḥ 3",
      title: "ذكر بعض فضائل مصر",
      english: "Some of the Merits of Egypt",
      summary: "The nobility of the Copts and the sorcerers who believed with Moses; Egypt as a likeness of Paradise, " +
        "its gardens along the Nile under Pharaoh; and the canals dug by Joseph and by Hāmān.",
      group: FUTUH_MERITS,
    },
    {
      slug: "futuh-4",
      abbr: "Futūḥ 4",
      title: "ذكر نزول القبط بمصر وسكناهم بها",
      english: "How the Copts Came to Egypt and Settled There",
      summary: "Noah’s blessing and curse on his sons, and Miṣr son of Bayṣar son of Ham, for whom Noah prayed; how " +
        "Bayṣar’s line settled Egypt, and Miṣr’s sons Qifṭ, Ashmin, Atrīb and Ṣā, who gave towns their names.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-5",
      abbr: "Futūḥ 5",
      title: "ذكر دخول إبراهيم مصر",
      english: "Abraham Comes to Egypt",
      summary: "Abraham and Sarah at the court of the king of Egypt, whose hand withered when he reached for her; the " +
        "gift of Hagar; and the ages and burials of Sarah and Hagar.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-6",
      abbr: "Futūḥ 6",
      title: "ذكر ظفر العمالقة بمصر وأمر يوسف",
      english: "The Amalekites Win Egypt, and the Story of Joseph",
      summary: "The Amalekite kings who took Egypt, among them al-Rayyān ibn al-Walīd, the king of Joseph’s story; " +
        "Joseph brought from prison and set over the land, and the years of hunger.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-7",
      abbr: "Futūḥ 7",
      title: "ذكر استنباط الفيوم",
      english: "The Making of the Fayyum",
      summary: "How Joseph drained the marsh of the Fayyum and made it farmland in a thousand days, by canals and " +
        "sluices, in two versions; and the first Nilometer, which he set up at Memphis.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-8",
      abbr: "Futūḥ 8",
      title: "ذكر دخول أهل يوسف مصر ووفاة يعقوب ودفنه",
      english: "Joseph’s Family Comes to Egypt; the Death and Burial of Jacob",
      summary: "Jacob and his sons come to Egypt in al-Rayyān’s time; Jacob before Pharaoh; his death, embalming and " +
        "burial at Hebron.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-9",
      abbr: "Futūḥ 9",
      title: "ذكر وفاة يوسف",
      english: "The Death of Joseph",
      summary: "The kings after al-Rayyān, and Joseph’s burial in the Nile, his coffin moved from bank to bank " +
        "because each side prospered while it lay there.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-10",
      abbr: "Futūḥ 10",
      title: "ذكر ملوك مصر بعد زمان يوسف",
      english: "The Kings of Egypt after Joseph’s Time",
      summary: "The enslavement of the Children of Israel, and the reports on Moses’ Pharaoh: his origin and name, his " +
        "four hundred years, his court, and Hāmān’s tower.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-11",
      abbr: "Futūḥ 11",
      title: "ذكر حمل عظام يوسف إلى الشام",
      english: "Joseph’s Bones Are Carried to Syria",
      summary: "How Moses found Joseph’s grave, shown him by an old woman of the Children of Israel, and carried his " +
        "bones out of Egypt as Joseph had charged.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-12",
      abbr: "Futūḥ 12",
      title: "ذكر خروج بنى إسرائيل من مصر",
      english: "The Children of Israel Leave Egypt",
      summary: "The Exodus: Pharaoh’s pursuit, the dry road through the sea and its glosses, the drowning of Pharaoh " +
        "and his host, and Og, whom Moses killed.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-13",
      abbr: "Futūḥ 13",
      title: "ذكر الملكة دلوكة",
      english: "Queen Dalūka",
      summary: "With its men drowned with Pharaoh, Egypt makes the noblewoman Dalūka queen, and she rings the country " +
        "with a wall, the Old Woman’s Wall.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-14",
      abbr: "Futūḥ 14",
      title: "ذكر عمل البرابى",
      english: "The Making of the Temples",
      summary: "The sorceress Tadūra builds a temple at Memphis whose carved figures undo any army that comes " +
        "against Egypt.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-15",
      abbr: "Futūḥ 15",
      title: "ذكر ملوك مصر بعد العجوز دلوكة",
      english: "The Kings of Egypt after the Old Woman Dalūka",
      summary: "The line of kings after Dalūka, and the tale of the treasure a king of Egypt took from Jerusalem " +
        "after Solomon’s death.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-16",
      abbr: "Futūḥ 16",
      title: "ذكر دخول بخت نصر مصر",
      english: "Nebuchadnezzar Enters Egypt",
      summary: "Nebuchadnezzar demands the Israelites who fled to Egypt, invades, kills and lays the land waste; and " +
        "later reports of Egypt’s old land rents and of digging for Pharaoh’s treasure.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-17",
      abbr: "Futūḥ 17",
      title: "ذكر ظهور الروم وفارس على مصر",
      english: "The Romans and the Persians Master Egypt",
      summary: "Egypt pays tribute to the Romans, then falls to the Persians, who begin the fortress of Bāb al-Yūn; " +
        "the Prophet’s Companions and the Qurʾān on the Roman defeat.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-18",
      abbr: "Futūḥ 18",
      title: "ذكر انكشاف فارس عن الروم",
      english: "The Persians Fall Back before the Romans",
      summary: "Khosrow’s orders to kill his general Shahrbarāz, and Shahrbarāz’s secret meeting with Heraclius that " +
        "turned the Persians back.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-19",
      abbr: "Futūḥ 19",
      title: "ذكر بناء الاسكندرية",
      english: "The Building of Alexandria",
      summary: "Who built Alexandria: Alexander, called Dhū l-Qarnayn, or Shaddād ibn ʿĀd; the lighthouse, the " +
        "white city of marble, its fortresses and districts; the pyramids; and the Qurʾān’s mentions of Egypt.",
      group: FUTUH_BEFORE_ISLAM,
    },
    {
      slug: "futuh-20",
      abbr: "Futūḥ 20",
      title: "ذكر كتاب رسول الله صلى الله عليه واله إلى المقوقس",
      english: "The Prophet’s Letter to al-Muqawqis",
      summary: "Ḥāṭib ibn Abī Baltaʿa carries the Prophet’s letter to al-Muqawqis, ruler of Egypt, who answers " +
        "courteously and sends gifts: Māriya and her sister Sīrīn, the mule Duldul, the donkey Yaʿfūr, honey and cloth.",
      group: FUTUH_CONQUEST,
    },
    {
      slug: "futuh-21",
      abbr: "Futūḥ 21",
      title: "ذكر سبب دخول عمرو بن العاص مصر",
      english: "Why ʿAmr ibn al-ʿĀṣ Entered Egypt",
      summary: "ʿAmr ibn al-ʿĀṣ, as a merchant before Islam, saves a deacon of Alexandria and visits the city as his " +
        "guest, where a ball tossed at a festival falls into his sleeve, the sign of a future ruler.",
      group: FUTUH_CONQUEST,
    },
    {
      slug: "futuh-22",
      abbr: "Futūḥ 22",
      title: "ذكر فتح مصر",
      english: "The Conquest of Egypt",
      summary: "ʿAmr’s march from Syria with ʿUmar’s leave, the fights at al-Faramā and Bilbays, the siege of the " +
        "fortress of Babylon and al-Zubayr’s reinforcements, ʿUbāda ibn al-Ṣāmit before al-Muqawqis, the treaty, the " +
        "siege and fall of Alexandria, and the captives of the villages that fought.",
      group: FUTUH_CONQUEST,
    },
    {
      slug: "futuh-23",
      abbr: "Futūḥ 23",
      title: "ذكر من قال إن مصر فتحت بصلح",
      english: "Those Who Say Egypt Was Taken by Treaty",
      summary: "The reports that Egypt was taken by treaty, on terms of tribute and land tax, with Alexandria the " +
        "exception, and what that meant for the Copts’ land.",
      group: FUTUH_CONQUEST,
    },
    {
      slug: "futuh-24",
      abbr: "Futūḥ 24",
      title: "ذكر من قال فتحت مصر عنوة",
      english: "Those Who Say Egypt Was Taken by Force",
      summary: "The reports that Egypt was taken by force, without pact, and ʿUmar’s refusal to divide it among the " +
        "conquerors; and the view that it was taken partly by treaty and partly by force.",
      group: FUTUH_CONQUEST,
    },
    {
      slug: "futuh-25",
      abbr: "Futūḥ 25",
      title: "ذكر الخطط",
      english: "The Laying Out of al-Fusṭāṭ",
      summary: "ʿUmar forbids ʿAmr to settle at Alexandria with water between them, and al-Fusṭāṭ is named for ʿAmr’s " +
        "tent, where a dove nested; then the mosque and its minbar, the house ʿUmar refuses, the Companions of the " +
        "conquest, and ʿAmr’s own plots.",
      group: FUTUH_FUSTAT,
    },
    {
      slug: "futuh-26",
      abbr: "Futūḥ 26",
      title: "ذكر من اختط حول المسجد الجامع مع عمرو بن العاص",
      english: "Those Who Marked Out Plots around the Congregational Mosque with ʿAmr ibn al-ʿĀṣ",
      summary: "The tribes, Companions and clans who marked out al-Fusṭāṭ’s quarters—the Banner around the mosque, " +
        "Balī, al-Azd, Lakhm, Ghāfiq, al-Ṣadif, Ḥaḍramawt, Tujīb, Khawlān, Madhḥij, Ḥimyar and al-Maʿāfir—with their " +
        "houses, lanes and later owners, Muʿāwiya’s register, Khārija’s murder, ʿAbd al-ʿAzīz’s codex, and traditions of " +
        "their notables.",
      group: FUTUH_FUSTAT,
    },
    {
      slug: "futuh-27",
      abbr: "Futūḥ 27",
      title: "خطط الجيزة",
      english: "The Plots of Giza",
      summary: "Hamdān, Yāfiʿ and their allies settle at Giza and refuse to leave, so ʿUmar tells ʿAmr to build them " +
        "a fortress there; then the Romans (al-Ḥamrāʾ) and the Persians who came with ʿAmr settle at opposite ends of " +
        "al-Fusṭāṭ.",
      group: FUTUH_FUSTAT,
    },
    {
      slug: "futuh-28",
      abbr: "Futūḥ 28",
      title: "ذكر أخائذ الإسكندرية",
      english: "The Houses Taken at Alexandria",
      summary: "Alexandria had no plots, only houses taken by whoever occupied them: the first settlers’ lodgings, " +
        "ʿAmr’s rotation of a quarter of his army on frontier guard, and his planted-spear rule for houses held only " +
        "during that guard, never rented, sold or inherited.",
      group: FUTUH_FUSTAT,
    },
    {
      slug: "futuh-29",
      abbr: "Futūḥ 29",
      title: "الزيادة فى المسجد الجامع",
      english: "The Enlargement of the Congregational Mosque",
      summary: "The enlargements and rebuildings of the congregational mosque by Maslama, ʿAbd al-ʿAzīz, Qurra, " +
        "Mūsā ibn ʿĪsā and ʿAbd Allāh ibn Ṭāhir, with Maslama’s minarets, al-Walīd’s mosque-building order, the first " +
        "mosque and the first church of al-Fusṭāṭ.",
      group: FUTUH_FUSTAT,
    },
    {
      slug: "futuh-30",
      abbr: "Futūḥ 30",
      title: "ذكر القطائع",
      english: "The Land Grants",
      summary: "How Muʿāwiya, ʿAbd al-ʿAzīz and later rulers bought and granted the open ground between the plots, " +
        "the river and the fortress, with the houses, baths and market halls built there; and ʿUmar’s grant of Munyat " +
        "al-Aṣbagh to Ibn Sandar, a slave the Prophet freed.",
      group: FUTUH_FUSTAT,
    },
    {
      slug: "futuh-31",
      abbr: "Futūḥ 31",
      title: "خروج عمرو إلى الريف",
      english: "ʿAmr Goes Out to the Countryside",
      summary: "ʿAmr sends the army out of al-Fusṭāṭ to the spring countryside and calls it back when the milk sours; " +
        "his sermon on moderation, well-fed horses, kindness to the Copts, and the army’s duty of frontier guard.",
      group: FUTUH_GOVERNMENT,
    },
    {
      slug: "futuh-32",
      abbr: "Futūḥ 32",
      title: "ذكر مرتبع الجند",
      english: "The Army’s Spring Pastures",
      summary: "Which tribes of the army went to which villages of the Delta and Middle Egypt for the spring pasture " +
        "and its milk, the groups whose places were not remembered, and how Ibn al-Ḥabḥāb settled Qays in the eastern " +
        "Ḥawf.",
      group: FUTUH_GOVERNMENT,
    },
    {
      slug: "futuh-33",
      abbr: "Futūḥ 33",
      title: "ذكر خيل مصر",
      english: "The Horses of Egypt",
      summary: "Training the army’s horses, Abū Dharr on the prayer of a horse, and the famous horses of Egypt: " +
        "al-Ashqar and its gate, ʿAjlā, and al-Khaṭṭār, which Labīd’s daughter maimed and Muṭayr rode into Marwān’s " +
        "camp; then ʿUmar’s letter on stipends.",
      group: FUTUH_GOVERNMENT,
    },
    {
      slug: "futuh-34",
      abbr: "Futūḥ 34",
      title: "ذكر مقاسمة عمر بن الخطاب العمال",
      english: "ʿUmar ibn al-Khaṭṭāb Takes Half of His Governors’ Wealth",
      summary: "ʿUmar sends Muḥammad ibn Maslama to share ʿAmr’s wealth, and the two quarrel; verses urging ʿUmar to " +
        "call his governors to account, and his taking half of their property; and Abū Hurayra’s fine and his refusal " +
        "of office.",
      group: FUTUH_GOVERNMENT,
    },
    {
      slug: "futuh-35",
      abbr: "Futūḥ 35",
      title: "ذكر النيل",
      english: "The Nile",
      summary: "Reports that the Nile is a river of Paradise, and the Egyptians’ yearly sacrifice of a maiden to make it " +
        "flow: ʿAmr refuses, and ʿUmar’s letter to the Nile brings it to sixteen cubits on the night before the Feast " +
        "of the Cross.",
      group: FUTUH_GOVERNMENT,
    },
    {
      slug: "futuh-36",
      abbr: "Futūḥ 36",
      title: "ذكر الجزية",
      english: "The Poll Tax",
      summary: "ʿAmr’s remittances to ʿUmar and the canal labor levy, ʿUmar’s rates and rules for non-Muslim subjects, " +
        "the Copts’ village assessments, rulings on converts, land and the dead, ʿUmar ibn ʿAbd al-ʿAzīz’s remission " +
        "for converts, and a count of Egypt’s villages.",
      group: FUTUH_GOVERNMENT,
    },
    {
      slug: "futuh-37",
      abbr: "Futūḥ 37",
      title: "ذكر المقطم",
      english: "Al-Muqaṭṭam",
      summary: "Al-Muqawqis offers seventy thousand dinars for the foot of al-Muqaṭṭam, but ʿUmar makes it the " +
        "Muslims’ cemetery for its plantings of Paradise; the Companions buried there, the dispute over al-Quṣayr, and " +
        "the holy stretch of the mountain.",
      group: FUTUH_GOVERNMENT,
    },
    {
      slug: "futuh-38",
      abbr: "Futūḥ 38",
      title: "ذكر استبطاء عمر بن الخطاب عمرو بن العاص فى الخراج",
      english: "ʿUmar ibn al-Khaṭṭāb Finds ʿAmr ibn al-ʿĀṣ Slow with the Land Tax",
      summary: "ʿUmar and ʿAmr exchange sharp letters over the land tax, which ʿUmar finds less than half what the " +
        "Pharaohs raised; the yields under ʿAmr, al-Muqawqis and ʿAbd Allāh ibn Saʿd; al-Muqawqis’s five conditions " +
        "for prosperity; and an old Copt’s account of the tax before Islam.",
      group: FUTUH_GOVERNMENT,
    },
    {
      slug: "futuh-39",
      abbr: "Futūḥ 39",
      title: "ذكر نهي الجند عن الزرع",
      english: "The Army Forbidden to Farm",
      summary: "ʿUmar has his crier tell the army commanders that the troops’ stipends and their families’ rations are " +
        "secure, so that they are not to farm; Sharīk ibn Sumayy farms regardless, is sent for, repents, and is " +
        "pardoned.",
      group: FUTUH_GOVERNMENT,
    },
    {
      slug: "futuh-40",
      abbr: "Futūḥ 40",
      title: "ذكر حفر خليج أمير المؤمنين",
      english: "The Digging of the Canal of the Commander of the Faithful",
      summary: "The Year of the Ashes: ʿUmar appeals to ʿAmr for food and has the canal dug from the Nile to " +
        "al-Qulzum; then the resale of al-Jār warrants, a sermon on governors and retribution, Ṣabīgh’s flogging, and " +
        "rulings on an apostate and a slave’s find.",
      group: FUTUH_GOVERNMENT,
    },
  ].map((work) => ({
    ...work,
    collection: "futuh",
    // A section's paragraphs, listed by their opening words; a paragraph cut in pieces opens with ¶ only once.
    levels: [{ name: "Paragraph", list: true, opening: true }],
    sources: { ar: FUTUH_ARABIC, en: FUTUH_ENGLISH },
    paragraphMarks: true as const,
  }))],
  sourceNotes: {},
  notes: {
    credit: "Written for this reader’s new English translation, which is not a published one.",
    introLabel: "About this work",
  },
};
