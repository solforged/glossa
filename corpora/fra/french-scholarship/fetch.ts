// Checks the pinned French source TSVs and vendored CoNLL-U files for Fustel and Sorel and the shared French
// Wiktionary extract (packs/fra/build/wiktionary.ts).
import { FRENCH } from "../../../packs/fra/build/reader";
import { checkPinned as checkFustel, wiktionaryKeys as fustelKeys } from "./fustel/fetch";
import { checkPinned as checkSorel, wiktionaryKeys as sorelKeys } from "./sorel/fetch";

export async function wiktionaryKeys(): Promise<Set<string>> {
  const keys = await fustelKeys();
  for (const key of await sorelKeys()) keys.add(key);
  return keys;
}

async function main(): Promise<void> {
  const force = process.argv.includes("--force");
  await checkFustel(force);
  await checkSorel(force);
  await FRENCH.keepExtract(process.argv.includes("--kaikki"), force);
}

if (import.meta.main) void main();
