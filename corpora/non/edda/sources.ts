// Pinned sources for the Eddas. Both fetch and build check these SHA-256s.
//
// Poetic Edda (Old Norse): Eddukvæði electronic edition (EAE, 2024), CC BY-SA 4.0, plus Sophus Bugge's 1867
// transcriptions (etext.old.no) for poems outside Codex Regius.
// Poetic Edda (English): Henry Adams Bellows 1923 (Project Gutenberg #73533, public domain).
// Prose Edda: Icelandic Wikisource (Guðni Jónsson text) and Arthur Gilchrist Brodeur 1916 (English Wikisource).
// Sagas: Brennu-Njáls saga from the Saga Corpus of the Árni Magnússon Institute (CC BY 4.0, via the CLARIN-IS
// repository) and Sir George Dasent's translation of 1861 (Project Gutenberg #17919, public domain).
// Dictionaries: Zoëga's Concise Dictionary of Old Icelandic and Cleasby–Vigfusson (public domain, stscoundrel JSON
// exports), and Wiktionary's Old Norse entries via kaikki.org (CC BY-SA 4.0). Live exports and rolling dumps are
// pinned to the snapshot this build was verified against.

import { sha256 } from "../../../scripts/core/pins";

const ws = (host: string, title: string, revision: number, action: "render" | "raw") =>
  `https://${host}/w/index.php?title=${encodeURIComponent(title)}&oldid=${revision}&action=${action}`;

const BRODEUR = "The Prose Edda (1916 translation by Arthur Gilchrist Brodeur)";

/**
 * Cache path under .cache/sources/ → [URL, SHA-256], or [URL of a zip archive, SHA-256 of its member, member]. Brodeur
 * hashes exclude HTML comments (see pinnedPart).
 */
export const SOURCES: Readonly<Record<string, readonly [url: string, sha256: string, member?: string]>> = {
  // Poetic Edda, Old Norse: Eddukvæði electronic edition (EAE, 2024), CC BY-SA 4.0
  "eae/codex-regius.xml": [
    "https://menotag.ku.dk/q?o=menotageditionxmldownload&id=7&type=orig",
    "17d14773e6cc51573bf8918540e68bac16fb23ccbd77dab23d7caa494890f318",
  ],
  "eae/menota-entities.txt": [
    "https://www.menota.org/menota-entities.txt",
    "12e56c0474517d1bd650902fbb145671b743e02f39c30958311784a8ceabbf78",
  ],
  // Poetic Edda, Old Norse, poems outside Codex Regius: Sophus Bugge 1867 (transcription by Tor Gjerde)
  "bugge/vegtams.html": [
    "https://etext.old.no/Bugge/vegtams.html",
    "824b3d8d374fa61ebad7a3f95f63a16888fb35e5df7883259d9f8dfc3b22d360",
  ],
  "bugge/rigstula.html": [
    "https://etext.old.no/Bugge/rigstula.html",
    "758fd09a44d6188970f45dfc7ffb178f929ab36eebbb7706cece63d29bf89b10",
  ],
  "bugge/hyndlu.html": [
    "https://etext.old.no/Bugge/hyndlu.html",
    "ad3125956938774850f5f0534cd2b68d6f7148a5a3a9b0a6827419c482af3c89",
  ],
  "bugge/svipdag1.html": [
    "https://etext.old.no/Bugge/svipdag/svipdag1.html",
    "77a80c06eca4406504aa9d6aea68aec6f2f81d2b7df75135752e8a6d1216a5f9",
  ],
  "bugge/svipdag2.html": [
    "https://etext.old.no/Bugge/svipdag/svipdag2.html",
    "82cebda416b221c5a9122536d30beda0476d1654a9d545c1735269d950f5e8bf",
  ],
  "bugge/grotta.html": [
    "https://etext.old.no/Bugge/grotta.html",
    "e33a9be0c7ade01f286ad3e003830aa512af2d9a24e96f56f531c2b18982be1e",
  ],
  "bugge/sigrdrif.html": [
    "https://etext.old.no/Bugge/sigrdrif.html",
    "7bab8698037db488c886eec8055cc40b6504911842b270f265e8710b3539afa8",
  ],
  // Poetic Edda, English: Henry Adams Bellows 1923 (Project Gutenberg #73533)
  "bellows/bellows.html": [
    "https://www.gutenberg.org/files/73533/73533-h/73533-h.htm",
    "942078b203759b45288479fa48942b243cf9e827d8e9831f800ee2d4cb5406cc",
  ],
  // Prose Edda, Old Norse: Icelandic Wikisource (Guðni Jónsson text via Heimskringla.no)
  "snorra/prologus.wiki": [
    ws("is.wikisource.org", "Snorra Edda/Prologus", 26127, "raw"),
    "ea9688a1c26bd517a5249a7c3f3d48eb1ac32209f5a9fae8b86fb2446562c808",
  ],
  "snorra/gylfaginning.wiki": [
    ws("is.wikisource.org", "Snorra Edda/Gylfaginning", 26124, "raw"),
    "d100e8ebfa8f135b4237e20d5e60cda4d9590755460fffb365be0436488b1cf1",
  ],
  "snorra/skaldskaparmal.wiki": [
    ws("is.wikisource.org", "Snorra Edda/Skáldskaparmál", 26129, "raw"),
    "cfe15e5b6371455504ee897fc510060ed64679472c8ebc1bdc3b6ddbf6497945",
  ],
  "snorra/hattatal.wiki": [
    ws("is.wikisource.org", "Snorra Edda/Háttatal", 26125, "raw"),
    "fd78cab831533beb68238a2652f5a13321b5b1a0fe9da031de6eb8483c9bc5cb",
  ],
  // Prose Edda, English: Arthur Gilchrist Brodeur 1916 (English Wikisource)
  "brodeur/prologue.html": [
    ws("en.wikisource.org", `${BRODEUR}/Prologue`, 13241035, "render"),
    "e88673b1fe19ce7984101800ae3c7f60e6328399781a1508821e902570bc254b",
  ],
  "brodeur/gylfaginning.html": [
    ws("en.wikisource.org", `${BRODEUR}/Gylfaginning`, 13242260, "render"),
    "382427f0be811118be438a64b37804cc5d45392d3d135ae183f990d36384ef93",
  ],
  "brodeur/skaldskaparmal.html": [
    ws("en.wikisource.org", `${BRODEUR}/Skáldskaparmál`, 13284439, "render"),
    "175113df8ecb13337992343f19e896837343a846e9401f76a66b6eb343660163",
  ],
  // Sagas
  "sagas/njala.xml": [
    "https://repository.clarin.is/repository/xmlui/bitstream/handle/20.500.12537/32/Saga%20Corpus.zip?sequence=1&isAllowed=y",
    "e301d141aa1b8c2223a0b156c0b1aee9a2d9908a7297f9ac58d3bd2c0f6eafb7",
    "Saga Corpus/F04.xml",
  ],
  "sagas/njala-dasent.txt": [
    "https://www.gutenberg.org/cache/epub/17919/pg17919.txt",
    "6d1fc58dfb48447c29f7a6804a92d9d60a1e6bd14fd17267a9a72b3e51c0def1",
  ],
  // Dictionaries
  "lex/zoega.json": [
    "https://raw.githubusercontent.com/stscoundrel/old-icelandic-zoega/73da269410f0ee6f3d98c2eb1cb253ad073b2880/json/zoega.json",
    "286cfcec43b8124d65b1c8992a6f1f92ebeb8b1d1a863d85816c00615aba60b3",
  ],
  "lex/cleasby-vigfusson.json": [
    "https://raw.githubusercontent.com/stscoundrel/cleasby-vigfusson-dictionary/fbe9217fb61f9b46f2f95f422d5320519e2d2024/json/cleasby-vigfusson-no-markup.json",
    "d0225cd6c11dd0ce559e90771c4cc49eddb44359e61eb251638a07f6e4788bd8",
  ],
  "lex/wiktionary-non.jsonl": [
    "https://kaikki.org/dictionary/Old%20Norse/kaikki.org-dictionary-OldNorse.jsonl",
    "3d661ea0667ef3954a2df3d0726196f41b9f9d1458b9d3fe4dbaafb29bb3246b",
  ],
};

/**
 * The part of a source its pin covers. MediaWiki emits fresh cache timestamps and timing reports in HTML comments even
 * for the very same revision, so Brodeur's pins are of the comment-free HTML; all other inputs are byte-exact.
 */
export function pinnedPart(rel: string, bytes: Uint8Array): Uint8Array {
  return rel.startsWith("brodeur/") ? new TextEncoder().encode(
    new TextDecoder("utf-8", { fatal: true }).decode(bytes).replace(/<!--[\s\S]*?-->/g, ""),
  ) : bytes;
}

/** A source's bytes as the build reads them (see pinnedPart), after they are checked against the pin. */
export function checkedSource(rel: string, bytes: Uint8Array): Uint8Array {
  const body = pinnedPart(rel, bytes);
  const expected = SOURCES[rel]?.[1];
  const actual = sha256(body);
  if (actual !== expected) throw new Error(`${rel}: SHA-256 ${actual}, expected ${expected ?? "(no pin)"}`);
  return body;
}
