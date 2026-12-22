// Converts a Kyoto treebank token to the reader's morphology string (src/lib/morph.ts): its UPOS and UD features, the
// token's English gloss as the pack feature `Gloss`, the treebank's own tag below its top level as `Xpos`
// ("v,動詞,行為,動作" → "動詞-行為-動作"), and, for a character read by its sense, this occurrence's reading as `Pinyin`.
// packs/lzh/morph.ts labels them.
import { formatMorph } from "../../../src/lib/morph";

export interface MorphToken {
  form: string;
  upos: string;
  xpos: string;
  feats: Record<string, string>;
  gloss?: string;
  /** This occurrence's reading where the text's own build settled it, over the one the tag gives. */
  pinyin?: string;
  /** What the word means here, where the text's own build settled it. */
  contextGloss?: string;
}

/**
 * 破讀: characters whose reading follows their sense, as told by the word class or the treebank's semantic class of the
 * token ("行為-態度"). Where neither decides, each rule gives the common reading, and the build of the text lists the
 * places that have another.
 */
const SENSE_READINGS: Readonly<Record<string, (upos: string, sense: string) => string>> = {
  // yuè "glad" (elsewhere written 悅), and Fu Yue's name; otherwise "speak, explain" (shuì "persuade" by place).
  說: (upos, sense) => (upos === "PROPN" || sense === "行為-態度" ? "yuè" : "shuō"),
  // lè "joy, enjoy"; otherwise "music", and the surname (yào "delight in" by place).
  樂: (_, sense) => (sense.endsWith("-態度") ? "lè" : "yuè"),
  // tì "behave as a younger brother should".
  弟: (upos) => (upos === "VERB" ? "tì" : "dì"),
  // rǔ "you"; nǜ "give a woman in marriage".
  女: (upos) => (upos === "PRON" ? "rǔ" : upos === "VERB" ? "nǜ" : "nǚ"),
  // cháo "court, attend court", and the given name; otherwise "morning".
  朝: (upos, sense) => (upos === "PROPN" || sense === "制度-場" || sense === "行為-役割" ? "cháo" : "zhāo"),
  // yú the particle that ends a question; otherwise "with, give" (yù "take part" by place).
  與: (upos) => (upos === "PART" ? "yú" : "yǔ"),
  // pì "perverse, open up, be like"; otherwise "avoid, rule".
  辟: (_, sense) => (sense === "描写-態度" || sense === "行為-設置" || sense === "行為-動作" ? "pì" : "bì"),
  // wù "hate"; è "bad"; wū "how, where, oh".
  惡: (upos) => (upos === "VERB" ? "wù" : upos === "NOUN" ? "è" : "wū"),
  // zhǎng "grow, elder, chief"; otherwise "long".
  長: (_, sense) => (sense === "人-関係" || sense === "行為-役割" || sense === "変化-生物" ? "zhǎng" : "cháng"),
  // wàng "rule as a true king".
  王: (upos) => (upos === "VERB" ? "wàng" : "wáng"),
  // xiāng "each other"; otherwise xiàng "assist, minister, look at".
  相: (upos) => (upos === "ADV" ? "xiāng" : "xiàng"),
  // zhòng "hit".
  中: (upos) => (upos === "VERB" ? "zhòng" : "zhōng"),
  // shēng "to the end" (不可勝食); otherwise "conquer" (shēng "bear" by place).
  勝: (upos) => (upos === "ADV" ? "shēng" : "shèng"),
  // yì "wear".
  衣: (upos) => (upos === "VERB" ? "yì" : "yī"),
  // shǔ "count"; shuò "often"; otherwise "number".
  數: (_, sense) => (sense === "行為-動作" ? "shǔ" : sense === "描写-量" ? "shuò" : "shù"),
  // One reading but at the places the text's build lists (chóng, hǎo, háng, sì, xiàn, wú, duó, zhǔ) and, for 使, none.
  重: () => "zhòng",
  好: () => "hào",
  行: () => "xíng",
  食: () => "shí",
  見: () => "jiàn",
  使: () => "shǐ",
  亡: () => "wáng",
  度: () => "dù",
  屬: () => "shǔ",
  曾: () => "zēng",
};

/** `lemma` is the token's as the reader shows it. */
export function kyotoMorph(token: MorphToken, lemma: string): string {
  const [, ...levels] = token.xpos.split(",");
  const feats: Record<string, string[]> = token.gloss ? { Gloss: [token.gloss] } : {};
  for (const [name, value] of Object.entries(token.feats)) feats[name] = [value];
  const xpos = levels.filter((level) => level !== "*").join("-");
  if (xpos) feats.Xpos = [xpos];
  const pinyin = token.pinyin ?? SENSE_READINGS[lemma]?.(token.upos, levels.slice(1).filter((level) => level !== "*").join("-"));
  if (pinyin) feats.Pinyin = [pinyin];
  return formatMorph({ upos: token.upos, feats });
}
