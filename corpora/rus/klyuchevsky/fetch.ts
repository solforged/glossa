// Downloads the pinned Wikisource pages (sources.ts) into .cache/sources/klyuchevsky and checks the vendored CoNLL-U and
// the Russian Wiktionary extract (packs/rus/build/wiktionary.ts); with --kaikki, rewrites the extract from kaikki.org's dump.
import { fetchWikisourceReader, wikisourceKeys } from "../../../scripts/core/wikisource-reader";
import { KLYUCHEVSKY } from "./corpus";

export const wiktionaryKeys = () => wikisourceKeys(KLYUCHEVSKY);

if (import.meta.main) void fetchWikisourceReader(KLYUCHEVSKY, process.argv);
