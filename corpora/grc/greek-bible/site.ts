// The Greek Bible: one reader for the Old Testament in the Septuagint and the New Testament in Tischendorf's edition,
// each a collection (corpora/grc/greek-bible/<collection>/site.ts) with its own Greek text, annotation and English
// translation. The collections share the dictionaries, the inflection tables, the lexicon and search
// (corpora/grc/greek-bible/build.ts).
import type { Collection, ReaderSite } from "../../../src/sites/types";
import { newTestament } from "./new-testament/site";
import { septuagint } from "./septuagint/site";

const COLLECTIONS: readonly Collection[] = [septuagint, newTestament];

export const site: ReaderSite = {
  id: "greek-bible",
  name: "Greek Bible",
  shortName: "Greek Bible",
  eyebrow: "Ἡ Παλαιὰ Διαθήκη κατὰ τοὺς Ἑβδομήκοντα · Ἡ Καινὴ Διαθήκη · Koine Greek",
  lede: "The Greek Bible, verse by verse beside English: the Old Testament in the Septuagint, in Alfred Rahlfs’s " +
    "edition, and the New Testament in Constantin von Tischendorf’s eighth critical edition. Click any Greek word " +
    "for its lemma and grammar and its entries in the Middle Liddell and the LSJ, and, for a word the New " +
    "Testament uses, Dodson’s definition.",
  credits: `${COLLECTIONS.map((c) => c.credits).join(" ")} Dictionaries: the Middle Liddell (1889) and Liddell, Scott ` +
    "and Jones’s <i>Greek-English Lexicon</i> (1940), Perseus’s editions, " +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Inflection tables: Wiktionary’s ' +
    'Ancient Greek entries, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  corpus: "the Greek Bible",
  searchHint: "Accents, breathings and capitals are optional: <i>λογος</i> finds <i>λόγος</i>, " +
    "<i>μωυσης</i> finds <i>Μωυσῆς</i> and <i>ιησους</i> finds <i>Ἰησοῦς</i>.",
  searchPlaceholder: "e.g. λόγος, κύριος, ἀγάπη, “ἐν ἀρχῇ”, shepherd",
  countNote: "Counts use the lemmas and morphology of lxx-morph in the Septuagint, whose names keep Rahlfs’s " +
    "spelling, mostly without accents (<i>Ισραηλ</i>, <i>Δαυιδ</i>), and of Sandborg-Petersen’s edition in the New " +
    "Testament: Friberg’s lemmas, without the numerals that tell homographs apart, a crasis (<i>κἀγώ</i>, <i>κἄν</i>) " +
    "counting as one word. Glosses come from Dodson’s lexicon for the words the New Testament uses, and otherwise from " +
    "the Middle Liddell and the LSJ.",
  sides: [{ id: "grc", role: "source", label: "Greek" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: COLLECTIONS.map((c) => c.info),
  groups: COLLECTIONS.flatMap((c) => c.groups),
  works: COLLECTIONS.flatMap((c) => c.works),
  sourceNotes: {},
};
