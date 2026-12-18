// Pinned sources for the Tkachev collection. Each file is checked against its SHA-256 on fetch and build.
//
// Russian text: P. N. Tkachev's articles from the émigré journal Набат (Geneva, 1875–1876), pinned to Russian
// Wikisource revisions (public domain). Wikisource imported them from az.lib.ru, which transcribed Ткачев П. Н.,
// Избранное (Moscow: ROSSPEN, 2010), itself reprinting the Soviet editions: Избранные сочинения на социально-
// политические темы (Moscow, 1932–1937) for «Наши иллюзии» and «Революционеры-реакционеры», and Сочинения в двух
// томах (Moscow, 1975–1976) for the programme and «Народ и революция». The modern editors' commentary on the page is
// not used; transcription slips are corrected in corpus.ts (works[].fixes).
//
// Lemmas and morphology: UDPipe 2 (russian-syntagrus-ud-2.17-251125, CC BY-NC-SA 4.0), vendored per work under
// data/conllu/ and pinned by SHA-256 below.
//
// Dictionary: Wiktionary's Russian entries (CC BY-SA 4.0 / GFDL) extracted from kaikki.org into
// packs/rus/data/wiktionary.jsonl (`READER=<id> bun run fetch --kaikki` regenerates it from the current dump).

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  "nabat.wiki": [
    "https://ru.wikisource.org/w/index.php?title=%C2%AB%D0%9D%D0%B0%D0%B1%D0%B0%D1%82%C2%BB%20%28%D0%A2%D0%BA%D0%B0%D1%87%D0%B5%D0%B2%29&oldid=5327312&action=raw",
    "03742ace8c68a34c55e1183647bcc2a30abc6f221984fb66a3d72c2857a7d7ec",
  ],
  "our-illusions.wiki": [
    "https://ru.wikisource.org/w/index.php?title=%D0%9D%D0%B0%D1%88%D0%B8%20%D0%B8%D0%BB%D0%BB%D1%8E%D0%B7%D0%B8%D0%B8%20%28%D0%A2%D0%BA%D0%B0%D1%87%D0%B5%D0%B2%29&oldid=5327318&action=raw",
    "49c4b3a2a5348af78e2d47824d08053268449aac8d6424e9161de828ea8b2165",
  ],
  "people-and-revolution.wiki": [
    "https://ru.wikisource.org/w/index.php?title=%D0%9D%D0%B0%D1%80%D0%BE%D0%B4%20%D0%B8%20%D1%80%D0%B5%D0%B2%D0%BE%D0%BB%D1%8E%D1%86%D0%B8%D1%8F%20%28%D0%A2%D0%BA%D0%B0%D1%87%D0%B5%D0%B2%29&oldid=5327317&action=raw",
    "84058a43c1afe2c76ad15a26ed56049e3605227b1a5b2b6aa90a61f34113f0a1",
  ],
  "revolutionaries-reactionaries.wiki": [
    "https://ru.wikisource.org/w/index.php?title=%D0%A0%D0%B5%D0%B2%D0%BE%D0%BB%D1%8E%D1%86%D0%B8%D0%BE%D0%BD%D0%B5%D1%80%D1%8B-%D1%80%D0%B5%D0%B0%D0%BA%D1%86%D0%B8%D0%BE%D0%BD%D0%B5%D1%80%D1%8B%20%28%D0%A2%D0%BA%D0%B0%D1%87%D0%B5%D0%B2%29&oldid=5327321&action=raw",
    "f35b407a06f9f5669b05aff673b9ce50a408844b7e838be50adef8bc7d2e501a",
  ],
};

/** Work slug → SHA-256 of data/conllu/<slug>.conllu. */
export const CONLLU_SHA: Readonly<Record<string, string>> = {
  "nabat-programme": "35786dbcf855a141d37eba5b5816ae4097a098754f6e16202626759a4d34490f",
  "our-illusions": "ce2f6395d60d9b1cc09addc089dc38ff24ca71de128ce6b0912dfad1e4c6fb38",
  "people-and-revolution": "21bb714f27fd371287fdc6ae6fd75f6b57829c991e17bf49852278d737d97a01",
  "revolutionaries-reactionaries": "4239f6a20ab5a6b44a751ce3b058ce7584703482b85e685b5c66f7d912c261f8",
};
