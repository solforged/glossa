import type { Dictionary } from "../../src/lang/types";

export const DICTIONARIES: readonly Dictionary[] = [{
  id: "glossary",
  title: "In this text",
  fullTitle: "Glossary of this reader’s texts",
  style: "article",
  corpusOnly: true,
}, {
  id: "wikt",
  title: "Wiktionary",
  fullTitle: "Wiktionary, Old French entries (via kaikki.org)",
  style: "article",
}, {
  id: "wikt-fr",
  title: "Wiktionary: modern French",
  fullTitle: "Wiktionary, French entries for the word’s modern form (via kaikki.org)",
  style: "article",
  collapsed: true,
}];
