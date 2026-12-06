// Boethius: the Consolation of Philosophy in Rand's Latin and I. T.'s English (1609) as Stewart revised it, the Loeb
// text of 1918, one work per book. A collection of the Latin reader (corpora/lat/latin/site.ts).
import type { Collection, WorkInfo } from "../../../../src/sites/types";

const GROUP = "Consolation of Philosophy";

const book = (n: number, english: string, summary: string): WorkInfo => ({
  slug: `consolation-${n}`,
  abbr: `Cons. ${n}`,
  title: `Consolation, book ${n}`,
  english,
  summary,
  collection: "boethius",
  group: GROUP,
  // A section is a meter (m1) or a prose (p1); a meter's lines are numbered, a prose's rows are its passages.
  levels: [
    { name: "Book" },
    { name: "Section", list: true, opening: true, example: "m1" },
    { name: "Line or passage", example: "5" },
  ],
  paragraphMarks: true,
  sources: {
    la: "E. K. Rand (Loeb, 1918); annotation UDPipe 2 (CIRCSE model), checked by hand",
    en: "“I. T.” (1609), revised by H. F. Stewart (Loeb, 1918)",
  },
});

export const boethius: Collection = {
  info: { id: "boethius", title: "Boethius", subtitle: "Anicius Manlius Severinus Boethius · Philosophiae Consolatio", group: "Late Antique & Medieval" },
  groups: [GROUP],
  credits: "Boethius: E. K. Rand’s Latin and the English of “I. T.” (1609) as H. F. Stewart revised it, from their " +
    "Loeb edition (1918), public domain, via Project Gutenberg; annotation by UDPipe 2 (model trained on LASLA by " +
    "CIRCSE, output CC BY-NC-SA), checked by hand.",
  works: [
    book(1, "Boethius’s complaint", "In prison Boethius writes elegies until Philosophy appears, drives away the " +
      "Muses of poetry, and hears his account of his fall, his innocence and the triumph of the wicked."),
    book(2, "Fortune and her gifts", "Philosophy speaks for Fortune, whose nature is change, and shows that wealth, " +
      "office, power and fame are not man’s own and cannot make him happy."),
    book(3, "True happiness", "False goods each promise a part of happiness; true happiness is the highest good, " +
      "which is God, and evil, which God cannot do, is nothing. The meters end with Orpheus looking back."),
    book(4, "Providence and fate", "Why the wicked seem to prosper: the good alone are powerful and rewarded, the " +
      "wicked punished by their wickedness; providence orders all things through fate, and every fortune is good."),
    book(5, "Chance, free will and foreknowledge", "Chance is the meeting of causes; Philosophy reconciles the " +
      "freedom of the will with God’s foreknowledge, which sees all time in one eternal present."),
  ],
};
