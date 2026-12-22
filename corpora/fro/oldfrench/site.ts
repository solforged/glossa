// Old French: the Chanson de Roland in Gérard Moignet's text of the Oxford manuscript beside C. K. Scott-Moncrieff's
// verse translation, a laisse to a row, and Aucassin et Nicolette in Mario Roques's text beside Andrew Lang's, both
// lemmatized by UD_Old_French-PROFITEROLE.
import type { ReaderSite, WorkInfo } from "../../../src/sites/types";

const BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
const BY_NC_SA = '<a href="https://creativecommons.org/licenses/by-nc-sa/3.0/">CC BY-NC-SA 3.0</a>';

const GROUPS = ["Chanson de Roland", "Aucassin et Nicolette"] as const;

const works: WorkInfo[] = [{
  slug: "roland",
  abbr: "Rol.",
  title: "La Chanson de Roland",
  english: "The Song of Roland",
  summary: "Ganelon’s treason, the ambush of Charlemagne’s rearguard at Roncevaux, Roland’s horn and death, the " +
    "emperor’s battle with Baligant and the trial of the traitor: 291 laisses, about 4,000 verses.",
  collection: "roland",
  group: GROUPS[0],
  levels: [{ name: "Laisse" }, { name: "Line" }],
  sources: {
    fro: "Gérard Moignet (1972), after the Oxford manuscript, via the Base de français médiéval; lemmas from " +
      "UD_Old_French-PROFITEROLE",
    en: "C. K. Scott-Moncrieff (1919)",
  },
}, {
  slug: "aucassin",
  abbr: "Auc.",
  title: "Aucassin et Nicolette",
  english: "Aucassin and Nicolete",
  summary: "The one surviving chantefable, sung and spoken by turns: the young lord of Beaucaire loves a captive " +
    "girl, both are shut away, and they find each other again.",
  collection: "aucassin",
  group: GROUPS[1],
  levels: [{ name: "Section" }, { name: "Line or paragraph" }],
  sources: {
    fro: "Mario Roques (1929), via the Base de français médiéval; lemmas from UD_Old_French-PROFITEROLE",
    en: "Andrew Lang (1887)",
  },
}];

export const site: ReaderSite = {
  id: "oldfrench",
  name: "Old French",
  shortName: "Old French",
  eyebrow: "La Chanson de Roland · Aucassin et Nicolette",
  lede: "The oldest and greatest of the French chansons de geste, from the Oxford manuscript: Roland commands " +
    "Charlemagne’s rearguard in the pass of Roncevaux, betrayed by his stepfather Ganelon, and will not sound his " +
    "horn until it is too late. And the love story of Aucassin and Nicolette, sung and spoken by turns. Each stands " +
    "beside an English translation. Click any word for its lemma, what it means here and its Wiktionary entry.",
  credits: "Old French: <i>La Chanson de Roland</i>, ed. Gérard Moignet (Paris, Bordas, 1972), and <i>Aucassin et " +
    'Nicolette</i>, ed. Mario Roques (Paris, Champion, 1929), as published by the <a href="http://txm.bfm-corpus.org">' +
    "Base de français médiéval</a>, ENS de Lyon, the first under " + BY_NC_SA + ", the second under the " +
    '<a href="https://www.etalab.gouv.fr/licence-ouverte-open-licence/">Licence Ouverte</a>. Lemmas and word classes: ' +
    '<a href="https://github.com/UniversalDependencies/UD_Old_French-PROFITEROLE">UD_Old_French-PROFITEROLE</a>, ' +
    `${BY_NC_SA}: this reader’s Old French data may be reused only non-commercially and under the same licence. ` +
    "English: C. K. Scott-Moncrieff, <i>The Song of Roland</i> (1919), and Andrew Lang, <i>Aucassin and Nicolete</i> " +
    "(1887), both public domain, via Project Gutenberg. Dictionary: Wiktionary’s Old French and French entries via " +
    `kaikki.org, ${BY_SA}, with a glossary written for these texts.`,
  corpus: "the Chanson de Roland and Aucassin et Nicolette",
  searchHint: "Case and accents are optional, and <i>c</i> matches <i>ç</i>: <i>co</i> finds <i>ço</i>, " +
    "<i>anseis</i> finds <i>Anseïs</i>.",
  searchPlaceholder: "e.g. Rollant, “dulce France”, sword",
  countNote: "Counts use one lemma for all the spellings of a word, in a dictionary spelling (<i>chevalier</i> for " +
    "<i>chevaler</i>); a contraction (<i>al</i>, <i>nel</i>) counts under both its words.",
  sides: [{ id: "fro", role: "source", label: "Old French" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: [
    { id: "roland", title: "Chanson de Roland", subtitle: "The Oxford manuscript" },
    { id: "aucassin", title: "Aucassin et Nicolette", subtitle: "A thirteenth-century chantefable" },
  ],
  groups: GROUPS,
  works,
  sourceNotes: {},
};
