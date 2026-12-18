// Rewrites the pin block of sources.ts: each text's review units in reading order (data/<text>/units.json) and the
// SHA-256 of every data/<text>/units.json, data/<text>/conllu/<unit>.conllu and of data/wiktionary.json. Run it after a
// reviewed CoNLL-U file is copied in or the units or the Wiktionary extract change; fetch.ts and the build throw on a
// file that no longer matches. It does not hash data/<text>/en: the English is checked row by row against units.json.
//
//   bun corpora/muqaddimah/tools/pins.ts
import { join } from "node:path";
import { sha256 } from "../../../../../scripts/core/pins";
import { TEXT_IDS } from "../sources";

const DATA = join(import.meta.dir, "..", "data");
const SOURCES = join(import.meta.dir, "..", "sources.ts");

const bytes = async (path: string): Promise<Uint8Array> => new Uint8Array(await Bun.file(path).arrayBuffer());
const q = (value: string): string => JSON.stringify(value);

const units: string[] = [];
const conllu: string[] = [];
const unitsSha: string[] = [];
let count = 0;
for (const text of TEXT_IDS) {
  const unitsBytes = await bytes(join(DATA, text, "units.json"));
  const parsed: { units: { id: string }[] } = JSON.parse(new TextDecoder().decode(unitsBytes));
  const ids = parsed.units.map((unit) => unit.id);
  units.push(`  ${q(text)}: [${ids.map(q).join(", ")}],`);
  unitsSha.push(`  ${q(text)}: ${q(sha256(unitsBytes))},`);
  for (const id of ids) conllu.push(`  ${q(`${text}/${id}`)}: ${q(sha256(await bytes(join(DATA, text, "conllu", `${id}.conllu`))))},`);
  count += ids.length;
}

const block = `// <pins:begin>
/** Each text's review units, in reading order (data/<text>/units.json). */
export const UNITS: Readonly<Record<TextId, readonly string[]>> = {
${units.join("\n")}
};

/** SHA-256 of data/<text>/conllu/<unit>.conllu, by "<text>/<unit>". */
export const CONLLU_SHA: Readonly<Record<string, string>> = {
${conllu.join("\n")}
};

/** SHA-256 of data/<text>/units.json. */
export const UNITS_SHA: Readonly<Record<TextId, string>> = {
${unitsSha.join("\n")}
};

/** SHA-256 of data/wiktionary.json. */
export const WIKTIONARY_SHA = ${q(sha256(await bytes(join(DATA, "wiktionary.json"))))};
// <pins:end>`;

const text = await Bun.file(SOURCES).text();
const begin = text.indexOf("// <pins:begin>");
const end = text.indexOf("// <pins:end>");
if (begin < 0 || end < begin) throw new Error("sources.ts has no pin block (// <pins:begin> … // <pins:end>)");
await Bun.write(SOURCES, text.slice(0, begin) + block + text.slice(end + "// <pins:end>".length));
console.log(`pinned ${count} units of ${TEXT_IDS.length} texts`);
