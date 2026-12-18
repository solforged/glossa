// Russian Radical Thought: the writings of three Russian radicals, each a collection (corpora/rus/russian-radicals/<collection>/site.ts)
// in Russian beside new English translations: Pyotr Tkachev's journal Nabat (1875–1876), Nikolay Mikhailovsky's
// Heroes and the Crowd (1882) and Alexander Bogdanov's Empiriomonism and Tektology (1904–1929). The collections share the
// dictionaries, the lexicon and search (corpora/rus/russian-radicals/build.ts).
import type { Collection, ReaderSite } from "../../../src/sites/types";
import { bogdanov } from "./bogdanov/site";
import { READER } from "./common";
import { mikhailovsky } from "./mikhailovsky/site";
import { tkachev } from "./tkachev/site";

const COLLECTIONS: readonly Collection[] = [tkachev, mikhailovsky, bogdanov];
const BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
const BY_NC_SA = '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>';

export const site: ReaderSite = {
  id: READER,
  name: "Russian Radical Thought",
  shortName: "Russian Radicals",
  eyebrow: "П. Н. Ткачёв · Н. К. Михайловский · А. А. Богданов",
  lede: "Three Russian radical thinkers in Russian beside new English translations: Pyotr Tkachev (1844–1886), the " +
    "Jacobin of Russian Populism, and his Geneva journal <i>Nabat</i> (<i>The Tocsin</i>), the programme and its first " +
    "articles of 1876; Nikolay Mikhailovsky’s complete 1882 study of mass psychology, imitation, and leadership, " +
    "<i>Heroes and the Crowd</i> (<i>Герои и толпа</i>, Sections I–X); and Alexander Bogdanov’s <i>Empiriomonism: " +
    "Essays in Philosophy</i> (1904–1906), all three books, and his <i>Tektology: Universal Organizational " +
    "Science</i>, complete with Bogdanov’s prefaces and appendices. Tkachev’s and Mikhailovsky’s long paragraphs " +
    "are cut at sentence boundaries into readable rows (¶ marks each original paragraph). Click any Russian word for " +
    "its stressed headword, lemma, grammar, Wiktionary entry, and the authors’ terms.",
  credits: `${COLLECTIONS.map((c) => c.credits).join(" ")} Lemmas and morphology: ` +
    `<a href="https://lindat.mff.cuni.cz/services/udpipe/">UDPipe 2</a> (<code>russian-syntagrus-ud-2.17-251125</code>, ${BY_NC_SA}). ` +
    `Dictionary: Wiktionary’s Russian entries via <a href="https://kaikki.org/">kaikki.org</a> (${BY_SA} and GFDL), ` +
    "supplemented by a glossary of the authors’ terms: Tkachev’s, Mikhailovsky’s socio-psychological and historical " +
    "ones, and Bogdanov’s philosophical and tektological ones.",
  corpus: "the Russian radicals’ works",
  searchHint: "Stress marks, capitals, and <i>ё</i>/<i>е</i> are optional, and Latin transliteration works too: " +
    "<i>nabat</i> finds <i>набат</i>, <i>tolpa</i> finds <i>толпа</i>, <i>tektologiya</i> finds <i>тектология</i>.",
  searchPlaceholder: "e.g. набат, толпа, познание, tektologiya",
  countNote: "Counts use UDPipe 2’s Russian SynTagRus lemmas. Glosses come from Wiktionary’s Russian entries and the " +
    "glossary of the authors’ terms.",
  sides: [
    { id: "ru", role: "source", label: "Russian" },
    { id: "en", role: "translation", label: "English", lang: "en" },
  ],
  collections: COLLECTIONS.map((c) => c.info),
  groups: COLLECTIONS.flatMap((c) => c.groups),
  works: COLLECTIONS.flatMap((c) => c.works),
  sourceNotes: {},
};
