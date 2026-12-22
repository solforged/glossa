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

const valmiki: Collection = {
  info: {
    id: "valmiki",
    title: "Vālmīki",
    subtitle: "Rāmāyaṇa · the first poem",
    group: "Epic",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
  },
  groups: ["Rāmāyaṇa"],
  credits: "",
  works: [{
    slug: "ramayana-1-1",
    abbr: "Rām. 1.1",
    title: "Rāmāyaṇa, Bālakāṇḍa 1",
    english: "Nārada’s story of Rāma",
    summary: "Vālmīki asks the sage Nārada whether there is now in the world a man perfect in virtue. Nārada names " +
      "Rāma and tells his whole story in brief: the exile with Sītā and Lakṣmaṇa, Sītā’s abduction by Rāvaṇa, the " +
      "alliance with Sugrīva and Hanumān, the war in Laṅkā, the return to Ayodhyā and Rāma’s golden reign.",
    collection: "valmiki",
    group: "Rāmāyaṇa",
    levels: [{ name: "Book" }, { name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "ramayana-1-2",
    abbr: "Rām. 1.2",
    title: "Rāmāyaṇa, Bālakāṇḍa 2",
    english: "The first śloka",
    summary: "After Nārada has told him the story of Rāma, Vālmīki goes down to the Tamasā to bathe and sees a hunter " +
      "shoot one of a pair of mating curlews. His grief breaks out in a curse that falls into metre, the first śloka; " +
      "Brahmā appears and bids him tell the whole of Rāma’s story in that measure.",
    collection: "valmiki",
    group: "Rāmāyaṇa",
    levels: [{ name: "Book" }, { name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }],
};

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

const kalidasa: Collection = {
  info: {
    id: "kalidasa",
    title: "Kālidāsa",
    subtitle: "Meghadūta · Kumārasaṃbhava · Ṛtusaṃhāra",
    group: "Court Poetry",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
  },
  groups: ["Meghadūta", "Kumārasaṃbhava", "Ṛtusaṃhāra"],
  credits: "",
  works: [...[
    { part: 1, title: "Pūrvamegha", english: "The cloud’s journey", summary: "A yakṣa, exiled for a year to Rāmagiri and parted from his wife, sees a " +
      "cloud at the start of the rains and asks it to carry his message north to Alakā. He maps its course across India: " +
      "rivers, mountains and cities, Ujjayinī and the Mahākāla temple, Kurukṣetra, the Himālaya and Kailāsa." },
    { part: 2, title: "Uttaramegha", english: "The message", summary: "Alakā, the city of the yakṣas, and the house where his wife waits, wasted " +
      "with longing. The yakṣa gives the cloud his message: four months of the curse remain; he sees her in everything, " +
      "and they will be together when Viṣṇu wakes." },
  ].map(({ part, title, english, summary }): WorkInfo => ({
    slug: `meghaduta-${part}`,
    abbr: `Megh. ${part}`,
    title: `Meghadūta, ${title}`,
    english,
    summary,
    collection: "kalidasa",
    group: "Meghadūta",
    levels: [{ name: "Part" }, { name: "Verse" }],
    sources: SOURCES,
  })), {
    slug: "kumarasambhava-1",
    abbr: "Kum. 1",
    title: "Kumārasaṃbhava, canto 1",
    english: "The birth of Pārvatī",
    summary: "The Himālaya, king of mountains, in his majesty. He marries Menā, and their daughter Pārvatī, once Satī, " +
      "is born and grows into a beauty described from foot to face. Nārada foretells that she will be Śiva’s wife, and " +
      "her father sends her to serve the god in his austerity on the mountain.",
    collection: "kalidasa",
    group: "Kumārasaṃbhava",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "kumarasambhava-2",
    abbr: "Kum. 2",
    title: "Kumārasaṃbhava, canto 2",
    english: "The gods before Brahmā",
    summary: "Oppressed by the demon Tāraka, the gods go to Brahmā and praise him as the creator and the one god in three " +
      "forms. Bṛhaspati tells of Tāraka’s tyranny over heaven and the seasons. Brahmā answers that only a son of Śiva " +
      "can kill the demon, and Śiva must be drawn to Pārvatī, so Indra turns his thoughts to Kāma, the god of love.",
    collection: "kalidasa",
    group: "Kumārasaṃbhava",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "kumarasambhava-3",
    abbr: "Kum. 3",
    title: "Kumārasaṃbhava, canto 3",
    english: "The burning of Kāma",
    summary: "Indra sends Kāma, the god of love, with Spring as his ally to break Śiva’s meditation. Spring floods the " +
      "mountain forest out of season, and Pārvatī comes to serve the god; as Kāma aims his flower-arrow, the fire of " +
      "Śiva’s third eye burns him to ashes.",
    collection: "kalidasa",
    group: "Kumārasaṃbhava",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "kumarasambhava-4",
    abbr: "Kum. 4",
    title: "Kumārasaṃbhava, canto 4",
    english: "Rati’s lament",
    summary: "Kāma, the god of love, has been burned to ash by Śiva’s third eye. His wife Rati wakes and laments over the " +
      "ashes, calls on his friend Spring, and prepares to follow him onto the pyre, until a voice from the sky promises " +
      "that Kāma will live again when Śiva marries Pārvatī.",
    collection: "kalidasa",
    group: "Kumārasaṃbhava",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "kumarasambhava-5",
    abbr: "Kum. 5",
    title: "Kumārasaṃbhava, canto 5",
    english: "Pārvatī’s penance",
    summary: "After Śiva burns Kāma to ash, Pārvatī turns from beauty to austerity to win him. She keeps a fierce " +
      "penance through the seasons; a young ascetic comes to her hermitage, mocks the god she has chosen, and is " +
      "answered with her scorn, until he shows himself as Śiva and calls himself her slave.",
    collection: "kalidasa",
    group: "Kumārasaṃbhava",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "kumarasambhava-6",
    abbr: "Kum. 6",
    title: "Kumārasaṃbhava, canto 6",
    english: "The Seven Sages ask for Pārvatī",
    summary: "Śiva sends the Seven Sages and Arundhatī through the sky to the Himālaya to ask for Pārvatī’s hand. They " +
      "come to the mountain’s city of Oṣadhiprastha. Aṅgiras speaks for Śiva, and Pārvatī, at her father’s side, " +
      "counts the petals of a lotus. Himālaya gives his consent, the wedding is fixed for the fourth day, and Śiva " +
      "waits impatiently.",
    collection: "kalidasa",
    group: "Kumārasaṃbhava",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "kumarasambhava-7",
    abbr: "Kum. 7",
    title: "Kumārasaṃbhava, canto 7",
    english: "The wedding of Śiva and Pārvatī",
    summary: "The women of the mountain’s household bathe and adorn Pārvatī, while Śiva’s snakes and skull become " +
      "wedding finery and he rides out with the gods. The women of the city crowd the windows to see him. Himālaya gives " +
      "his daughter, the couple circle the fire, and the gods’ celebrations end with Śiva restoring Kāma to life.",
    collection: "kalidasa",
    group: "Kumārasaṃbhava",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "kumarasambhava-8",
    abbr: "Kum. 8",
    title: "Kumārasaṃbhava, canto 8",
    english: "The love of Śiva and Pārvatī",
    summary: "Pārvatī’s shyness gives way to love. The couple wander Kailāsa, Meru and the Mandara mountain, and at " +
      "sunset on Gandhamādana Śiva describes the evening, the darkness and the rising moon to her. They drink and make " +
      "love, and more than a hundred seasons pass like a single night.",
    collection: "kalidasa",
    group: "Kumārasaṃbhava",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }, ...[
    { canto: 1, season: "Grīṣma", english: "Summer", summary: "The fierce sun, nights cooled by moonlight and pools, lovers on " +
      "palace roofs; then the forest in drought: panting deer and elephants, snakes sheltering under peacocks, and forest fire." },
    { canto: 2, season: "Varṣā", english: "The rains", summary: "The monsoon comes like a king with thunder for drums: clouds, " +
      "lightning, swollen rivers running to the sea, dancing peacocks, and travellers’ wives pining for their husbands." },
    { canto: 3, season: "Śarad", english: "Autumn", summary: "Autumn comes like a bride, dressed in kāśa flowers and lotuses: " +
      "clear skies and rivers, geese, ripening rice, moonlit nights, and the beauty of women borrowed from the season." },
    { canto: 4, season: "Hemanta", english: "Early winter", summary: "The cold season: ripening rice, frost on the lotus pools, " +
      "women who put away their summer ornaments, and lovers’ marks seen in the morning." },
    { canto: 5, season: "Śiśira", english: "Late winter", summary: "The coldest season: closed windows, fires and sunshine, " +
      "heavy cloaks and aloe smoke, long nights and the warmth of lovers." },
    { canto: 6, season: "Vasanta", english: "Spring", summary: "Spring as the warrior Kāma: mango blossom for arrows, a string of " +
      "bees, the koel’s call, flowering aśoka and kiṃśuka, and the lovers whom the season overthrows." },
  ].map(({ canto, season, english, summary }): WorkInfo => ({
    slug: `rtusamhara-${canto}`,
    abbr: `ṚtuS ${canto}`,
    title: `Ṛtusaṃhāra, canto ${canto} (${season})`,
    english,
    summary,
    collection: "kalidasa",
    group: "Ṛtusaṃhāra",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }))],
};

const bhartrhari: Collection = {
  info: {
    id: "bhartrhari",
    title: "Bhartṛhari",
    subtitle: "Nītiśataka · the hundred verses on conduct",
    group: "Lyric & Gnomic Verse",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
  },
  groups: ["Śatakatraya"],
  credits: "",
  works: [{
    slug: "nitisataka",
    abbr: "Nīti.",
    title: "Nītiśataka",
    english: "The hundred verses on conduct",
    summary: "The first of Bhartṛhari’s three centuries: single-stanza poems on fools and the learned, pride and " +
      "honour, wealth and its servants, friends and villains, fate and effort, and the conduct of the good.",
    collection: "bhartrhari",
    group: "Śatakatraya",
    levels: [{ name: "Verse" }],
    sources: SOURCES,
  }],
};

const asvaghosa: Collection = {
  info: {
    id: "asvaghosa",
    title: "Aśvaghoṣa",
    subtitle: "Buddhacarita · Saundarananda",
    group: "Court Poetry",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
  },
  groups: ["Buddhacarita", "Saundarananda"],
  credits: "",
  works: [{
    slug: "buddhacarita-3",
    abbr: "BCar. 3",
    title: "Buddhacarita, canto 3",
    english: "The prince is shaken",
    summary: "Prince Siddhārtha, kept from all sorrow in his father’s palace, rides out to the city park. The women of " +
      "the city crowd the windows to see him, and on the road the gods show him an old man, then a sick man, then a " +
      "corpse carried out by mourners. Each time his charioteer tells him that this awaits everyone. After the old " +
      "and the sick man he turns home; after the corpse he is driven on to the park, where nothing can please him.",
    collection: "asvaghosa",
    group: "Buddhacarita",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "buddhacarita-13",
    abbr: "BCar. 13",
    title: "Buddhacarita, canto 13",
    english: "The defeat of Māra",
    summary: "The Bodhisattva sits beneath the tree resolved on liberation. Māra, the god of love and death, sends his " +
      "sons and daughters, shoots his arrows, and hurls a monstrous army at him; the Bodhisattva does not move, a " +
      "being in the sky rebukes Māra, and his army scatters.",
    collection: "asvaghosa",
    group: "Buddhacarita",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "saundarananda-4",
    abbr: "Saund. 4",
    title: "Saundarananda, canto 4",
    english: "The wife’s entreaty",
    summary: "Nanda, the Buddha’s half-brother, and his wife Sundarī delight in each other in the palace. The Buddha comes " +
      "to the house for alms and leaves unnoticed; Nanda, told of it, begs leave to go after him, and Sundarī lets him go " +
      "if he returns before the paint on her face is dry.",
    collection: "asvaghosa",
    group: "Saundarananda",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "saundarananda-5",
    abbr: "Saund. 5",
    title: "Saundarananda, canto 5",
    english: "Nanda is ordained",
    summary: "Nanda overtakes the Buddha on the road and is led, against his will, to the monastery. The Buddha preaches " +
      "to him on the dangers of desire and has his head shaved; Nanda, in the robe, weeps for Sundarī.",
    collection: "asvaghosa",
    group: "Saundarananda",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "saundarananda-6",
    abbr: "Saund. 6",
    title: "Saundarananda, canto 6",
    english: "Sundarī’s lament",
    summary: "Sundarī waits on the palace roof for Nanda’s return. When she learns that he has been ordained, she grieves " +
      "and rails against him and against fate, and her women try to console her.",
    collection: "asvaghosa",
    group: "Saundarananda",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }],
};

const nagarjuna: Collection = {
  info: {
    id: "nagarjuna",
    title: "Nāgārjuna",
    subtitle: "Mūlamadhyamakakārikā · the root verses on the middle way",
    group: "Philosophy",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
  },
  groups: ["Mūlamadhyamakakārikā"],
  credits: "",
  works: [{
    slug: "mulamadhyamakakarika-24",
    abbr: "MMK 24",
    title: "Mūlamadhyamakakārikā, chapter 24",
    english: "The examination of the noble truths",
    summary: "An opponent objects that if everything is empty, the four noble truths, the path, the Saṅgha, the " +
      "Dharma and the Buddha are all impossible. Nāgārjuna answers with the two truths and turns the charge around: " +
      "emptiness is dependent origination, the middle way, and only because things are empty can there be suffering, " +
      "its end and the path to it.",
    collection: "nagarjuna",
    group: "Mūlamadhyamakakārikā",
    levels: [{ name: "Chapter" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "mulamadhyamakakarika-25",
    abbr: "MMK 25",
    title: "Mūlamadhyamakakārikā, chapter 25",
    english: "The examination of nirvāṇa",
    summary: "Nirvāṇa is neither abandoned nor attained, neither an existent nor a non-existent, neither both nor " +
      "neither. Nāgārjuna concludes that there is not the slightest difference between nirvāṇa and saṃsāra, and that " +
      "the Buddha taught no doctrine to anyone anywhere: peace is the stilling of all proliferation.",
    collection: "nagarjuna",
    group: "Mūlamadhyamakakārikā",
    levels: [{ name: "Chapter" }, { name: "Verse" }],
    sources: SOURCES,
  }],
};

const bharavi: Collection = {
  info: {
    id: "bharavi",
    title: "Bhāravi",
    subtitle: "Kirātārjunīya · Arjuna and the mountain man",
    group: "Court Poetry",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
  },
  groups: ["Kirātārjunīya"],
  credits: "",
  works: [{
    slug: "kiratarjuniya-1",
    abbr: "Kir. 1",
    title: "Kirātārjunīya, canto 1",
    english: "Draupadī’s rebuke",
    summary: "In exile in the forest, Yudhiṣṭhira hears from his spy that his enemy Duryodhana rules wisely and well " +
      "and fears only the Pāṇḍavas. Draupadī, unable to bear it, recalls the brothers’ lost splendour, shames her " +
      "husband for his patience, and urges him to win back the kingdom by force.",
    collection: "bharavi",
    group: "Kirātārjunīya",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }, {
    slug: "kiratarjuniya-2",
    abbr: "Kir. 2",
    title: "Kirātārjunīya, canto 2",
    english: "Bhīma and Yudhiṣṭhira",
    summary: "Bhīma takes Draupadī’s side: a king who endures insult and lets his enemy grow loses everything, so they " +
      "should fight at once. Yudhiṣṭhira answers that action born of anger ruins, and that the wise wait for the right " +
      "time and keep their word. Then the sage Vyāsa arrives in the forest.",
    collection: "bharavi",
    group: "Kirātārjunīya",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }],
};

const amaru: Collection = {
  info: {
    id: "amaru",
    title: "Amaru",
    subtitle: "Amaruśataka · the hundred verses of Amaru",
    group: "Lyric & Gnomic Verse",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
  },
  groups: ["Amaruśataka"],
  credits: "",
  works: [{
    slug: "amarusataka",
    abbr: "Amar.",
    title: "Amaruśataka",
    english: "The hundred verses of Amaru",
    summary: "Single-stanza love poems of the seventh or eighth century: lovers’ quarrels and reconciliations, a " +
      "woman’s pride and her friends’ advice, the husband about to leave on a journey, nights together and the " +
      "morning after, each a whole scene caught in four lines.",
    collection: "amaru",
    group: "Amaruśataka",
    levels: [{ name: "Verse" }],
    sources: SOURCES,
  }],
};

const jayadeva: Collection = {
  info: {
    id: "jayadeva",
    title: "Jayadeva",
    subtitle: "Gītagovinda · the cowherd in song",
    group: "Lyric & Gnomic Verse",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
  },
  groups: ["Gītagovinda"],
  credits: "",
  works: [{
    slug: "gitagovinda-1",
    abbr: "GītGov. 1",
    title: "Gītagovinda, canto 1",
    english: "Joyful Kṛṣṇa",
    summary: "Jayadeva’s twelfth-century song-poem on the love of Rādhā and Kṛṣṇa opens with the two of them on the " +
      "bank of the Yamunā at nightfall, a hymn to Kṛṣṇa in his ten incarnations, and spring in Vṛndāvana, where " +
      "Rādhā’s friend shows her Kṛṣṇa playing among the cowherd women.",
    collection: "jayadeva",
    group: "Gītagovinda",
    levels: [{ name: "Canto" }, { name: "Verse" }],
    sources: SOURCES,
  }],
};

const narayana: Collection = {
  info: {
    id: "narayana",
    title: "Nārāyaṇa",
    subtitle: "Hitopadeśa · salutary instruction",
    group: "Fable & Story",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
  },
  groups: ["Hitopadeśa"],
  credits: "",
  works: [{
    slug: "hitopadesa-0",
    abbr: "Hitop. 0",
    title: "Hitopadeśa, introduction",
    english: "The praise of learning",
    summary: "The opening of the book of fables: maxims on the worth of learning and effort, then the story of King " +
      "Sudarśana of Pāṭaliputra, who grieves over his ignorant sons until the sage Viṣṇuśarman undertakes to teach " +
      "them the art of conduct through stories in six months.",
    collection: "narayana",
    group: "Hitopadeśa",
    levels: [{ name: "Book" }, { name: "Verse" }],
    sources: SOURCES,
  }],
};

const somadeva: Collection = {
  info: {
    id: "somadeva",
    title: "Somadeva",
    subtitle: "Kathāsaritsāgara · the ocean of story",
    group: "Fable & Story",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
  },
  groups: ["Kathāsaritsāgara"],
  credits: "",
  works: [{
    slug: "kathasaritsagara-1-1",
    abbr: "KSS 1.1",
    title: "Kathāsaritsāgara 1.1",
    english: "The story told on Kailāsa",
    summary: "The opening of Somadeva’s eleventh-century ocean of stories. On Kailāsa, Śiva tells Pārvatī a story " +
      "never heard before; his attendant Puṣpadanta overhears it and tells it to his wife, and Pārvatī’s curse sends " +
      "him and Mālyavān down to be born as men until the story has been told on earth.",
    collection: "somadeva",
    group: "Kathāsaritsāgara",
    levels: [{ name: "Book" }, { name: "Wave" }, { name: "Verse" }],
    sources: SOURCES,
  }],
};

const bilhana: Collection = {
  info: {
    id: "bilhana",
    title: "Bilhaṇa",
    subtitle: "Caurapañcāśikā · fifty stanzas of a secret love",
    group: "Lyric & Gnomic Verse",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
  },
  groups: ["Caurapañcāśikā"],
  credits: "",
  works: [{
    slug: "caurapancasika",
    abbr: "CauP",
    title: "Caurapañcāśikā",
    english: "Fifty stanzas of a secret love",
    summary: "Bilhaṇa’s eleventh-century lyric of remembered love: fifty stanzas, each opening “Even now”, in which a " +
      "poet recalls a princess he loved in secret, her face, her body, her words and their nights together.",
    collection: "bilhana",
    group: "Caurapañcāśikā",
    levels: [{ name: "Verse" }],
    sources: SOURCES,
  }],
};

const COLLECTIONS: readonly Collection[] = [vyasa, valmiki, kalidasa, asvaghosa, nagarjuna, bharavi, bhartrhari, amaru, bilhana, jayadeva, narayana, somadeva];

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
    "probable when all their candidate analyses agree on one lemma. Glosses come from the DCS dictionary (Oliver Hellwig, CC BY 4.0); " +
    "those of names are the reader’s own.",
  sides: [{ id: "sa", role: "source", label: "Sanskrit" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: ALL.map((c) => c.info),
  groups: ALL.flatMap((c) => c.groups),
  works: ALL.flatMap((c) => c.works),
  sourceNotes: {},
};
