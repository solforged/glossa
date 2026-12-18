import type { Dictionary } from "../../src/lang/types";

export const DICTIONARIES: readonly Dictionary[] = [{
  id: "glossary",
  title: "Glossary",
  fullTitle: "Corpus glossary of the reader’s concepts and terms",
  style: "article",
  corpusOnly: true,
}, {
  id: "wikt",
  title: "Wiktionary",
  fullTitle: "Wiktionary, German entries (via kaikki.org)",
  style: "article",
}];
