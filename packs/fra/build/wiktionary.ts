// The French Wiktionary extract all of the pack's readers share (data/wiktionary.jsonl): kaikki.org's French entries for
// the lemmas of every reader the registry lists for the pack, which fetch.ts of each reader exports as
// `wiktionaryKeys()` (scripts/core/fetch.ts sharedWiktionaryKeys). The builds read it, checked against its pin.
import { join } from "node:path";
import { keepWiktionary, sharedWiktionaryKeys } from "../../../scripts/core/fetch";
import { readPinned } from "../../../scripts/core/pins";
import { fold } from "../spelling";

export const WIKTIONARY = join(import.meta.dir, "..", "data", "wiktionary.jsonl");
/** SHA-256 of the extract (updated after `READER=<id> bun run fetch --kaikki`). */
export const WIKTIONARY_SHA = "fb47da2150eb1aaa26716529f4533b5d43b8fd5075caf32c34c393f661c4ddce";
const KAIKKI_URL = "https://kaikki.org/dictionary/French/kaikki.org-dictionary-French.jsonl";

/** The extract's text, after its bytes are checked against the pin. */
export const readWiktionary = (): Promise<string> => readPinned(WIKTIONARY, WIKTIONARY_SHA, "packs/fra/data/wiktionary.jsonl");

/** What a reader's fetch.ts calls: checks the extract against its pin, or with `rewrite` rewrites it from kaikki.org's current dump. */
export const keepExtract = (rewrite: boolean, force: boolean): Promise<void> =>
  keepWiktionary({
    reader: "fra",
    path: WIKTIONARY,
    sha: WIKTIONARY_SHA,
    url: KAIKKI_URL,
    language: "French",
    fold,
    keys: () => sharedWiktionaryKeys("fra"),
  }, rewrite, force);
