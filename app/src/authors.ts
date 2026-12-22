import type { CatalogReader } from "../../src/lib/pack-codec";
import { MOVED, type ReaderId } from "../../src/sites/registry";

export interface Person {
  name: string;
  native?: string;
  sort?: string;
  dates?: string;
}

interface Author extends Person {
  collection?: string;
  slug?: string;
}

interface Credits {
  author?: Person;
  // A pack built with just one collection has work abbreviations but no collection ID.
  collections?: [id: string, citation: RegExp, author: Person][];
  // A work's own byline takes precedence over the collection's.
  works?: Record<string, Person[]>;
}

const arrian = { name: "Arrian", native: "Ἀρριανός" };
const vyasa = { name: "Vyāsa (traditional)", native: "व्यास" };
const fustel = { name: "Numa Denis Fustel de Coulanges", sort: "Fustel de Coulanges" };
const jullian = { name: "Camille Jullian", sort: "Jullian" };
const marx = { name: "Karl Marx", sort: "Marx" };
const engels = { name: "Friedrich Engels", sort: "Engels" };
const dumichen = { name: "Johannes Dümichen", sort: "Dümichen" };
const paul = { name: "Paul of Tarsus", native: "Παῦλος" };
const patmos = { name: "John of Patmos", native: "Ἰωάννης" };
const biblicalWorks = {
  sirach: [{ name: "Jesus ben Sira", native: "ישוע בן סירא", sort: "Ben Sira" }],
  romans: [paul], "1-corinthians": [paul], "2-corinthians": [paul], galatians: [paul],
  philippians: [paul], "1-thessalonians": [paul], philemon: [paul],
};

const CREDITS: Partial<Record<ReaderId, Credits>> = {
  greek: {
    collections: [
      ["homer", /^(Il|Od)\./, { name: "Homer", native: "Ὅμηρος" }],
      ["hesiod", /^(Op|Theog)\./, { name: "Hesiod", native: "Ἡσίοδος" }],
      ["pindar", /^[OPNI]\. /, { name: "Pindar", native: "Πίνδαρος" }],
      ["aeschylus", /^\[?Aesch\./, { name: "Aeschylus", native: "Αἰσχύλος" }],
      ["sophocles", /^Soph\./, { name: "Sophocles", native: "Σοφοκλῆς" }],
      ["euripides", /^Eur\./, { name: "Euripides", native: "Εὐριπίδης" }],
      ["aristophanes", /^Ar\./, { name: "Aristophanes", native: "Ἀριστοφάνης" }],
      ["herodotus", /^Hdt\./, { name: "Herodotus", native: "Ἡρόδοτος" }],
      ["thucydides", /^Thuc\./, { name: "Thucydides", native: "Θουκυδίδης" }],
      ["xenophon", /^Xen\./, { name: "Xenophon", native: "Ξενοφῶν" }],
      ["lysias", /^Lys\./, { name: "Lysias", native: "Λυσίας" }],
      ["plato", /^Pl\./, { name: "Plato", native: "Πλάτων" }],
      ["aristotle", /^Arist\./, { name: "Aristotle", native: "Ἀριστοτέλης" }],
      ["theocritus", /^Theoc\./, { name: "Theocritus", native: "Θεόκριτος" }],
      ["polybius", /^Polyb\./, { name: "Polybius", native: "Πολύβιος" }],
      ["diodorus", /^Diod\./, { name: "Diodorus Siculus", native: "Διόδωρος ὁ Σικελιώτης" }],
      ["strabo", /^Strab\./, { name: "Strabo", native: "Στράβων" }],
      ["philo", /^Philo,/, { name: "Philo of Alexandria", native: "Φίλων" }],
      ["josephus", /^Joseph\./, { name: "Josephus", native: "Ἰώσηπος" }],
      ["plutarch", /^Plut\./, { name: "Plutarch", native: "Πλούταρχος" }],
      ["epictetus", /^Epict\./, { name: "Epictetus", native: "Ἐπίκτητος" }],
      ["arrian", /^Arr\./, arrian],
      ["marcus", /^M\. Ant\./, { name: "Marcus Aurelius", native: "Μάρκος Αὐρήλιος" }],
      ["longinus", /^\[Longin\.\]/, { name: "Pseudo-Longinus", native: "Λογγῖνος", sort: "Longinus" }],
      ["lucian", /^Luc\./, { name: "Lucian of Samosata", native: "Λουκιανός" }],
      ["anna", /^Alex\./, { name: "Anna Komnene", native: "Ἄννα Κομνηνή", sort: "Komnene" }],
    ],
    works: { "discourses-preface": [arrian], enchiridion: [arrian] },
  },
  latin: {
    collections: [
      ["vergil", /^(Aen|Ecl|G)\./, { name: "Vergil", native: "Publius Vergilius Maro" }],
      ["horace", /^(Carm\.|Ars P\.)/, { name: "Horace", native: "Quintus Horatius Flaccus" }],
      ["tibullus", /^Tib\./, { name: "Tibullus", native: "Albius Tibullus" }],
      ["propertius", /^Prop\./, { name: "Propertius", native: "Sextus Propertius" }],
      ["ovid", /^Ov\./, { name: "Ovid", native: "Publius Ovidius Naso" }],
      ["lucretius", /^Lucr\./, { name: "Lucretius", native: "Titus Lucretius Carus" }],
      ["catullus", /^Catull\./, { name: "Catullus", native: "Gaius Valerius Catullus" }],
      ["cicero", /^(Cat\.|Sen\.$|Amic\.|Arch\.)/, { name: "Cicero", native: "Marcus Tullius Cicero" }],
      ["caesar", /^Caes\./, { name: "Julius Caesar", native: "Gaius Iulius Caesar", sort: "Caesar" }],
      ["sallust", /^Sall\./, { name: "Sallust", native: "Gaius Sallustius Crispus" }],
      ["seneca", /^Sen\. Ep\./, { name: "Seneca", native: "Lucius Annaeus Seneca" }],
      ["tacitus", /^Tac\./, { name: "Tacitus", native: "P. Cornelius Tacitus" }],
      ["juvenal", /^Juv\./, { name: "Juvenal", native: "D. Iunius Iuvenalis" }],
      ["boethius", /^Cons\./, { name: "Boethius", native: "Anicius Manlius Severinus Boethius" }],
      ["aquinas", /^(ST |SCG |De ente|De princ\.)/, { name: "Thomas Aquinas", native: "Thomas de Aquino", sort: "Aquinas" }],
    ],
    works: {
      "tibullus-3": [{ name: "Lygdamus" }, { name: "Sulpicia" }],
      "emerald-tablet": [{ name: "Hermes Trismegistus (attributed)", native: "Ἑρμῆς Τρισμέγιστος" }],
      "hortulanus-ii": [{ name: "Hortulanus" }],
      "pseudo-geber-de-fusione": [{ name: "Pseudo-Geber" }],
      "speculum-alchemiae": [{ name: "Pseudo-Bacon" }],
      "augustine-civ-8-23": [{ name: "Augustine of Hippo", native: "Augustinus Hipponensis" }],
      "rupescissa-quinta-essentia": [{ name: "John of Rupescissa", native: "Ioannes de Rupescissa" }],
    },
  },
  "latin-prose": {
    collections: [
      ["augustine", /^August\./, { name: "Augustine of Hippo", native: "Augustinus Hipponensis", sort: "Augustine" }],
      ["livy", /^Liv\./, { name: "Livy", native: "Titus Livius" }],
      ["gregory", /^Greg\./, { name: "Gregory of Tours", native: "Gregorius Turonensis", sort: "Gregory" }],
    ],
  },
  sanskrit: {
    collections: [
      ["valmiki", /^Rām\./, { name: "Vālmīki (traditional)", native: "वाल्मीकि" }],
      ["vyasa", /^MBh\./, vyasa],
      ["gita", /^BhG /, vyasa],
      ["asvaghosa", /^(BCar|Saund)\./, { name: "Aśvaghoṣa", native: "अश्वघोष" }],
      ["nagarjuna", /^MMK /, { name: "Nāgārjuna", native: "नागार्जुन" }],
      ["kalidasa", /^(Megh\.|Kum\.|ṚtuS )/, { name: "Kālidāsa", native: "कालिदास" }],
      ["bharavi", /^Kir\./, { name: "Bhāravi", native: "भारवि" }],
      ["bhartrhari", /^Nīti\./, { name: "Bhartṛhari", native: "भर्तृहरि" }],
      ["amaru", /^Amar\./, { name: "Amaru", native: "अमरु" }],
      ["bilhana", /^CauP/, { name: "Bilhaṇa", native: "बिल्हण" }],
      ["jayadeva", /^GītGov\./, { name: "Jayadeva", native: "जयदेव" }],
      ["narayana", /^Hitop\./, { name: "Nārāyaṇa", native: "नारायण" }],
      ["somadeva", /^KSS /, { name: "Somadeva", native: "सोमदेव" }],
    ],
  },
  edda: { collections: [["prose-edda", /^(Prol|Gylf|Skáldsk|Ht)$/, { name: "Snorri Sturluson" }]] },
  german: { collections: [["goethe", /^Faust /, { name: "Johann Wolfgang von Goethe", sort: "Goethe" }]] },
  italian: {
    collections: [
      ["dante", /^(Inf|Purg|Par)\./, { name: "Dante Alighieri" }],
      ["machiavelli", /^(Prin|AdG|Disc)\./, { name: "Niccolò Machiavelli", sort: "Machiavelli" }],
    ],
  },
  chinese: {
    collections: [
      ["analects", /^An\./, { name: "Confucius", native: "孔子" }],
      ["zhongyong", /^ZY$/, { name: "Zisi (traditional)", native: "子思" }],
      ["mencius", /^Men\./, { name: "Mencius", native: "孟子" }],
      ["daodejing", /^(Dao|De)$/, { name: "Laozi (traditional)", native: "老子" }],
      ["zhuangzi", /^ZZ /, { name: "Zhuang Zhou (traditional)", native: "莊周" }],
      ["hanfeizi", /^HFZ /, { name: "Han Fei", native: "韓非" }],
      ["zhanguoce", /^ZGC /, { name: "Liu Xiang (compiler)", native: "劉向" }],
    ],
  },
  arabic: {
    collections: [
      ["muqaddimah", /^Muq\./, { name: "Ibn Khaldūn", native: "ابن خلدون" }],
      ["ifada", /^Ifāda /, { name: "ʿAbd al-Laṭīf al-Baghdādī", native: "عبد اللطيف البغدادي", sort: "Abd al-Laṭīf" }],
      ["futuh", /^Futūḥ /, { name: "Ibn ʿAbd al-Ḥakam", native: "ابن عبد الحكم" }],
    ],
    works: {
      hunayn: [{ name: "Ḥunayn ibn Isḥāq", native: "حنين بن إسحاق" }],
      medina: [{ name: "Ibn Isḥāq (introduction)", native: "ابن إسحاق" }],
      kindi: [{ name: "al-Kindī", native: "الكندي", sort: "Kindī" }],
      tabari: [{ name: "al-Ṭabarī", native: "الطبري", sort: "Ṭabarī" }],
      tafhim: [{ name: "al-Bīrūnī", native: "البيروني", sort: "Bīrūnī" }],
    },
  },
  persian: {
    collections: [["rostam-and-sohrab", /^Soh\./, { name: "Ferdowsi", native: "فردوسی" }]],
    works: {
      hasanak: [{ name: "Abū l-Faḍl Bayhaqī", native: "ابوالفضل بیهقی", sort: "Bayhaqī" }],
      daneshnama: [{ name: "Ibn Sīnā", native: "ابن سینا" }],
      tafhim: [{ name: "al-Bīrūnī", native: "بیرونی", sort: "Bīrūnī" }],
    },
  },
  "greek-bible": { works: { ...biblicalWorks, revelation: [patmos] } },
  vulgate: { works: { ...biblicalWorks, apocalypse: [patmos] } },
  gothic: { collections: [["epistles", /^(Rom|[12] Cor|Gal|Eph|Phil|Col|[12] Thess|[12] Tim|Tit|Phlm)$/, paul]] },
  "french-history": { author: { name: "Jules Michelet", sort: "Michelet" } },
  klyuchevsky: { author: { name: "Vasily Klyuchevsky", native: "Василий Ключевский", sort: "Klyuchevsky" } },
  altertum: {
    collections: [
      ["mommsen", /^StR /, { name: "Theodor Mommsen", sort: "Mommsen" }],
      ["rohde", /^Gr\. Rom\./, { name: "Erwin Rohde", sort: "Rohde" }],
      ["usener", /^Götternamen/, { name: "Hermann Usener", sort: "Usener" }],
      ["droysen", /^Hell\.²/, { name: "Johann Gustav Droysen", sort: "Droysen" }],
      ["meyer", /^Äg\. /, { name: "Eduard Meyer", sort: "Meyer", dates: "1855–1930" }],
    ],
    works: {
      "meyer-dumichen-title": [dumichen], "meyer-nile": [dumichen], "meyer-geography": [dumichen],
      "meyer-upper": [dumichen], "meyer-lower": [dumichen], "meyer-writing": [dumichen],
    },
  },
  "french-scholarship": {
    collections: [
      ["cite-antique", /^CA /, fustel], ["institutions", /^(GR|IG|MF|AD|OF|TR) /, fustel],
      ["ruine", /^RMA /, { name: "Georges Sorel", sort: "Sorel" }],
    ],
    works: {
      "gaule-romaine-preface": [jullian], "invasion-preface": [jullian],
      "feodal-preface": [jullian], "royaute-preface": [jullian],
      "ruine-avant-propos": [{ name: "Édouard Berth", sort: "Berth" }],
    },
  },
  "russian-radicals": {
    collections: [
      ["tkachev", /^Tk\./, { name: "Pyotr Tkachev", native: "Пётр Ткачёв", sort: "Tkachev" }],
      ["mikhailovsky", /^Mik\./, { name: "Nikolay Mikhailovsky", native: "Николай Михайловский", sort: "Mikhailovsky" }],
      ["bogdanov", /^(Emp\.|Tekt\.|Marx)/, { name: "Alexander Bogdanov", native: "Александр Богданов", sort: "Bogdanov" }],
    ],
  },
  nibelungen: { collections: [["parzival", /^Parz\./, { name: "Wolfram von Eschenbach" }]] },
  marx: {
    collections: [["marx-engels", /^(Manif\.|Thes\.|Cap\.)/, marx]],
    works: { manifest: [marx, engels], vorreden: [marx, engels] },
  },
  gcr: {
    collections: [
      ["moeller", /^(PrSt|DR) /, { name: "Arthur Moeller van den Bruck", sort: "Moeller van den Bruck" }],
      ["juenger", /^(SizBr|AbH)/, { name: "Ernst Jünger", sort: "Jünger" }],
      ["freyer", /^SaW /, { name: "Hans Freyer", sort: "Freyer" }],
      ["spengler", /^Urf\./, { name: "Oswald Spengler", sort: "Spengler" }],
    ],
  },
};

export function authorsFor(reader: CatalogReader): Author[] {
  const id = MOVED[reader.id]?.reader ?? reader.id;
  const credits = CREDITS[id as ReaderId];
  if (!credits) return [];
  const split = reader.collections?.length ? reader.collections : undefined;
  if (credits.author) {
    const present = split ? split.some((c) => c.works.length) : reader.works.length;
    return present ? [credits.author] : [];
  }
  const result: Author[] = [];
  const { collections, works } = credits;
  if (collections) {
    for (const [collection, citation, author] of collections) {
      if (split) {
        const group = split.find((c) => c.id === collection);
        if (group?.works.some((w) => !works?.[w.slug])) result.push({ ...author, collection });
      } else if (reader.works.some((w) => !works?.[w.slug] && citation.test(w.abbr))) {
        result.push(author);
      }
    }
  }
  if (works) {
    for (const group of split ?? [reader]) {
      for (const { slug } of group.works) {
        if (!Object.hasOwn(works, slug)) continue;
        for (const author of works[slug]!) {
          result.push(split ? { ...author, collection: group.id, slug } : { ...author, slug });
        }
      }
    }
  }
  return result;
}

interface Period {
  order: number;
  label: string;
}

// Approximate order of the texts, not birth dates. Composite works may span several centuries.
function chronology(groups: Record<string, string[]>): Map<string, Period> {
  const periods = new Map<string, Period>();
  for (const [label, ids] of Object.entries(groups)) {
    for (const id of ids) periods.set(id, { order: periods.size, label });
  }
  return periods;
}

const PERIODS: Record<string, Map<string, Period>> = {
  greek: chronology({
    Archaic: ["homer", "hesiod", "hymns"],
    Classical: ["pindar", "aeschylus", "sophocles", "herodotus", "euripides", "aristophanes", "thucydides", "lysias", "xenophon", "plato", "aristotle"],
    Hellenistic: ["theocritus", "polybius", "diodorus"],
    "Roman imperial": ["strabo", "philo", "longinus", "josephus", "plutarch", "epictetus", "arrian", "lucian", "marcus"],
    Byzantine: ["anna"],
  }),
  latin: chronology({
    "Late Republic": ["cicero", "lucretius", "catullus", "caesar", "sallust"],
    Augustan: ["vergil", "horace", "propertius", "tibullus", "ovid"],
    "Early Empire": ["seneca", "tacitus", "juvenal"],
    "Late antiquity and the Middle Ages": ["boethius", "aquinas", "alchemy"],
  }),
  "latin-prose": chronology({
    Augustan: ["livy"],
    "Late antiquity and the Middle Ages": ["augustine", "gregory"],
  }),
  sanskrit: chronology({
    Vedic: ["rigveda", "upanishads"],
    "Epic period": ["valmiki", "vyasa", "gita"],
    "Early classical": ["asvaghosa", "nagarjuna"],
    Classical: ["kalidasa", "bhartrhari", "bharavi", "amaru"],
    Medieval: ["narayana", "somadeva", "bilhana", "jayadeva"],
  }),
};

export function periodFor(readerId: string, collectionId: string): Period | undefined {
  return Object.hasOwn(PERIODS, readerId) ? PERIODS[readerId]!.get(collectionId) : undefined;
}
