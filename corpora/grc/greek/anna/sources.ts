// Pinned sources of Anna Komnene's Alexiad in the Ancient Greek reader. Each file is checked against its SHA-256 after
// download, and the annotation kept in data/ when the build reads it.
//
// First1KGreek (Open Greek and Latin, CC BY-SA 4.0): the Greek of August Reifferscheid's Teubner text, Annae Comnenae
// Porphyrogenitae Alexias (Leipzig, 1884; public domain), 1st1K-grc2, a corrected OCR transcription.
//
// English Wikisource (CC BY-SA 4.0): Elizabeth A. S. Dawes's translation, The Alexiad of the Princess Anna Comnena
// (London: Kegan Paul, 1928; public domain), one page per book, each pinned to a revision.
//
// No annotation of the Alexiad exists: tools/tag.ts makes one into data/. UDPipe 2's Ancient Greek model, trained on the
// Perseus treebank (CC BY-NC-SA 4.0), tags the printed words; where its lemma is no dictionary's headword, the form's
// lemma in CLTK's table of Morpheus analyses (MIT) takes its place, if a dictionary has that one.
export const FIRST1K_COMMIT = "ed91552c52530c8f5a3ddf2dd767e899372a804c";
export const UDPIPE_MODEL = "ancient_greek-perseus-ud-2.17-251125";
const CLTK_COMMIT = "ecd31964c7db7914b4b24f5fe91af8d945ea3457";

/** The books the reader has: the First1K file's book (<div subtype="book" n>), Dawes's Wikisource page and its revision. */
export const BOOKS = [
  { book: "praef", page: "The Alexiad/Preface", oldid: 13918436, sha: "52479b74b9e15ec969f485c425ddff2250a978416e0e080f4ab6466913b344da" },
  { book: "1", page: "The Alexiad/Book I", oldid: 15481465, sha: "22898475b68bd91ce94fb541859bd3221528fac69c97bcfa81e1a29a74abc637" },
  { book: "2", page: "The Alexiad/Book II", oldid: 13918439, sha: "a2a446551a2d85f0360301161fadd0754f348dcf4f9fd3067f76170e5e6f6cd6" },
  { book: "3", page: "The Alexiad/Book III", oldid: 13918440, sha: "3e73bddcd3cda5aec23cee93b0e763327a935d2a9df54c3b295a411815f1b2a9" },
  { book: "4", page: "The Alexiad/Book IV", oldid: 13918441, sha: "e0dee9144b655bebe3831b62c8f028941057ed6a087507b17dccdbc8187ee896" },
  { book: "5", page: "The Alexiad/Book V", oldid: 13918442, sha: "da2b192d1b4df61326a5436cc2e59e7969ce0600fcbd32090a94f702331cb3b7" },
  { book: "6", page: "The Alexiad/Book VI", oldid: 13918444, sha: "9ee74054973dd8dfd0f9de88b381810457826da755812eb3af82a991615295a5" },
  { book: "7", page: "The Alexiad/Book VII", oldid: 13918445, sha: "a3c8e072f40f8f8c38ca205887bb9c42befae30b45edb957a1c265e0767b8099" },
  { book: "8", page: "The Alexiad/Book VIII", oldid: 13918446, sha: "e21adcfd86d74443844ce37fa8b5d2408c150b1198c2b7bd6beb14944d4c8c3f" },
  { book: "9", page: "The Alexiad/Book IX", oldid: 13918448, sha: "89b4ed7e26d70ecb43e6afc7139290b7641b9ee760e74ae356a459af636deaf6" },
  { book: "10", page: "The Alexiad/Book X", oldid: 13918449, sha: "6a07c737a81a35247555d05c919c56e3d368d7c71cd38ffddb76ac04036de514" },
  { book: "11", page: "The Alexiad/Book XI", oldid: 13918450, sha: "2adc300aa95651f6a1228cacbca8102fe76be1a08d14045c3cfc3acc6f98d520" },
  { book: "12", page: "The Alexiad/Book XII", oldid: 13918451, sha: "2a89488140e93d6b33529160d8f5846e007c4bd037bcf99af15bb183b2fe37fc" },
] as const;
export type BookId = (typeof BOOKS)[number]["book"];

export const GREEK_FILE = "greek.xml";
/** Dawes's English of a book, under the cache. */
export const englishFile = (book: BookId): string => `dawes/${book}.txt`;

const WIKISOURCE = "https://en.wikisource.org/w/index.php";
export const wikisourceUrl = (page: string, oldid: number): string =>
  `${WIKISOURCE}?title=${encodeURIComponent(page.replaceAll(" ", "_"))}&oldid=${oldid}&action=raw`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [GREEK_FILE]: [
    `https://raw.githubusercontent.com/OpenGreekAndLatin/First1KGreek/${FIRST1K_COMMIT}/data/tlg2703/tlg001/tlg2703.tlg001.1st1K-grc2.xml`,
    "c96eccfae89c7714e5ddaa9c844764909fee9f7f59bc3e2740f65f32b5cc5533",
  ],
  ...Object.fromEntries(BOOKS.map(({ book, page, oldid, sha }) => [englishFile(book), [wikisourceUrl(page, oldid), sha]])),
};

/** CLTK's form → lemma table, drawn from Morpheus's analyses: tools/tag.ts alone reads it, so the fetch leaves it out. */
export const MORPHEUS_TABLE = {
  file: "cltk-lemmata.py",
  url: `https://raw.githubusercontent.com/cltk/grc_models_cltk/${CLTK_COMMIT}/lemmata/greek_lemmata_cltk.py`,
  sha: "c360263c61464741a710614a83d4931ec36372bf02772878974b793e022c99cd",
} as const;

/** SHA-256 of each work's annotation, data/<slug>.conllu, as tools/tag.ts wrote it. */
export const CONLLU_SHA: Readonly<Record<string, string>> = {
  "alexiad-prologue": "542b6b34a890470b8794e76a5849f9a25fd97c7f8e08b2a0186ea33b6b299259",
  "alexiad-1": "71fa381044e5267c828436f3459dfd0d612fe41b9dd8fb35a7ea6e6c415e196a",
  "alexiad-2": "abc9235fa87e791a0506169f29b10b5f276d726ddccadf455d4576a9d0de053e",
  "alexiad-3": "160ef0dce0cc28d13946c24be3a0386766e281e895b0a0da5bd439e416009666",
  "alexiad-4": "af7fb82d9939a0d1e63c3f8baada257c51173cf5f9f6e7a411849ea7c340b382",
  "alexiad-5": "2e1a4f94f5233856905b0874573dfe5f48231e833767a8a0633e828b66c12222",
  "alexiad-6": "a2bbf1754e5a34eaf911afe464db4d5f6b8973af6373016d765cd5fc44e392af",
  "alexiad-7": "715de47b84f8a3e89b7e78a86a897b73bafef1a7b3e4b1ef5fb912819cae8407",
  "alexiad-8": "5148e1a33da936e66867a108ce82fc30a1639f996777a02a88e66863ba20e18f",
  "alexiad-9": "c667b5c4d6a7f71fd4040270a1472b8772f16e80c919395b8497c68714b7d9a8",
  "alexiad-10": "eb740bc0825cb2b2ea8aff0540c37700aaf39d70a13179f8afc6110c00f31d29",
  "alexiad-11": "9b8522300053bd0d53f2f7c0a0cb804999b2b28a6f6126c6709d170062f990de",
  "alexiad-12": "59c518c65f3a92de6c9aad89f8722ae056f8cc0684295577020429262de66477",
};
