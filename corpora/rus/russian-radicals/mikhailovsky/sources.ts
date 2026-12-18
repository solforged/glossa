// Pinned sources for the Mikhailovsky collection. Each file is checked against its SHA-256 on fetch and build.
//
// Russian text: N. K. Mikhailovsky, «Герои и толпа» (1882, originally published in Отечественные записки, Nos. 1, 2, 5),
// pinned to Russian Wikisource revision 5769211 (derived from az.lib.ru, public domain).
//
// Lemmas and morphology: UDPipe 2 (russian-syntagrus-ud-2.17-251125, CC BY-NC-SA 4.0), vendored per section under
// data/conllu/ and pinned by SHA-256 below.
//
// Dictionary: Wiktionary's Russian entries (CC BY-SA 4.0 / GFDL) extracted from kaikki.org into
// packs/rus/data/wiktionary.jsonl (`READER=<id> bun run fetch --kaikki` regenerates it from the current dump).

import { join } from "node:path";
import { collectionCache } from "../common";

/** The collection's cache directory and its vendored data. */
export const CACHE = collectionCache("mikhailovsky");
export const DATA = join(import.meta.dir, "data");

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  "geroi-i-tolpa.wiki": [
    "https://ru.wikisource.org/w/index.php?title=%D0%93%D0%B5%D1%80%D0%BE%D0%B8%20%D0%B8%20%D1%82%D0%BE%D0%BB%D0%BF%D0%B0%20%28%D0%9C%D0%B8%D1%85%D0%B0%D0%B9%D0%BB%D0%BE%D0%B2%D1%81%D0%BA%D0%B8%D0%B9%29&oldid=5769211&action=raw",
    "b1f647177f678ede15d369d4f136d1ba2cc74cd21719744da6933cf07084639e",
  ],
};

/** Vendored CoNLL-U section files → SHA-256. */
export const CONLLU_SHA: Readonly<Record<string, string>> = {
  s1: "6635e7fa2ced70893b995a74310d0b0c37eede69db852f666100e32a9a5e4b93",
  s2: "968ecc4acc36b95cdfbdc55364ee9b1dfadf85ff49093e4cb1b9851d4eeb6d21",
  s3: "cc81feadcbe9ee7f1ece0acacc85a4fe20ef96c7094dd1563f46e0cf813b74d5",
  s4: "4f65f3c5d34ed2f024574546b3b7cd10e615ef454a9ecf54d8b3a35b0b82544f",
  s5: "5c108776b63fb3d1077f54d5a9353df3e8ba8c13cb461b21505e95897d6dacca",
  s6: "6fde81d28f064ca2d1cc11ac49af5f4f62b9e3b21099f57ae372462b15f1e293",
  s7: "f094e753d40552255d864a408f8afff1666763650d7e6896ce2c373867a7f0d9",
  s8: "a8ce0fd6221188f41c4153a7890376a7cf0d14dc05749890968bbdc7ffb5d285",
  s9: "bbaf61b3b1a3e8daec766da80a6c4d6770d0b055152df4f621274bddd5080931",
  s10: "2e3a92c7d7a7a70f498b628097afd1ccfa710c3cb01bec763b90e2f066c0a5bf",
};
