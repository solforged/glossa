// Builds the Daodejing (daojing Ch. 1–37, dejing Ch. 38–81) for the Classical Chinese reader (corpora/lzh/chinese/build.ts)
// as a Stanza collection (corpora/lzh/chinese/stanza.ts): one row per chapter of Wang Bi's text.
import type { LemmaState } from "../../../../packs/lzh/build/state";
import { cached } from "../common";
import { buildStanza, type StanzaCollection } from "../stanza";
import { parseDaodejingWangBi } from "./lib/wikisource";
import { PARTS, WANGBI_FILE } from "./sources";

export const COLLECTION: StanzaCollection = {
  id: "daodejing",
  works: PARTS.map((part) => part.slug),
  rows: async (slug) => {
    const part = PARTS.find((p) => p.slug === slug)!;
    return parseDaodejingWangBi(await cached("daodejing")(WANGBI_FILE))
      .filter((ch) => ch.number >= part.startChapter && ch.number <= part.endChapter)
      .map((ch) => ({ index: ch.number, continues: false, text: ch.text }));
  },
};

export const build = (state: LemmaState) => buildStanza(COLLECTION, state);
