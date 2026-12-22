import type { Dictionary } from "../../src/lang/types";

// The word panel’s short gloss comes from the first of these that has one: a name’s line, the gloss written for these
// texts, then the dictionaries of all Latin before the vocabulary to Vergil.
export const DICTIONARIES: readonly Dictionary[] = [
  { id: "names", title: "Name", fullTitle: "Names in the texts", style: "names" },
  {
    id: "glossary",
    title: "In these texts",
    fullTitle: "Glosses of words as these texts use them",
    style: "names",
    anyPos: true,
    corpusOnly: true,
  },
  {
    // The Vulgate edition's Wiktionary entries stay shared so classical Latin inherits definitions and paradigms.
    id: "wikt",
    title: "Wiktionary",
    fullTitle: "Wiktionary, Latin entries (via kaikki.org)",
    style: "article",
    collapsed: true,
    // Its record of a spelling holds words that differ only in quantity (dīcō, say, and dicō, dedicate) as articles of
    // one class: the brief gloss ranks them by headword, class and length, as Lewis and Short's.
    partialClasses: true,
  },
  {
    id: "lewis-short",
    title: "Lewis & Short",
    fullTitle: "Lewis and Short, A Latin Dictionary (1879; Perseus Digital Library)",
    style: "article",
    collapsed: true,
    italicGlosses: true,
    partialClasses: true,
  },
  {
    id: "frieze",
    title: "Frieze–Dennison",
    fullTitle: "Frieze’s Aeneid vocabulary (Frieze and Dennison 1902, Dickinson College Commentaries)",
    style: "article",
    corpusOnly: true,
    collections: ["vergil"],
  },
  {
    // Vulgate cross-lingual alignments stay corpus-local, ordered with Old Testament sources before the Greek New Testament.
    id: "hebrew",
    title: "Hebrew",
    fullTitle: "The Hebrew word in the same place, which Jerome translated but in the Psalms: an automatic alignment of the Old Testament with the Westminster Leningrad Codex, glossed from Brown–Driver–Briggs",
    style: "article",
    corpusOnly: true,
  },
  {
    id: "lxx",
    title: "Septuagint",
    fullTitle: "The Septuagint’s word in the same place: an automatic alignment of the Old Testament with Rahlfs’s Septuagint, glossed from the Middle Liddell or the LSJ",
    style: "article",
    corpusOnly: true,
  },
  {
    id: "greek",
    title: "Greek New Testament",
    fullTitle: "The Greek it translates: PROIEL’s alignment of the Vulgate with the Greek New Testament, glossed from Dodson’s lexicon",
    style: "article",
    corpusOnly: true,
  },
];
