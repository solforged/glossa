// Builds all fourteen books of Mencius for the Classical Chinese reader (corpora/lzh/chinese/build.ts) as Kyoto + Legge works
// (corpora/lzh/chinese/legge.ts).
import type { LemmaState } from "../../../../packs/lzh/build/state";
import { buildLegge } from "../legge";
import { BOOKS, leggeFile } from "./sources";

export const build = (state: LemmaState) =>
  buildLegge("mencius", BOOKS.map((book) => ({ slug: book.slug, kyotoDoc: book.kyotoDoc, legge: leggeFile(book.slug), keyStem: `${book.code}-`, chapters: book.chapters })), state);
