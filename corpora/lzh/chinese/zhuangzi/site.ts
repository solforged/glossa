// Zhuangzi: the seven Inner Chapters (內篇, Ch. 1–7) in Classical Chinese (punctuated Traditional Chinese from
// Chinese Wikisource, tagged with Stanza's lzh kyoto_nocharlm model) beside a new AI-assisted English translation,
// one paragraph (or sentence-split slice of a long paragraph) per row. Structured to expand to all 33 chapters.
// A collection of the Classical Chinese reader (corpora/lzh/chinese/site.ts).
import type { Collection } from "../../../../src/sites/types";
import { AI_ENGLISH, STANZA_TAGGING } from "../common";
import { CHAPTERS, GROUPS } from "./sources";

const BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';

export const zhuangzi: Collection = {
  info: {
    id: "zhuangzi",
    title: "Zhuangzi",
    subtitle: "莊子 · 內篇",
    intro: "The <i>Zhuangzi</i> (莊子), the great Warring States anthology of Daoist parables, dialogues, and philosophical " +
      "fantasy associated with Zhuang Zhou (4th century BCE). This edition opens with all seven Inner Chapters (內篇), " +
      "the core traditionally attributed to Zhuangzi himself.",
    notes: { credit: "Translator’s note", introLabel: "Note" },
  },
  groups: GROUPS,
  works: CHAPTERS.map((ch) => ({
    slug: ch.slug,
    abbr: `ZZ ${ch.number}`,
    title: `${ch.zh} ${ch.pinyin}`,
    english: `Chapter ${ch.number} · ${ch.english}`,
    summary: ch.summary,
    collection: "zhuangzi",
    group: ch.group,
    levels: [{ name: "Paragraph", list: true, opening: true }],
    paragraphMarks: true,
    sources: {
      lzh: `Chinese Wikisource (rev. ${ch.revid}); Stanza lzh (Kyoto model, machine-tagged)`,
      en: "New AI-assisted translation made for this reader (not a published translation)",
    },
  })),
  credits: "<i>Zhuangzi</i>: Chinese text from <a href=\"https://zh.wikisource.org/wiki/%E8%8E%8A%E5%AD%90\">Chinese Wikisource</a> " +
    `(punctuated Traditional Chinese, ${BY_SA}; the ancient text is in the public domain), pinned by revision ID. ` +
    `${STANZA_TAGGING} ${AI_ENGLISH}`,
};
