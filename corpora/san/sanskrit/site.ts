// Sanskrit: one reader for the Vedic texts and the classical works of Sanskrit. The Ṛgveda, the Upaniṣads and the
// Bhagavadgītā (corpora/san/sanskrit/<collection>/site.ts) are collections with editions and translations of their own;
// each classical author is a collection here, in the Digital Corpus of Sanskrit's text and annotation beside the
// reader's own English.
import type { Collection, ReaderSite, WorkInfo } from "../../../src/sites/types";
import { gita } from "./gita/site";
import { rigveda } from "./rigveda/site";
import { upanishads } from "./upanishads/site";

const SOURCES = {
  sa: "Digital Corpus of Sanskrit (Hellwig), CC BY 4.0",
  en: "The reader’s own draft (AI-assisted, 2026)",
} as const;

const vyasa: Collection = {
  info: {
    id: "vyasa",
    title: "Vyāsa",
    subtitle: "Mahābhārata · the story of Nala",
    group: "Epic",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
  },
  groups: ["Mahābhārata"],
  credits: "",
  works: [{
    slug: "mahabharata-3-50",
    abbr: "MBh. 3.50",
    title: "Mahābhārata, Āraṇyakaparvan 50",
    english: "Nala and the golden swan",
    summary: "The sage Bṛhadaśva begins the story of Nala for the exiled Yudhiṣṭhira. Nala, king of the Niṣadhas, and " +
      "Damayantī, princess of Vidarbha, fall in love by report alone; a golden swan that Nala catches and frees carries " +
      "his praises to her.",
    collection: "vyasa",
    group: "Mahābhārata",
    levels: [{ name: "Book" }, { name: "Chapter" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "mahabharata-3-51",
    abbr: "MBh. 3.51",
    title: "Mahābhārata, Āraṇyakaparvan 51",
    english: "Damayantī’s self-choice is proclaimed",
    summary: "Damayantī pines for Nala, and her father proclaims her svayaṃvara, at which she will choose her husband. " +
      "The kings of the earth set out for Vidarbha; Nārada tells Indra of it, and the gods go too, meeting Nala on the way.",
    collection: "vyasa",
    group: "Mahābhārata",
    levels: [{ name: "Book" }, { name: "Chapter" }, { name: "Verse" }],
    sources: SOURCES,
  }],
};

const COLLECTIONS: readonly Collection[] = [vyasa];

/** The works of the classical collections, which build.ts reads from the Digital Corpus of Sanskrit. */
export const CLASSICAL_WORKS: readonly WorkInfo[] = COLLECTIONS.flatMap((c) => c.works);

/** Every collection in order: the Vedic ones first, and the Bhagavadgītā after the Mahābhārata's Nala. */
const ALL: readonly Collection[] = [rigveda, upanishads, ...COLLECTIONS.flatMap((c) => (c.info.id === "vyasa" ? [c, gita] : [c]))];

export const site: ReaderSite = {
  id: "sanskrit",
  name: "Sanskrit",
  shortName: "Sanskrit",
  eyebrow: ALL.map((c) => c.info.title).join(" · "),
  lede: "Sanskrit from the Vedas to the classical poets, with facing English. The complete <i>Ṛgveda</i>, all ten Maṇḍalas (1,028 hymns, 10,552 stanzas), beside Ralph T. H. Griffith’s translation; " +
    "four Principal Upaniṣads, Kena, Kaṭha, Muṇḍaka and the complete eight-Prapāṭhaka Chāndogya, beside Friedrich Max Müller’s Oxford translations and scholarly footnotes; " +
    "and the <i>Bhagavadgītā</i>, all eighteen chapters, beside Annie Besant’s translation. " +
    "Classical Sanskrit poetry with facing English: the opening of the story of Nala and Damayantī from the <i>Mahābhārata</i>; the first two cantos of Vālmīki’s <i>Rāmāyaṇa</i>, Nārada’s story of Rāma and the birth of poetry from grief; Kālidāsa’s <i>Meghadūta</i>, the cloud messenger, and the first eight cantos of his <i>Kumārasaṃbhava</i>, the part usually held to be his, from the birth of Pārvatī and the burning of Kāma to her penance, her wedding to Śiva and their love, and the six cantos of the <i>Ṛtusaṃhāra</i>, the round of the seasons ascribed to him; " +
    "the third and thirteenth cantos of Aśvaghoṣa’s <i>Buddhacarita</i>, in which the prince first sees old age, sickness and death, and defeats Māra, and the fourth to sixth cantos of his <i>Saundarananda</i>, Nanda’s parting from his wife, his ordination and her lament; the twenty-fourth and twenty-fifth chapters of Nāgārjuna’s <i>Mūlamadhyamakakārikā</i>, on emptiness, the noble truths and nirvāṇa; the first two cantos of Bhāravi’s <i>Kirātārjunīya</i>, in which Draupadī and Bhīma goad Yudhiṣṭhira to war and he counsels patience; " +
    "Bhartṛhari’s <i>Nītiśataka</i>, a hundred verses on worldly wisdom; the <i>Amaruśataka</i>, a hundred verses on love; Bilhaṇa’s <i>Caurapañcāśikā</i>, fifty stanzas of a secret love remembered; the first canto of Jayadeva’s <i>Gītagovinda</i>; the introduction to Nārāyaṇa’s <i>Hitopadeśa</i>, the book of fables; and the first chapter of Somadeva’s <i>Kathāsaritsāgara</i>, the ocean of story. " +
    "Click any Sanskrit word for its lemma, grammar and dictionary entry, including the words joined by sandhi or in compounds, or jump by citation (e.g. RV 1.1.1, Kena 1.1, Kaṭha 1.3.3, Muṇḍ 3.1.1, ChU 6.8.7, BhG 2.47). " +
    "The English of the classical poetry is the reader’s own AI-assisted draft, awaiting review.",
  credits: "Sanskrit annotation and primary dictionary, and the text of the classical works: Oliver Hellwig, Digital Corpus of Sanskrit (2010–2024), " +
    '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. ' +
    "Additional dictionaries: Arthur Anthony Macdonell, <i>A Practical Sanskrit Dictionary</i> (1893), and, for the Ṛgveda’s words, A. A. Macdonell &amp; A. B. Keith, " +
    "<i>Vedic Index of Names and Subjects</i> (1912), public domain texts via Cologne Digital Sanskrit Dictionaries, " +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. ' +
    `${[rigveda, upanishads, gita].map((c) => c.credits).join(" ")} ` +
    "The English of the classical poetry is the reader’s own AI-assisted draft, awaiting review.",
  corpus: "the Sanskrit texts",
  searchHint: "IAST diacritics are optional: <i>megha</i> finds <i>meghaḥ</i>, <i>yaksa</i> finds <i>yakṣa</i>, " +
    "<i>rsibhih</i> finds <i>ṛṣibhiḥ</i>, <i>sraddha</i> finds <i>śraddhā</i>. " +
    "Devanagari works too: <i lang=\"sa-Deva\">मेघ</i> finds <i>megha</i>. Anusvāra and class nasals match each other: " +
    "<i>saṃjaya</i> finds <i>sañjaya</i>. Words joined by sandhi or in compounds can be searched separately: " +
    "<i>\"parayā upetāḥ\"</i> finds <i>parayopetāste</i>, <i>manah</i> finds <i>mano</i>.",
  searchPlaceholder: "e.g. megha, यक्ष, agni, tat tvam asi, cloud",
  countNote: "Counts use DCS annotation, aligned onto Aufrecht’s Śākala Saṃhitā stanzas in the Ṛgveda and, in the Upaniṣads, " +
    "native in the Kaṭha and aligned onto the sandhied Sanskrit of Kena, Muṇḍaka and Chāndogya. Each written token counts once " +
    "for each lemma it contains, including words joined by sandhi or in compounds. Forms DCS leaves unannotated count as " +
    "probable when all their candidate analyses agree on one lemma. Glosses come from the DCS dictionary (Oliver Hellwig, CC BY 4.0).",
  sides: [{ id: "sa", role: "source", label: "Sanskrit" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: ALL.map((c) => c.info),
  groups: ALL.flatMap((c) => c.groups),
  works: ALL.flatMap((c) => c.works),
  sourceNotes: {},
};
