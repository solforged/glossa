import type { Dictionary } from "../../src/lang/types";

export const DICTIONARIES: readonly Dictionary[] = [{
  id: "names",
  title: "Name",
  fullTitle: "Names in the texts",
  style: "names",
}, {
  id: "glossary",
  title: "Gloss",
  fullTitle: "Meanings in these texts",
  style: "article",
}, {
  id: "oracc",
  title: "Oracc",
  fullTitle: "Glossaries of the Open Richly Annotated Cuneiform Corpus",
  style: "article",
}, {
  id: "wiktionary",
  title: "Wiktionary",
  fullTitle: "Wiktionary, Akkadian",
  style: "article",
}];
