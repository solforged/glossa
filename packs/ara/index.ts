import type { LanguagePack } from "../../src/lang/types";
import { DICTIONARIES } from "./dictionaries";
import { GLOSSES } from "./glosses";
import { describeMorph } from "./morph";
import { joinVocalizedArabic, vocalizedArabicToLatin } from "./script";
import { fold, searchKey } from "./spelling";

const EXPLICIT_VOWELS = /[\u064C-\u0650\u0670]/u;

export const pack: LanguagePack = {
  code: "ar",
  name: "Classical Arabic",
  dir: "rtl",
  fold,
  searchKey,
  describeMorph,
  dictionaries: DICTIONARIES,
  glosses: GLOSSES,
  readingAid: {
    label: "Reading",
    modes: [
      { id: "off", label: "Plain" },
      { id: "vowels", label: "Vowels", note: "Shown where vocalized" },
      { id: "translit", label: "Translit", note: "Shown where vocalized" },
    ],
    vocalize: joinVocalizedArabic,
    transliterate: vocalizedArabicToLatin,
    hasVowels: (text) => EXPLICIT_VOWELS.test(text),
  },
};
