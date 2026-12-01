// Han Feizi: twelve core chapters of the Han Feizi (韓非子) in Classical Chinese (punctuated Traditional Chinese from
// Chinese Wikisource, tagged for lemma, UPOS, features and Kyoto semantic class with Stanza's lzh kyoto_nocharlm
// model) beside a new AI-assisted English translation, one paragraph (or sentence-split slice of a long paragraph) per
// row. Structured so the remaining chapters of the 55-chapter corpus can be appended directly in sources.ts.
// A collection of the Classical Chinese reader (corpora/lzh/chinese/site.ts).
import type { Collection } from "../../../../src/sites/types";
import { AI_ENGLISH, STANZA_TAGGING } from "../common";
import { CHAPTERS, GROUPS } from "./sources";

const BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';

export const hanfeizi: Collection = {
  info: {
    id: "hanfeizi",
    title: "Han Fei, Han Feizi",
    subtitle: "韓非子",
    intro: "The <i>Han Feizi</i> (韓非子), the culminating work of Warring States Legalist political thought attributed " +
      "to Prince Han Fei of Han (d. 233 BCE). This edition opens with twelve central essays—on the ruler’s Way, " +
      "law, the two handles of punishment and reward, the perils of court persuasion, the struggle against entrenched " +
      "ministers, and Han Fei’s critique of Confucians, Mohists, and antiquity.",
    notes: { credit: "Translator’s note", introLabel: "Note" },
  },
  groups: GROUPS,
  works: CHAPTERS.map((ch) => ({
    slug: ch.slug,
    abbr: `HFZ ${ch.number}`,
    title: `${ch.zh} ${ch.pinyin}`,
    english: `Chapter ${ch.number} · ${ch.english}`,
    summary: ch.summary,
    collection: "hanfeizi",
    group: ch.group,
    levels: [{ name: "Paragraph", list: true, opening: true }],
    paragraphMarks: true,
    sources: {
      lzh: `Chinese Wikisource (rev. ${ch.revid}); Stanza lzh (Kyoto model, machine-tagged)`,
      en: "New AI-assisted translation made for this reader (not a published translation)",
    },
  })),
  credits: "<i>Han Feizi</i>: Chinese text from <a href=\"https://zh.wikisource.org/wiki/%E9%9F%93%E9%9D%9E%E5%AD%90\">Chinese Wikisource</a> " +
    `(punctuated Traditional Chinese, ${BY_SA}; the ancient text is in the public domain), pinned by revision ID. ` +
    `${STANZA_TAGGING} ${AI_ENGLISH}`,
};
