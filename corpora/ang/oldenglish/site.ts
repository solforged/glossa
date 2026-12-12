// Old English: two ISWOC-annotated prose texts and Benjamin Slade’s facing edition of Beowulf.
import type { ReaderSite } from "../../../src/sites/types";

const GROUPS = ["Romance", "Gospel", "Epic"] as const;

export const site: ReaderSite = {
  id: "oldenglish",
  name: "Old English",
  shortName: "Old English",
  eyebrow: "Ænglisc · Old English prose and poetry",
  lede: "Read <i>Beowulf</i>, a prose romance and a Gospel in Old English with facing English translations. " +
    "Click a word for its dictionary entry and available grammar help. A joined form like <i>næs</i> can " +
    "open a reading for each word.",
  credits: "Prose text and annotation: ISWOC, the Oslo treebank of Old English (Bech and Eide, 2014), " +
    '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>. The ISWOC prose data ' +
    "may be reused only non-commercially and under the same licence. <i>Apollonius of Tyre</i> is Peter Goolden’s " +
    "edition (1958); the Gospel is Walter W. Skeat’s (1871–77), public domain. English: Benjamin Thorpe, <i>The " +
    "Anglo-Saxon Version of the Story of Apollonius of Tyre</i> (1834), public domain, as transcribed on Wikisource; " +
    "the King James Version of Mark (1611), public domain, via Project Gutenberg. " +
    '<i>Beowulf</i>: Benjamin Slade’s <a href="https://heorot.dk/beowulf-rede-text.html">diacritically marked Old English ' +
    'edition and facing translation</a> (2002–2022), both <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. ' +
    "This reader retains Slade’s lineation (correcting one line label from 1593 to 1594) and marks the gap at " +
    "2228b–2230a without supplying text. It normalizes spacing and replaces inline formatting with plain text and " +
    "typographic caesura gaps. It retains Slade’s section headings but omits note links and notes, manuscript images and audio. " +
    "Slade’s CC BY licence applies only to his text and translation. The poem’s word readings adapt line-specific grammatical facts " +
    'from the glossary of <a href="https://ebeowulf.uky.edu/eBeowulf/"><i>Electronic Beowulf</i></a> ' +
    "(5th ed., 2026), edited by Kevin Kiernan, with software by Ionut Emil Iacob. The reader does not reproduce the glossary’s prose. " +
    "Where the editions differ, the reader supplies its own contextual readings as needed and retains its existing readings " +
    "for Scyld’s funeral (lines 26–52). ISWOC annotations apply only to the prose texts. " +
    "Dictionary extracts: Bosworth–Toller, <i>An Anglo-Saxon Dictionary Online</i> (Tichý et al., Charles University), " +
    '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, including entries under variant headwords; ' +
    'Wiktionary’s Old English entries, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. ' +
    "The project’s Old English prose glossary supplies original contextual definitions where those dictionaries " +
    "don’t explain a reading in <i>Apollonius of Tyre</i> or Mark. " +
    "The project’s <i>Beowulf</i> glossary adds original contextual definitions where those dictionaries don’t explain the " +
    "reading, including poetic compounds and names. The definitions draw on philological checks against the poem, " +
    '<a href="https://heorot.dk/glossary.html">Slade’s glossary</a> and translation, ' +
    '<a href="https://www.gutenberg.org/ebooks/9701">Harrison and Sharp’s public-domain glossary and list of names</a>, ' +
    'and <a href="https://archive.org/details/beowulfandfighta00klaeuoft">Frederick Klaeber’s public-domain glossary</a> (1922). ' +
    "They are not extracts from those sources. Some readings remain uncertain.",
  corpus: "the Old English texts",
  searchHint: "Length marks and case are optional, <i>þ</i> and <i>ð</i> are one letter and may be typed <i>th</i>, " +
    "<i>æ</i> may be typed <i>ae</i>: <i>thaet</i> finds <i>þæt</i> and <i>ðæt</i>, and <i>and</i> finds the " +
    "ampersand the manuscripts write for it.",
  searchPlaceholder: "e.g. thaet, gelamp, Scyld, shipwreck",
  countNote: "Prose counts use ISWOC’s lemmas and annotation, with the spellings and length marks of Bosworth–Toller’s " +
    "headwords. A written form that joins two words (<i>næs</i> = <i>ne</i> + <i>wæs</i>) counts once for each. " +
    "<i>hē</i>, <i>hit</i>, <i>hēo</i> and their cases count together under <i>hē</i>. Every reading in both prose " +
    "works has a dictionary entry, including each part of a joined form, the embedded Latin words in <i>Apollonius " +
    "of Tyre</i> and foreign expressions in Mark. <i>Beowulf</i> counts use the contextual lemma assigned to each " +
    "word in the poem. Every reading in the poem has a dictionary entry from Bosworth–Toller, Wiktionary or the " +
    "project’s <i>Beowulf</i> glossary.",
  sides: [{ id: "ang", role: "source", label: "Old English" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: [{
    id: "old-english-prose",
    title: "Old English prose",
    notes: { credit: "Benjamin Thorpe, The Anglo-Saxon Version of the Story of Apollonius of Tyre (1834).", introLabel: "About this text and its English" },
  }, {
    id: "old-english-poetry",
    title: "Old English poetry",
    intro: "Read the complete <i>Beowulf</i> in Slade’s Old English edition and facing English translation, " +
      "with a citation for each verse line. Each word reading has a contextual lemma, grammatical analysis and " +
      "dictionary entry. Some readings remain uncertain.",
  }],
  groups: GROUPS,
  works: [{
    slug: "apollonius-of-tyre",
    abbr: "ApT",
    title: "Apollonius of Tyre",
    english: "Antiochus, the riddle and the shipwrecked prince",
    summary: "Antiochus of Antioch sets a deadly riddle to keep his daughter for himself. Apollonius, prince of Tyre, " +
      "solves it and flees, feeds starving Tharsus, is shipwrecked at Pentapolis and wins the king’s daughter as his " +
      "pupil and bride. The Old English breaks off in the middle of the story.",
    collection: "old-english-prose",
    group: "Romance",
    levels: [{ name: "Chapter", list: true, opening: true }],
    sources: {
      ang: "ISWOC (CC BY-NC-SA 4.0); text after Goolden (1958), Cambridge, Corpus Christi College 201",
      en: "Benjamin Thorpe (1834), cut at the Old English chapters",
    },
  }, {
    slug: "mark",
    abbr: "Mk",
    title: "The Gospel of Mark",
    english: "The West-Saxon Gospel according to Mark",
    summary: "The shortest Gospel in the West Saxon translation of about 1000: Jesus’s baptism, ministry and teaching in " +
      "Galilee, the road to Jerusalem, the crucifixion and the empty tomb.",
    collection: "old-english-prose",
    group: "Gospel",
    levels: [{ name: "Chapter", list: true, opening: true }, { name: "Verse" }],
    sources: {
      ang: "ISWOC (CC BY-NC-SA 4.0); text after Skeat (1871–77), Cambridge, Corpus Christi College 140",
      en: "King James Version (1611), verse by verse",
    },
  }, {
    slug: "beowulf",
    abbr: "Beow.",
    title: "Beowulf",
    english: "The Old English epic",
    summary: "A Geatish warrior crosses the sea to help the Danes against Grendel and his mother. " +
      "Much later, as king of the Geats, he faces a dragon threatening his own people.",
    collection: "old-english-poetry",
    group: "Epic",
    levels: [{ name: "Line" }],
    sources: {
      ang: "Benjamin Slade, diacritically marked edition (2002–2022), CC BY 4.0",
      en: "Benjamin Slade, facing translation (2002–2022), CC BY 4.0",
    },
  }],
  sourceNotes: {},
};
