// The Italian Classics: Dante's Commedia in the Italian of UD_Italian-Old beside Longfellow, and Machiavelli's
// Principe, Arte della guerra and Discorsi beside their English translations, each a collection
// (corpora/ita/italian/<collection>/site.ts) with its own Italian text, annotation and English. The collections share the
// dictionary, the inflection tables, the lexicon and search (corpora/ita/italian/build.ts).
import type { Collection, ReaderSite } from "../../../src/sites/types";
import { dante } from "./dante/site";
import { machiavelli } from "./machiavelli/site";

const COLLECTIONS: readonly Collection[] = [dante, machiavelli];

export const site: ReaderSite = {
  id: "italian",
  name: "Italian Classics",
  shortName: "Italian",
  eyebrow: "La Commedia · Il Principe · Dell’arte della guerra · Discorsi",
  lede: "Dante’s <i>Commedia</i>, tercet by tercet, with Henry Wadsworth Longfellow’s translation beside it line for " +
    "line, and Machiavelli’s <i>Il Principe</i>, <i>Dell’arte della guerra</i> and <i>Discorsi sopra la prima deca di " +
    "Tito Livio</i>, paragraph by paragraph, with Luigi Ricci’s English (1909) beside the Prince, Ellis Farneworth’s " +
    "(1762) beside the Art of War and Ninian Hill Thomson’s (1883) beside the Discourses. Click any Italian word for " +
    "its lemma, grammar and dictionary entries, and any name in the Commedia for Paget Toynbee’s account of it. The " +
    "Commedia’s annotation is the treebank’s; Machiavelli’s morphology was tagged by UDPipe 2 (the ISDT model) and " +
    "checked word by word.",
  credits: `${COLLECTIONS.map((c) => c.credits).join(" ")} Dictionary: Wiktionary (via kaikki.org), ` +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  corpus: "the Italian texts",
  searchHint: "Accents, apostrophes and capitals are optional: <i>perche</i> finds <i>perché</i> and <i>perchè</i>, " +
    "<i>chi</i> finds <i>ch’i’</i>, <i>de</i> finds <i>de'</i>.",
  searchPlaceholder: "e.g. selva oscura, Beatrice, virtù, fanteria, love",
  countNote: "Counts use the annotation’s lemmas, which are modern Italian citation forms (<i>loco</i> is counted under " +
    "<i>luogo</i>, <i>debbono</i> under <i>dovere</i>). A written word that joins two words (<i>del</i> = <i>di</i> + " +
    "<i>il</i>, an enclitic such as <i>dilettarsi</i>) counts once for each.",
  sides: [{ id: "it", role: "source", label: "Italian" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: COLLECTIONS.map((c) => c.info),
  groups: COLLECTIONS.flatMap((c) => c.groups),
  works: COLLECTIONS.flatMap((c) => c.works),
  sourceNotes: {},
};
