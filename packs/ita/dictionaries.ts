import type { Dictionary } from "../../src/lang/types";

export const DICTIONARIES: readonly Dictionary[] = [{
  // Machiavelli’s names. anyPos holds each entry to the works it names, so the Commedia's stay Toynbee's.
  id: "names",
  title: "Name",
  fullTitle: "Names in the texts",
  style: "names",
  anyPos: true,
}, {
  id: "toynbee",
  title: "Toynbee",
  fullTitle: "Paget Toynbee, A Concise Dictionary of Proper Names and Notable Matters in the Works of Dante (1914)",
  style: "names",
}, {
  id: "wikt",
  title: "Wiktionary",
  fullTitle: "Wiktionary, Italian entries (via kaikki.org)",
  style: "article",
}, {
  // corpora/ita/italian/glossary.jsonl: words the other dictionaries do not explain.
  id: "glossary",
  title: "Glossary",
  fullTitle: "Corpus glossary of the reader’s words",
  style: "article",
  corpusOnly: true,
}];
