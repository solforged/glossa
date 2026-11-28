import type { Dictionary } from "../../src/lang/types";

export const DICTIONARIES: readonly Dictionary[] = [{
  id: "wikt",
  title: "Wiktionary",
  fullTitle: "Wiktionary, Old Spanish entries (via kaikki.org)",
  style: "article",
}, {
  id: "wikt-es",
  title: "Wiktionary: modern Spanish",
  fullTitle: "Wiktionary, Spanish entries for the word’s modern form (via kaikki.org)",
  style: "article",
  collapsed: true,
}];
