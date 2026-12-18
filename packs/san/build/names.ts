// Concise reference entries for major Vedic deities, seers, rivers, cosmic principles, and Mahābhārata/Bhagavadgītā
// figures. Shown in the illuminated .name-entry callout (modeled on Dante's Toynbee), with clickable RV citations.
import type { Article } from "../../../src/lib/dict";
import { fold } from "../spelling";

interface NameSpec {
  head: string;
  body: string;
}

const ENTRIES: Readonly<Record<string, NameSpec>> = {
  // ---- Vedic Deities & Cosmic Powers ----
  agni: {
    head: "Agni",
    body: "God of fire and the sacrificial hearth, priest (<i>hotṛ</i>) and messenger bearing oblations between mortals and the gods; addressee of the Rigveda’s opening hymn (RV 1.1) and roughly two hundred hymns across all ten Maṇḍalas.",
  },
  indra: {
    head: "Indra",
    body: "Warrior king of the Vedic gods, wielder of the thunderbolt (<i>vajra</i>) and drinker of Soma, celebrated in over a quarter of the Rigveda for slaying the drought-dragon Vṛtra and releasing the penned-up waters (RV 1.32, RV 2.12).",
  },
  soma: {
    head: "Soma",
    body: "Sacred plant pressed on stones, filtered through sheep’s wool, and offered to the gods; deified as the lord of plants, inspiration, and immortality, to whom the entire ninth Maṇḍala (Soma Pavamāna) is consecrated (RV 9.1).",
  },
  varuṇa: {
    head: "Varuṇa",
    body: "Sovereign Āditya and guardian of cosmic order (<i>ṛta</i>), who surveys all deeds with sleepless spies and binds or releases sinners from his fetters; paired frequently with Mitra and invoked in Vasiṣṭha’s penitential hymns (RV 7.86, RV 7.89).",
  },
  mitra: {
    head: "Mitra",
    body: "Āditya of compact, friendship, and fidelity, guardian of agreements among mortals; invoked alone in RV 3.59 and most often coupled with Varuṇa as dual sovereigns (<i>Mitrāvaruṇā</i>).",
  },
  uṣas: {
    head: "Uṣas",
    body: "Goddess of Dawn, daughter of Heaven (<i>Dyaus</i>) and sister of Night, celebrated in some of the Rigveda’s finest lyric poetry as she drives her bright chariot each morning, waking the living and measuring out mortal generations (RV 1.113).",
  },
  aśvin: {
    head: "Aśvins",
    body: "Twin horsemen (<i>Nāsatyas</i>), swift dawn-heralding physicians and rescuers of the distressed—famed for saving Bhujyu at sea, restoring youth to Cyavāna, and granting honeyed aid in over fifty Rigvedic hymns.",
  },
  marut: {
    head: "Maruts",
    body: "Gleaming troop of storm-gods, sons of Rudra and the dappled cow Pṛśni, armed with golden spears and lightning-axes who accompany Indra in battle and pour down rain (RV 5.52, RV 5.54).",
  },
  rudra: {
    head: "Rudra",
    body: "Fierce yet healing storm-and-mountain deity, father of the Maruts, whose swift arrows are averted by praise and whose thousand remedies are begged for cattle and kin (RV 1.114, RV 2.33); precursor of classical Śiva.",
  },
  savitṛ: {
    head: "Savitṛ",
    body: "Solar ‘Impeller’ or ‘Vivifier’, golden-handed and golden-tongued deity who sets sun, mortals, and ritual in motion each morning and evening; addressee of the celebrated Gāyatrī stanza (RV 3.62.10).",
  },
  sūrya: {
    head: "Sūrya",
    body: "The visible Sun, eye of Mitra and Varuṇa, drawn across heaven in a seven-horsed chariot; dispenser of light, warmth, and sight (RV 1.50, RV 1.115).",
  },
  pūṣan: {
    head: "Pūṣan",
    body: "Solar pastoral deity, goat-drawn guardian of roads, herds, and lost things, who guides brides and escorts the dead along the paths to the fathers (RV 1.42, RV 6.53–58).",
  },
  viṣṇu: {
    head: "Viṣṇu",
    body: "Ally of Indra in the Rigveda, famed for measuring out earth, air, and the highest heaven in three wide strides (RV 1.154); in the Bhagavadgītā, the supreme deity incarnate as Kṛṣṇa.",
  },
  vāyu: {
    head: "Vāyu",
    body: "God of Wind, swift first drinker of the morning Soma draught and frequent partner of Indra (RV 1.2, RV 10.168).",
  },
  bṛhaspati: {
    head: "Bṛhaspati",
    body: "Lord of sacred speech and priest of the gods (also <i>Brahmaṇaspati</i>), who shatters the rock cave Vala with mantra-song to free the cows of dawn (RV 2.23, RV 4.50).",
  },
  brahmaṇaspati: {
    head: "Brahmaṇaspati",
    body: "‘Lord of the sacred formulation (<i>brahman</i>)’, interchangeable with Bṛhaspati as divine priest and breaker of the Vala cave (RV 1.40, RV 2.23).",
  },
  yama: {
    head: "Yama",
    body: "Son of Vivasvat, first mortal to find the path to the realm of the ancestors and sovereign of the blessed dead (RV 10.14); interlocutor of his twin sister Yamī in the dialogue hymn RV 10.10.",
  },
  aditi: {
    head: "Aditi",
    body: "‘Boundlessness’, mother of the Ādityas (Varuṇa, Mitra, Aryaman, and their brothers), invoked for release from guilt, constriction, and distress.",
  },
  āditya: {
    head: "Ādityas",
    body: "Sons of Aditi—foremost Varuṇa, Mitra, and Aryaman—guardians of moral law, truth, and cosmic order (RV 2.27).",
  },
  dyaus: {
    head: "Dyaus",
    body: "Heaven (<i>Dyauṣ Pitṛ</i>, ‘Sky Father’), paired continually with Earth (<i>Pṛthivī Mātṛ</i>) as the primordial cosmic parents (<i>Dyāvāpṛthivī</i>, RV 1.185).",
  },
  pṛthivī: {
    head: "Pṛthivī",
    body: "‘The Broad One’, Mother Earth, praised together with Sky (<i>Dyāvāpṛthivī</i>) and in her own hymn RV 5.84.",
  },
  parjanya: {
    head: "Parjanya",
    body: "Deity of the rain-cloud and fertilizing monsoon thunderstorm who impregnates the earth and quickens plants and creatures (RV 5.83).",
  },
  tvaṣṭṛ: {
    head: "Tvaṣṭṛ",
    body: "Divine artificer and fashioner of living forms who forged Indra’s thunderbolt (<i>vajra</i>) and the Soma cup.",
  },
  ṛbhu: {
    head: "Ṛbhus",
    body: "Three mortal craftsman brothers (Ṛbhukṣan, Vibhvan, and Vāja) who achieved immortality and a share in the Soma offering through wondrous feats of skill, such as dividing Tvaṣṭṛ’s one cup into four (RV 4.33).",
  },
  aryaman: {
    head: "Aryaman",
    body: "Āditya governing hospitality, kinship, and marriage alliances, invoked closely alongside Mitra and Varuṇa.",
  },
  bhaga: {
    head: "Bhaga",
    body: "Āditya of fortune and fair apportionment, invoked at dawn to distribute wealth and blessing (RV 7.41).",
  },
  vṛtra: {
    head: "Vṛtra",
    body: "‘Obstruction’, the primordial serpent-dragon who lay coiled on the mountains withholding the cosmic waters until Indra shattered him with the <i>vajra</i> (RV 1.32).",
  },
  puruṣa: {
    head: "Puruṣa",
    body: "The Cosmic Person whose primal sacrifice generates the universe, the Vedas, and society in the Puruṣasūkta (RV 10.90); in Sāṃkhya and the Bhagavadgītā, pure witnessing consciousness as distinct from <i>prakṛti</i>.",
  },
  vāc: {
    head: "Vāc",
    body: "Sacred Speech, personified as the self-proclaiming cosmic power who sustains gods, seers, and sacrifice (RV 10.71, RV 10.125).",
  },
  ṛta: {
    head: "Ṛta",
    body: "Active cosmic truth and order—governing the rhythm of dawn, seasons, rivers, and sacrifice, watched over by Varuṇa, Mitra, and Agni.",
  },

  // ---- Vedic Rivers, Seers & Peoples ----
  sarasvatī: {
    head: "Sarasvatī",
    body: "Mighty sacred river of the Vedic heartland—‘best of mothers, best of rivers, best of goddesses’ (RV 2.41.16, RV 6.61)—later revered as goddess of learning and inspired speech.",
  },
  sindhu: {
    head: "Sindhu",
    body: "The Indus River (and more broadly a great river or ocean), celebrated in the River Hymn (RV 10.75) alongside its Punjab tributaries.",
  },
  manu: {
    head: "Manu",
    body: "Primordial ancestor of humankind and first institutor of the Vedic fire sacrifice (<i>Manu Vaivasvata</i>).",
  },
  aṅgiras: {
    head: "Aṅgirases",
    body: "Ancient lineage of fire-priests and mythic seers who aided Indra with sacred song in breaking open the Vala cave to free the cattle of dawn.",
  },
  vasiṣṭha: {
    head: "Vasiṣṭha",
    body: "Great Vedic ṛṣi to whom Maṇḍala VII is attributed; priest of King Sudās in the Battle of the Ten Kings (RV 7.18) and composer of the famed prayers to Varuṇa (RV 7.86–89).",
  },
  viśvāmitra: {
    head: "Viśvāmitra",
    body: "Vedic ṛṣi of the Kuśika lineage to whom Maṇḍala III is attributed; sings the dialogue with the swollen rivers Vipāś and Śutudrī (RV 3.33) and the Gāyatrī stanza (RV 3.62.10).",
  },
  bharadvāja: {
    head: "Bharadvāja",
    body: "Patriarchal seer of the Āṅgirasa lineage to whom Maṇḍala VI is attributed.",
  },
  atri: {
    head: "Atri",
    body: "Ancient seer rescued from a fiery pit by the Aśvins and patriarchal poet of Maṇḍala V.",
  },
  kaṇva: {
    head: "Kaṇva",
    body: "Seer family prominent in Maṇḍala VIII and parts of Maṇḍala I, noted for strophic <i>pragātha</i> hymns.",
  },
  gotama: {
    head: "Gotama",
    body: "Early seer lineage represented in Maṇḍala I (hymns 1.74–93), including Vāmadeva Gautama of Maṇḍala IV.",
  },
  bharata: {
    head: "Bharatas",
    body: "Leading Rigvedic tribe victorious under King Sudās in the Battle of the Ten Kings (RV 7.18); later the ancestral lineage of the Mahābhārata.",
  },
  sudās: {
    head: "Sudās",
    body: "Tṛtsu-Bharata king celebrated by Vasiṣṭha for defeating a confederacy of ten kings on the Paruṣṇī river (RV 7.18).",
  },
  divodāsa: {
    head: "Divodāsa",
    body: "Generous Bharata chieftain (also called Atithigva) aided by Indra in toppling the mountain fortresses of Śambara.",
  },
  dasyu: {
    head: "Dasyus",
    body: "Adversaries of the Āryas and Indra in the Rigveda—both hostile tribes and mythic demons of darkness who withhold cattle, water, or sacrifice.",
  },
  paṇi: {
    head: "Paṇis",
    body: "Miserly hoarders who hide the stolen cows in a mountain cavern until Saramā tracks them down and Indra and the Aṅgirases release them (RV 10.108).",
  },

  // ---- Bhagavadgītā & Mahābhārata Figures ----
  kṛṣṇa: {
    head: "Kṛṣṇa",
    body: "Yādava prince, charioteer and friend of Arjuna, and divine teacher of the Bhagavadgītā who reveals himself as the supreme Lord (<i>Puruṣottama</i>); also addressed as Vāsudeva, Govinda, Mādhava, Keśava, Janārdana, and Hṛṣīkeśa.",
  },
  arjuna: {
    head: "Arjuna",
    body: "Third Pāṇḍava prince, unrivalled archer bearing the bow Gāṇḍīva, whose crisis of conscience at Kurukṣetra opens the Bhagavadgītā; also addressed as Pārtha, Kaunteya, Guḍākeśa, Dhanañjaya, and Bhārata.",
  },
  vāsudeva: {
    head: "Vāsudeva",
    body: "Patronymic of Kṛṣṇa (‘son of Vasudeva’).",
  },
  govinda: {
    head: "Govinda",
    body: "Epithet of Kṛṣṇa (‘finder/protector of cattle, earth, or the senses’).",
  },
  mādhava: {
    head: "Mādhava",
    body: "Epithet of Kṛṣṇa as descendant of Madhu of the Yādava clan.",
  },
  keśava: {
    head: "Keśava",
    body: "Epithet of Kṛṣṇa (‘long-haired’ or ‘slayer of the demon Keśin’).",
  },
  janārdana: {
    head: "Janārdana",
    body: "Epithet of Kṛṣṇa (‘stirrer of people’ or ‘refuge to whom mortals pray’).",
  },
  hṛṣīkeśa: {
    head: "Hṛṣīkeśa",
    body: "Epithet of Kṛṣṇa (‘lord of the senses’ or ‘bristling-haired’).",
  },
  madhusūdana: {
    head: "Madhusūdana",
    body: "Epithet of Kṛṣṇa (‘slayer of the demon Madhu’).",
  },
  acyuta: {
    head: "Acyuta",
    body: "Epithet of Kṛṣṇa/Viṣṇu (‘the unshaken, imperishable one’).",
  },
  pārtha: {
    head: "Pārtha",
    body: "Metronymic of Arjuna (‘son of Pṛthā’, i.e. Kuntī).",
  },
  kaunteya: {
    head: "Kaunteya",
    body: "Metronymic of Arjuna (‘son of Kuntī’).",
  },
  guḍākeśa: {
    head: "Guḍākeśa",
    body: "Epithet of Arjuna (‘thick-haired’ or ‘conqueror of sleep’).",
  },
  dhanañjaya: {
    head: "Dhanañjaya",
    body: "Epithet of Arjuna (‘winner of wealth/booty’).",
  },
  bhārata: {
    head: "Bhārata",
    body: "‘Descendant of Bharata’, a lineage title used by Kṛṣṇa for Arjuna and by Sañjaya for Dhṛtarāṣṭra.",
  },
  dhṛtarāṣṭra: {
    head: "Dhṛtarāṣṭra",
    body: "Blind king of the Kurus at Hastināpura and father of Duryodhana; his opening question about the armies at Kurukṣetra begins the Bhagavadgītā.",
  },
  saṃjaya: {
    head: "Sañjaya",
    body: "Minister and charioteer of King Dhṛtarāṣṭra, granted divine sight by Vyāsa to narrate the battle and Kṛṣṇa’s discourse to the blind king.",
  },
  bhīṣma: {
    head: "Bhīṣma",
    body: "Revered grandsire of both Pāṇḍavas and Kauravas, commander-in-chief of the Kuru host at the opening of the Kurukṣetra war.",
  },
  droṇa: {
    head: "Droṇa",
    body: "Brāhmaṇa master of martial arts who trained both the Pāṇḍavas and Kauravas and fought on the Kuru side.",
  },
  duryodhana: {
    head: "Duryodhana",
    body: "Eldest son of Dhṛtarāṣṭra and leader of the Kaurava faction whose refusal to share the kingdom precipitated the war.",
  },
  yudhiṣṭhira: {
    head: "Yudhiṣṭhira",
    body: "Eldest of the five Pāṇḍava brothers, son of Dharma, renowned for steadfastness in truth and rightful rule.",
  },
  bhīma: {
    head: "Bhīma",
    body: "Second Pāṇḍava brother, son of Vāyu, famed for immense strength and fierce devotion to his brothers.",
  },
  karṇa: {
    head: "Karṇa",
    body: "Son of Sūrya and Kuntī raised by a charioteer; loyal ally of Duryodhana and Arjuna’s foremost rival.",
  },
  pāṇḍava: {
    head: "Pāṇḍavas",
    body: "The five sons of King Pāṇḍu—Yudhiṣṭhira, Bhīma, Arjuna, Nakula, and Sahadeva.",
  },
  kurukṣetra: {
    head: "Kurukṣetra",
    body: "Sacred plain north of Delhi (‘field of the Kurus’, called <i>dharmakṣetra</i> in BhG 1.1) where the Pāṇḍavas and Kauravas arrayed for battle.",
  },
  vyāsa: {
    head: "Vyāsa",
    body: "Legendary sage (Kṛṣṇa Dvaipāyana), traditional compiler of the Vedas and author of the Mahābhārata.",
  },
  brahman: {
    head: "Brahman",
    body: "In the Rigveda, sacred poetic formulation and its spiritual power; in the Upaniṣads (Kena 1.4, Kaṭha 1.2.16, ChU 3.14) and Bhagavadgītā, the supreme unchanging absolute reality.",
  },
  brahmā: {
    head: "Brahmā",
    body: "Creator deity (<i>Pitāmaha</i>, ‘Grandsire’) seated on the cosmic lotus, presiding over cosmic manifestation and first teacher of the <i>brahmavidyā</i> in Muṇḍ 1.1.1.",
  },
  // Upaniṣadic teachers, seekers, and figures
  naciketas: {
    head: "Naciketas",
    body: "Young son of Vājaśravasa whose faith led him to the house of Death (Yama); waiting three nights unserved, he won three boons and asked for the mystery of what abides beyond death (Kaṭha 1.1.1–29).",
  },
  vājaśravasa: {
    head: "Vājaśravasa",
    body: "Father of Naciketas (also called Āruṇi Auddālaki Gautama) whose vow to give away all his possessions at the Viśvajit sacrifice set the Kaṭha Upaniṣad in motion (Kaṭha 1.1.1).",
  },
  śaunaka: {
    head: "Śaunaka",
    body: "Great householder (<i>mahāśāla</i>) who approaches the sage Aṅgiras in the Muṇḍaka Upaniṣad asking what, once known, makes all else known (Muṇḍ 1.1.3).",
  },
  uddālaka: {
    head: "Uddālaka Āruṇi",
    body: "Foremost philosopher-sage of the early Upaniṣads; instructs his proud son Śvetaketu through nine parables culminating in <i>tat tvam asi</i>, ‘That art thou’ (ChU 6.1–16).",
  },
  āruṇi: {
    head: "Āruṇi",
    body: "Patronymic of the Upaniṣadic sage Uddālaka, son of Aruṇa and father of Śvetaketu (ChU 6.1.1).",
  },
  śvetaketu: {
    head: "Śvetaketu",
    body: "Son of Uddālaka Āruṇi who returned proud after twelve years of Vedic study yet unable to answer how knowing one lump of clay makes all clay known (ChU 6.1.1, ChU 6.8.7).",
  },
  satyakāma: {
    head: "Satyakāma Jābāla",
    body: "Son of Jabālā whose blunt candor about his unknown lineage convinced the teacher Hāridrumata Gautama of his true brahminhood; later instructed by bull, fire, swan, and diver-bird (ChU 4.4–9).",
  },
  jābāla: {
    head: "Jābāla",
    body: "Matronymic of Satyakāma, son of Jabālā, celebrated in ChU 4.4 for speaking the unvarnished truth.",
  },
  śāṇḍilya: {
    head: "Śāṇḍilya",
    body: "Vedic sage famed for the <i>Śāṇḍilyavidyā</i>—the concise meditation identifying the Self smaller than a mustard seed within the heart with the cosmos greater than earth and heaven (ChU 3.14).",
  },
  sanatkumāra: {
    head: "Sanatkumāra",
    body: "Perpetually youthful sage (identified with Skanda at the close of ChU 7.26) who guides Nārada beyond textual learning to <i>Bhūman</i>, the Infinite (ChU 7.1–26).",
  },
  nārada: {
    head: "Nārada",
    body: "Celestial sage and master of all Vedas and arts who confesses to Sanatkumāra that he is merely a knower of texts (<i>mantravid</i>), not yet a knower of the Self (ChU 7.1.1–3).",
  },
  virocana: {
    head: "Virocana",
    body: "King of the Asuras who studies alongside Indra under Prajāpati for thirty-two years, mistakes the bodily reflection for the Self, and departs satisfied (ChU 8.7–8).",
  },
  umā: {
    head: "Umā Haimavatī",
    body: "Resplendent daughter of Himavat who appears in the sky to Indra and reveals that the mysterious Yakṣa neither Agni could burn nor Vāyu could blow was Brahman itself (Kena 3.12–4.1).",
  },
};

const BY_FOLD = new Map<string, NameSpec>();
for (const [k, v] of Object.entries(ENTRIES)) {
  BY_FOLD.set(fold(k), v);
}
// Common alternate spellings in DCS lemmas (e.g. sañjaya / saṃjaya, dyau / div, naciketa / naciketas).
BY_FOLD.set(fold("sañjaya"), ENTRIES.saṃjaya!);
BY_FOLD.set(fold("div"), ENTRIES.dyaus!);
BY_FOLD.set(fold("naciketa"), ENTRIES.naciketas!);

/** Returns the curated Vedic/Epic name callout article for a folded lemma key, if any. */
export function sanskritNameArticles(foldedLemma: string): Article[] | undefined {
  const spec = BY_FOLD.get(foldedLemma);
  if (!spec) return undefined;
  return [{
    head: spec.head,
    sections: [{ senses: [{ gloss: `<p>${spec.body}</p>` }] }],
  }];
}
