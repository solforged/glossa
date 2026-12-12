// Pinned sources for the Zhuangzi (莊子) edition: the seven Inner Chapters (內篇, Ch. 1–7) from Chinese Wikisource
// (zh.wikisource.org/wiki/莊子), tagged with Stanza 1.15.1 (lzh, kyoto_nocharlm).
// Outer and Miscellaneous chapters can be appended directly.
import { wikisourceRawUrl } from "../../../../packs/lzh/build/sources";

export interface ChapterSource {
  /** Traditional chapter number (1–33). */
  number: number;
  /** URL slug and filename stem. */
  slug: string;
  /** Traditional Chinese chapter title. */
  zh: string;
  /** Pinyin romanization of the title. */
  pinyin: string;
  /** English chapter title. */
  english: string;
  /** Traditional section group (Inner / Outer / Miscellaneous Chapters). */
  group: ChapterGroup;
  /** Short summary shown in the catalog. */
  summary: string;
  /** Chinese Wikisource revision ID (oldid). */
  revid: number;
  /** SHA-256 of the raw wikitext returned by index.php?oldid=<revid>&action=raw. */
  sha: string;
}

export const GROUPS = ["Inner Chapters · 內篇"] as const;
export type ChapterGroup = (typeof GROUPS)[number];

export const CHAPTERS: readonly ChapterSource[] = [
  {
    number: 1, slug: "xiaoyaoyou", zh: "逍遙遊", pinyin: "Xiāoyáoyóu",
    english: "Free and Easy Wandering",
    group: "Inner Chapters · 內篇",
    summary: "From the giant fish Kun becoming the bird Peng to the cicada and dove, the useless giant gourd, and the gnarled tree: perspective, scale, and the freedom of depending on nothing.",
    revid: 12969977,
    sha: "9df1bc5d6e31c9b21e2a14a618dc49f14c68e81e26dfefa22c5ee7e575c88df3",
  },
  {
    number: 2, slug: "qiwulun", zh: "齊物論", pinyin: "Qíwùlùn",
    english: "Equalizing Things",
    group: "Inner Chapters · 內篇",
    summary: "The piping of heaven, the relativity of “this” and “that,” three in the morning and four at night, Lady Li’s tears, and Zhuang Zhou dreaming he is a butterfly.",
    revid: 11117685,
    sha: "e18eaf064aae708650022836a9018eb51b3472b10409d0020294333ecfc69eb7",
  },
  {
    number: 3, slug: "yangshengzhu", zh: "養生主", pinyin: "Yǎngshēngzhǔ",
    english: "Nurturing the Lord of Life",
    group: "Inner Chapters · 內篇",
    summary: "Cook Ding carving an ox without dulling his blade for nineteen years, the one-footed Commander of the Right, the marsh pheasant, and mourning Lao Dan when the firewood is spent.",
    revid: 11117686,
    sha: "e36d37ee130b69d52d16a5653f6c97828e8c4dbd9c4354502b624665e5e0ec00",
  },
  {
    number: 4, slug: "renjianshi", zh: "人間世", pinyin: "Rénjiānshì",
    english: "In the Human World",
    group: "Inner Chapters · 內篇",
    summary: "Surviving dangerous rulers: Yan Hui’s “fasting of the mind,” Zigao’s mission to Qi, the praying mantis before the chariot wheel, Carpenter Shi’s useless oak, and the usefulness of being useless.",
    revid: 12873855,
    sha: "df681d460bd5d22f392c2ca08a2afbf31d35b1dd955cfaa0651260d6d253b1d3",
  },
  {
    number: 5, slug: "dechongfu", zh: "德充符", pinyin: "Déchōngfú",
    english: "Signs of Fullness of Virtue",
    group: "Inner Chapters · 內篇",
    summary: "Amputees, hunchbacks, and the hideous Ai Tai Tuo whose inner wholeness draws rulers and disciples alike, ending with Zhuangzi and Huizi debating whether a person can be without feelings.",
    revid: 11117688,
    sha: "dc93fd5c4f05220273e5333830b244c1952213b932c0b916e32a8ea30520f723",
  },
  {
    number: 6, slug: "dazongshi", zh: "大宗師", pinyin: "Dàzōngshī",
    english: "The Great Ancestral Teacher",
    group: "Inner Chapters · 內篇",
    summary: "The True Person who accepts life and death as day and night, fish forgetting one another in rivers and lakes, friends laughing beside a dying comrade, and Yan Hui “sitting and forgetting.”",
    revid: 11117689,
    sha: "b68236f30e5df109d028e987e15c43e79b0fa483517314ffc9199415f16f366f",
  },
  {
    number: 7, slug: "yingdiwang", zh: "應帝王", pinyin: "Yìngdìwáng",
    english: "Fit for Emperors and Kings",
    group: "Inner Chapters · 內篇",
    summary: "Ruling by letting the world settle of itself: Liezi’s master Huzi baffling the shaman Ji Xian, the sage’s mind as a mirror, and the death of Hundun (Chaos) when bored with seven openings.",
    revid: 11117690,
    sha: "86577a73429ece1fa978ac7ab2f3772c01b2c081b4e59205daeeaf057c8e12d1",
  },
];

/** The cache file of a chapter's Wikisource page, under .cache/sources/chinese/zhuangzi. */
export const chapterFile = (slug: string): string => `chapters/${slug}.txt`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [url: string, sha: string]>> =
  Object.fromEntries(CHAPTERS.map((ch) => [chapterFile(ch.slug), [wikisourceRawUrl(ch.revid), ch.sha]]));
