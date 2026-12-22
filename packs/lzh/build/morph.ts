// Converts a Kyoto treebank token to the reader's morphology string (src/lib/morph.ts): its UPOS and UD features, the
// token's English gloss as the pack feature `Gloss`, the treebank's own tag below its top level as `Xpos`
// ("v,動詞,行為,動作" → "動詞-行為-動作"), and, for a character read by its sense, this occurrence's reading as `Pinyin`.
// packs/lzh/morph.ts labels them.
import { formatMorph } from "../../../src/lib/morph";

export interface MorphToken {
  upos: string;
  xpos: string;
  feats: Record<string, string>;
  gloss?: string;
}

/**
 * 破讀: characters whose reading follows their sense, as told by the word class or the treebank's semantic class of the
 * token ("行為-態度"). Where neither decides, each rule gives the common reading.
 */
const SENSE_READINGS: Readonly<Record<string, (upos: string, sense: string) => string>> = {
  // yuè "glad" (elsewhere written 悅); otherwise "speak, explain".
  說: (_, sense) => (sense === "行為-態度" ? "yuè" : "shuō"),
  // lè "joy, enjoy"; otherwise "music".
  樂: (_, sense) => (sense.endsWith("-態度") ? "lè" : "yuè"),
  // tì "behave as a younger brother should".
  弟: (upos) => (upos === "VERB" ? "tì" : "dì"),
  // rǔ "you"; nǜ "give a woman in marriage".
  女: (upos) => (upos === "PRON" ? "rǔ" : upos === "VERB" ? "nǜ" : "nǚ"),
  // cháo "court, attend court"; otherwise "morning".
  朝: (_, sense) => (sense === "制度-場" || sense === "行為-役割" ? "cháo" : "zhāo"),
};

/** `lemma` is the token's as the reader shows it. */
export function kyotoMorph(token: MorphToken, lemma: string): string {
  const [, ...levels] = token.xpos.split(",");
  const feats: Record<string, string[]> = token.gloss ? { Gloss: [token.gloss] } : {};
  for (const [name, value] of Object.entries(token.feats)) feats[name] = [value];
  const xpos = levels.filter((level) => level !== "*").join("-");
  if (xpos) feats.Xpos = [xpos];
  const reading = SENSE_READINGS[lemma];
  if (reading) {
    // Stanza files every noun of a character under one semantic class, so only a hand-annotated noun's tells its sense.
    const sense = token.gloss || token.upos !== "NOUN" ? levels.slice(1).filter((level) => level !== "*").join("-") : "";
    feats.Pinyin = [reading(token.upos, sense)];
  }
  return formatMorph({ upos: token.upos, feats });
}
