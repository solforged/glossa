import type { Dictionary } from "../../src/lang/types";
import { kyotoGrammar } from "./morph";

// In the word panel's order: the treebank's own glosses (the senses its texts use, with counts), then Wiktionary's
// senses and reconstructions, then Unihan's one-line definition.
export const DICTIONARIES: readonly Dictionary[] = [
  {
    id: "names",
    title: "Name",
    fullTitle: "Names in the texts",
    style: "names",
  },
  {
    id: "kyoto",
    title: "Kyoto Treebank",
    fullTitle: "Glosses in the Kyoto University Treebank, with occurrence counts in the reader’s treebank texts",
    style: "glosses",
    corpusOnly: true,
    // One section per tag, so the headline gloss is that of the word's own class and sense.
    fits: (morph, grammar) => kyotoGrammar(morph) === grammar,
  },
  {
    id: "wiktionary",
    title: "Wiktionary",
    fullTitle: "Wiktionary (Chinese entries, via kaikki.org; literary and archaic senses first)",
    style: "article",
    grammarAbbreviations: {
      MC: "Middle Chinese, in Baxter’s transcription",
      OC: "Old Chinese",
      BS: "Baxter–Sagart reconstruction (2014)",
      ZZ: "Zhengzhang Shangfang’s reconstruction",
    },
  },
  {
    id: "unihan",
    title: "Unihan",
    fullTitle: "Unicode Unihan database: kDefinition and Cantonese reading",
    style: "plain",
    collapsed: true,
  },
];
