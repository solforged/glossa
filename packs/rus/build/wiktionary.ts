// The Russian Wiktionary extract all of the pack's readers share (data/wiktionary.jsonl): kaikki.org's Russian entries for
// the lemmas of every reader the registry lists for the pack, which fetch.ts of each reader exports as
// `wiktionaryKeys()` (scripts/core/fetch.ts sharedWiktionaryKeys). The builds read it, checked against its pin.
import { join } from "node:path";
import { keepWiktionary, sharedWiktionaryKeys } from "../../../scripts/core/fetch";
import { readPinned } from "../../../scripts/core/pins";
import { fold } from "../spelling";

export const WIKTIONARY = join(import.meta.dir, "..", "data", "wiktionary.jsonl");
/** SHA-256 of the extract (updated after `READER=<id> bun run fetch --kaikki`). */
export const WIKTIONARY_SHA = "a44bece3c0035958ef0c01de3d8b39f5242b0a9431a3a2007775e3c9329644c4";
const KAIKKI_URL = "https://kaikki.org/dictionary/Russian/kaikki.org-dictionary-Russian.jsonl";

/** The extract's text, after its bytes are checked against the pin. */
export const readWiktionary = (): Promise<string> => readPinned(WIKTIONARY, WIKTIONARY_SHA, "packs/rus/data/wiktionary.jsonl");

/** What a reader's fetch.ts calls: checks the extract against its pin, or with `rewrite` rewrites it from kaikki.org's current dump. */
export const keepExtract = (rewrite: boolean, force: boolean): Promise<void> =>
  keepWiktionary({
    reader: "rus",
    path: WIKTIONARY,
    sha: WIKTIONARY_SHA,
    url: KAIKKI_URL,
    language: "Russian",
    fold,
    keys: () => sharedWiktionaryKeys("rus"),
  }, rewrite, force);
