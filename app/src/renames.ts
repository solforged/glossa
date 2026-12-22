// A rebuilt pack can respell an entry (rex now rēx, Δαυιδ now Δαυίδ) or part one into two (dicō now dīcō "say" and dicō
// "dedicate"). A saved word that no installed text of its language reads any more moves to its new entry, and one still
// read elsewhere to the entry its own place now gives. The move is this device's alone, as a moved word's place is: a card
// keeps the name it was saved with as its identity in sync (cards.saved_lemma), and a word's row merges into the new
// name's by the times sync merges by. A device whose texts still spell it the old way moves it back the same way.
import { parseMorph } from "../../src/lib/morph";
import { decodeTokenStream } from "../../src/lib/pack-codec";
import { mergeCards, repushAll, type SyncSql } from "./sync-store";

/** An installed edition. */
export interface Edition {
  reader: string;
  lang: string;
  db: SyncSql;
}

export interface Spelling {
  fold: (text: string) => string;
  searchKey: (text: string) => string;
}

export interface Renamed {
  /** Words that now go by a new entry, and those of them that joined a word already saved under it. */
  moved: number;
  merged: number;
  /** Words no text reads and no single entry answers to; they stay as they were. */
  unresolved: number;
}

type Word = {
  lemma: string;
  homograph: string;
};

type Entry = Word & {
  id: number;
  count: number;
};

type Card = Word & {
  id: number;
  corpus_id: string;
  work_slug: string;
  cite: string;
  tok_idx: number;
  morph_ud: string | null;
  placed: number | null;
  saved_lemma: string | null;
  saved_homograph: string | null;
};

type Lookup = {
  rowid: number;
  corpus_id: string;
  work_slug: string;
  cite: string;
  tok_idx: number;
};

const wordKey = (w: Word) => `${w.lemma}\0${w.homograph}`;
const CHUNK = 400;

function lemmaRows(edition: Edition, lemmas: readonly string[]): Entry[] {
  const out: Entry[] = [];
  for (let i = 0; i < lemmas.length; i += CHUNK) {
    const slice = lemmas.slice(i, i + CHUNK);
    out.push(...edition.db.rows<Entry>(
      `SELECT id, lemma, homograph, count FROM lemmas WHERE lemma IN (${slice.map(() => "?").join(",")})`, slice,
    ));
  }
  return out;
}

/**
 * The lemmas among `ids` that some word of the edition may be read as. Those with no occurrence counted to them are
 * either a reading the edition leaves open or what a replaced collection left behind, and only the words tell which.
 */
function readAs(edition: Edition, ids: ReadonlySet<number>): Set<number> {
  const found = new Set<number>();
  if (!ids.size) return found;
  const list = [...ids];
  const analyses = new Map<number, number>();
  for (let i = 0; i < list.length; i += CHUNK) {
    const slice = list.slice(i, i + CHUNK);
    for (const a of edition.db.rows<{ id: number; lemma_id: number }>(
      `SELECT id, lemma_id FROM analyses WHERE lemma_id IN (${slice.map(() => "?").join(",")})`, slice,
    )) analyses.set(a.id, a.lemma_id);
  }
  if (!analyses.size) return found;
  for (const work of edition.db.rows<{ id: number }>("SELECT id FROM works")) {
    for (const row of edition.db.rows<{ tok_blob: Uint8Array }>("SELECT tok_blob FROM rows WHERE work_id = ?", [work.id])) {
      for (const token of decodeTokenStream(row.tok_blob)) {
        for (const id of token.analyses) {
          const lemma = analyses.get(id);
          if (lemma !== undefined) found.add(lemma);
        }
      }
    }
    if (found.size === ids.size) break;
  }
  return found;
}

/** An enclitic is listed with its hyphen by some editions and without it by others (-que, que). */
const HYPHEN = /^-/;
const unhyphenated = ({ fold, searchKey }: Spelling): Spelling => ({
  fold: (text) => fold(text).replace(HYPHEN, ""),
  searchKey: (text) => searchKey(text).replace(HYPHEN, ""),
});

/** The letters of a word as `fold` reads them, each with its marks. */
const letters = (word: string, fold: Spelling["fold"]) =>
  (word.normalize("NFD").replace(HYPHEN, "").match(/\P{M}\p{M}*/gu) ?? []).map((cluster) => {
    const [letter, ...marks] = cluster;
    return { letter: fold(letter!), marks };
  });

/** Whether `next` is `word` with nothing but marks added (lengths, breathings, accents, diaeresis; u/v by `fold`). */
export function addsMarks(word: string, next: string, fold: Spelling["fold"]): boolean {
  const a = letters(word, fold);
  const b = letters(next, fold);
  return a.length === b.length && a.every((x, i) => x.letter === b[i]!.letter && x.marks.every((m) => b[i]!.marks.includes(m)));
}

const capitalized = (word: string) => word !== word.toLowerCase();

/**
 * The entry a word is now spelled as: the one with its folded spelling, or among several (or, where folding keeps
 * accents, none) the one that only adds marks to it, in its own case. Null when two answer equally (dīcō and dicō).
 */
function bySpelling(word: Word, entries: readonly Word[], spelling: Spelling): Word | null {
  const fold = spelling.fold(word.lemma);
  const same = entries.filter((e) => spelling.fold(e.lemma) === fold);
  let found = same;
  if (new Set(found.map((e) => e.lemma)).size !== 1) {
    const key = spelling.searchKey(word.lemma);
    found = (same.length ? same : entries.filter((e) => spelling.searchKey(e.lemma) === key))
      .filter((e) => addsMarks(word.lemma, e.lemma, spelling.fold));
    if (new Set(found.map((e) => e.lemma)).size > 1) {
      found = found.filter((e) => capitalized(e.lemma) === capitalized(word.lemma));
    }
  }
  if (new Set(found.map((e) => e.lemma)).size !== 1) return null;
  return found.find((e) => e.homograph === word.homograph) ?? (new Set(found.map(wordKey)).size === 1 ? found[0]! : null);
}

/**
 * The entry the text reads at a saved place: the word itself where it is among the readings, then the reading spelled
 * like it, else (`anyWord`, for a place found by its quote) the only reading there is. The word class a card was saved
 * with chooses between several (بالشام is a preposition and a name).
 */
function atPlace(
  edition: Edition, place: { work_slug: string; cite: string; tok_idx: number }, word: Word, morph: string | null,
  anyWord: boolean, spelling: Spelling,
): Word | null {
  const row = edition.db.rows<{ tok_blob: Uint8Array }>(
    "SELECT r.tok_blob FROM rows r JOIN works w ON w.id = r.work_id WHERE w.slug = ? AND r.cite = ?",
    [place.work_slug, place.cite],
  )[0];
  const ids = row && decodeTokenStream(row.tok_blob)[place.tok_idx]?.analyses;
  if (!ids?.length) return null;
  const readings = edition.db.rows<Word & { src: string; upos: string }>(
    "SELECT a.src, l.lemma, l.homograph, l.upos FROM analyses a JOIN lemmas l ON l.id = a.lemma_id "
    + `WHERE a.id IN (${ids.map(() => "?").join(",")})`,
    ids,
  );
  if (readings.some((r) => wordKey(r) === wordKey(word))) return word;
  const only = (list: typeof readings) => new Set(list.map(wordKey)).size === 1 ? list[0]! : null;
  const upos = morph && parseMorph(morph).upos;
  const sameClass = (list: typeof readings) => {
    const narrowed = only(list) ? [] : list.filter((r) => r.upos === upos);
    return narrowed.length ? narrowed : list;
  };
  const key = spelling.searchKey(word.lemma);
  const fold = spelling.fold(word.lemma);
  const alike = readings.filter((r) =>
    spelling.fold(r.lemma) === fold || (spelling.searchKey(r.lemma) === key && addsMarks(word.lemma, r.lemma, spelling.fold)));
  if (alike.length) {
    const left = sameClass(alike);
    return only(left) ?? only(left.filter((r) => r.homograph === word.homograph));
  }
  if (!anyWord) return null;
  const edited = readings.filter((r) => r.src === "e");
  return only(sameClass(edited.length ? edited : readings));
}

/** Words with a status or a card, by current name, and the lemmas looked up (the log keeps no homograph). */
function savedWords(user: SyncSql, lang: string): { words: Map<string, Word>; lookedUp: Set<string> } {
  const words = new Map(user.rows<Word>(
    "SELECT lemma, homograph FROM vocab WHERE lang = ?1 UNION SELECT lemma, homograph FROM cards WHERE lang = ?1", [lang],
  ).map((w) => [wordKey(w), w]));
  const lookedUp = new Set(user.rows<{ lemma: string }>("SELECT DISTINCT lemma FROM lookup_log WHERE lang = ?", [lang]).map((r) => r.lemma));
  return { words, lookedUp };
}

/** The saved words no text of the language reads, and the entries they could be spelled as now. */
function missingWords(
  editions: readonly Edition[], words: ReadonlyMap<string, Word>, lookedUp: ReadonlySet<string>, spelling: Spelling,
): { missing: Word[]; goneLemmas: Set<string>; entries: Entry[] } {
  const lemmas = [...new Set([...[...words.values()].map((w) => w.lemma), ...lookedUp])];
  const counted = new Set<string>();
  const countedLemmas = new Set<string>();
  const rows = editions.map((edition) => lemmaRows(edition, lemmas));
  for (const r of rows.flat()) {
    if (r.count > 0) {
      counted.add(wordKey(r));
      countedLemmas.add(r.lemma);
    }
  }
  const doubted = [...words.values()].filter((w) => !counted.has(wordKey(w)));
  const doubtedLemmas = new Set([...lookedUp].filter((lemma) => !countedLemmas.has(lemma)));
  if (!doubted.length && !doubtedLemmas.size) return { missing: [], goneLemmas: doubtedLemmas, entries: [] };

  const spelled = [...doubted.map((w) => w.lemma), ...doubtedLemmas];
  const folds = new Set(spelled.map(spelling.fold));
  const keys = new Set(spelled.map(spelling.searchKey));
  const entries: Entry[] = [];
  const read = new Set<string>();
  const readLemmas = new Set<string>();
  editions.forEach((edition, i) => {
    const near = edition.db.rows<Entry & { fold: string; search_key: string }>("SELECT id, lemma, homograph, count, fold, search_key FROM lemmas")
      .filter((e) => folds.has(e.fold.replace(HYPHEN, "")) || keys.has(e.search_key.replace(HYPHEN, "")));
    const uncounted = [...near, ...rows[i]!].filter((e) => e.count === 0);
    const open = readAs(edition, new Set(uncounted.map((e) => e.id)));
    for (const e of near) if (e.count > 0 || open.has(e.id)) entries.push(e);
    for (const r of rows[i]!) {
      if (!open.has(r.id)) continue;
      read.add(wordKey(r));
      readLemmas.add(r.lemma);
    }
  });
  return {
    missing: doubted.filter((w) => !read.has(wordKey(w))),
    goneLemmas: new Set([...doubtedLemmas].filter((lemma) => !readLemmas.has(lemma))),
    entries,
  };
}

/** Moves `from`'s row into `to`'s: the later choice of status, all the lookups, the schedule of the later review. */
function moveVocab(user: SyncSql, lang: string, from: Word, to: Word): { moved: boolean; merged: boolean } {
  type Row = {
    status: number; lookups: number; due_at: number | null; stability: number | null; difficulty: number | null;
    updated_at: number; status_at: number | null;
  };
  const read = (w: Word) => user.rows<Row>(
    "SELECT status, lookups, due_at, stability, difficulty, updated_at, status_at FROM vocab WHERE lang = ? AND lemma = ? AND homograph = ?",
    [lang, w.lemma, w.homograph],
  )[0];
  const old = read(from);
  if (!old) return { moved: false, merged: false };
  const held = read(to);
  if (!held) {
    user.exec(
      "UPDATE vocab SET lemma = ?, homograph = ? WHERE lang = ? AND lemma = ? AND homograph = ?",
      [to.lemma, to.homograph, lang, from.lemma, from.homograph],
    );
    return { moved: true, merged: false };
  }
  const [a, b] = [old.status_at ?? -1, held.status_at ?? -1];
  const chosen = a > b || (a === b && old.status > held.status) ? old : held;
  const reviewed = old.stability !== null && (held.stability === null || old.updated_at > held.updated_at) ? old : held;
  user.exec(
    "UPDATE vocab SET status = ?, status_at = ?, lookups = ?, due_at = ?, stability = ?, difficulty = ?, updated_at = ? "
    + "WHERE lang = ? AND lemma = ? AND homograph = ?",
    [
      chosen.status, chosen.status_at, old.lookups + held.lookups, reviewed.due_at, reviewed.stability, reviewed.difficulty,
      Math.max(old.updated_at, held.updated_at), lang, to.lemma, to.homograph,
    ],
  );
  user.exec("DELETE FROM vocab WHERE lang = ? AND lemma = ? AND homograph = ?", [lang, from.lemma, from.homograph]);
  return { moved: true, merged: true };
}

function renameCard(user: SyncSql, card: Card, to: Word): void {
  const saved = { lemma: card.saved_lemma ?? card.lemma, homograph: card.saved_homograph ?? card.homograph };
  const own = wordKey(saved) === wordKey(to);
  user.exec(
    "UPDATE cards SET lemma = ?, homograph = ?, saved_lemma = ?, saved_homograph = ? WHERE id = ?",
    [to.lemma, to.homograph, own ? null : saved.lemma, own ? null : saved.homograph, card.id],
  );
}

/** A renamed card and one saved under the new name at the same word are one card. */
function mergeDoubles(user: SyncSql): number {
  let merged = 0;
  for (;;) {
    const double = user.rows<{ keep: number; drop: number }>(
      `SELECT b.id AS keep, a.id AS "drop" FROM cards a JOIN cards b ON b.id <> a.id AND b.lang = a.lang AND b.lemma = a.lemma
         AND b.homograph = a.homograph AND b.corpus_id = a.corpus_id AND b.work_slug = a.work_slug AND b.kind = a.kind
         AND b.cite = a.cite AND b.tok_idx = a.tok_idx
       WHERE a.saved_lemma IS NOT NULL ORDER BY b.saved_lemma IS NOT NULL, b.id LIMIT 1`,
    )[0];
    if (!double) return merged;
    mergeCards(user, double.keep, double.drop);
    merged++;
  }
}

/**
 * Moves every saved word the installed texts no longer read, or read otherwise where it was saved; or only those in
 * `pulled` (`lang\0lemma\0homograph`, just arrived from sync). Cards must be placed in the texts first. A language with
 * no text installed waits for one.
 */
export function renameSavedWords(
  user: SyncSql, editions: readonly Edition[], spellingFor: (lang: string) => Spelling, pulled?: ReadonlySet<string>,
): Renamed {
  const result: Renamed = { moved: 0, merged: 0, unresolved: 0 };
  let resend = false;
  user.exec("BEGIN");
  try {
    for (const lang of new Set(editions.map((e) => e.lang))) {
      const texts = editions.filter((e) => e.lang === lang);
      const spelling = unhyphenated(spellingFor(lang));
      const saved = savedWords(user, lang);
      if (pulled) {
        for (const [key, w] of saved.words) if (!pulled.has(`${lang}\0${wordKey(w)}`)) saved.words.delete(key);
        saved.lookedUp.clear();
      }
      const { missing, goneLemmas, entries } = missingWords(texts, saved.words, saved.lookedUp, spelling);
      const textOf = (place: { corpus_id: string; work_slug: string }) =>
        texts.find((e) => e.reader === place.corpus_id && e.db.rows("SELECT 1 FROM works WHERE slug = ?", [place.work_slug]).length);

      // Looked-up lemmas without a word of their own here are resolved like words, under no homograph.
      const words = [...missing];
      for (const lemma of goneLemmas) if (!words.some((w) => w.lemma === lemma)) words.push({ lemma, homograph: "" });
      // The texts still read these, so only a like spelling at a word's own places moves it.
      const gone = new Set(missing);
      const kept = new Set([...saved.words.values()].filter((w) => !gone.has(w)));
      words.push(...kept);

      for (const word of words) {
        const cards = user.rows<Card>(
          "SELECT id, lemma, homograph, corpus_id, work_slug, cite, tok_idx, morph_ud, placed, saved_lemma, saved_homograph "
          + "FROM cards WHERE lang = ? AND lemma = ? AND homograph = ?",
          [lang, word.lemma, word.homograph],
        );
        const lookups = goneLemmas.has(word.lemma) || kept.has(word)
          ? user.rows<Lookup>("SELECT rowid, corpus_id, work_slug, cite, tok_idx FROM lookup_log WHERE lang = ? AND lemma = ?", [lang, word.lemma])
          : [];
        // A card or lookup in a text that is not installed waits for it; a card is placed by its quote, so the only
        // reading there is the word's, and one whose words are gone follows the word.
        const found = new Map<string, Word>();
        const read = <P extends Lookup | Card>(places: readonly P[], at: (edition: Edition, place: P) => Word | null) =>
          places.flatMap((place) => {
            const edition = textOf(place);
            if (!edition) return [];
            const here = at(edition, place);
            if (here) found.set(wordKey(here), here);
            return [{ place, here }];
          });
        const readCards = read(cards.filter((c) => c.placed !== null), (edition, c) =>
          c.placed === 1 ? atPlace(edition, c, word, c.morph_ud, !kept.has(word), spelling) : null);
        const readLookups = read(lookups, (edition, l) => {
          const here = atPlace(edition, l, word, null, false, spelling);
          // The log keeps no homograph, so another of the same lemma may be the one that was looked up.
          return here?.lemma === word.lemma && here.homograph !== word.homograph ? null : here;
        });
        const agreed = found.size === 1 ? [...found.values()][0]! : kept.has(word) ? word : bySpelling(word, entries, spelling);

        for (const { place, here } of readCards) {
          const to = here ?? agreed;
          if (to && wordKey(to) !== wordKey(word)) renameCard(user, place, to);
        }
        for (const { place, here } of readLookups) {
          const to = here ?? agreed;
          if (to && to.lemma !== word.lemma) user.exec("UPDATE lookup_log SET lemma = ? WHERE rowid = ?", [to.lemma, place.rowid]);
        }

        if (!saved.words.has(wordKey(word)) || (agreed && wordKey(agreed) === wordKey(word))) continue;
        if (!agreed) {
          result.unresolved++;
          continue;
        }
        result.moved++;
        const vocab = moveVocab(user, lang, word, agreed);
        if (vocab.merged) result.merged++;
        resend ||= vocab.moved;
      }
    }
    resend = mergeDoubles(user) > 0 || resend;
    // Statuses keep the times they were chosen at, so only pushing everything again reaches them.
    if (resend) repushAll(user);
    user.exec("COMMIT");
  } catch (err) {
    user.exec("ROLLBACK");
    throw err;
  }
  return result;
}
