// Builds the Han Feizi chapters for the Classical Chinese reader (corpora/lzh/chinese/build.ts) as a Stanza collection
// (corpora/lzh/chinese/stanza.ts): one row per paragraph of Chinese Wikisource's text, or per slice of a long one.
import type { LemmaState } from "../../../../packs/lzh/build/state";
import { cached } from "../common";
import { buildStanza, type StanzaCollection } from "../stanza";
import { parseHanfeiziChapter } from "./lib/wikisource";
import { CHAPTERS, chapterFile } from "./sources";

export const COLLECTION: StanzaCollection = {
  id: "hanfeizi",
  works: CHAPTERS.map((ch) => ch.slug),
  rows: async (slug) => parseHanfeiziChapter(await cached("hanfeizi")(chapterFile(slug)), slug).rows,
};

export const build = (state: LemmaState) => buildStanza(COLLECTION, state);
