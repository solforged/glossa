// The other editions of a text in the library, and where a passage of one stands in another.
import { booksOf, citeOfShared, sharedPlace } from "../../src/lib/versification";
import { appState } from "./state";

export interface Edition {
  readerId: string;
  slug: string;
  /** What tells it from the others: its language, and the text where a language has two ("Greek, Theodotion"). */
  label: string;
}

const BIBLE_READERS: ReadonlySet<string> = new Set(["tanakh", "greek-bible", "vulgate", "gothic", "slavonic", "oldenglish"]);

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

/** Every other edition in the catalog of the text `slug` holds, in catalog order. */
export function otherEditions(readerId: string, slug: string): Edition[] {
  const work = `${readerId}/${slug}`;
  const twins = SAME_TEXT.find((group) => group.includes(work));
  // Beowulf shares a reader with the Old English Mark, so the book has to match too.
  const books = BIBLE_READERS.has(readerId) ? booksOf(work) : null;
  if (!twins && !books) return [];
  return (appState.catalog?.readers ?? []).flatMap((reader) => reader.works.flatMap((w) => {
    const other = `${reader.id}/${w.slug}`;
    if (other === work) return [];
    const same = twins ? twins.includes(other) : BIBLE_READERS.has(reader.id) && !booksOf(other).isDisjointFrom(books!);
    if (!same) return [];
    const second = SECOND_TEXTS[w.slug];
    return [{ readerId: reader.id, slug: w.slug, label: second ? `${reader.language}, ${second}` : reader.language }];
  }));
}

/** The citation in `to` of a passage of `readerId`/`slug`: a verse, a chapter where only that is known, or null. */
export function citeInEdition(readerId: string, slug: string, cite: string, to: Edition): string | null {
  if (!BIBLE_READERS.has(readerId)) return cite;
  const place = sharedPlace(`${readerId}/${slug}`, cite);
  return place && citeOfShared(`${to.readerId}/${to.slug}`, place);
}
