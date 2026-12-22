// Pinned sources for Mencius (孟子): all fourteen books in the Kyoto University Treebank (UD_Classical_Chinese-Kyoto,
// KR1h0001_001 … KR1h0001_014) aligned with James Legge's Chinese and English text on English Wikisource
// (The Chinese Classics, vol. 2, 1895).
import { enWikisourceRawUrl } from "../../../../packs/lzh/build/sources";

export interface MenciusBookSource {
  /** Book number 1–14 (traditional 7 books × Part I / Part II). */
  number: number;
  /** Traditional book citation label (e.g. "1A", "1B", … "7B"). */
  code: string;
  /** The traditional number of chapters, as Zhu Xi divides them (260 in all). */
  chapters: number;
  slug: string;
  kyotoDoc: string;
  zh: string;
  pinyin: string;
  english: string;
  group: MenciusGroup;
  summary: string;
  revid: number;
  sha: string;
}

export const GROUPS = ["Books 1–4", "Books 5–7"] as const;
export type MenciusGroup = (typeof GROUPS)[number];

export const BOOKS: readonly MenciusBookSource[] = [
  {
    number: 1, code: "1A", slug: "mencius-1a", kyotoDoc: "KR1h0001_001", chapters: 7,
    zh: "梁惠王上", pinyin: "Liáng Huì Wáng shàng", english: "Book 1, Part I · King Hui of Liang",
    group: "Books 1–4",
    summary: "Benevolence and righteousness over profit, fifty paces mocking a hundred, sparing the ox led to sacrifice, and humane government.",
    revid: 11363513, sha: "d1b89410ae4518f12df2723e8a9fb9e53eaf173f559df67ccdf9eeb9607c64d9",
  },
  {
    number: 2, code: "1B", slug: "mencius-1b", kyotoDoc: "KR1h0001_002", chapters: 16,
    zh: "梁惠王下", pinyin: "Liáng Huì Wáng xià", english: "Book 1, Part II · King Hui of Liang",
    group: "Books 1–4",
    summary: "Sharing music and pleasure with the people, whether overthrowing a tyrant is regicide, and how small states survive beside powerful neighbors.",
    revid: 9551054, sha: "48231abcd2cf247791224e4d9f7e25373c9cb58ad88a0d2078ac4990a270fdeb",
  },
  {
    number: 3, code: "2A", slug: "mencius-2a", kyotoDoc: "KR1h0001_003", chapters: 9,
    zh: "公孫丑上", pinyin: "Gōngsūn Chǒu shàng", english: "Book 2, Part I · Gongsun Chou",
    group: "Books 1–4",
    summary: "The unmoved mind, flood-like vital breath (haoran zhi qi), the parable of pulling up sprouts, and the four sprouts of goodness beginning with the child about to fall into a well.",
    revid: 13919247, sha: "efd5d35ba67cefdb145788027c8aa10e949b6307bf9f66aa3c61b69ecb9df013",
  },
  {
    number: 4, code: "2B", slug: "mencius-2b", kyotoDoc: "KR1h0001_004", chapters: 14,
    zh: "公孫丑下", pinyin: "Gōngsūn Chǒu xià", english: "Book 2, Part II · Gongsun Chou",
    group: "Books 1–4",
    summary: "Heaven’s timing, earth’s advantage, and human harmony; serving or leaving the court of Qi; and why a sage arrives every five hundred years.",
    revid: 9551056, sha: "5473a8da55205fd5024f2b7c4b1aab3d7942ca12bfdd07ca905ede08f10865dd",
  },
  {
    number: 5, code: "3A", slug: "mencius-3a", kyotoDoc: "KR1h0001_005", chapters: 5,
    zh: "滕文公上", pinyin: "Téng Wén Gōng shàng", english: "Book 3, Part I · Duke Wen of Teng",
    group: "Books 1–4",
    summary: "Human nature is good, mourning rites, the well-field land system, and Mencius’s refutation of the Agriculturalist Xu Xing on the division of labor.",
    revid: 13919246, sha: "8d460d68bd33f8b5ac9cbc05a8236bde622d99e621543ebff4a5e038c8dd8919",
  },
  {
    number: 6, code: "3B", slug: "mencius-3b", kyotoDoc: "KR1h0001_006", chapters: 10,
    zh: "滕文公下", pinyin: "Téng Wén Gōng xià", english: "Book 3, Part II · Duke Wen of Teng",
    group: "Books 1–4",
    summary: "What makes a “great man,” refusing to bend the Way to meet rulers, and Mencius’s famous defense of why he debates Yang Zhu and Mozi.",
    revid: 9551058, sha: "c17f4145569bf4336cd39df9a636e04d4935515cf89afd73d99a4da293d95758",
  },
  {
    number: 7, code: "4A", slug: "mencius-4a", kyotoDoc: "KR1h0001_007", chapters: 28,
    zh: "離婁上", pinyin: "Lí Lóu shàng", english: "Book 4, Part I · Li Lou",
    group: "Books 1–4",
    summary: "Rules and compasses in governance, winning the hearts of the people, discretion in ritual (saving a drowning sister-in-law), and filial piety.",
    revid: 13919245, sha: "e94469589e50b19b5a2d717e9ed23adb28bed6faf3b62cef0c5a3d1472c799a1",
  },
  {
    number: 8, code: "4B", slug: "mencius-4b", kyotoDoc: "KR1h0001_008", chapters: 33,
    zh: "離婁下", pinyin: "Lí Lóu xià", english: "Book 4, Part II · Li Lou",
    group: "Books 1–4",
    summary: "Keeping the heart of a newborn child, what distinguishes human beings from beasts, and the satire of the Qi man who begged scraps at graveyards.",
    revid: 15856242, sha: "37dccf69ea757823fbefdda425133cd07458a61509fae2db5086d709023dfeb2",
  },
  {
    number: 9, code: "5A", slug: "mencius-5a", kyotoDoc: "KR1h0001_009", chapters: 9,
    zh: "萬章上", pinyin: "Wàn Zhāng shàng", english: "Book 5, Part I · Wan Zhang",
    group: "Books 5–7",
    summary: "Shun’s filial devotion, Yao’s transfer of the empire to Shun, Heaven’s mandate, and Yi Yin’s service to Tang.",
    revid: 12103311, sha: "d7ade60c325383f0a9f4b79bc653bcd19d6f7f539b329c6efdfdf2be36a72342",
  },
  {
    number: 10, code: "5B", slug: "mencius-5b", kyotoDoc: "KR1h0001_010", chapters: 9,
    zh: "萬章下", pinyin: "Wàn Zhāng xià", english: "Book 5, Part II · Wan Zhang",
    group: "Books 5–7",
    summary: "Bo Yi, Yi Yin, Liuxia Hui, and Confucius as the timely sage; friendship across ranks; accepting gifts; and befriending the ancients through reading.",
    revid: 9551062, sha: "bc7f49c07c2e792d13992c7aebfee2e05be9cc2752bfac9c0ab629e18a0e254f",
  },
  {
    number: 11, code: "6A", slug: "mencius-6a", kyotoDoc: "KR1h0001_011", chapters: 20,
    zh: "告子上", pinyin: "Gàozǐ shàng", english: "Book 6, Part I · Gaozi",
    group: "Books 5–7",
    summary: "The classic debate with Gaozi on human nature—willow cups, swirling water, Ox Mountain stripped bare by axes, fish and bear’s paw, and seeking the lost heart.",
    revid: 9551063, sha: "df3f0e04e8cf280ff77ef75431f3695170d5805bb23744c6fda6554d7e047698",
  },
  {
    number: 12, code: "6B", slug: "mencius-6b", kyotoDoc: "KR1h0001_012", chapters: 16,
    zh: "告子下", pinyin: "Gàozǐ xià", english: "Book 6, Part II · Gaozi",
    group: "Books 5–7",
    summary: "Ritual versus appetite, how anyone can become a Yao or Shun, and Heaven tempering those destined for great responsibility through hardship.",
    revid: 15397311, sha: "adc12def18a3c5d7efb3bb13ef0f74b9fc72170a968f549fe8b460b11143fcae",
  },
  {
    number: 13, code: "7A", slug: "mencius-7a", kyotoDoc: "KR1h0001_013", chapters: 46,
    zh: "盡心上", pinyin: "Jìn Xīn shàng", english: "Book 7, Part I · Exhausting the Heart",
    group: "Books 5–7",
    summary: "Knowing nature and Heaven by exhausting one’s heart, innate moral knowledge (liangzhi), and the three delights of the gentleman.",
    revid: 10014982, sha: "ad1d915624d071fc4161dd6f58c96dada0e5e1e8c07f5d812f106d047c54c9a7",
  },
  {
    number: 14, code: "7B", slug: "mencius-7b", kyotoDoc: "KR1h0001_014", chapters: 38,
    zh: "盡心下", pinyin: "Jìn Xīn xià", english: "Book 7, Part II · Exhausting the Heart",
    group: "Books 5–7",
    summary: "The people are most precious, the altars next, the ruler lightest; trusting books blindly; the “village worthy”; and the transmission of the Way from Yao to Confucius.",
    revid: 9551066, sha: "25430887510d389e94c9553ae68fa8f33489d8d022a6cb1b94b38294aa5d3699",
  },
];

export const KYOTO = { matchDoc: (id: string) => /^KR1h0001_(\d{3})$/u.test(id), count: 14 };

/** The cache file of Legge's page for a book, under .cache/sources/chinese/mencius. */
export const leggeFile = (slug: string): string => `legge/${slug}.txt`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [url: string, sha: string]>> =
  Object.fromEntries(BOOKS.map((book) => [leggeFile(book.slug), [enWikisourceRawUrl(book.revid), book.sha]]));
