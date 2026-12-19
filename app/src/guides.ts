export const guides: readonly {
  id: string;
  title: string;
  intro: string;
  passages: readonly { reader: string; slug: string; cite: string; label: string }[];
}[] = [
  {
    id: "house-of-wisdom",
    title: "House of Wisdom",
    intro: "Arabic and Persian prose on translation, philosophy, mathematics and history.",
    passages: [
      { reader: "arabic", slug: "hunayn", cite: "3.5", label: "Ḥunayn ibn Isḥāq on translating Galen" },
      { reader: "arabic", slug: "kindi", cite: "102.1", label: "Al-Kindī on the debt to earlier thinkers" },
      { reader: "persian", slug: "daneshnama", cite: "5.1", label: "Ibn Sīnā on conception and assent" },
      { reader: "arabic", slug: "tafhim", cite: "6", label: "Al-Bīrūnī’s definition of a line" },
      { reader: "persian", slug: "tafhim", cite: "6", label: "Al-Bīrūnī’s definition of a line" },
      { reader: "arabic", slug: "medina", cite: "2.1", label: "The Medina pact" },
      { reader: "arabic", slug: "tabari", cite: "352.2", label: "Al-Ṭabarī: the Kūfans’ letters to al-Ḥusayn" },
      { reader: "persian", slug: "hasanak", cite: "28.2", label: "Bayhaqī: the hanging of Ḥasanak" },
    ],
  },
  {
    id: "alchemists-bookshelf",
    title: "The Alchemist’s Bookshelf",
    intro: "Latin texts on alchemy, religion and philosophy, with commentary and parallel passages.",
    passages: [
      { reader: "latin", slug: "emerald-tablet", cite: "2", label: "The Emerald Tablet: above and below" },
      { reader: "latin", slug: "hortulanus-ii", cite: "2.1", label: "Hortulanus on the Emerald Tablet" },
      { reader: "latin", slug: "pseudo-geber-de-fusione", cite: "93.5", label: "Pseudo-Geber on the glow of metals before melting" },
      { reader: "latin", slug: "asclepius-23-24", cite: "24.3", label: "Asclepius: the lament for Egypt" },
      { reader: "latin", slug: "augustine-civ-8-23", cite: "8.23.3", label: "Augustine’s reply to Hermes" },
      { reader: "latin", slug: "speculum-alchemiae", cite: "6.1", label: "The Mirror of Alchemy: the colors of the stone" },
      { reader: "latin", slug: "liber-de-causis", cite: "1.1", label: "The Book of Causes: primary and secondary causes" },
      { reader: "latin", slug: "consolation-3", cite: "3.m9.1", label: "Boethius: hymn to the creator" },
      { reader: "latin", slug: "rupescissa-quinta-essentia", cite: "1.2.27", label: "John of Rupescissa on the quintessence of wine" },
    ],
  },
  {
    id: "egypt",
    title: "Egypt in Greek, Arabic and German",
    intro: "Accounts of the Nile flood, the pyramids at Giza and the districts of Alexandria. Meyer compares Manetho’s account of the Hyksos with Egyptian records.",
    passages: [
      { reader: "greek", slug: "herodotus-2", cite: "2.19.1", label: "Herodotus on the annual flooding of the Nile" },
      { reader: "arabic", slug: "futuh-35", cite: "6", label: "Ibn ʿAbd al-Ḥakam: ʿUmar’s letter to the Nile" },
      { reader: "greek", slug: "library-1", cite: "1.63.2", label: "Diodorus on the Great Pyramid" },
      { reader: "arabic", slug: "ifada-1-4", cite: "5", label: "ʿAbd al-Laṭīf on the three pyramids at Giza" },
      { reader: "greek", slug: "geography-17-1", cite: "17.1.8", label: "Strabo on the layout of Alexandria" },
      { reader: "greek", slug: "against-flaccus", cite: "55", label: "Philo on the displacement of Alexandria’s Jews" },
      { reader: "greek", slug: "against-apion-1", cite: "1.75", label: "Josephus quoting Manetho on the Hyksos" },
      { reader: "altertum", slug: "meyer-2-6", cite: "m206.3", label: "Eduard Meyer: did the Hyksos rule all of Egypt?" },
      { reader: "greek", slug: "plutarch-isis-and-osiris", cite: "14", label: "Plutarch: Isis searches for Osiris" },
    ],
  },
  {
    id: "gospel-of-mark",
    title: "Gospel of Mark",
    intro: "In Mark 1:16–20, Jesus calls two pairs of brothers to follow him by the Sea of Galilee.",
    passages: [
      { reader: "greek-bible", slug: "mark", cite: "1.16", label: "Tischendorf’s New Testament" },
      { reader: "vulgate", slug: "mark", cite: "1.16", label: "Vulgate" },
      { reader: "gothic", slug: "mark", cite: "1.16", label: "Codex Argenteus" },
      { reader: "oldenglish", slug: "mark", cite: "1.16", label: "West Saxon Gospels" },
      { reader: "slavonic", slug: "mark", cite: "1.16", label: "Codex Marianus" },
    ],
  },
];
