// German: German literary classics in their original language beside facing English translations, organized by author
// collection (like corpora/lat/latin and corpora/grc/greek). Opens with Goethe's Faust I.
import type { Collection, ReaderSite } from "../../../src/sites/types";
import { goethe } from "./goethe/site";

const COLLECTIONS: readonly Collection[] = [goethe];
const BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
const BY_NC_SA = '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>';

export const site: ReaderSite = {
  id: "german",
  // Named for its one work until a second author joins Goethe; then "German", like "Latin" and "Ancient Greek".
  name: "Goethe, Faust I",
  shortName: "Faust",
  eyebrow: "Johann Wolfgang von Goethe · Der Tragödie erster Teil",
  lede: "Read German literary classics in the original beside facing English translations, opening with the complete " +
    "first part of Goethe’s <i>Faust</i> (lines 1–4612 and <i>Trüber Tag. Feld.</i>) paired with Bayard Taylor’s " +
    "translation in the original metres. Click any German word for its lemma, grammar, Wiktionary entry, and notes " +
    "on Faustian names, places, and archaic forms; jump to any scene from the outline or by canonical line number " +
    "(e.g. <i>Faust I 1700</i>).",
  credits: COLLECTIONS.map((c) => c.credits).join(" ") +
    ` Lemmas and morphology: <a href="https://lindat.mff.cuni.cz/services/udpipe/">UDPipe 2</a> ` +
    `(<code>german-gsd-ud-2.17-251125</code>, ${BY_NC_SA}). Dictionary: Wiktionary’s German entries via ` +
    `<a href="https://kaikki.org/">kaikki.org</a> (${BY_SA} and GFDL), with a glossary of names, allusions, and ` +
    `period vocabulary.`,
  corpus: "the German texts",
  searchHint: "Umlauts, capitals, and <i>ß</i>/<i>ss</i> are optional: <i>schon</i> finds <i>schön</i>, " +
    "<i>gross</i> finds <i>groß</i>, <i>Walpurgis</i> finds <i>Walpurgisnacht</i>.",
  searchPlaceholder: "e.g. Verweile doch, Mephistopheles, Gretchen, Pudel",
  countNote: "Counts use UDPipe 2’s German GSD lemmas, repaired where it misreads Goethe’s poetic elisions or " +
    "eighteenth-century forms. Preposition-article contractions (<i>im</i> = <i>in</i> + <i>dem</i>, " +
    "<i>durchs</i> = <i>durch</i> + <i>das</i>) count once for each word. Glosses come from the corpus glossary and " +
    "Wiktionary’s German entries.",
  sides: [
    { id: "de", role: "source", label: "German" },
    { id: "en", role: "translation", label: "English", lang: "en" },
  ],
  collections: COLLECTIONS.map((c) => c.info),
  groups: COLLECTIONS.flatMap((c) => c.groups),
  works: COLLECTIONS.flatMap((c) => c.works),
  sourceNotes: {
    e: `<span class="badge" title="Tagged by UDPipe 2 (german-gsd-ud-2.17-251125) and not checked word by word">machine-tagged</span>`,
  },
};
