// Rewrites the pin block of sources.ts: the SHA-256 of every data/conllu/<section>.conllu and of data/wiktionary.jsonl.
// Run it after a corrected CoNLL-U file is copied in or `fetch.ts --kaikki` rewrites the extract; fetch.ts and the build
// throw on a file that no longer matches.
//
//   bun corpora/shahnameh/tools/pins.ts
import { join } from "node:path";
import { sha256 } from "../../../../../scripts/core/pins";
import { SECTIONS } from "../sources";

const DATA = join(import.meta.dir, "..", "data");
const SOURCES = join(import.meta.dir, "..", "sources.ts");

const hash = async (path: string): Promise<string> => JSON.stringify(sha256(new Uint8Array(await Bun.file(path).arrayBuffer())));

const conllu = [];
for (const section of SECTIONS) conllu.push(`  ${section}: ${await hash(join(DATA, "conllu", `${section}.conllu`))},`);

const block = `// <pins:begin>
/** SHA-256 of data/conllu/<section>.conllu. */
export const CONLLU_SHA: Readonly<Record<Section, string>> = {
${conllu.join("\n")}
};

/** SHA-256 of data/wiktionary.jsonl. */
export const WIKTIONARY_SHA = ${await hash(join(DATA, "wiktionary.jsonl"))};
// <pins:end>`;

const text = await Bun.file(SOURCES).text();
const begin = text.indexOf("// <pins:begin>");
const end = text.indexOf("// <pins:end>");
if (begin < 0 || end < begin) throw new Error("sources.ts has no pin block (// <pins:begin> … // <pins:end>)");
await Bun.write(SOURCES, text.slice(0, begin) + block + text.slice(end + "// <pins:end>".length));
console.log(`pinned ${SECTIONS.length} CoNLL-U files and the Wiktionary extract`);
