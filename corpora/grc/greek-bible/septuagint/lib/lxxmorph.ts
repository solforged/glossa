// Reads a book of lxx-morph (Seth Kushniryk's analysis of Rahlfs's Septuagint, sources.ts): a JSON list of verses,
// {"ref": "Gen 1:1", "words": [{"surface", "lemma", "parsing", "pos", …}]}, each word with its analysis and the
// provenance fields the reader does not use. The words are those of the edition without punctuation or capitals.
// The list runs in the edition's order but for a few verses appended at its end; the reader puts every verse in the
// order of its number, then moves the few that Rahlfs prints elsewhere (alignment.ts MOVES).

export interface LxxWord {
  surface: string;
  lemma: string;
  pos: string;
  /** Space-separated values ("aor ind act 3rd sg"), "" for a word without inflection. */
  parsing: string;
}

export interface LxxVerse {
  /** Chapter and verse as lxx-morph numbers them: "1:1", "2:35a", "0:1" (Sirach's prologue). */
  ref: string;
  words: LxxWord[];
}

interface RawWord {
  surface?: unknown;
  lemma?: unknown;
  pos?: unknown;
  parsing?: unknown;
}

const REF = /^(\d+):(\d+)([a-z]?)$/u;
const FULL_REF = /^(.+) (\d+:\d+[a-z]?)$/u;

/** A verse number's order: chapter, verse, then its letter ("2:35" before "2:35a"). */
export function refOrder(a: string, b: string): number {
  const [, ca, va, la] = REF.exec(a)!;
  const [, cb, vb, lb] = REF.exec(b)!;
  return Number(ca) - Number(cb) || Number(va) - Number(vb) || la!.localeCompare(lb!);
}

/**
 * The verses of the book in `json` (the file `file`) in the edition's order. `moves` lists verses Rahlfs prints after
 * another ([moved, after]). Throws on a reference out of form or naming another book than the first, a verse given
 * twice or a word without its analysis.
 */
export function readLxxMorph(json: string, file: string, moves: readonly (readonly [readonly string[], string])[] = []): LxxVerse[] {
  const raw = JSON.parse(json) as { ref: string; words: RawWord[] }[];
  const name = FULL_REF.exec(raw[0]?.ref ?? "")?.[1];
  const verses = raw.map(({ ref, words }) => {
    const [, book, at] = FULL_REF.exec(ref) ?? [];
    if (book !== name || !REF.test(at!)) throw new Error(`lxx-morph ${file}: unexpected reference "${ref}"`);
    return {
      ref: at!,
      words: words.map((word, i) => {
        const { surface, lemma, pos, parsing } = word;
        if (typeof surface !== "string" || typeof lemma !== "string" || typeof pos !== "string" || !surface || !lemma || !pos
          || (parsing !== null && typeof parsing !== "string")) {
          throw new Error(`lxx-morph ${ref} word ${i + 1}: no surface, lemma or part of speech`);
        }
        return { surface: surface.normalize("NFC"), lemma: lemma.normalize("NFC"), pos, parsing: (parsing ?? "") as string };
      }),
    };
  }).sort((a, b) => refOrder(a.ref, b.ref));
  for (let i = 1; i < verses.length; i++) {
    if (verses[i]!.ref === verses[i - 1]!.ref) throw new Error(`lxx-morph ${file} ${verses[i]!.ref} twice`);
  }
  for (const [moved, after] of moves) {
    const taken = moved.map((ref) => {
      const at = verses.findIndex((verse) => verse.ref === ref);
      if (at < 0) throw new Error(`lxx-morph ${file}: no verse ${ref} to move`);
      return verses.splice(at, 1)[0]!;
    });
    const at = verses.findIndex((verse) => verse.ref === after);
    if (at < 0) throw new Error(`lxx-morph ${file}: no verse ${after} to move ${moved.join(", ")} after`);
    verses.splice(at + 1, 0, ...taken);
  }
  return verses;
}
