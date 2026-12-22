// The other editions of a text in the library, where a passage of one stands in another, and their downloads.
import type { CatalogCollection, CatalogReader, CatalogWork } from "../../src/lib/pack-codec";
import { booksOf, citeOfShared, sharedPlace, type SharedPlace } from "../../src/lib/versification";
import {
  appState,
  downloadBytes,
  findCatalogReader,
  findCollectionForWork,
  installCollectionPack,
  installReaderPack,
  isWorkInstalled,
} from "./state";
import type { InstallProgress } from "./protocol";
import { formatBytes } from "./render";

export interface Edition {
  readerId: string;
  slug: string;
  /** What tells it from the others: its language, and the text where a language has two ("Ancient Greek, Theodotion"). */
  label: string;
  work: CatalogWork;
}

/** One choice for the reader: a language and text, which the Greek Daniel, Susanna and Bel share. */
export interface EditionChoice {
  label: string;
  editions: Edition[];
}

const BIBLE_READERS: Readonly<Record<string, true>> = {
  tanakh: true,
  "greek-bible": true,
  coptic: true,
  vulgate: true,
  gothic: true,
  slavonic: true,
  oldenglish: true,
};

/** Works outside the Bible that are one text under one numbering. */
const SAME_TEXT: readonly (readonly string[])[] = [["arabic/tafhim", "persian/tafhim"]];

/** The Greek Bible's second texts, which the language alone does not tell apart. */
const SECOND_TEXTS: Readonly<Record<string, string>> = {
  "joshua-alexandrinus": "Alexandrinus",
  "judges-alexandrinus": "Alexandrinus",
  "tobit-sinaiticus": "Sinaiticus",
  "daniel-theodotion": "Theodotion",
  "susanna-theodotion": "Theodotion",
  "bel-theodotion": "Theodotion",
};

export function editionLabel(reader: CatalogReader, slug: string): string {
  const second = SECOND_TEXTS[slug];
  return second ? `${reader.language}, ${second}` : reader.language;
}

/** Every other edition in the catalog of the text `slug` holds, in catalog order. */
export function editionChoices(readerId: string, slug: string): EditionChoice[] {
  const work = `${readerId}/${slug}`;
  const twins = SAME_TEXT.find((group) => group.includes(work));
  // Beowulf shares a reader with the Old English Mark, so the book has to match too.
  const books = BIBLE_READERS[readerId] ? booksOf(work) : null;
  if (!twins && !books) return [];
  const choices = new Map<string, Edition[]>();
  for (const reader of appState.catalog?.readers ?? []) {
    for (const w of reader.works) {
      const other = `${reader.id}/${w.slug}`;
      if (other === work) continue;
      const same = twins ? twins.includes(other) : BIBLE_READERS[reader.id] && !booksOf(other).isDisjointFrom(books!);
      if (!same) continue;
      const label = editionLabel(reader, w.slug);
      const edition = { readerId: reader.id, slug: w.slug, label, work: w };
      const editions = choices.get(label);
      if (editions) editions.push(edition);
      else choices.set(label, [edition]);
    }
  }
  return [...choices].map(([label, editions]) => ({ label, editions }));
}

/** The book a work is named for: "susanna" for the Greek Susanna, which the Latin prints inside Daniel. */
export function ownBook(readerId: string, slug: string): string {
  return booksOf(`${readerId}/${slug}`).values().next().value!;
}

/** Whether a row cited `cite` can be looked up in another edition: a verse of a Bible, any row of a shared text. */
export function isComparable(readerId: string, cite: string): boolean {
  return BIBLE_READERS[readerId] ? /^\d+\.\d+$/.test(cite) : cite !== "t";
}

/** The shared places of a verse: a verse an edition numbers once can hold two of them, one after the other. */
function sharedPlaces(work: string, cite: string): SharedPlace[] {
  const first = sharedPlace(work, cite);
  if (!first) return [];
  const places = [first];
  for (let at = first.cite; at.includes(".");) {
    const [chapter, verse] = at.split(".").map(Number) as [number, number];
    const next = [`${chapter}.${verse + 1}`, `${chapter + 1}.1`]
      .find((c) => citeOfShared(work, { book: first.book, cite: c }) === cite);
    if (!next) break;
    places.push({ book: first.book, cite: next });
    at = next;
  }
  return places;
}

/** A passage in another edition: a verse there, or a whole chapter where only that is known. */
export interface EditionRef {
  edition: Edition;
  cite: string;
  chapter: boolean;
}

/** Where `verses` of `readerId`/`slug` stand in `choice`, each place once and in order. */
export function refsInEdition(readerId: string, slug: string, verses: readonly string[], choice: EditionChoice): EditionRef[] {
  if (!BIBLE_READERS[readerId]) return verses.map((cite) => ({ edition: choice.editions[0]!, cite, chapter: false }));
  const refs: EditionRef[] = [];
  for (const verse of verses) {
    for (const place of sharedPlaces(`${readerId}/${slug}`, verse)) {
      for (const edition of choice.editions) {
        const cite = citeOfShared(`${edition.readerId}/${edition.slug}`, place);
        if (!cite) continue;
        if (!refs.some((r) => r.edition === edition && r.cite === cite)) {
          refs.push({ edition, cite, chapter: !cite.includes(".") });
        }
        break;
      }
    }
  }
  return refs;
}

/** What `choice` still needs on this device: one download per collection, or per reader without collections. */
function missingDownloads(choice: EditionChoice): { reader: CatalogReader; collection?: CatalogCollection }[] {
  const missing: { reader: CatalogReader; collection?: CatalogCollection }[] = [];
  for (const { readerId, slug } of choice.editions) {
    if (isWorkInstalled(readerId, slug)) continue;
    const reader = findCatalogReader(readerId)!;
    const collection = findCollectionForWork(reader, slug);
    if (!missing.some((m) => m.reader === reader && m.collection === collection)) missing.push({ reader, collection });
  }
  return missing;
}

export const progressText = (p: InstallProgress): string =>
  p.phase === "download" ? `Downloading ${formatBytes(p.loaded)} of ${formatBytes(p.total)}` : "Saving…";

/** Bytes to download before `choice` can be read; 0 when it is all here. */
export function choiceBytes(choice: EditionChoice): number {
  return missingDownloads(choice).reduce((sum, m) => sum + downloadBytes(m.reader, m.collection), 0);
}

export async function installChoice(choice: EditionChoice, onProgress: (p: InstallProgress) => void): Promise<boolean> {
  for (const { reader, collection } of missingDownloads(choice)) {
    const done = collection
      ? await installCollectionPack(reader, collection, onProgress)
      : await installReaderPack(reader, onProgress);
    if (!done) return false;
  }
  return true;
}
