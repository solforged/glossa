import type { LanguagePack } from "../../src/lang/types";
import { DICTIONARIES, GLOSSARY_ID } from "./dictionaries";
import { describeMorph } from "./morph";
import { fold, searchKey } from "./spelling";

export { GLOSSARY_ID };

export const pack: LanguagePack = {
  code: "fr",
  name: "French",
  fold,
  searchKey,
  describeMorph,
  dictionaries: DICTIONARIES,
};
