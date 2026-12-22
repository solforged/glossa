import type { Dictionary } from "../../src/lang/types";

export const DICTIONARIES: readonly Dictionary[] = [{
  id: "names",
  title: "Name",
  fullTitle: "Names in the texts",
  style: "names",
}, {
  id: "glossary",
  title: "In these texts",
  fullTitle: "Glossary of this reader’s commonest words",
  style: "article",
  corpusOnly: true,
}, {
  id: "cdo",
  title: "Coptic Dictionary Online",
  fullTitle: "Comprehensive Coptic Lexicon (Coptic Dictionary Online)",
  style: "article",
}, {
  id: "wikt",
  title: "Wiktionary",
  fullTitle: "Wiktionary, Coptic entries (via kaikki.org)",
  style: "article",
  collapsed: true,
}];
