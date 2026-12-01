// Dumps the parsed sentences of a Stanza collection's Wikisource text as TSV for packs/lzh/build/tag.py:
//   bun corpora/lzh/chinese/tools/dump.ts <daodejing|zhuangzi|hanfeizi> > sents.tsv
//   slug <TAB> row <TAB> continues(0|1) <TAB> sentIndex <TAB> punctuatedText
import { splitSentences } from "../../../../packs/lzh/build/stanza";
import { COLLECTION as DAODEJING } from "../daodejing/build";
import { COLLECTION as HANFEIZI } from "../hanfeizi/build";
import { COLLECTION as ZHUANGZI } from "../zhuangzi/build";

const collection = [DAODEJING, ZHUANGZI, HANFEIZI].find((c) => c.id === process.argv[2]);
if (!collection) throw new Error("usage: bun corpora/lzh/chinese/tools/dump.ts <daodejing|zhuangzi|hanfeizi>");
for (const slug of collection.works) {
  for (const row of await collection.rows(slug)) {
    splitSentences(row.text).forEach((sent, idx) => {
      console.log([slug, String(row.index), row.continues ? "1" : "0", String(idx + 1), sent].join("\t"));
    });
  }
}
