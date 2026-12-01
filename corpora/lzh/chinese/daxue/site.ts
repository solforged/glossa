// The Great Learning (大學): Kyoto University Treebank text (KR1d0052_043) with its lemmas, parts of speech,
// semantic classes and glosses beside James Legge's English (The Chinese Classics, vol. 1, 1893). A collection of the
// Classical Chinese reader (corpora/lzh/chinese/site.ts).
import type { Collection } from "../../../../src/sites/types";
import { LEGGE } from "./sources";

const GROUPS = ["The Great Learning"] as const;

export const daxue: Collection = {
  info: {
    id: "daxue",
    title: "The Great Learning",
    subtitle: "大學 · Dàxué",
    intro: "One of the Four Books of Confucianism, originally a chapter of the <i>Book of Rites</i> (<i>Lǐjì</i>), setting " +
      "out the chain from investigating things and cultivating the person to ordering the family, the state, and all under heaven.",
  },
  groups: GROUPS,
  works: [{
    slug: "daxue",
    abbr: "DX",
    title: "大學 Dàxué",
    english: "The Great Learning",
    summary: "Manifesting luminous virtue, renewing the people, resting in the highest good, and the eight steps from investigating things to peace throughout all under heaven.",
    collection: "daxue",
    group: GROUPS[0],
    levels: [{ name: "Section", list: true, opening: true }],
    sources: {
      lzh: "Kyoto University Treebank (CC BY-SA 4.0); punctuation after Legge",
      en: "James Legge (1861, 2nd ed. 1893)",
    },
  }],
  credits: "<i>The Great Learning</i>: Chinese text, lemmas, parts of speech and glosses from the Kyoto University Treebank " +
    "(document KR1d0052_043); punctuation, section divisions and English by James Legge, <i>The Chinese Classics</i>, vol. 1 " +
    `(1861; 2nd ed. 1893), public domain, via English Wikisource (rev. ${LEGGE.revid}).`,
};
