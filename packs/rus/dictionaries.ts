import type { Dictionary } from "../../src/lang/types";

export const DICTIONARIES: readonly Dictionary[] = [{
  id: "glossary",
  title: "Glossary",
  fullTitle: "Corpus philosophical and literary glossary",
  style: "article",
  corpusOnly: true,
}, {
  id: "wikt",
  title: "Wiktionary",
  fullTitle: "Wiktionary, Russian entries (via kaikki.org)",
  style: "article",
}];
