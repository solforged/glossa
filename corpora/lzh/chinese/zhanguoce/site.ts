// Stratagems of the Warring States (戰國策): twenty landmark stratagems across Zhou, Qin, Qi, Chu, Zhao, Wei, Han,
// and Yan from the Kyoto University Treebank (KR2e0003) with Kyoto's lemmas, parts of speech, semantic classes and
// glosses, beside a new AI-assisted English translation. A collection of the Classical Chinese reader
// (corpora/lzh/chinese/site.ts).
import type { Collection } from "../../../../src/sites/types";
import { AI_ENGLISH } from "../common";
import { GROUPS, STRATAGEMS } from "./sources";

export const zhanguoce: Collection = {
  info: {
    id: "zhanguoce",
    title: "Stratagems of the Warring States",
    subtitle: "戰國策 · Zhànguócè",
    intro: "Compiled by Liu Xiang in the first century BCE from Warring States diplomatic dispatches, court speeches, " +
      "and fables, the <i>Zhànguócè</i> preserves the sharpest political persuasion and most famous idioms of pre-imperial " +
      "China. This edition presents twenty iconic stratagems spanning all eight major states.",
    notes: { credit: "Translator’s note", introLabel: "Note" },
  },
  groups: GROUPS,
  works: STRATAGEMS.map((s) => ({
    slug: s.slug,
    abbr: `ZGC ${s.number}`,
    title: s.zh,
    english: `${s.stateSection} · ${s.english}`,
    summary: s.summary,
    collection: "zhanguoce",
    group: s.group,
    levels: [{ name: "Section", list: true, opening: true }],
    sources: {
      lzh: `Kyoto University Treebank (${s.kyotoDoc}, CC BY-SA 4.0)`,
      en: "New AI-assisted translation made for this reader (not a published translation)",
    },
  })),
  credits: "<i>Stratagems of the Warring States</i>: Chinese text, lemmas, parts of speech and glosses from the Kyoto " +
    "University Treebank (documents from KR2e0003), presented clause by clause without added punctuation. " + AI_ENGLISH,
};
