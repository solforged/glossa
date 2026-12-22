import type { Dictionary } from "../../src/lang/types";

export const WIKTIONARY_CREDIT =
  "Wiktionary's Persian entries, extracted by kaikki.org (Tatu Ylonen's wiktextract); text under CC BY-SA 4.0 and the GFDL.";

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
    id: "wikt",
    title: "Wiktionary",
    fullTitle: "Wiktionary, Persian entries (via kaikki.org)",
    style: "article",
  },
  {
    id: "steingass",
    title: "Steingass",
    fullTitle: "Francis Joseph Steingass, A Comprehensive Persian-English Dictionary (1892), as the Digital Dictionaries of South Asia publish it",
    style: "article",
    // Steingass's own abbreviations, frequent in the definitions. The letters that name a language of origin (A., P., S.)
    // are left out: they are also initials.
    abbreviations: {
      "pl.": "plural", "fem.": "feminine", "dim.": "diminutive", "imp.": "imperative", "met.": "metaphorically",
      "opp.": "opposed", "comp.": "composition (as the first or last part of a compound)", "cf.": "compare",
      "q.v.": "quod vide, which see",
    },
  },
];
