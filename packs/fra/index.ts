import type { LanguagePack } from "../../src/lang/types";
import { udDescriber } from "../../src/lang/ud";
import { fold, searchKey } from "./spelling";

export const GLOSSARY_ID = "glossary";

export const pack: LanguagePack = {
  code: "fr",
  name: "French",
  fold,
  searchKey,
  describeMorph: udDescriber("French"),
  dictionaries: [{
    id: GLOSSARY_ID,
    title: "Reading glossary",
    fullTitle: "Contextual glossary for Michelet’s Histoire de France",
    style: "article",
  }],
};
