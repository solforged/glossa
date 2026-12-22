// Builds French Scholarship on Antiquity (Fustel de Coulanges and Georges Sorel) into generated/french-scholarship/.
// Run `READER=french-scholarship bun run fetch` first.
import { GLOSSARY as FRENCH_GLOSSARY } from "../../../packs/fra/build/glossary";
import { FRENCH } from "../../../packs/fra/build/reader";
import { sourceUnits, type Work } from "../../../scripts/core/types";
import { buildUdpipeReader } from "../../../scripts/core/udpipe-reader";
import { GLOSSARY as FUSTEL_GLOSSARY } from "./fustel/lib/glossary";
import { modernKey as fustelModernKey, repairWord as fustelRepair } from "./fustel/lib/lemmas";
import { fustelWorks } from "./fustel/lib/works";
import { GLOSSARY as SOREL_GLOSSARY } from "./sorel/lib/glossary";
import { modernKey as sorelModernKey, repairWord as sorelRepair } from "./sorel/lib/lemmas";
import { sorelWorks } from "./sorel/lib/works";
import { NAMES } from "./names";
import { site } from "./site";
import { correctPrint, type PrintFixes } from "../print";

/** Misprints of the Wikisource transcriptions, by work and row or note. */
const PRINT_FIXES: PrintFixes = {
  "alleu-1 42.3": [" . ", ". "],
  "royaute-1-7 95.1": [" , ", ", "],
  "book4-ch2 2": [".. »", ". »"],
  "book1-ch1 9": ["Adelph,IV", "Adelph, IV"],
  "book5-ch2 3": ["L. L..,", "L. L.,"],
};

/**
 * Replaces breaking ASCII spaces inside guillemets and before French high punctuation with U+00A0 (NBSP).
 */
const frenchPunctuation = (text: string): string =>
  text.replace(/« /gu, "«\u00A0").replace(/ ([»;:?!])/gu, "\u00A0$1");

function applyFrenchPunctuation(works: Work[]): Work[] {
  for (const work of works) {
    for (const row of work.rows) {
      for (const unit of sourceUnits(row, "fr")) {
        unit.lines = unit.lines.map((line) =>
          line.map((piece) => (typeof piece === "string" ? frenchPunctuation(piece) : piece)),
        );
      }
    }
  }
  return works;
}

// The authors' glossaries come first: Fustel's gens is the Roman clan, not the French word for people.
const authorTerms = [...FUSTEL_GLOSSARY, ...SOREL_GLOSSARY];
const authorHeads = new Set(authorTerms.map((item) => FRENCH.pack.fold(item.head)));

await buildUdpipeReader({
  site,
  // Digits (dates, list marks) are no words to click.
  language: { ...FRENCH, plain: (lemma) => /^\d/u.test(lemma) },
  names: NAMES,
  glossary: [...authorTerms, ...FRENCH_GLOSSARY.filter((item) => !authorHeads.has(FRENCH.pack.fold(item.head)))],
  minCoverage: 0.99,
  // Prefer modern 1864-era headwords first, then the exact folded key, then Sorel's initial e -> é fallback.
  lookupKeys: (key) => [fustelModernKey(key), key, sorelModernKey(key)].filter((k): k is string => k !== undefined),
  works: async (words) => {
    const works = [
      ...await fustelWorks(words.repairing(fustelRepair)),
      ...await sorelWorks(words.repairing(sorelRepair)),
    ];
    if (site.works.map((w) => w.slug).join() !== works.map((w) => w.slug).join()) {
      throw new Error("The site lists other works than those built");
    }
    return applyFrenchPunctuation(correctPrint(works, PRINT_FIXES));
  },
});
