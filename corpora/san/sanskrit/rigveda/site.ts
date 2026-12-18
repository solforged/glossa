// Rigveda (Ṛgvedasaṃhitā): all ten Maṇḍalas (1,028 hymns, 10,552 stanzas) in Sanskrit
// (Aufrecht's Śākala Saṃhitā via VedaWeb, annotated with Oliver Hellwig's DCS) beside
// Ralph T. H. Griffith's English translation (2nd ed., 1896). A collection of the Sanskrit reader
// (corpora/san/sanskrit/site.ts); each Maṇḍala is a work and a home-page group.
import type { Collection } from "../../../../src/sites/types";

interface MandalaSpec {
  number: number;
  roman: string;
  english: string;
  hymns: number;
  summary: string;
}

export const MANDALAS: readonly MandalaSpec[] = [
  {
    number: 1,
    roman: "I",
    english: "The Opening Collection (191 hymns)",
    hymns: 191,
    summary: "191 hymns by Madhucchandas, Gotama, Kutsa, Agastya, and Dīrghatamas: Agni (1.1), Indra and Vṛtra (1.32), Uṣas (1.113), Viṣṇu’s three strides (1.154), and Dīrghatamas’s riddle hymn (1.164).",
  },
  {
    number: 2,
    roman: "II",
    english: "Hymns of the Gṛtsamadas (43 hymns)",
    hymns: 43,
    summary: "43 hymns of the Gṛtsamada family: Agni (2.1), ‘Who is Indra?’ (2.12), Bṛhaspati (2.23), Rudra (2.33), and Apāṃ Napāt (2.35).",
  },
  {
    number: 3,
    roman: "III",
    english: "Hymns of the Viśvāmitras (62 hymns)",
    hymns: 62,
    summary: "62 hymns of the Viśvāmitra family: Agni, Indra, Viśvāmitra’s dialogue with the Rivers (3.33), Mitra (3.59), and the Gāyatrī stanza to Savitṛ (3.62.10).",
  },
  {
    number: 4,
    roman: "IV",
    english: "Hymns of the Vāmadevas (58 hymns)",
    hymns: 58,
    summary: "58 hymns of the Vāmadeva family: Agni, Indra’s birth (4.18), the Falcon and Soma (4.26–27), the Ṛbhus (4.33–37), and Heaven and Earth.",
  },
  {
    number: 5,
    roman: "V",
    english: "Hymns of the Atris (87 hymns)",
    hymns: 87,
    summary: "87 hymns of the Atri family: Agni, Indra, the Maruts (5.52–61), Savitṛ, Parjanya the storm-god (5.83), and Pṛthivī (5.84).",
  },
  {
    number: 6,
    roman: "VI",
    english: "Hymns of the Bharadvājas (75 hymns)",
    hymns: 75,
    summary: "75 hymns of the Bharadvāja family: Agni Vaiśvānara (6.9), Indra, Pūṣan (6.53–58), Sarasvatī (6.61), and the Armor Hymn (6.75).",
  },
  {
    number: 7,
    roman: "VII",
    english: "Hymns of the Vasiṣṭhas (104 hymns)",
    hymns: 104,
    summary: "104 hymns of the Vasiṣṭha family: the Battle of the Ten Kings (7.18), Varuṇa (7.86–89), Uṣas, and the Frog Hymn (7.103).",
  },
  {
    number: 8,
    roman: "VIII",
    english: "Hymns of the Kaṇvas & Āṅgirasas (103 hymns)",
    hymns: 103,
    summary: "103 hymns mainly by Kaṇva and Āṅgirasa poets in strophic meters, celebrating Indra, the Aśvins, Agni, and the Vālakhilya group (8.49–59).",
  },
  {
    number: 9,
    roman: "IX",
    english: "Soma Pavamāna (114 hymns)",
    hymns: 114,
    summary: "114 hymns consecrated exclusively to Soma Pavamāna, the self-purifying draught of inspiration, light, and immortality.",
  },
  {
    number: 10,
    roman: "X",
    english: "The Later Hymns & Cosmogony (191 hymns)",
    hymns: 191,
    summary: "191 hymns spanning dialogue, lyric, ritual, and cosmogony: Yama and Yamī (10.10), Gambler’s Lament (10.34), Puruṣasūkta (10.90), Hiraṇyagarbha (10.121), Vāc (10.125), and Nāsadīya (10.129).",
  },
];

const CC_BY = '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>';
const CC_BY_NC_SA = '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>';

export const rigveda: Collection = {
  info: {
    id: "rigveda",
    title: "Ṛgveda",
    subtitle: "Ṛgvedasaṃhitā · Ten Maṇḍalas · 1,028 hymns",
    group: "Veda & Upaniṣad",
    intro: "The complete Ṛgvedasaṃhitā across all ten Maṇḍalas (1,028 hymns, 10,552 stanzas) in Sanskrit alongside Ralph T. H. Griffith’s English translation. " +
      "Click any Sanskrit word for its sandhi breakdown, lemma, Vedic grammar, and dictionary entry, or jump directly by citation (e.g. RV 1.1.1, RV 10.129.1).",
    sourceNotes: {
      a: `<span class="badge" title="Not annotated here; DCS annotates this written form this way elsewhere in the Rigveda">candidate</span>`,
    },
  },
  groups: MANDALAS.map((m) => `Maṇḍala ${m.roman}`),
  credits: `Canonical Śākala Saṃhitā stanza layout (Theodor Aufrecht, 1877), hymn addressees (${CC_BY}), and English translation ` +
    `(Ralph T. H. Griffith, <i>The Hymns of the Rigveda</i>, 2nd ed., 1896, public domain): VedaWeb (Cologne Center for eHumanities), ` +
    `text and translation encodings ${CC_BY_NC_SA}.`,
  works: MANDALAS.map((m) => ({
    slug: `mandala-${m.number}`,
    abbr: `RV ${m.number}`,
    title: `Maṇḍala ${m.roman}`,
    english: m.english,
    summary: m.summary,
    collection: "rigveda",
    group: `Maṇḍala ${m.roman}`,
    levels: [{ name: "Hymn", list: true, opening: true }, { name: "Stanza" }],
    sources: {
      sa: "Śākala Saṃhitā (Aufrecht 1877 via VedaWeb, CC BY-NC-SA 4.0); annotation DCS (Hellwig, CC BY 4.0)",
      en: "Ralph T. H. Griffith (2nd ed., 1896, via VedaWeb, CC BY-NC-SA 4.0)",
    },
  })),
};
