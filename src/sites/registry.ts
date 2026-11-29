// Thematic sections of the library in the offline app's catalogue. Keeping sections as library-level metadata leaves
// reader URLs flat (#/<id>/) and lets readers move between sections without breaking links or user state.
export const SECTIONS = [
  {
    id: "classics",
    title: "Classics",
    subtitle: "Ancient, medieval, and early modern texts",
    byLanguage: true,
  },
  {
    id: "scholarship",
    title: "Classical Scholarship",
    subtitle: "Nineteenth-century scholarship on the ancient world, in German and English",
  },
  {
    id: "bible",
    title: "The Bible",
    subtitle: "The Hebrew Bible and the New Testament in their original languages and their early translations",
  },
  {
    id: "history",
    title: "History",
    subtitle: "Historical writing in its original languages",
  },
  {
    id: "left",
    title: "Marx & the Radical Left",
    subtitle: "Marxism, empiriomonism, proletarian culture, and revolutionary avant-garde",
  },
  {
    id: "cosmism",
    title: "Russian Cosmism",
    subtitle: "Philosophy of the common task, cosmic evolution, and technoscientific futurism",
  },
  {
    id: "conservative-revolution",
    title: "German Conservative Revolution",
    subtitle: "Nietzsche-adjacent and Weimar-era conservative radicalism",
  },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

export interface SectionInfo {
  readonly id: SectionId;
  readonly title: string;
  readonly subtitle: string;
  readonly byLanguage?: true;
}

// Every reader. A reader `id` lives in corpora/<id>/ (site.ts, build.ts, fetch.ts) and reads its language through
// packs/<pack>/. READER picks the reader for the data build (scripts/run.ts); scripts/pack.ts packs every built one.
export const READERS = {
  edda: { pack: "non", section: "classics" },
  // The Bible: the originals, then the translations in the order they were made.
} as const satisfies Readonly<Record<string, { pack: string; section: SectionId }>>;

export type ReaderId = keyof typeof READERS;

/**
 * Readers that became a collection of another: the app sends their old #/<id>/ addresses to the new reader
 * (app/src/main.ts) and moves their saved data and installed packs over (app/src/db.worker.ts).
 */
export const MOVED: Readonly<Record<string, { reader: ReaderId; collection: string }>> = {
};

/** The reader READER names (default "edda"); throws on an unknown id. */
export function readerId(id: string = process.env.READER ?? "edda"): ReaderId {
  if (!Object.hasOwn(READERS, id)) throw new Error(`unknown reader "${id}"; expected one of ${Object.keys(READERS).join(", ")}`);
  return id as ReaderId;
}
