import type { Dictionary } from "../../src/lang/types";

export const DICTIONARIES: readonly Dictionary[] = [{
  id: "names",
  title: "Name",
  fullTitle: "Names in the texts",
  style: "names",
  anyPos: true,
}, {
  id: "glossary",
  title: "In these texts",
  fullTitle: "Glosses of the words as these texts use them",
  style: "article",
  corpusOnly: true,
}, {
  id: "dpd",
  title: "Digital Pali Dictionary",
  fullTitle: "Digital Pāḷi Dictionary",
  style: "article",
}, {
  id: "wikt",
  title: "Wiktionary",
  fullTitle: "Wiktionary, Pali entries (via kaikki.org)",
  style: "article",
  collapsed: true,
}];
