import type { LanguagePack } from "../../src/lang/types";
import { DICTIONARIES } from "./dictionaries";
import { GLOSSES } from "./glosses";
import { describeMorph } from "./morph";
import { latinToGothic } from "./script";
import { fold, searchKey } from "./spelling";

export const pack: LanguagePack = {
  code: "got",
  name: "Gothic",
  fold,
  searchKey,
  describeMorph,
  dictionaries: DICTIONARIES,
  glosses: GLOSSES,
  scriptLabel: "Latin",
  scripts: [{ id: "goth", label: "𐌰𐌱𐌲", tag: "got-Goth", convert: latinToGothic }],
};
