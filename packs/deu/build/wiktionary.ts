// The German Wiktionary extract all of the pack's readers share (data/wiktionary.jsonl): kaikki.org's German entries for
// the lemmas of every reader the registry lists for the pack, which fetch.ts of each reader exports as
// `wiktionaryKeys()` (scripts/core/fetch.ts sharedWiktionaryKeys). The builds read it, checked against its pin.
import { join } from "node:path";
import { keepWiktionary, sharedWiktionaryKeys } from "../../../scripts/core/fetch";
import { readPinned } from "../../../scripts/core/pins";
import { fold } from "../spelling";

export const WIKTIONARY = join(import.meta.dir, "..", "data", "wiktionary.jsonl");
/** SHA-256 of the extract (updated after `READER=<id> bun run fetch --kaikki`). */
export const WIKTIONARY_SHA = "fa4ce8618294856f7571e5fab5716c55981f381f39a554ce413f653f6d89d769";
const KAIKKI_URL = "https://kaikki.org/dictionary/German/kaikki.org-dictionary-German.jsonl";

/** The extract's text, after its bytes are checked against the pin. */
export const readWiktionary = (): Promise<string> => readPinned(WIKTIONARY, WIKTIONARY_SHA, "packs/deu/data/wiktionary.jsonl");

/** What a reader's fetch.ts calls: checks the extract against its pin, or with `rewrite` rewrites it from kaikki.org's current dump. */
export const keepExtract = (rewrite: boolean, force: boolean): Promise<void> =>
  keepWiktionary({
    reader: "deu",
    path: WIKTIONARY,
    sha: WIKTIONARY_SHA,
    url: KAIKKI_URL,
    language: "German",
    fold,
    keys: () => sharedWiktionaryKeys("deu"),
  }, rewrite, force);
