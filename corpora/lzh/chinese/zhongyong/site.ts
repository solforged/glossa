// The Doctrine of the Mean (中庸): Kyoto University Treebank text (KR1d0052_032) with its lemmas, parts of speech,
// semantic classes and glosses beside James Legge's English (The Chinese Classics, vol. 1, 1893). A collection of the
// Classical Chinese reader (corpora/lzh/chinese/site.ts).
import type { Collection } from "../../../../src/sites/types";
import { LEGGE } from "./sources";

const GROUPS = ["The Doctrine of the Mean"] as const;

export const zhongyong: Collection = {
  info: {
    id: "zhongyong",
    title: "The Doctrine of the Mean",
    subtitle: "中庸 · Zhōngyōng",
    intro: "One of the Four Books of Confucianism, originally a chapter of the <i>Book of Rites</i> (<i>Lǐjì</i>) " +
      "traditionally attributed to Confucius’s grandson Zisi: equilibrium and harmony, sincerity (<i>chéng</i>), and " +
      "aligning human nature with the Way of Heaven.",
  },
  groups: GROUPS,
  works: [{
    slug: "zhongyong",
    abbr: "ZY",
    title: "中庸 Zhōngyōng",
    english: "The Doctrine of the Mean",
    summary: "Heaven-conferred nature, equilibrium and harmony, vigilance in solitude, sincerity as the Way of Heaven, and the moral stature of the sage.",
    collection: "zhongyong",
    group: GROUPS[0],
    levels: [{ name: "Section", list: true, opening: true }],
    sources: {
      lzh: "Kyoto University Treebank (CC BY-SA 4.0); punctuation after Legge",
      en: "James Legge (1861, 2nd ed. 1893)",
    },
  }],
  credits: "<i>The Doctrine of the Mean</i>: Chinese text, lemmas, parts of speech and glosses from the Kyoto University Treebank " +
    "(document KR1d0052_032); punctuation, section divisions and English by James Legge, <i>The Chinese Classics</i>, vol. 1 " +
    `(1861; 2nd ed. 1893), public domain, via English Wikisource (rev. ${LEGGE.revid}).`,
};
