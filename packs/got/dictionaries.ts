import type { Dictionary } from "../../src/lang/types";

export const DICTIONARIES: readonly Dictionary[] = [{
  id: "names",
  title: "Name",
  fullTitle: "Names in the texts",
  style: "names",
}, {
  id: "wikt",
  title: "Wiktionary",
  fullTitle: "Wiktionary, Gothic entries (via kaikki.org)",
  style: "article",
}, {
  id: "greek",
  title: "Greek",
  fullTitle: "The Greek it translates: the treebank’s alignment with the Greek New Testament, glossed from Dodson’s lexicon",
  style: "article",
}];
