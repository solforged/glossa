// Mencius (孟子): all fourteen books in the Kyoto University Treebank (KR1h0001_001 … _014) with lemmas, parts of
// speech, semantic classes and glosses beside James Legge's English (The Chinese Classics, vol. 2, 1895). A collection
// of the Classical Chinese reader (corpora/lzh/chinese/site.ts).
import type { Collection } from "../../../../src/sites/types";
import { BOOKS, GROUPS } from "./sources";

export const mencius: Collection = {
  info: {
    id: "mencius",
    title: "Mencius",
    subtitle: "孟子 · Mèngzǐ",
    intro: "The <i>Mencius</i> (孟子), the fourth of the Confucian Four Books: seven books in fourteen parts recording " +
      "Mencius’s (Meng Ke, 4th century BCE) dialogues with Warring States kings, disciples, and rival philosophers on " +
      "humane government, the goodness of human nature, and moral cultivation.",
  },
  groups: GROUPS,
  works: BOOKS.map((book) => ({
    slug: book.slug,
    abbr: `Men. ${book.code}`,
    title: `${book.zh} ${book.pinyin}`,
    english: book.english,
    summary: book.summary,
    collection: "mencius",
    group: book.group,
    levels: [{ name: "Chapter", list: true, opening: true }, { name: "Paragraph" }],
    sources: {
      lzh: "Kyoto University Treebank (CC BY-SA 4.0); punctuation after Legge",
      en: "James Legge (1861, 2nd ed. 1895)",
    },
  })),
  credits: "<i>Mencius</i>: Chinese text, lemmas, parts of speech and glosses from the Kyoto University Treebank " +
    "(documents KR1h0001_001–014), whose paragraphs give the traditional chapter numbers; punctuation, the paragraphs " +
    "within a chapter and English by James Legge, <i>The Chinese Classics</i>, vol. 2 (1861; 2nd ed. 1895), public " +
    "domain, via English Wikisource (pinned by revision ID).",
};
