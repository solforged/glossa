// French Scholarship on Antiquity: Fustel de Coulanges (La Cité antique, Histoire des institutions politiques de
// l'ancienne France) and Georges Sorel (La Ruine du monde antique) in French beside new English translations.
import type { ReaderSite } from "../../../src/sites/types";
import { site as fustel } from "./fustel/site";
import { site as sorel } from "./sorel/site";

export const site: ReaderSite = {
  id: "french-scholarship",
  name: "French Scholarship on Antiquity",
  shortName: "French Scholarship",
  eyebrow: "Fustel de Coulanges · Georges Sorel",
  lede: "Nineteenth- and early twentieth-century French scholarship on antiquity and its transition to the Middle Ages, " +
    "in French beside new English translations with the authors’ footnotes: Numa Denis Fustel de Coulanges’s " +
    "<i>La Cité antique</i> (1864) and <i>Histoire des institutions politiques de l’ancienne France</i> (tomes I–VI, " +
    "1888–1892), and Georges Sorel’s <i>La Ruine du monde antique</i> (2nd ed., 1925). Click any French word for its " +
    "lemma, grammar, Wiktionary entry, and glossary notes.",
  credits: `${fustel.credits} ${sorel.credits}`,
  corpus: "the French scholarship",
  searchHint: "Accents, capitals, and ligatures are optional: <i>cite</i> finds <i>cité</i>, <i>eglise</i> finds " +
    "<i>Église</i>, <i>moeurs</i> finds <i>mœurs</i>. The texts keep their original spellings (<i>complétement</i>, " +
    "<i>privilége</i>, <i>poëte</i>, unaccented capitals <i>l’Eglise</i>, <i>l’Etat</i>).",
  searchPlaceholder: "e.g. foyer, cité, mânes, Eglise, mœurs",
  countNote: "Counts use UDPipe 2’s French GSD lemmas, repaired for older spellings and tagger slips. Contractions " +
    "(<i>du</i> = <i>de</i> + <i>le</i>, <i>aux</i> = <i>à</i> + <i>les</i>) count once for each word. Glosses come " +
    "from the corpus glossaries and Wiktionary’s French entries.",
  sides: [
    { id: "fr", role: "source", label: "French" },
    { id: "en", role: "translation", label: "English", lang: "en" },
  ],
  collections: [...fustel.collections, ...sorel.collections],
  groups: [...fustel.groups, ...sorel.groups],
  works: [...fustel.works, ...sorel.works],
  sourceNotes: fustel.sourceNotes,
  notes: fustel.notes,
};
