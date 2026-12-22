import { Database, type SQLQueryBindings } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import * as grc from "../../packs/grc/spelling";
import * as lat from "../../packs/lat/spelling";
import { sync } from "../../server/sync";
import { createAccount, memoryD1, post } from "../../server/testing";
import { CORPUS_DB_SCHEMA, encodeTokenStream, ensureUserDbSchema } from "../../src/lib/pack-codec";
import type { SyncResponse } from "../../src/lib/sync-wire";
import { addsMarks, renameSavedWords, type Edition } from "./renames";
import { applyItems, collectChanges, deleteCard, itemWords, readSyncMeta, type SyncSql } from "./sync-store";

const SPELLING = (lang: string) => (lang === "grc" ? grc : lat);

const adapter = (raw: Database): SyncSql => ({
  rows: <T,>(s: string, bind: unknown[] = []) => raw.query(s).all(...(bind as SQLQueryBindings[])) as T[],
  exec: (s, bind = []) => void raw.query(s).run(...(bind as SQLQueryBindings[])),
});

/** A reading of one word: the entry, and whether the edition chose it. */
type Reading = string | { lemma: string; homograph?: string; upos?: string; src?: "e" | "a" };

/**
 * An edition with one work, `w`, whose rows list each word's readings. A word with one reading is counted to it, as the
 * packer does; `left` are entries in the database that no word reads, as a replaced collection leaves them.
 */
function edition(reader: string, rows: Record<string, Reading[][]>, left: string[] = [], lang = "lat"): Edition {
  const db = new Database(":memory:");
  db.exec(CORPUS_DB_SCHEMA);
  const spelling = SPELLING(lang);
  db.query("INSERT INTO works (id, slug, meta_json) VALUES (1, 'w', '{}')").run();
  const lemmas = new Map<string, number>();
  const analyses = new Map<string, number>();
  const analysis = (reading: Reading): number => {
    const { lemma, homograph = "", upos = "NOUN", src = "e" } = typeof reading === "string" ? { lemma: reading } : reading;
    let id = lemmas.get(`${lemma}\0${homograph}`);
    if (id === undefined) {
      lemmas.set(`${lemma}\0${homograph}`, id = lemmas.size + 1);
      db.query("INSERT INTO lemmas (id, lemma, fold, search_key, homograph, upos, morph_id, gloss, count) VALUES (?, ?, ?, ?, ?, ?, 1, '', 0)")
        .run(id, lemma, spelling.fold(lemma), spelling.searchKey(lemma), homograph, upos);
    }
    let aid = analyses.get(`${id}\0${src}`);
    if (aid === undefined) {
      analyses.set(`${id}\0${src}`, aid = analyses.size + 1);
      db.query("INSERT INTO analyses (id, lemma_id, morph_id, src) VALUES (?, ?, 1, ?)").run(aid, id, src);
    }
    return aid;
  };
  Object.entries(rows).forEach(([cite, words], ord) => {
    const tokens = words.map((readings, i) => ({ start: i * 2, length: 1, analyses: readings.map(analysis), flags: 0 }));
    for (const readings of words) {
      if (readings.length === 1) db.query("UPDATE lemmas SET count = count + 1 WHERE id = (SELECT lemma_id FROM analyses WHERE id = ?)").run(analysis(readings[0]!));
    }
    db.query("INSERT INTO rows (work_id, ord, cite, src_text, tok_blob, lemmas_blob) VALUES (1, ?, ?, '', ?, X'')")
      .run(ord, cite, encodeTokenStream(tokens));
  });
  for (const lemma of left) analysis(lemma);
  return { reader, lang, db: adapter(db) };
}

function device() {
  const raw = new Database(":memory:");
  ensureUserDbSchema({
    exec: (s, bind) => (bind ? raw.query(s).run(...(bind as SQLQueryBindings[])) : raw.exec(s)),
    tableColumns: (table) => raw.query<{ name: string }, []>(`PRAGMA table_info(${table})`).all().map((r) => r.name),
  });
  return { raw, sql: adapter(raw) };
}
type Device = ReturnType<typeof device>;

const vocab = (d: Device, lemma: string, status: number, statusAt: number, lookups = 0, homograph = "", lang = "lat") =>
  d.raw.query("INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at, status_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(lang, lemma, homograph, status, lookups, statusAt, statusAt);
const words = (d: Device) =>
  d.raw.query<{ lemma: string; status: number; lookups: number }, []>("SELECT lemma, status, lookups FROM vocab ORDER BY lemma").all();

function card(d: Device, lemma: string, at: number, { corpus = "latin", cite = "1", tok = 0, placed = 1 as number | null } = {}) {
  d.raw.query(
    "INSERT INTO cards (lang, lemma, homograph, corpus_id, work_slug, cite, tok_idx, due_at, created_at, changed_at, edited_at, scheduled_at, placed) "
    + "VALUES ('lat', ?, '', ?, 'w', ?, ?, 5000, ?, ?, 0, ?, ?)",
  ).run(lemma, corpus, cite, tok, at, at, at, placed);
}
const cards = (d: Device) =>
  d.raw.query("SELECT lemma, saved_lemma, cite, stability, user_note FROM cards ORDER BY cite, lemma").all();
const looked = (d: Device, lemma: string, cite = "1", tok = 0) =>
  d.raw.query("INSERT INTO lookup_log (ts, lang, lemma, corpus_id, work_slug, cite, tok_idx) VALUES (1, 'lat', ?, 'latin', 'w', ?, ?)")
    .run(lemma, cite, tok);
const lookups = (d: Device) => d.raw.query<{ lemma: string }, []>("SELECT lemma FROM lookup_log ORDER BY rowid").all().map((r) => r.lemma);

const rename = (d: Device, ...editions: Edition[]) => renameSavedWords(d.sql, editions, SPELLING);

describe("words a rebuild respelled", () => {
  test("a status follows the word at its card's place, and the card and lookups go with it", () => {
    const d = device();
    vocab(d, "il", 3, 100, 2);
    card(d, "il", 100);
    looked(d, "il", "2");
    // The place was found by the card's quote; the lookup's was not, so only a like spelling counts there.
    expect(rename(d, edition("latin", { 1: [["elle"]], 2: [["autre"]] }))).toEqual({ moved: 1, merged: 0, unresolved: 0 });
    expect(words(d)).toEqual([{ lemma: "elle", status: 3, lookups: 2 }]);
    expect(cards(d)).toEqual([{ lemma: "elle", saved_lemma: "il", cite: "1", stability: null, user_note: null }]);
    expect(lookups(d)).toEqual(["elle"]);
  });

  test("without a place it goes to the one entry that folds alike, or that only adds marks to it", () => {
    const d = device();
    vocab(d, "ueritas", 3, 100);
    vocab(d, "christus", 1, 100);
    vocab(d, "Rex", 3, 100);
    vocab(d, "que", 3, 100);
    const latin = edition("latin", { 1: [["vēritās"], ["Christus"], ["Rēx"], ["rēx"], ["-que"]] });
    expect(rename(d, latin)).toEqual({ moved: 4, merged: 0, unresolved: 0 });
    expect(words(d).map((w) => w.lemma)).toEqual(["-que", "Christus", "Rēx", "vēritās"]);
    const greek = device();
    vocab(greek, "Δαυιδ", 3, 100, 0, "", "grc");
    renameSavedWords(greek.sql, [edition("greek", { 1: [["Δαυίδ"], ["δαίς"]] }, [], "grc")], SPELLING);
    expect(words(greek).map((w) => w.lemma)).toEqual(["Δαυίδ"]);
  });

  test("two equally close entries are not guessed between, unless a saved place says which", () => {
    const latin = () => edition("latin", { 1: [["dīcō"], ["dicō"]] });
    const d = device();
    vocab(d, "dico", 3, 100);
    looked(d, "dico", "9");
    expect(rename(d, latin())).toEqual({ moved: 0, merged: 0, unresolved: 1 });
    expect(words(d)).toEqual([{ lemma: "dico", status: 3, lookups: 0 }]);
    card(d, "dico", 100);
    expect(rename(d, latin())).toEqual({ moved: 1, merged: 0, unresolved: 0 });
    expect(words(d).map((w) => w.lemma)).toEqual(["dīcō"]);
  });

  test("two rows that name one entry merge: the later choice, all the lookups, the later review's schedule", () => {
    const d = device();
    vocab(d, "rex", 3, 200, 4);
    vocab(d, "rēx", 1, 300, 1);
    d.raw.query("UPDATE vocab SET stability = 7, updated_at = 400 WHERE lemma = 'rex'").run();
    d.raw.query("UPDATE vocab SET stability = 2 WHERE lemma = 'rēx'").run();
    expect(rename(d, edition("vulgate", { 1: [["rēx"]] }))).toEqual({ moved: 1, merged: 1, unresolved: 0 });
    expect(d.raw.query("SELECT lemma, status, status_at, lookups, stability FROM vocab").all())
      .toEqual([{ lemma: "rēx", status: 1, status_at: 300, lookups: 5, stability: 7 }]);
  });

  test("a word some text still reads stays, and one only a replaced collection left behind moves", () => {
    const d = device();
    vocab(d, "malum", 3, 100);
    vocab(d, "rex", 3, 100);
    // malum is only ever one of two readings, so no occurrence is counted to it.
    const latin = edition("latin", { 1: [["mālum", "malum"], ["rēx"]] }, ["rex"]);
    expect(rename(d, latin)).toEqual({ moved: 1, merged: 0, unresolved: 0 });
    expect(words(d).map((w) => w.lemma)).toEqual(["malum", "rēx"]);
    // The classical text is still the old one: the Vulgate's new spelling takes nothing from it.
    const both = device();
    vocab(both, "rex", 3, 100);
    rename(both, edition("latin", { 1: [["rex"]] }), edition("vulgate", { 1: [["rēx"]] }));
    expect(words(both).map((w) => w.lemma)).toEqual(["rex"]);
  });

  test("a word still read elsewhere follows its own place", () => {
    // Every form of dīcere and dicāre once stood under dicō.
    const latin = () => edition("latin", { 1: [["dīcō"], ["dicō"]], 2: [["dīcō", "dicō"]], 3: [["edō"]] });
    const d = device();
    vocab(d, "dicō", 1, 100, 2);
    card(d, "dicō", 100);
    looked(d, "dicō");
    expect(rename(d, latin())).toEqual({ moved: 1, merged: 0, unresolved: 0 });
    expect(words(d)).toEqual([{ lemma: "dīcō", status: 1, lookups: 2 }]);
    expect(cards(d)).toEqual([{ lemma: "dīcō", saved_lemma: "dicō", cite: "1", stability: null, user_note: null }]);
    expect(lookups(d)).toEqual(["dīcō"]);

    // One place reads it still and one leaves it open. Where another word is read altogether, the card's quote found the
    // place and the card follows (French elles once stood under lui); a lookup has no quote and stays.
    const mixed = device();
    vocab(mixed, "dicō", 1, 100);
    card(mixed, "dicō", 100);
    card(mixed, "dicō", 101, { tok: 1 });
    card(mixed, "dicō", 102, { cite: "2" });
    card(mixed, "dicō", 103, { cite: "3" });
    looked(mixed, "dicō", "3");
    expect(rename(mixed, latin())).toEqual({ moved: 0, merged: 0, unresolved: 0 });
    expect(words(mixed).map((w) => w.lemma)).toEqual(["dicō"]);
    expect(cards(mixed)).toMatchObject([{ lemma: "dicō" }, { lemma: "dīcō" }, { lemma: "dicō" }, { lemma: "edō" }]);
    expect(lookups(mixed)).toEqual(["dicō"]);
  });

  test("a lookup of one homograph moves no status of another", () => {
    const d = device();
    vocab(d, "ut", 3, 100);
    looked(d, "ut");
    expect(rename(d, edition("latin", { 1: [[{ lemma: "ut", homograph: "2" }]], 2: [["ut"]] }))).toEqual({ moved: 0, merged: 0, unresolved: 0 });
    expect(d.raw.query("SELECT homograph FROM vocab").all()).toEqual([{ homograph: "" }]);
  });

  test("a language with nothing installed waits, and a card waits for its own text", () => {
    const d = device();
    vocab(d, "rex", 3, 100);
    card(d, "rex", 100, { corpus: "latin", placed: null });
    expect(rename(d, edition("greek", { 1: [["δαίς"]] }, [], "grc"))).toEqual({ moved: 0, merged: 0, unresolved: 0 });
    expect(words(d).map((w) => w.lemma)).toEqual(["rex"]);
    rename(d, edition("vulgate", { 1: [["rēx"]] }));
    expect(words(d).map((w) => w.lemma)).toEqual(["rēx"]);
    expect(cards(d)).toEqual([expect.objectContaining({ lemma: "rex", saved_lemma: null })]);
    d.raw.query("UPDATE cards SET placed = 1").run();
    rename(d, edition("vulgate", { 1: [["rēx"]] }), edition("latin", { 1: [["rēx"]] }));
    expect(cards(d)).toEqual([expect.objectContaining({ lemma: "rēx", saved_lemma: "rex" })]);
  });
});

describe("a respelled word and sync", () => {
  const NOW = 1_000_000;
  const OLD = () => edition("latin", { 1: [["rex"]], 2: [["rex"]] });
  const NEW = () => edition("latin", { 1: [["rēx"]], 2: [["rēx"]] });

  /** An account on the real server, and one sync as the app makes it: `texts` null for an app that moves no words. */
  async function account() {
    const { db } = await memoryD1();
    const { token } = await createAccount(db, NOW);
    return async (d: Device, at: number, texts: (() => Edition) | null) => {
      const { cursor, pushedThrough } = readSyncMeta(d.sql);
      const body = { since: cursor, items: collectChanges(d.sql, pushedThrough) };
      const res = (await (await sync(db, post("/api/sync", body, { token }), at)).json()) as SyncResponse;
      applyItems(d.sql, res.items, { cursor: res.cursor, pushedThrough: at - 1 });
      d.raw.query("UPDATE cards SET placed = 1 WHERE placed IS NULL").run();
      if (texts) renameSavedWords(d.sql, [texts()], SPELLING, itemWords(res.items));
    };
  }

  /** A card and a Known mark under the old name, on an updated device, an older app and the server. */
  async function updated() {
    const sync = await account();
    const [phone, old] = [device(), device()];
    card(old, "rex", NOW + 10);
    vocab(old, "rex", 3, NOW + 10);
    await sync(old, NOW + 20, null);
    await sync(phone, NOW + 30, OLD);
    rename(phone, NEW());
    await sync(phone, NOW + 40, NEW);
    return { sync, phone, old };
  }
  const review = (d: Device, at: number) => d.raw.query("UPDATE cards SET stability = 9, scheduled_at = ?1, changed_at = ?1").run(at);
  const note = (d: Device, at: number) => d.raw.query("UPDATE cards SET user_note = 'mine', edited_at = ?1, changed_at = ?1").run(at);

  test("changes made under the old name join the renamed word, and no device gets it twice", async () => {
    const { sync, phone, old } = await updated();
    note(phone, NOW + 100);
    await sync(phone, NOW + 110, NEW);
    review(old, NOW + 200);
    old.raw.query("UPDATE vocab SET status = 1, status_at = ?").run(NOW + 200);
    await sync(old, NOW + 210, null);
    // As after MDL-09, the first of these joins the two edits and the second sends the result.
    await sync(phone, NOW + 220, NEW);
    await sync(phone, NOW + 225, NEW);
    await sync(old, NOW + 230, null);
    const both = [{ lemma: "rēx", saved_lemma: "rex", cite: "1", stability: 9, user_note: "mine" }];
    expect(cards(phone)).toEqual(both);
    expect(words(phone)).toEqual([{ lemma: "rēx", status: 1, lookups: 0 }]);
    expect(cards(old)).toEqual([{ lemma: "rex", saved_lemma: null, cite: "1", stability: 9, user_note: "mine" }]);
    expect(words(old).filter((w) => w.lemma === "rex")).toEqual([{ lemma: "rex", status: 1, lookups: 0 }]);

    // A device new to the account lands on the same, whichever texts it has; the old ones spell it the old way.
    const [tablet, laptop] = [device(), device()];
    await sync(tablet, NOW + 300, NEW);
    await sync(laptop, NOW + 310, OLD);
    expect(cards(tablet)).toEqual(both);
    expect(words(tablet)).toEqual([{ lemma: "rēx", status: 1, lookups: 0 }]);
    expect(cards(laptop)).toEqual([{ lemma: "rex", saved_lemma: null, cite: "1", stability: 9, user_note: "mine" }]);
    expect(words(laptop)).toEqual([{ lemma: "rex", status: 1, lookups: 0 }]);
    // Nothing keeps being sent back and forth.
    for (const [d, texts] of [[phone, NEW], [laptop, OLD], [tablet, NEW]] as const) {
      await sync(d, NOW + 400, texts);
      await sync(d, NOW + 410, texts);
      expect(collectChanges(d.sql, readSyncMeta(d.sql).pushedThrough)).toEqual([]);
    }
  });

  test("deleting a renamed card deletes it everywhere", async () => {
    const { sync, phone, old } = await updated();
    deleteCard(phone.sql, phone.raw.query<{ id: number }, []>("SELECT id FROM cards").get()!.id, NOW + 100);
    await sync(phone, NOW + 110, NEW);
    await sync(old, NOW + 120, null);
    expect([cards(phone), cards(old)]).toEqual([[], []]);
  });

  test("a card saved again under the new name, at the same word, is folded into the first", async () => {
    const { sync, old } = await updated();
    const tablet = device();
    card(tablet, "rēx", NOW + 100);
    note(tablet, NOW + 100);
    await sync(tablet, NOW + 110, NEW);
    await sync(tablet, NOW + 120, NEW);
    expect(cards(tablet)).toEqual([{ lemma: "rēx", saved_lemma: null, cite: "1", stability: null, user_note: "mine" }]);
    await sync(old, NOW + 130, null);
    expect(cards(old)).toEqual([{ lemma: "rēx", saved_lemma: null, cite: "1", stability: null, user_note: "mine" }]);
  });
});

test("marks are only added, never dropped or moved", () => {
  expect(addsMarks("προυφίστημι", "προϋφίστημι", grc.fold)).toBeTrue();
  expect(addsMarks("ueritas", "vēritās", lat.fold)).toBeTrue();
  expect(addsMarks("vēritās", "ueritas", lat.fold)).toBeFalse();
  expect(addsMarks("rex", "lex", lat.fold)).toBeFalse();
});
