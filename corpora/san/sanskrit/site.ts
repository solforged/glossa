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

/** The cantos of a book of the Rāmāyaṇa, under the episode they belong to. */
const kanda = (book: number, name: string, group: string) => (canto: number, english: string, summary: string) => ({
  slug: `ramayana-${book}-${canto}`,
  abbr: `Rām. ${book}.${canto}`,
  title: `Rāmāyaṇa, ${name} ${canto}`,
  english,
  summary,
  collection: "valmiki",
  group,
  levels: [{ name: "Book" }, { name: "Canto" }, { name: "Verse" }],
  sources: SOURCES,
});
const aranyakanda = kanda(3, "Araṇyakāṇḍa", "The Abduction of Sītā");
const sundarakanda = kanda(5, "Sundarakāṇḍa", "Hanumān in Laṅkā");

const valmiki: Collection = {
  info: {
    id: "valmiki",
    title: "Vālmīki",
    subtitle: "Rāmāyaṇa · the first śloka, the abduction of Sītā and Hanumān in Laṅkā",
    group: "Epic",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
  },
  groups: ["Rāmāyaṇa", "The Abduction of Sītā", "Hanumān in Laṅkā"],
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
  },
    aranyakanda(40, "The golden deer",
      "Threatened by Rāvaṇa, the demon Mārīca agrees against his will. The two drive to Rāma’s hermitage, where " +
      "Mārīca takes the shape of a golden deer and grazes before the door until Sītā, gathering flowers, sees it."),
    aranyakanda(41, "Sītā longs for the deer",
      "Sītā calls Rāma and Lakṣmaṇa to look. Lakṣmaṇa warns that the deer is Mārīca, but Sītā longs to have it, alive " +
      "or for its skin, and Rāma, himself caught by its beauty, leaves her in his brother’s charge and goes after it."),
    aranyakanda(42, "The death of Mārīca",
      "The deer draws Rāma far off. When he shoots it, Mārīca takes his own form again and, dying, cries out in " +
      "Rāma’s voice for Sītā and Lakṣmaṇa. Rāma, afraid of what that cry will do, hurries back."),
    aranyakanda(43, "Sītā drives Lakṣmaṇa away",
      "Sītā hears the cry and orders Lakṣmaṇa to go to his brother. He will not leave her, and she turns on him with " +
      "bitter accusations until, stung, he commends her to the gods of the forest and goes."),
    aranyakanda(44, "Rāvaṇa in the guise of a holy man",
      "Rāvaṇa comes to the hermitage as a wandering holy man, praises Sītā’s beauty and asks who she is. She takes " +
      "him for a brahmin and receives him as a guest."),
    aranyakanda(45, "Sītā tells her story",
      "Sītā tells the supposed brahmin who she is and how Rāma came to be exiled. He declares that he is Rāvaṇa and " +
      "asks her to be his chief queen in Laṅkā. She rejects him with scorn."),
    aranyakanda(46, "Rāvaṇa’s boast",
      "Rāvaṇa boasts of his conquests and of Laṅkā and scorns Rāma as a banished man. Sītā warns him that no one who " +
      "lays hands on Rāma’s wife can live."),
    aranyakanda(47, "The abduction",
      "Rāvaṇa throws off his disguise, seizes Sītā by the hair and lifts her into his chariot. As she is borne " +
      "through the sky she calls on Lakṣmaṇa, on Rāma, on the forest, the river and all living things to tell what " +
      "has happened."),
    aranyakanda(48, "Jaṭāyu’s warning",
      "The old vulture Jaṭāyu wakes, sees Rāvaṇa with Sītā and reasons with him; then he challenges him to fight."),
    aranyakanda(49, "Jaṭāyu’s fight",
      "Jaṭāyu fights Rāvaṇa, breaks his bow and chariot and tears him with beak and talons. But the old bird tires; " +
      "Rāvaṇa cuts off his wings and feet, and Sītā weeps over him as over one of her own kin."),
    aranyakanda(50, "Nature mourns for Sītā",
      "Rāvaṇa seizes Sītā again and flies off with her. Her flowers and ornaments fall to the earth, and the whole of " +
      "nature mourns."),
    aranyakanda(51, "Sītā’s reproach",
      "In the air Sītā reviles Rāvaṇa as a thief and a coward and foretells his death at Rāma’s hands."),
    aranyakanda(52, "The ornaments let fall",
      "Sītā drops her shawl and ornaments among five monkeys on a mountain. Rāvaṇa crosses to Laṅkā, shuts her in his " +
      "inner apartments and sends eight demons to watch Janasthāna."),
    aranyakanda(53, "In Rāvaṇa’s palace",
      "Rāvaṇa shows Sītā the splendours of his palace, offers her the rule of Laṅkā and lays his heads at her feet."),
    aranyakanda(54, "The grove of aśoka trees",
      "Sītā, with a blade of grass set between them, answers that Rāma will destroy him. Rāvaṇa gives her twelve " +
      "months to yield and has her taken to the grove of aśoka trees, to be guarded by demon women."),
    sundarakanda(1, "The leap across the ocean",
      "Hanumān leaps from Mount Mahendra across the ocean to Laṅkā. On the way the mountain Maināka rises from the sea " +
      "to offer him rest, Surasā, the mother of serpents, tries his strength, and the demoness Siṃhikā seizes his shadow."),
    sundarakanda(2, "Laṅkā on its mountain",
      "Hanumān surveys Laṅkā on its mountain, sees that no army could take it, and resolves to enter it at night in a " +
      "small form so as not to be seen. At dusk, as the moon rises, he goes in."),
    sundarakanda(3, "Into the city",
      "Hanumān comes into Laṅkā and sees its splendor, its houses full of song and laughter, and the many-shaped demons " +
      "who stand guard, and he makes his way to the house of the lord of the demons."),
    sundarakanda(4, "Moonlight on Laṅkā",
      "By the light of the full moon Hanumān looks into the houses of the demons at their pleasures and sees their " +
      "wives, but nowhere does he see Sītā."),
    sundarakanda(5, "The houses of the demon chiefs",
      "Hanumān reaches the palace of Rāvaṇa, goes through the houses of the demon chiefs one after another, and sees " +
      "the guards, elephants, halls and treasures of the king."),
    sundarakanda(6, "The flying chariot",
      "Among the houses of Rāvaṇa, Hanumān comes upon the flying chariot Puṣpaka with all its wrought wonders, but " +
      "still does not find Sītā."),
    sundarakanda(7, "The sleeping women",
      "Searching for Sītā, Hanumān mounts the flying chariot Puṣpaka and passes into the great hall of Rāvaṇa, where " +
      "the women of the king lie asleep after the night’s revels."),
    sundarakanda(8, "Rāvaṇa asleep",
      "Hanumān sees Rāvaṇa asleep on his couch among his women, and beside them Mandodarī, whom for a moment he takes " +
      "to be Sītā."),
    sundarakanda(9, "The drinking hall",
      "Hanumān sees that the sleeping woman cannot be Sītā, goes through the drinking hall, and asks himself whether " +
      "he has done wrong in looking on other men’s wives."),
    sundarakanda(10, "The search begun again",
      "Having searched every corner of the women’s quarters in vain, Hanumān fears that Sītā is dead and dreads to " +
      "return, then rallies and begins to search again."),
    sundarakanda(11, "Hanumān’s despair",
      "Hanumān despairs: Sītā must have perished, and to go back with such news would be the death of Rāma and of all " +
      "who love him. Then he thinks of the aśoka grove, which he has not yet searched, and turns toward it with a " +
      "prayer to the gods."),
    sundarakanda(12, "In the aśoka grove",
      "Hanumān leaps into the aśoka grove, stripping the trees in his haste, and hides in a golden śiṃśapā tree above " +
      "a stream, where he thinks Sītā must come."),
    sundarakanda(13, "Sītā found",
      "From his tree Hanumān looks over the aśoka grove and its shrine, and sees a thin, sorrowing woman among the " +
      "demon women; by her looks and her ornaments he knows her for Sītā."),
    sundarakanda(14, "Hanumān’s lament for Sītā",
      "Hanumān grieves that such a woman should suffer so, and recalls all that has been done for her sake."),
    sundarakanda(15, "The demon guards",
      "By the light of the rising moon Hanumān sees the dreadful demon women who guard Sītā, and Sītā herself in their " +
      "midst, and weeps for joy at having found her."),
    sundarakanda(16, "Rāvaṇa comes to the grove",
      "Toward dawn Rāvaṇa wakes and comes into the aśoka grove with a train of women carrying lamps, and Hanumān hides " +
      "himself to watch."),
    sundarakanda(17, "Sītā at Rāvaṇa’s coming",
      "Sītā trembles at the sight of Rāvaṇa and crouches weeping on the ground, while he sets out to win her, to his " +
      "own ruin."),
    sundarakanda(18, "Rāvaṇa’s wooing",
      "Rāvaṇa courts Sītā with sweet words, promising her jewels, pleasures and rule over all his queens, and " +
      "disparaging the exiled Rāma."),
    sundarakanda(19, "Sītā’s answer",
      "Sītā, setting a blade of grass between herself and Rāvaṇa, scorns him, warns him that his sin will destroy " +
      "Laṅkā, and foretells the coming of Rāma’s arrows."),
    sundarakanda(20, "Rāvaṇa’s threat",
      "Rāvaṇa threatens Sītā, giving her two months to yield; she answers him with defiance, and he orders the demon " +
      "women to bend her to his will before Dhānyamālinī leads him away."),
    sundarakanda(21, "The demon women’s counsel",
      "When Rāvaṇa has gone, the demon women crowd round Sītā and urge her to accept him."),
    sundarakanda(22, "Threats of the demon women",
      "The demon women revile and threaten Sītā; she refuses them, and they talk of killing and devouring her, until " +
      "she breaks down and weeps."),
    sundarakanda(23, "Sītā clings to the aśoka",
      "Sītā clings to a branch of the aśoka and laments, longing for death that will not come."),
    sundarakanda(24, "Sītā’s defiance and despair",
      "Rolling on the ground in her grief, Sītā declares that she will never yield to Rāvaṇa, wonders why Rāma has " +
      "not come, and foretells the ruin of Laṅkā."),
    sundarakanda(25, "Trijaṭā’s dream",
      "The old demon woman Trijaṭā tells of a dream that foretells Rāma’s victory and Rāvaṇa’s ruin, and bids her " +
      "companions seek Sītā’s pardon."),
    sundarakanda(26, "The good omens",
      "Sītā resolves to die and takes hold of a branch of the tree, when good omens show themselves to her."),
    sundarakanda(27, "Sītā’s grief lifts",
      "Good omens show themselves on Sītā’s body, and her grief lifts."),
    sundarakanda(28, "Hanumān takes counsel",
      "Hanumān weighs how he may speak to Sītā without frightening her or betraying himself to her guards, and settles " +
      "on telling of Rāma."),
    sundarakanda(29, "The story of Rāma",
      "Within Sītā’s hearing Hanumān tells the story of Rāma, and she looks up and sees him in the tree."),
    sundarakanda(30, "Sītā sees the monkey",
      "Sītā, seeing a monkey in the tree, is shaken and wonders whether she dreams."),
    sundarakanda(31, "Sītā tells her story",
      "Hanumān asks Sītā who she is, and she tells him her story, from Kaikeyī’s demand to her own abduction."),
    sundarakanda(32, "Rāma’s messenger",
      "Hanumān gives Sītā the greetings of Rāma, Lakṣmaṇa and Sugrīva; as he comes nearer she fears he is Rāvaṇa in " +
      "disguise, and he seeks to reassure her."),
    sundarakanda(33, "The marks of Rāma",
      "Sītā asks how Hanumān came to know Rāma and what Rāma looks like. Hanumān describes him, tells how the monkeys " +
      "came to search for her, and speaks of his own birth; and at last she believes him."),
    sundarakanda(34, "Rāma’s ring",
      "Hanumān gives Sītā Rāma’s ring. She asks after her husband, and Hanumān tells her how he grieves for her."),
    sundarakanda(35, "Hanumān offers to carry her",
      "Hanumān offers to carry Sītā back to Rāma on his back, and shows her his full size; she declines."),
    sundarakanda(36, "The token",
      "Hanumān approves Sītā’s answer and asks for a token. She tells him of the crow that once attacked her on " +
      "Mount Citrakūṭa, sends her messages, and gives him the jewel from her hair."),
    sundarakanda(37, "Sītā’s doubt",
      "Sītā asks how an army can ever cross the ocean; Hanumān assures her that the monkeys can, and that Rāma will " +
      "come."),
    sundarakanda(38, "The parting",
      "Sītā gives Hanumān a last message and a memory to carry to Rāma, and he takes his leave of her."),
  ],
};

const PARVANS = { 2: "Sabhāparvan", 3: "Āraṇyakaparvan", 5: "Udyogaparvan" } as const;

/** A chapter of the Mahābhārata, under the episode it belongs to. */
const mahabharata = (book: keyof typeof PARVANS, chapter: number, group: string, english: string, summary: string) => ({
  slug: `mahabharata-${book}-${chapter}`,
  abbr: `MBh. ${book}.${chapter}`,
  title: `Mahābhārata, ${PARVANS[book]} ${chapter}`,
  english,
  summary,
  collection: "vyasa",
  group,
  levels: [{ name: "Book" }, { name: "Chapter" }, { name: "Verse" }],
  sources: SOURCES,
});

const vyasa: Collection = {
  info: {
    id: "vyasa",
    title: "Vyāsa",
    subtitle: "Mahābhārata · the assembly hall, Nala, Sāvitrī, the Yakṣa, Karṇa",
    group: "Epic",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
  },
  groups: ["Draupadī in the Assembly Hall", "Nala and Damayantī", "Sāvitrī", "The Yakṣa’s Questions", "Kṛṣṇa and Karṇa"],
  credits: "",
  works: [
    mahabharata(2, 56, "Draupadī in the Assembly Hall", "Vidura’s warning",
      "The dice game is under way in the hall at Hāstinapura, and Śakuni, playing for Duryodhana, has won throw after " +
      "throw from Yudhiṣṭhira. Vidura warns the blind king that the game will destroy the house."),
    mahabharata(2, 57, "Draupadī in the Assembly Hall", "Duryodhana rebukes Vidura",
      "Duryodhana turns on Vidura as an ungrateful partisan of the other side and tells him to go where he likes. " +
      "Vidura answers that a counsellor who says unwelcome but wholesome things is rare."),
    mahabharata(2, 58, "Draupadī in the Assembly Hall", "The stakes",
      "Yudhiṣṭhira loses his wealth, his cattle, his city, his brothers one by one, himself, and at last " +
      "Draupadī."),
    mahabharata(2, 59, "Draupadī in the Assembly Hall", "Vidura refuses to fetch Draupadī",
      "Duryodhana orders Vidura to fetch Draupadī as a slave. Vidura refuses: a king who had already lost himself " +
      "could not stake her, and this insult will destroy the Kurus."),
    mahabharata(2, 60, "Draupadī in the Assembly Hall", "Draupadī dragged into the hall",
      "A servant is sent for Draupadī; she sends back the question whether Yudhiṣṭhira had lost himself before he " +
      "staked her. Duḥśāsana drags her into the hall by the hair. Bhīṣma cannot resolve the question."),
    mahabharata(2, 61, "Draupadī in the Assembly Hall", "Draupadī’s question and Vidura’s parable",
      "Bhīma turns his anger on Yudhiṣṭhira; Arjuna restrains him. Vikarṇa alone speaks for Draupadī, and Karṇa " +
      "answers him. As Duḥśāsana tries to strip her, her garment is renewed again and again. Vidura tells how a false " +
      "judge is punished."),
    mahabharata(2, 62, "Draupadī in the Assembly Hall", "Bhīṣma’s answer and Bhīma’s anger",
      "Draupadī asks her question again. Bhīṣma leaves it to Yudhiṣṭhira; Duryodhana offers to free her if the " +
      "brothers disown him. Bhīma says that only reverence for his eldest brother holds him back."),
    mahabharata(2, 63, "Draupadī in the Assembly Hall", "Bhīma’s vow and the boons",
      "Karṇa calls Draupadī a slave’s wife. Duryodhana bares his thigh to her, and Bhīma vows to break it. After evil " +
      "omens Dhṛtarāṣṭra offers her boons: she asks the freedom of Yudhiṣṭhira and then of his brothers."),
    mahabharata(2, 64, "Draupadī in the Assembly Hall", "Bhīma restrained",
      "Karṇa mocks the Pāṇḍavas as saved by a woman. Bhīma wants to kill their enemies there and then; Yudhiṣṭhira " +
      "holds him back and goes to Dhṛtarāṣṭra."),
    mahabharata(2, 65, "Draupadī in the Assembly Hall", "The Pāṇḍavas sent home",
      "Dhṛtarāṣṭra gives the Pāṇḍavas back all they have lost, asks them to bear no grudge and sends them home to " +
      "Indraprastha."),
    mahabharata(3, 50, "Nala and Damayantī", "Nala and the golden swan",
      "The sage Bṛhadaśva begins the story of Nala for the exiled Yudhiṣṭhira. Nala, king of the Niṣadhas, and " +
      "Damayantī, princess of Vidarbha, fall in love by report alone; a golden swan that Nala catches and frees " +
      "carries his praises to her."),
    mahabharata(3, 51, "Nala and Damayantī", "Damayantī’s self-choice is proclaimed",
      "Damayantī pines for Nala, and her father proclaims her svayaṃvara, at which she will choose her husband. The " +
      "kings of the earth set out for Vidarbha; Nārada tells Indra of it, and the gods go too, meeting Nala on the " +
      "way."),
    mahabharata(3, 52, "Nala and Damayantī", "Nala as the gods’ messenger",
      "Nala meets the four world-guardians on the road to Damayantī’s svayaṃvara. Having promised to serve them " +
      "before he knew what they wanted, he is made to carry their suit to the woman he loves."),
    mahabharata(3, 53, "Nala and Damayantī", "Nala before Damayantī",
      "Damayantī tells Nala that she has chosen him, and finds a way to take him without offending the gods: all five " +
      "shall come to the svayaṃvara, and there she will choose."),
    mahabharata(3, 54, "Nala and Damayantī", "Damayantī chooses Nala",
      "At the svayaṃvara Damayantī finds five men who look like Nala. She calls on the gods by the truth of her own " +
      "faithfulness, knows Nala by the signs of a mortal, and takes him. The gods give him eight boons."),
    mahabharata(3, 55, "Nala and Damayantī", "Kali’s anger",
      "On their way home the gods meet Kali and Dvāpara, the spirits of the two worst ages and of the two worst " +
      "throws of the dice. Kali, too late for the svayaṃvara, resolves to ruin Nala."),
    mahabharata(3, 56, "Nala and Damayantī", "The first game of dice",
      "After twelve years Kali finds a flaw in Nala’s purity and enters him. Nala’s brother Puṣkara challenges him to " +
      "dice, and Nala, possessed, cannot stop."),
    mahabharata(3, 57, "Nala and Damayantī", "The children are sent away",
      "Damayantī sees that Nala cannot be stopped. She sends their two children to her father with Nala’s charioteer " +
      "Vārṣṇeya, who then takes service with King Ṛtuparṇa of Ayodhyā."),
    mahabharata(3, 58, "Nala and Damayantī", "The kingdom lost",
      "Nala loses his kingdom. He leaves the city in a single garment with Damayantī; birds, which are the dice " +
      "themselves, carry off even that. He points her the road to Vidarbha, but she will not leave him."),
    mahabharata(3, 59, "Nala and Damayantī", "Damayantī left asleep",
      "Nala will not go to Vidarbha in his ruin. At night in a wayside hall he cuts Damayantī’s garment in half, " +
      "covers himself with one piece and, dragged this way and that by Kali, at last leaves her asleep."),
    mahabharata(3, 60, "Nala and Damayantī", "The serpent and the hunter",
      "Damayantī wakes alone. She wanders lamenting, is seized by a great serpent and saved by a hunter, and when the " +
      "hunter would force himself on her, her curse kills him."),
    mahabharata(3, 61, "Nala and Damayantī", "Alone in the forest",
      "Damayantī searches the forest for Nala. She questions the tiger and the mountain, meets ascetics who foretell " +
      "her reunion and then vanish, speaks to the aśoka tree, and at last comes upon a great caravan."),
    mahabharata(3, 62, "Nala and Damayantī", "The caravan and the city of the Cedis",
      "Wild elephants trample the caravan in the night. Damayantī reaches the city of the Cedis, where the queen " +
      "mother takes her in as a chambermaid, under conditions that keep her safe."),
    mahabharata(3, 63, "Nala and Damayantī", "The serpent Karkoṭaka",
      "Nala saves the serpent Karkoṭaka from a forest fire. The serpent’s bite disfigures him, so that no one will " +
      "know him, and sends Kali writhing; he is to go to King Ṛtuparṇa as the charioteer Bāhuka."),
    mahabharata(3, 64, "Nala and Damayantī", "Bāhuka the charioteer",
      "As Bāhuka, Nala becomes master of the stables to Ṛtuparṇa of Ayodhyā, with his old charioteer Vārṣṇeya under " +
      "him. Every evening he recites a verse about an abandoned woman."),
    mahabharata(3, 65, "Nala and Damayantī", "Sudeva finds Damayantī",
      "Damayantī’s father sends brahmins to search for the pair. One of them, Sudeva, recognises her in the Cedi " +
      "palace."),
    mahabharata(3, 66, "Nala and Damayantī", "Home to Vidarbha",
      "The queen mother learns from a mole between Damayantī’s brows that she is her own sister’s daughter. Damayantī " +
      "goes home to Vidarbha."),
    mahabharata(3, 67, "Nala and Damayantī", "The riddling message",
      "Damayantī will not live without Nala. She sends brahmins out to sing a riddling message that only he could " +
      "answer."),
    mahabharata(3, 68, "Nala and Damayantī", "News from Ayodhyā",
      "A brahmin brings back a charioteer’s answer from Ayodhyā. Damayantī sends word that she will choose a new " +
      "husband the very next day."),
    mahabharata(3, 69, "Nala and Damayantī", "The drive to Vidarbha",
      "Ṛtuparṇa will drive to Vidarbha in a single day. Bāhuka, heartsick, chooses the horses, and as they fly " +
      "Vārṣṇeya begins to suspect who his companion is."),
    mahabharata(3, 70, "Nala and Damayantī", "The secret of the dice",
      "On the road Ṛtuparṇa shows that he can count at a glance the leaves and nuts of a tree, the secret of the " +
      "dice. He trades it to Bāhuka for the secret of horses, and Kali leaves Nala."),
    mahabharata(3, 71, "Nala and Damayantī", "The sound of the chariot",
      "Ṛtuparṇa reaches Kuṇḍina and finds no svayaṃvara. Damayantī hears the thunder of the chariot and knows it for " +
      "Nala’s driving, yet cannot see him."),
    mahabharata(3, 72, "Nala and Damayantī", "Keśinī questions Bāhuka",
      "Damayantī sends her maid Keśinī to question Bāhuka. He weeps at the brahmin’s verses and repeats the answer he " +
      "gave."),
    mahabharata(3, 73, "Nala and Damayantī", "Bāhuka is watched",
      "Keśinī watches Bāhuka and sees the marvels that only Nala can do. Damayantī tastes the meat he has cooked, and " +
      "sends their children to him; he weeps over them."),
    mahabharata(3, 74, "Nala and Damayantī", "Damayantī and Bāhuka",
      "Damayantī has Bāhuka brought to her own rooms. She asks who but Nala would leave a sleeping wife; he answers " +
      "that Kali drove him, and that he has heard she means to marry again."),
    mahabharata(3, 75, "Nala and Damayantī", "Husband and wife reunited",
      "Damayantī swears that the second svayaṃvara was a stratagem to bring him. The Wind, the sun and the moon are " +
      "her witnesses. Nala puts on the serpent’s garment and is himself again."),
    mahabharata(3, 76, "Nala and Damayantī", "Peace with Ṛtuparṇa",
      "Nala presents himself to Bhīma and makes his peace with Ṛtuparṇa, giving him the secret of horses."),
    mahabharata(3, 77, "Nala and Damayantī", "The kingdom won back",
      "Nala returns to Niṣadha, stakes Damayantī’s wealth and his own life against Puṣkara, wins back his kingdom, " +
      "and spares his brother."),
    mahabharata(3, 78, "Nala and Damayantī", "The end of the tale",
      "Nala brings Damayantī home. Bṛhadaśva ends the tale by comforting Yudhiṣṭhira and gives him the secret of the " +
      "dice, and news comes of Arjuna’s austerities."),
    mahabharata(3, 277, "Sāvitrī", "The birth of Sāvitrī",
      "Yudhiṣṭhira asks whether there was ever a wife as devoted as Draupadī. Mārkaṇḍeya tells of Sāvitrī, born to " +
      "the childless King Aśvapati by the grace of the goddess of the same name, and sent out to choose her own " +
      "husband."),
    mahabharata(3, 278, "Sāvitrī", "Sāvitrī chooses Satyavān",
      "Sāvitrī has chosen Satyavān, son of the blind and dispossessed King Dyumatsena. Nārada warns that Satyavān " +
      "will die in a year. She will not choose again."),
    mahabharata(3, 279, "Sāvitrī", "Life in the hermitage",
      "Aśvapati takes his daughter to the hermitage of the blind king. Sāvitrī lays aside her ornaments for bark " +
      "cloth and serves her new family, counting the days."),
    mahabharata(3, 280, "Sāvitrī", "The vow of three nights",
      "When the fatal day is near, Sāvitrī keeps a fast of three nights. On the day itself she asks leave to go with " +
      "her husband to the forest."),
    mahabharata(3, 281, "Sāvitrī", "Sāvitrī and Yama",
      "In the forest Satyavān’s head aches and he lies down in Sāvitrī’s lap. Yama himself comes for him. Sāvitrī " +
      "follows, and by her words wins boon after boon, and at last her husband’s life."),
    mahabharata(3, 282, "Sāvitrī", "The return to the hermitage",
      "That same night the blind king suddenly recovers his sight. The hermits comfort the anxious parents until " +
      "Sāvitrī and Satyavān return, and she tells them everything."),
    mahabharata(3, 283, "Sāvitrī", "The boons fulfilled",
      "Messengers come from the Śālvas: the usurper is dead, and the people call Dyumatsena back. The boons come " +
      "true, and Mārkaṇḍeya holds Sāvitrī up to Yudhiṣṭhira as a figure of Draupadī."),
    mahabharata(3, 295, "The Yakṣa’s Questions", "The brahmin’s fire-sticks",
      "Near the end of the twelve years in the forest a deer runs off with a brahmin’s fire-sticks. The Pāṇḍavas " +
      "chase it, lose it, and sit down tired and thirsty under a banyan."),
    mahabharata(3, 296, "The Yakṣa’s Questions", "The brothers at the lake",
      "Yudhiṣṭhira sends his brothers one by one for water. Each is warned by a voice not to drink before answering, " +
      "each drinks, and each falls dead. At last the king goes himself."),
    mahabharata(3, 297, "The Yakṣa’s Questions", "The Yakṣa’s questions",
      "Yudhiṣṭhira finds his brothers dead by the lake, answers the voice that guards it, and " +
      "is given one brother back. He chooses Nakula, Mādrī’s son, and all four are restored."),
    mahabharata(3, 298, "The Yakṣa’s Questions", "Dharma’s boons",
      "The yakṣa shows himself to be Dharma, Yudhiṣṭhira’s own father. He grants boons: the fire-sticks go back to " +
      "the brahmin, and in the thirteenth year the brothers will not be recognized."),
    mahabharata(5, 138, "Kṛṣṇa and Karṇa", "Kṛṣṇa offers Karṇa the kingdom",
      "After his embassy to the Kurus has failed, Kṛṣṇa takes Karṇa up into his chariot. He tells him he is Kuntī’s " +
      "son, the eldest of the Pāṇḍavas, and offers him the kingship."),
    mahabharata(5, 139, "Kṛṣṇa and Karṇa", "Karṇa’s answer",
      "He knows that what Kṛṣṇa says is true, but will not leave Duryodhana or the parents who " +
      "brought him up. He asks that the secret be kept, and foresees the war as a great sacrifice."),
    mahabharata(5, 140, "Kṛṣṇa and Karṇa", "Kṛṣṇa’s reply",
      "Kṛṣṇa tells Karṇa that the Pāṇḍavas’ victory is certain, and that when Arjuna, Yudhiṣṭhira and Bhīma are seen " +
      "in battle no age of the world will be left. He sends word to the Kurus to begin the war at the new moon."),
    mahabharata(5, 141, "Kṛṣṇa and Karṇa", "The omens and the dream",
      "Karṇa answers that he too sees what is coming: the omens, and dreams in which Yudhiṣṭhira and his brothers are " +
      "in white and triumph, and the Kuru side goes south to death. He embraces Kṛṣṇa and takes his leave."),
  ],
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
