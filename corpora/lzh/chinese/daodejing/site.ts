// Daodejing: all 81 chapters of the received Wang Bi edition (道經 Ch. 1–37, 德經 Ch. 38–81) in Classical Chinese
// with Stanza lzh Kyoto-model annotations beside a new AI-assisted English translation, one chapter per row.
// A collection of the Classical Chinese reader (corpora/lzh/chinese/site.ts).
import type { Collection } from "../../../../src/sites/types";
import { AI_ENGLISH, STANZA_TAGGING } from "../common";
import { PARTS, WANGBI } from "./sources";

const BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
const GROUPS = ["The Two Classics"] as const;

export const daodejing: Collection = {
  info: {
    id: "daodejing",
    title: "Laozi, Daodejing",
    subtitle: "道德經",
    intro: "The <i>Daodejing</i> (道德經, “Classic of the Way and Virtue”), traditionally attributed to Laozi, in Wang Bi’s " +
      "(226–249 CE) standard eighty-one-chapter recension: the <i>Dàojīng</i> (Chapters 1–37) and the <i>Déjīng</i> (Chapters 38–81).",
    notes: { credit: "Translator’s note", introLabel: "Note" },
  },
  groups: GROUPS,
  works: PARTS.map((part) => ({
    slug: part.slug,
    abbr: part.abbr,
    title: `${part.zh} ${part.pinyin}`,
    english: part.english,
    summary: part.summary,
    collection: "daodejing",
    group: GROUPS[0],
    levels: [{ name: "Chapter", list: true, opening: true }],
    sources: {
      lzh: `Wang Bi edition via Chinese Wikisource (rev. ${WANGBI.revid}); Stanza lzh (Kyoto model, machine-tagged)`,
      en: "New AI-assisted translation made for this reader (not a published translation)",
    },
  })),
  credits: "<i>Daodejing</i>: Chinese text from <a href=\"https://zh.wikisource.org/wiki/%E9%81%93%E5%BE%B7%E7%B6%93_(%E7%8E%8B%E5%BC%BC%E6%9C%AC)\">Chinese Wikisource</a> " +
    `(Wang Bi received edition, commentary omitted, ${BY_SA}; the ancient text is in the public domain), pinned to ` +
    `revision ${WANGBI.revid}. ${STANZA_TAGGING} ${AI_ENGLISH}`,
};
