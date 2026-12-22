import type { LanguagePack } from "../../src/lang/types";
import type { DictHit } from "../../src/lib/dict";
import { DICTIONARIES } from "./dictionaries";
import { GLOSSES } from "./glosses";
import { describeMorph } from "./morph";
import { extractSteingassReading, vocalizedPersianToLatin } from "./script";
import { fold, searchKey } from "./spelling";

/** Fold key that preserves `آ` distinct from plain `ا` so `اگر` does not pick up `آگر`'s `āgar`. */
const maddaKey = (text: string): string => fold(text.normalize("NFC").replaceAll("آ", "\uE000"));

function steingassReading(hit: DictHit, lemma: string): string | undefined {
  const articles = hit.entries.steingass;
  if (!articles?.length) return undefined;
  const target = maddaKey(lemma);
  let maddaMatch: string | undefined;
  let fallback: string | undefined;
  for (const article of articles) {
    let reading: string | undefined;
    for (const section of article.sections) {
      if (!section.grammar) continue;
      reading = extractSteingassReading(section.grammar);
      if (reading) break;
    }
    if (!reading) continue;
    if (article.head === lemma) return reading;
    if (!maddaMatch && maddaKey(article.head) === target) maddaMatch = reading;
    fallback ??= reading;
  }
  return maddaMatch ?? fallback;
}

const EXPLICIT_VOWELS = /[\u064C-\u0650\u0670]/u;

export const pack: LanguagePack = {
  code: "fa",
  name: "Classical Persian",
  dir: "rtl",
  fold,
  searchKey,
  describeMorph,
  dictionaries: DICTIONARIES,
  glosses: GLOSSES,
  readingAid: {
    label: "Reading",
    modes: [
      { id: "off", label: "Script" },
      { id: "translit", label: "Translit", note: "Shown where vocalized" },
    ],
    transliterate: vocalizedPersianToLatin,
    hasVowels: (text) => EXPLICIT_VOWELS.test(text),
    extractReading: steingassReading,
  },
};
