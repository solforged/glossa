// Pali: the Dhammapada from the Vipassana Research Institute's Chaṭṭha Saṅgāyana text beside Max Müller's English, with
// an annotation of every word made for this reader.
import type { ReaderSite } from "../../../src/sites/types";

const VRI = "Chaṭṭha Saṅgāyana Tipiṭaka, Vipassana Research Institute";

export const site: ReaderSite = {
  id: "pali",
  name: "Pali",
  shortName: "Pali",
  eyebrow: "पालि · Pāḷi",
  lede: "The language of the oldest complete Buddhist scriptures. Read the Dhammapada and three well-known " +
    "discourses beside English and click any word for its parts, their grammar and their dictionary entries.",
  credits: "Pali text: Chaṭṭha Saṅgāyana Tipiṭaka, <a href=\"https://www.vridhamma.org/\">Vipassana Research " +
    "Institute</a>, free for non-commercial use. English: F. Max Müller, <i>The Dhammapada</i> (Sacred Books of the " +
    "East 10, 1881); the Metta Sutta, V. Fausbøll’s <i>Sutta-Nipāta</i> (the same volume); the First Sermon, T. W. " +
    "Rhys Davids, <i>Buddhist Suttas</i> (Sacred Books of the East 11, 1881); the Fire Sermon, Henry Clarke Warren, " +
    "<i>Buddhism in Translations</i> (1896): all public domain. Dictionaries: the <a href=\"https://dpdict.net/\">Digital Pāḷi Dictionary</a>, " +
    '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>; Wiktionary’s Pali entries, ' +
    "CC BY-SA 4.0.",
  corpus: "the Pali texts",
  searchHint: "Diacritics are optional: <i>nibbana</i> finds <i>nibbāna</i>, and <i>sangha</i> finds <i>saṅgha</i>.",
  searchPlaceholder: "e.g. citta, nibbana, appamada, mind",
  countNote: "A compound or a joined pair of words counts once for each of its parts. Glosses are written for these " +
    "texts or come from the Digital Pāḷi Dictionary (CC BY-NC-SA 4.0).",
  sides: [{ id: "pli", role: "source", label: "Pali" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: [{ id: "pali", title: "Pali", subtitle: "The Dhammapada and three discourses" }],
  groups: ["Verse", "Discourses"],
  works: [{
    slug: "dhammapada", abbr: "Dhp.", title: "Dhammapada", english: "The Dhammapada",
    summary: "423 verses of the Buddha’s teaching in 26 chapters.",
    collection: "pali", group: "Verse", levels: [{ name: "Verse" }],
    sources: { pli: VRI, en: "F. Max Müller, The Dhammapada (Sacred Books of the East 10, 1881)" },
  }, {
    slug: "metta-sutta", abbr: "Mett.", title: "Mettasutta", english: "The Metta Sutta",
    summary: "Ten verses on boundless goodwill to all living beings.",
    collection: "pali", group: "Verse", levels: [{ name: "Verse" }],
    sources: { pli: VRI, en: "V. Fausbøll, The Sutta-Nipāta (Sacred Books of the East 10, 1881)" },
  }, {
    slug: "first-sermon", abbr: "Dhammac.", title: "Dhammacakkappavattanasutta", english: "The First Sermon",
    summary: "The Buddha’s first teaching: the middle way and the four noble truths.",
    collection: "pali", group: "Discourses", levels: [{ name: "Section" }],
    sources: { pli: VRI, en: "T. W. Rhys Davids, Buddhist Suttas (Sacred Books of the East 11, 1881)" },
  }, {
    slug: "fire-sermon", abbr: "Āditt.", title: "Ādittasutta", english: "The Fire Sermon",
    summary: "Everything the senses meet is on fire.",
    collection: "pali", group: "Discourses", levels: [{ name: "Section" }],
    sources: { pli: VRI, en: "Henry Clarke Warren, Buddhism in Translations (1896)" },
  }],
  sourceNotes: {},
  notes: { credit: "Notes", introLabel: "About this text" },
};
