import type { Dictionary } from "../../src/lang/types";

export const GLOSSARY_ID = "glossary";

export const DICTIONARIES: readonly Dictionary[] = [{
  id: "names",
  title: "Name",
  fullTitle: "Names in the texts",
  style: "names",
}, {
  id: GLOSSARY_ID,
  title: "Glossary",
  fullTitle: "Corpus glossary of the reader’s concepts and terms",
  style: "article",
  corpusOnly: true,
}, {
  id: "wikt",
  title: "Wiktionary",
  fullTitle: "Wiktionary, French entries (via kaikki.org)",
  style: "article",
}];
