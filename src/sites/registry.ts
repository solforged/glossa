// Sections of the library in the offline app's catalogue, each filtered on its own, and the shelves within them, each
// under its own heading; a shelf without a title has none. Keeping both as library-level metadata leaves reader URLs
// flat (#/<id>/) and lets readers move between shelves without breaking links or user state.
export const SECTIONS = [
  {
    id: "classics",
    title: "Classics",
    subtitle: "Epic, scripture, philosophy and poetry, from antiquity to Goethe",
    shelves: [
      { id: "greek-latin", title: "Greek & Latin" },
      { id: "germanic", title: "Norse & Germanic" },
      { id: "indian", title: "Indian" },
      { id: "chinese", title: "Chinese" },
      { id: "persian-arabic", title: "Persian & Arabic" },
      { id: "egyptian", title: "Egypt & Mesopotamia" },
      { id: "romance", title: "French, Italian & Spanish" },
    ],
  },
  {
    id: "bible",
    title: "The Bible",
    subtitle: "The Hebrew Bible and the New Testament in their original languages and their early translations",
    shelves: [{ id: "bible" }],
  },
  {
    id: "modern",
    title: "Modern",
    subtitle: "History, scholarship and political thought of the nineteenth and twentieth centuries",
    shelves: [
      { id: "history", title: "History", subtitle: "Historical writing in its original languages" },
      { id: "scholarship", title: "Classical Scholarship", subtitle: "Nineteenth-century scholarship on the ancient world" },
      {
        id: "left",
        title: "Marx & the Radical Left",
        subtitle: "Marxism, empiriomonism, proletarian culture, and revolutionary avant-garde",
      },
      {
        id: "conservative-revolution",
        title: "German Conservative Revolution",
        subtitle: "Nietzsche-adjacent and Weimar-era conservative radicalism",
      },
    ],
  },
] as const;

export type ShelfId = (typeof SECTIONS)[number]["shelves"][number]["id"];

/** Every language pack id mapped to its stored BCP-47 language code (matches `packs/<id>/index.ts`). */
export const PACK_CODES = {
  akk: "akk",
  ang: "ang",
  ara: "ar",
  chu: "cu",
  cop: "cop",
  deu: "de",
  egy: "egy-Latn",
  fas: "fa",
  fra: "fr",
  fro: "fro",
  gmh: "gmh",
  got: "got",
  grc: "grc",
  hbo: "hbo",
  ita: "it",
  lat: "la",
  lzh: "lzh-Hant",
  non: "non",
  osp: "osp",
  pli: "pi",
  rus: "ru",
  san: "sa-Latn",
} as const;

export type PackId = keyof typeof PACK_CODES;

const CODE_TO_PACK: Readonly<Record<string, PackId>> = Object.fromEntries(
  (Object.entries(PACK_CODES) as [PackId, string][]).flatMap(([id, code]) => [[id, id], [code, id]]),
);

/** Resolves either a pack id (`"lat"`) or a stored BCP-47 code (`"la"`) to its `PackId`. */
export function resolvePackId(idOrCode: string): PackId | undefined {
  return Object.hasOwn(CODE_TO_PACK, idOrCode) ? CODE_TO_PACK[idOrCode] : undefined;
}

// Every reader. A reader `id` lives in corpora/<pack>/<id>/ (site.ts, build.ts, fetch.ts) and reads its language through
// packs/<pack>/. READER picks the reader for the data build (scripts/run.ts); scripts/pack.ts packs every built one.
export const READERS = {
  greek: { pack: "grc", shelf: "greek-latin" },
  latin: { pack: "lat", shelf: "greek-latin" },
  "latin-prose": { pack: "lat", shelf: "greek-latin" },
  edda: { pack: "non", shelf: "germanic" },
  oldenglish: { pack: "ang", shelf: "germanic" },
  nibelungen: { pack: "gmh", shelf: "germanic" },
  german: { pack: "deu", shelf: "germanic" },
  sanskrit: { pack: "san", shelf: "indian" },
  pali: { pack: "pli", shelf: "indian" },
  chinese: { pack: "lzh", shelf: "chinese" },
  persian: { pack: "fas", shelf: "persian-arabic" },
  arabic: { pack: "ara", shelf: "persian-arabic" },
  egyptian: { pack: "egy", shelf: "egyptian" },
  akkadian: { pack: "akk", shelf: "egyptian" },
  italian: { pack: "ita", shelf: "romance" },
  oldfrench: { pack: "fro", shelf: "romance" },
  spanish: { pack: "osp", shelf: "romance" },
  // The Bible: the originals, then the translations in the order they were made.
  tanakh: { pack: "hbo", shelf: "bible" },
  "greek-bible": { pack: "grc", shelf: "bible" },
  coptic: { pack: "cop", shelf: "bible" },
  gothic: { pack: "got", shelf: "bible" },
  vulgate: { pack: "lat", shelf: "bible" },
  slavonic: { pack: "chu", shelf: "bible" },
  "french-history": { pack: "fra", shelf: "history" },
  klyuchevsky: { pack: "rus", shelf: "history" },
  altertum: { pack: "deu", shelf: "scholarship" },
  "french-scholarship": { pack: "fra", shelf: "scholarship" },
  marx: { pack: "deu", shelf: "left" },
  "russian-radicals": { pack: "rus", shelf: "left" },
  gcr: { pack: "deu", shelf: "conservative-revolution" },
} as const satisfies Readonly<Record<string, { pack: PackId; shelf: ShelfId }>>;

export type ReaderId = keyof typeof READERS;

/**
 * Views of a reader by their route segment, #/<reader>/<view> (app/src/main.ts), with the old addresses that redirect
 * (lexicon to glossary, words and study to the language's pages). #/<reader>/<collection> opens a collection's page,
 * so no collection id may be one of these.
 */
export const READER_VIEWS: readonly string[] = ["read", "glossary", "lemma", "search", "forms", "lexicon", "study", "words"];

/**
 * Readers that became a collection of another: the app sends their old #/<id>/ addresses to the new reader
 * (app/src/main.ts) and moves their saved data and installed packs over (app/src/db.worker.ts).
 */
export const MOVED: Readonly<Record<string, { reader: ReaderId; collection: string }>> = {
  aeneid: { reader: "latin", collection: "vergil" },
  horace: { reader: "latin", collection: "horace" },
  cicero: { reader: "latin", collection: "cicero" },
  homer: { reader: "greek", collection: "homer" },
  pindar: { reader: "greek", collection: "pindar" },
  analects: { reader: "chinese", collection: "analects" },
  daxue: { reader: "chinese", collection: "daxue" },
  zhongyong: { reader: "chinese", collection: "zhongyong" },
  mencius: { reader: "chinese", collection: "mencius" },
  daodejing: { reader: "chinese", collection: "daodejing" },
  zhuangzi: { reader: "chinese", collection: "zhuangzi" },
  hanfeizi: { reader: "chinese", collection: "hanfeizi" },
  zhanguoce: { reader: "chinese", collection: "zhanguoce" },
  bogdanov: { reader: "russian-radicals", collection: "bogdanov" },
  mikhailovsky: { reader: "russian-radicals", collection: "mikhailovsky" },
  tkachev: { reader: "russian-radicals", collection: "tkachev" },
  septuagint: { reader: "greek-bible", collection: "septuagint" },
  greeknt: { reader: "greek-bible", collection: "new-testament" },
  dante: { reader: "italian", collection: "dante" },
  machiavelli: { reader: "italian", collection: "machiavelli" },
  rigveda: { reader: "sanskrit", collection: "rigveda" },
  upanishads: { reader: "sanskrit", collection: "upanishads" },
  gita: { reader: "sanskrit", collection: "gita" },
  fustel: { reader: "french-scholarship", collection: "cite-antique" },
  sorel: { reader: "french-scholarship", collection: "ruine" },
  muqaddimah: { reader: "arabic", collection: "muqaddimah" },
  "wisdom-arabic": { reader: "arabic", collection: "house-of-wisdom" },
  shahnameh: { reader: "persian", collection: "rostam-and-sohrab" },
  "wisdom-persian": { reader: "persian", collection: "house-of-wisdom" },
};

/** Validates a reader id against `READERS`; throws on an unknown id. */
export function readerId(id: string): ReaderId {
  if (!Object.hasOwn(READERS, id)) throw new Error(`unknown reader "${id}"; expected one of ${Object.keys(READERS).join(", ")}`);
  return id as ReaderId;
}
