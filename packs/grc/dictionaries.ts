import type { Dictionary } from "../../src/lang/types";

/** Names first; then corpus-specific lexica (Autenrieth for Homer, Dodson for NT), shared Middle Liddell and collapsed LSJ. */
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
    id: "autenrieth",
    title: "Autenrieth",
    fullTitle: "Autenrieth’s Homeric Dictionary (1891, Perseus Digital Library)",
    style: "article",
    corpusOnly: true,
    collections: ["homer", "hesiod", "hymns"],
  },
  {
    id: "dodson",
    title: "Dodson",
    fullTitle: "Jeffrey Dodson, Greek Lexicon of the New Testament (public domain, Biblical Humanities)",
    style: "article",
    corpusOnly: true,
  },
  {
    id: "middle-liddell",
    title: "Middle Liddell",
    fullTitle: "Liddell and Scott, An Intermediate Greek-English Lexicon (1889, Perseus Digital Library)",
    style: "article",
  },
  {
    id: "lsj",
    title: "LSJ",
    fullTitle: "Liddell, Scott and Jones, A Greek-English Lexicon, 9th edition (Perseus Digital Library)",
    style: "article",
    collapsed: true,
  },
  {
    id: "editorial",
    title: "Editorial note",
    fullTitle: "Editorial notes for lemmas absent from the classical lexica",
    style: "article",
  },
];
