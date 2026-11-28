// Reads the Old English entries of English Wiktionary as kaikki.org extracts them (scripts/core/wiktionary.ts): the
// fallback for lemmas Bosworth–Toller lacks and for proper names. Headwords in the file are unmarked ("halig");
// the entry's head template gives the scholarly form ("hāliġ"), which is shown without the dots over c and g so
// that it spells like the rest of the reader (hālig).
import { Wiktionary as Entries } from "../../../scripts/core/wiktionary";
import { fold } from "../spelling";

/** Without the dots over c and g that Wiktionary writes (ċ, ġ); length marks stay. */
const undot = (text: string): string => text.normalize("NFD").replace(/\u0307/gu, "").normalize("NFC");

export class Wiktionary extends Entries {
  constructor(jsonl: string) {
    super(jsonl, { fold, display: undot });
  }
}
