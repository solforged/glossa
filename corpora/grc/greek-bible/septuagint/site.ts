// The Septuagint: the Greek Old Testament in Rahlfs's edition, with the lemmas and morphology of lxx-morph, a row for
// each verse beside Brenton's English translation. A collection of the Greek Bible reader (corpora/grc/greek-bible/site.ts).
import type { Collection, WorkInfo } from "../../../../src/sites/types";
import { BOOKS, GROUPS } from "./books";

const LEVELS = [{ name: "Chapter", list: true, opening: true }, { name: "Verse" }] as const;

const works: WorkInfo[] = BOOKS.map((book) => ({
  slug: book.slug, abbr: book.abbr, title: book.title, english: book.greek, summary: book.summary,
  collection: "septuagint", group: book.group, levels: LEVELS,
  sources: {
    grc: "Rahlfs, Septuaginta (1935), as transcribed by Greek Wikisource; morphology from lxx-morph (CC BY 4.0)",
    en: book.brenton
      ? "Brenton, The Septuagint Version of the Old Testament (1844), verse by verse"
      : "The reader’s own English",
  },
}));

export const septuagint: Collection = {
  info: {
    id: "septuagint",
    title: "The Septuagint",
    subtitle: "Ἡ Παλαιὰ Διαθήκη κατὰ τοὺς Ἑβδομήκοντα",
    intro: "The Old Testament in the Greek of the Septuagint, the translation the New Testament quotes, in Alfred " +
      "Rahlfs’s edition (1935): 59 books, among them the books outside the Hebrew Bible and Rahlfs’s second texts of " +
      "Joshua, Judges, Tobit, Susanna, Daniel and Bel, verse by verse beside Sir Lancelot Brenton’s English translation.",
  },
  groups: GROUPS,
  works,
  credits: "Septuagint, Greek text: Alfred Rahlfs, <i>Septuaginta</i> (1935), as transcribed by " +
    '<a href="https://el.wikisource.org/wiki/Η_Παλαιά_Διαθήκη_(Rahlfs)">Greek Wikisource</a> ' +
    '(<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>). Lemmas and morphology: Seth ' +
    'Kushniryk’s <a href="https://github.com/OpenScriptorium/lxx-morph">lxx-morph</a> ' +
    '(<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>). English: Sir Lancelot C. L. Brenton, ' +
    "<i>The Septuagint Version of the Old Testament</i> (1844), public domain, via " +
    '<a href="https://ebible.org/details.php?id=eng-Brenton">eBible.org</a>. Where Brenton has no English, it is ' +
    "the reader’s own.",
};
