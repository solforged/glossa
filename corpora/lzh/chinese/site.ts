// Classical Chinese: one reader for the Chinese texts, each text a collection (corpora/lzh/chinese/<collection>/site.ts)
// with its own edition, annotation and translation. The collections share the dictionaries, the lexicon and search
// (corpora/lzh/chinese/build.ts).
import type { Collection, ReaderSite } from "../../../src/sites/types";
import { analects } from "./analects/site";
import { daodejing } from "./daodejing/site";
import { daxue } from "./daxue/site";
import { hanfeizi } from "./hanfeizi/site";
import { mencius } from "./mencius/site";
import { zhanguoce } from "./zhanguoce/site";
import { zhongyong } from "./zhongyong/site";
import { zhuangzi } from "./zhuangzi/site";

const COLLECTIONS: readonly Collection[] = [analects, daxue, zhongyong, mencius, daodejing, zhuangzi, hanfeizi, zhanguoce];
const BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
const lzh = (text: string) => `<span lang="lzh-Hant">${text}</span>`;

export const site: ReaderSite = {
  id: "chinese",
  name: "Classical Chinese",
  shortName: "Classical Chinese",
  eyebrow: "論語 · 大學 · 中庸 · 孟子 · 道德經 · 莊子 · 韓非子 · 戰國策",
  lede: "Confucian, Daoist and Legalist classics, and tales of the Warring States, in Classical Chinese with facing " +
    "English: the twenty books of the <i>Analects</i>, the <i>Great Learning</i>, the <i>Doctrine of the Mean</i> and " +
    "all fourteen books of <i>Mencius</i> in James Legge’s translation; the <i>Daodejing</i> in full, the seven Inner " +
    "Chapters of the <i>Zhuangzi</i> and twelve chapters of the <i>Han Feizi</i> in a new English translation; and " +
    "twenty stratagems of the <i>Zhanguoce</i> in the same. Click any word for its lemma, part of speech, pinyin, " +
    "Middle and Old Chinese reconstructions, and the Kyoto treebank’s glosses and Wiktionary and Unihan entries. " +
    "The Analects, the Great Learning, the Doctrine of the Mean, Mencius and the Zhanguoce are hand-annotated by the " +
    "Kyoto University Treebank; the Daodejing, Zhuangzi and Han Feizi are tagged by Stanza’s model of that treebank, " +
    "unchecked by hand.",
  credits: `${COLLECTIONS.map((c) => c.credits).join(" ")} The Kyoto University Treebank for Classical Chinese ` +
    "(Institute for Research in Humanities, Kyoto University; Koichi Yasuoka, Christian Wittern and others) is " +
    `released in Universal Dependencies 2.18 as UD_Classical_Chinese-Kyoto, ${BY_SA}: the Chinese data of its texts here ` +
    "may be reused only under the same licence. Dictionaries: Wiktionary (via kaikki.org), " +
    `${BY_SA} and the GNU Free Documentation License, and the Unicode Unihan database ` +
    '(<a href="https://www.unicode.org/copyright.html">Unicode Terms of Use</a>).',
  corpus: "the Chinese texts",
  searchHint: `Variant forms are interchangeable (${lzh("為")} finds ${lzh("為")} and ${lzh("爲")}; ${lzh("眾")} finds ` +
    `${lzh("衆")}) and punctuation is ignored, so ${lzh("學而時習之")} finds the first chapter of <i>Analects</i> 1 and ` +
    `${lzh("道可道非常道")} finds Chapter 1 of the <i>Daodejing</i>.`,
  searchPlaceholder: "e.g. 君子, 道可道, 浩然之氣, tiger",
  countNote: "Counts use the Kyoto treebank’s lemmas in the <i>Analects</i>, the <i>Great Learning</i>, the <i>Doctrine of " +
    "the Mean</i>, <i>Mencius</i> and the <i>Zhanguoce</i>, and Stanza’s Kyoto-model segmentation and parts of speech in " +
    "the <i>Daodejing</i>, <i>Zhuangzi</i> and <i>Han Feizi</i>, folded across Unihan variant characters, with one entry " +
    "for each lemma and part of speech. Glosses are the treebank’s own (CC BY-SA 4.0) where the lemma occurs in a " +
    "treebank text as that part of speech, otherwise Unihan’s or Wiktionary’s, each with the pinyin it has in that sense. " +
    "Glosses of the frequent proper names are the reader’s own.",
  sides: [{ id: "lzh", role: "source", label: "Chinese" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: COLLECTIONS.map((c) => c.info),
  groups: COLLECTIONS.flatMap((c) => c.groups),
  works: COLLECTIONS.flatMap((c) => c.works),
  sourceNotes: {},
};
