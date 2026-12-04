// Cantar de mio Cid: the Cantar de mio Cid in Ramón Menéndez Pidal's critical text (1913), tagged by a language model,
// beside R. Selden Rose and Leonard Bacon's verse translation (1919), a laisse to a row and a work to each of the three
// cantares.
import type { ReaderSite, WorkInfo } from "../../../src/sites/types";

const GROUPS = ["Cantar de mio Cid"] as const;
const LEVELS = [{ name: "Cantar" }, { name: "Verse" }] as const;
const SOURCES = {
  osp: "Ramón Menéndez Pidal (1913); grammar machine-tagged",
  en: "R. Selden Rose and Leonard Bacon (1919)",
};

/** Each cantar: Menéndez Pidal's title, Rose and Bacon's, and what happens in it. */
const CANTARES: readonly (readonly [string, string, string])[] = [
  ["Destierro del Cid", "The Banishment of the Cid", "Exiled by King Alfonso, Rodrigo Díaz leaves Bivar and Burgos, " +
    "raises money from the moneylenders Raquel and Vidas with chests of sand, takes leave of his wife Ximena and their " +
    "daughters at San Pedro de Cardeña, and wins his bread by war against the Moors: Castejón, Alcocer, the defeat of " +
    "the Moorish kings Fáriz and Galve, and the capture of the Count of Barcelona, from whom he takes the sword Colada."],
  ["Bodas de las hijas del Cid", "The Marriage of the Cid’s Daughters", "The Cid conquers Valencia and sends Minaya " +
    "Álvar Fáñez with gifts to the king, who lets Ximena and the daughters join him. He beats King Yúcef of Morocco " +
    "before their eyes, is reconciled with Alfonso on the Tagus, and at the king’s wish marries his daughters to the " +
    "Infantes of Carrión, Diego and Fernando González."],
  ["La afrenta de Corpes", "The Affront of Corpes", "The Infantes shame themselves before an escaped lion and in the " +
    "battle with King Búcar, whom the Cid kills, taking the sword Tizón. Mocked at Valencia, they leave with their " +
    "wives, beat them and abandon them in the oakwood of Corpes. The Cid asks the king for justice: at the Cortes of " +
    "Toledo he recovers his swords and his money, his champions defeat the Infantes in combat at Carrión, and his " +
    "daughters marry the princes of Navarre and Aragon."],
];

const ORDINALS = ["primero", "segundo", "tercero"] as const;

const works: WorkInfo[] = CANTARES.map(([title, english, summary], i) => ({
  slug: `cantar-${i + 1}`, abbr: `Cid ${i + 1}`, title: `Cantar ${ORDINALS[i]}: ${title}`, english, summary,
  collection: "cid", group: GROUPS[0], levels: LEVELS, sources: SOURCES,
}));

export const site: ReaderSite = {
  id: "spanish",
  name: "Cantar de mio Cid",
  shortName: "Cid",
  eyebrow: "Cantar de mio Cid · Old Spanish",
  lede: "The epic of Castile, written down about 1200 and copied by Per Abbat in 1207: Rodrigo Díaz of Bivar, the " +
    "Cid, banished by his king, wins Valencia from the Moors, regains the king’s favour, and avenges the dishonour " +
    "of his daughters on the Infantes of Carrión. The text is Ramón Menéndez Pidal’s, laisse by laisse, beside " +
    "R. Selden Rose and Leonard Bacon’s rhymed English. Click any word for its lemma, its grammar and its " +
    "Wiktionary entries, Old Spanish and modern.",
  credits: "Old Spanish text: Ramón Menéndez Pidal, <i>Poema de mio Cid</i> (Madrid, La Lectura, 1913), public " +
    "domain, transcribed for this reader from the Internet Archive’s scan. Lemmas and grammar: tagged by a language " +
    "model, unchecked by hand. English: R. Selden Rose and Leonard Bacon, <i>The Lay of the Cid</i> (1919), public " +
    "domain, via Project Gutenberg. Dictionary: Wiktionary’s Old Spanish and Spanish entries, " +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  corpus: "the Cantar de mio Cid",
  searchHint: "Case and accents are optional, and <i>c</i>, <i>n</i> match <i>ç</i>, <i>ñ</i>: <i>cid</i> finds " +
    "<i>Çid</i>, <i>senor</i> finds <i>señor</i>.",
  searchPlaceholder: "e.g. Minaya, “en buen ora”, sword",
  countNote: "Counts use the lemmas a language model gave each word in context, in the poem’s spelling " +
    "(<i>fablar</i>, <i>cavallo</i>); a word that joins two (<i>dél</i>, <i>nol</i>) counts under both. Glosses " +
    "come from Wiktionary’s Old Spanish entries or, for words it lacks, its modern Spanish ones (CC BY-SA 4.0).",
  sides: [{ id: "osp", role: "source", label: "Old Spanish" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: [{ id: "cid", title: "Cantar de mio Cid", subtitle: "Poema de mio Cid" }],
  groups: GROUPS,
  works,
  sourceNotes: {
    e: `<span class="badge" title="Lemma, part of speech and inflection tagged by a language model in context and not checked by hand">machine-tagged</span>`,
  },
  notes: { credit: "Rose and Bacon’s note", introLabel: "Introduction" },
};
