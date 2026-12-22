import { Database, type SQLQueryBindings } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import { sync } from "../../server/sync";
import { createAccount, memoryD1, post } from "../../server/testing";
import { ensureUserDbSchema, migrateMovedCorpora } from "../../src/lib/pack-codec";
import type { SyncItem, SyncResponse } from "../../src/lib/sync-wire";
import {
  applyItems,
  collectChanges,
  deleteCard,
  deleteHighlight,
  labelBookmark,
  listBookmarks,
  readSyncMeta,
  repushAll,
  restoreCard,
  restoreHighlight,
  savePlace,
  setFinished,
  toggleBookmark,
  type SyncSql,
} from "./sync-store";
import { nextSyncTimestamp } from "./study";

/** A fresh user.db on its own device. */
function device(): { raw: Database; sql: SyncSql } {
  const raw = new Database(":memory:");
  ensureUserDbSchema({
    exec: (s, bind) => (bind ? raw.query(s).run(...(bind as SQLQueryBindings[])) : raw.exec(s)),
    tableColumns: (table) => raw.query<{ name: string }, []>(`PRAGMA table_info(${table})`).all().map((r) => r.name),
  });
  const sql: SyncSql = {
    rows: <T,>(s: string, bind: unknown[] = []) => raw.query(s).all(...(bind as SQLQueryBindings[])) as T[],
    exec: (s, bind = []) => void raw.query(s).run(...(bind as SQLQueryBindings[])),
  };
  return { raw, sql };
}

const CARD_COLUMNS = "lang, lemma, homograph, corpus_id, work_slug, cite, tok_idx, kind, morph_ud, user_note, due_at, stability, difficulty, reviewed_at, created_at, changed_at";

function saveCard(raw: Database, changedAt: number, note: string | null = null): number {
  raw.query(`INSERT INTO cards (${CARD_COLUMNS}, edited_at, scheduled_at) VALUES ('grc', 'λόγος', '', 'greek', 'iliad', '1.1', 3, 'word', 'Case=Nom', ?, 5000, 2.5, 4.1, 300, 250, ?, ?, ?)`)
    .run(note, changedAt, note === null ? 0 : changedAt, changedAt);
  return raw.query<{ id: number }, []>("SELECT last_insert_rowid() AS id").get()!.id;
}

const cards = (raw: Database) => raw.query(`SELECT ${CARD_COLUMNS} FROM cards`).all();
const byKey = (items: SyncItem[]) => items.toSorted((x, y) => `${x.kind}${x.key}`.localeCompare(`${y.kind}${y.key}`));

describe("sync store", () => {
  test("a word, a tracked feature and a card reach another device as they were, and only once", () => {
    const desktop = device();
    desktop.raw.exec(`
      INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at, status_at) VALUES ('grc', 'λόγος', '', 3, 1, 100, 100);
      INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at, status_at) VALUES ('grc', 'καί', '', 0, 2, 100, NULL);
      INSERT INTO grammar (lang, feat, status, updated_at) VALUES ('grc', 'Mood=Opt', 1, 200);
    `);
    saveCard(desktop.raw, 300, "a note");
    const items = collectChanges(desktop.sql, 0);
    // The word only looked up is no choice of the learner's.
    expect(items.map((i) => i.kind).toSorted()).toEqual(["card", "grammar", "vocab"]);

    const phone = device();
    expect(applyItems(phone.sql, items, { cursor: 7, pushedThrough: 99 })).toBe(3);
    expect(cards(phone.raw)).toEqual(cards(desktop.raw));
    expect(phone.raw.query("SELECT status, status_at FROM vocab").all()).toEqual([{ status: 3, status_at: 100 }]);
    expect(byKey(collectChanges(phone.sql, 0))).toEqual(byKey(items));
    expect(readSyncMeta(phone.sql)).toEqual({ cursor: 7, pushedThrough: 99 });
    expect(applyItems(phone.sql, items, { cursor: 8 })).toBe(0);
    expect(collectChanges(desktop.sql, 300)).toEqual([]);
  });

  test("the later change wins on the device too, and at equal times the greater status", () => {
    const phone = device();
    phone.raw.exec("INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at, status_at) VALUES ('grc', 'λόγος', '', 1, 0, 500, 500)");
    const word = (status: string, at: number): SyncItem => ({ kind: "vocab", key: '["grc","λόγος",""]', value: status, at });
    const status = () => phone.raw.query("SELECT status, status_at FROM vocab").get();
    expect(applyItems(phone.sql, [word("3", 400)], { cursor: 1 })).toBe(0);
    expect(applyItems(phone.sql, [word("0", 500)], { cursor: 2 })).toBe(0);
    expect(applyItems(phone.sql, [word("3", 500)], { cursor: 3 })).toBe(1);
    expect(status()).toEqual({ status: 3, status_at: 500 });
    expect(applyItems(phone.sql, [word("0", 600)], { cursor: 4 })).toBe(1);
    expect(status()).toEqual({ status: 0, status_at: 600 });
  });

  test("a deleted card stays deleted against older copies and returns when saved again after", () => {
    const desktop = device();
    const id = saveCard(desktop.raw, 300);
    const saved = collectChanges(desktop.sql, 0);
    deleteCard(desktop.sql, id, 400);
    const deleted = collectChanges(desktop.sql, 300);
    expect(deleted).toEqual([{ kind: "card", key: saved[0]!.key, value: null, at: 400 }]);

    const phone = device();
    saveCard(phone.raw, 350, "edited on the phone");
    expect(applyItems(phone.sql, deleted, { cursor: 1 })).toBe(1);
    expect(cards(phone.raw)).toEqual([]);
    expect(applyItems(phone.sql, saved, { cursor: 2 })).toBe(0);
    expect(cards(phone.raw)).toEqual([]);

    const resaved = [{ ...saved[0]!, at: 500 }];
    expect(applyItems(phone.sql, resaved, { cursor: 3 })).toBe(1);
    expect(cards(phone.raw)).toHaveLength(1);
    expect(collectChanges(phone.sql, 0).filter((i) => i.value === null)).toEqual([]);
  });

  test("skips items it cannot read or does not keep, and still advances the cursor", () => {
    const phone = device();
    const items: SyncItem[] = [
      { kind: "shelf", key: '["greek","iliad"]', value: "{}", at: 1 },
      { kind: "bookmark", key: '["greek","iliad","1.1"]', value: '{"cite":"1.1","quote":null,"label":null}', at: 1 },
      { kind: "place", key: '["greek","iliad"]', value: '{"cite":"1.1","quote":null}', at: 1 },
      { kind: "vocab", key: "λόγος", value: "3", at: 1 },
      { kind: "vocab", key: '["grc","λόγος",""]', value: "2", at: 1 },
      { kind: "card", key: '["grc","λόγος","","greek","iliad","1.1",3,"word"]', value: '{"createdAt":"yesterday"}', at: 1 },
    ];
    expect(applyItems(phone.sql, items, { cursor: 9 })).toBe(0);
    expect(collectChanges(phone.sql, 0)).toEqual([]);
    expect(readSyncMeta(phone.sql).cursor).toBe(9);
  });

  test("undoing a rating after a debounced sync propagates card, vocab, and grammar reverts", () => {
    const desktop = device();
    const phone = device();
    const id = saveCard(desktop.raw, 100);
    desktop.raw.exec(`
      INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at, status_at) VALUES ('grc', 'λόγος', '', 1, 1, 100, 100);
      INSERT INTO grammar (lang, feat, status, updated_at) VALUES ('grc', 'Mood=Opt', 1, 100);
    `);

    const init = collectChanges(desktop.sql, 0);
    applyItems(desktop.sql, [], { cursor: 1, pushedThrough: 100 });
    applyItems(phone.sql, init, { cursor: 1 });

    // Rate at t=1000 promoting vocab and grammar to Known (3), then debounced sync pushes at t=3000.
    const ratedAt = 1000;
    desktop.raw.query("UPDATE cards SET due_at = 99999, stability = 25, difficulty = 3.5, reviewed_at = ?, changed_at = ? WHERE id = ?")
      .run(ratedAt, ratedAt, id);
    desktop.raw.query("UPDATE vocab SET status = 3, updated_at = ?, status_at = ? WHERE lemma = 'λόγος'").run(ratedAt, ratedAt);
    desktop.raw.query("UPDATE grammar SET status = 3, updated_at = ? WHERE feat = 'Mood=Opt'").run(ratedAt);
    const pushed = collectChanges(desktop.sql, readSyncMeta(desktop.sql).pushedThrough);
    expect(pushed).toHaveLength(3);
    applyItems(desktop.sql, [], { cursor: 2, pushedThrough: 2999 });
    expect(applyItems(phone.sql, pushed, { cursor: 2 })).toBe(3);

    // Undo even when wall clock trails pushedThrough: monotonic timestamp clears the watermark.
    const restoreAt = nextSyncTimestamp(2500, ratedAt, readSyncMeta(desktop.sql).pushedThrough);
    expect(restoreAt).toBe(3000);
    desktop.raw.query("UPDATE cards SET due_at = 5000, stability = 2.5, difficulty = 4.1, reviewed_at = 300, changed_at = ? WHERE id = ?")
      .run(restoreAt, id);
    desktop.raw.query("UPDATE vocab SET status = 1, updated_at = ?, status_at = ? WHERE lemma = 'λόγος'").run(restoreAt, restoreAt);
    desktop.raw.query("UPDATE grammar SET status = 1, updated_at = ? WHERE feat = 'Mood=Opt'").run(restoreAt);

    const reverted = collectChanges(desktop.sql, readSyncMeta(desktop.sql).pushedThrough);
    expect(reverted).toHaveLength(3);
    expect(applyItems(phone.sql, reverted, { cursor: 3 })).toBe(3);
    expect(phone.raw.query("SELECT due_at, stability, reviewed_at FROM cards").get()).toEqual({ due_at: 5000, stability: 2.5, reviewed_at: 300 });
    expect(phone.raw.query("SELECT status, status_at FROM vocab").get()).toEqual({ status: 1, status_at: 3000 });
    expect(phone.raw.query("SELECT status, updated_at FROM grammar").get()).toEqual({ status: 1, updated_at: 3000 });
  });

  test("restoring a deleted card clears its tombstone and revives exact state after deletion synced", () => {
    const desktop = device();
    const phone = device();
    const id = saveCard(desktop.raw, 200, "keep this note");
    const saved = desktop.raw.query<Record<string, unknown>, [number]>(`SELECT id, ${CARD_COLUMNS} FROM cards WHERE id = ?`).get(id)!;
    applyItems(phone.sql, collectChanges(desktop.sql, 0), { cursor: 1 });
    applyItems(desktop.sql, [], { cursor: 1, pushedThrough: 200 });

    const { card, deletedAt } = deleteCard(desktop.sql, id, 400);
    const delItems = collectChanges(desktop.sql, 200);
    applyItems(desktop.sql, [], { cursor: 2, pushedThrough: 400 });
    expect(applyItems(phone.sql, delItems, { cursor: 2 })).toBe(1);
    expect(cards(phone.raw)).toEqual([]);

    // Same-millisecond restore beats the deletion tombstone and clears card_tombstones.
    expect(restoreCard(desktop.sql, card!, deletedAt, 400)).toBe(id);
    const restoredItems = collectChanges(desktop.sql, 400);
    expect(restoredItems).toHaveLength(1);
    expect(restoredItems[0]!.value).not.toBeNull();
    expect(desktop.raw.query("SELECT * FROM card_tombstones").all()).toEqual([]);
    expect(applyItems(phone.sql, restoredItems, { cursor: 3 })).toBe(1);
    expect(cards(phone.raw)).toEqual([{ ...Object.fromEntries(Object.entries(saved).filter(([k]) => k !== "id")), changed_at: 401 }]);
  });

  test("undoing removal never overwrites a different card that reused the id", () => {
    const desk = device();
    const id = saveCard(desk.raw, 100, "original");
    const { card, deletedAt } = deleteCard(desk.sql, id, 100);
    expect(deletedAt).toBe(101);
    const replacement = saveCard(desk.raw, 110, "new");
    desk.raw.query("UPDATE cards SET cite = '1.2'").run();
    expect(replacement).toBe(id);
    const restored = restoreCard(desk.sql, card!, deletedAt, 120);
    expect(desk.raw.query("SELECT id, cite, user_note FROM cards ORDER BY cite").all()).toEqual([
      { id: restored, cite: "1.1", user_note: "original" },
      { id, cite: "1.2", user_note: "new" },
    ]);
    // A second undo (or recreation by another device) still leaves precisely one copy of the same token.
    expect(restoreCard(desk.sql, card!, deletedAt, 121)).toBe(restored);
    expect(collectChanges(desk.sql, 120)).toHaveLength(1);
  });

  test("a card whose word moved in this device's text is still the same card to the others", () => {
    const desktop = device();
    const id = saveCard(desktop.raw, 300);
    const phone = device();
    applyItems(phone.sql, collectChanges(desktop.sql, 0), { cursor: 1 });

    // The desktop's rebuilt text has the word elsewhere; the phone reviews the card where it was.
    desktop.raw.query(`UPDATE cards SET cite = '1.7', tok_idx = 0, origin = '["1.1",3]', placed = 1`).run();
    phone.raw.query("UPDATE cards SET due_at = 9000, changed_at = 400").run();
    expect(applyItems(desktop.sql, collectChanges(phone.sql, 300), { cursor: 2 })).toBe(1);
    expect(desktop.raw.query("SELECT cite, tok_idx, due_at, placed FROM cards").all())
      .toEqual([{ cite: "1.7", tok_idx: 0, due_at: 9000, placed: null }]);

    deleteCard(desktop.sql, id, 500);
    expect(applyItems(phone.sql, collectChanges(desktop.sql, 400), { cursor: 3 })).toBe(1);
    expect(cards(phone.raw)).toEqual([]);
  });

  test("a quote filled in later reaches the others without passing for a newer change", () => {
    const desktop = device();
    saveCard(desktop.raw, 300);
    const phone = device();
    applyItems(phone.sql, collectChanges(desktop.sql, 0), { cursor: 1 });
    phone.raw.query("UPDATE cards SET due_at = 9000, changed_at = 400, scheduled_at = 400").run();

    const quote = '["μῆνιν ἄειδε ","λόγος"," θεά"]';
    desktop.raw.query("UPDATE cards SET quote = ?").run(quote);
    applyItems(desktop.sql, [], { cursor: 1, pushedThrough: 300 });
    repushAll(desktop.sql);
    const items = collectChanges(desktop.sql, readSyncMeta(desktop.sql).pushedThrough);
    expect(items).toHaveLength(1);
    // The phone reviewed since, so its schedule stands, and it takes the quote; so does a device still at the old state.
    expect(applyItems(phone.sql, items, { cursor: 2 })).toBe(1);
    expect(phone.raw.query("SELECT quote, due_at FROM cards").all()).toEqual([{ quote, due_at: 9000 }]);
    const tablet = device();
    saveCard(tablet.raw, 300);
    expect(applyItems(tablet.sql, items, { cursor: 2 })).toBe(1);
    expect(tablet.raw.query("SELECT quote FROM cards").all()).toEqual([{ quote }]);
    // An older client's review carries no quote and leaves ours alone.
    const reviewed = collectChanges(phone.sql, 300)
      .map((item) => ({ ...item, value: JSON.stringify({ ...JSON.parse(item.value!), quote: undefined }) }));
    expect(applyItems(tablet.sql, reviewed, { cursor: 3 })).toBe(1);
    expect(tablet.raw.query("SELECT quote, due_at FROM cards").all()).toEqual([{ quote, due_at: 9000 }]);
  });

  test("highlights sync across devices, keep identity across boundary edits, and respect tombstones and undo", () => {
    const desktop = device();
    const phone = device();
    const HL_COLS = "id, lang, corpus_id, work_slug, start_cite, start_tok, end_cite, end_tok, note, tags_json, review_state, due_at, stability, difficulty, reviewed_at, created_at, changed_at";
    desktop.raw.query(
      `INSERT INTO highlights (${HL_COLS}) VALUES ('hl-1', 'la', 'latin', 'aeneid', '1.1', 0, '1.1', 3, 'opening formula', '["epic","word order"]', 'active', 5000, 3, 5, 400, 300, 400)`,
    ).run();

    const pushed = collectChanges(desktop.sql, 0);
    expect(pushed).toHaveLength(1);
    expect(pushed[0]!.kind).toBe("highlight");
    expect(pushed[0]!.key).toBe("hl-1");

    expect(applyItems(phone.sql, pushed, { cursor: 1 })).toBe(1);
    expect(phone.raw.query(`SELECT ${HL_COLS} FROM highlights`).all())
      .toEqual(desktop.raw.query(`SELECT ${HL_COLS} FROM highlights`).all());

    // Adjusting span boundaries and pausing review updates the same highlight in place.
    desktop.raw.query("UPDATE highlights SET end_cite = '1.2', end_tok = 5, review_state = 'paused', changed_at = 500 WHERE id = 'hl-1'").run();
    const edited = collectChanges(desktop.sql, 400);
    expect(applyItems(phone.sql, edited, { cursor: 2 })).toBe(1);
    expect(phone.raw.query("SELECT end_cite, end_tok, review_state FROM highlights WHERE id = 'hl-1'").get())
      .toEqual({ end_cite: "1.2", end_tok: 5, review_state: "paused" });

    // Deleting creates a tombstone that suppresses older snapshots; Undo restores cleanly with a monotonic timestamp.
    applyItems(desktop.sql, [], { cursor: 2, pushedThrough: 500 });
    const { highlight, deletedAt } = deleteHighlight(desktop.sql, "hl-1", 600);
    const delItems = collectChanges(desktop.sql, 500);
    expect(delItems).toEqual([{ kind: "highlight", key: "hl-1", value: null, at: 600 }]);
    expect(applyItems(phone.sql, delItems, { cursor: 3 })).toBe(1);
    expect(phone.raw.query("SELECT * FROM highlights").all()).toEqual([]);
    expect(applyItems(phone.sql, pushed, { cursor: 4 })).toBe(0);

    expect(restoreHighlight(desktop.sql, highlight!, deletedAt, 600)).toBe("hl-1");
    const restored = collectChanges(desktop.sql, 600);
    expect(restored).toHaveLength(1);
    expect(restored[0]!.value).not.toBeNull();
    expect(applyItems(phone.sql, restored, { cursor: 5 })).toBe(1);
    expect(phone.raw.query("SELECT id, end_cite, review_state FROM highlights").all())
      .toEqual([{ id: "hl-1", end_cite: "1.2", review_state: "paused" }]);

    // Moved-corpus migration re-keys highlights alongside cards.
    migrateMovedCorpora(phone.sql, { latin: { reader: "roman" } });
    expect(phone.raw.query("SELECT corpus_id FROM highlights WHERE id = 'hl-1'").get()).toEqual({ corpus_id: "roman" });
  });

  test("a phrase on a translation keeps its side between devices, is never reviewed, and survives an older app's edit", () => {
    const desktop = device();
    const phone = device();
    desktop.raw.query(
      "INSERT INTO highlights (id, lang, corpus_id, work_slug, start_cite, start_tok, end_cite, end_tok, note, review_state, created_at, changed_at, quote, side) "
      + `VALUES ('hl-en', 'grc', 'greek', 'iliad-1', '1.1', 1, '1.1', 3, NULL, 'paused', 300, 400, '["","wrath sing",""]', 'en')`,
    ).run();
    const pushed = collectChanges(desktop.sql, 0);
    expect(applyItems(phone.sql, pushed, { cursor: 1 })).toBe(1);
    const row = () => phone.raw.query("SELECT side, note, review_state, start_tok FROM highlights").get();
    expect(row()).toEqual({ side: "en", note: null, review_state: "paused", start_tok: 1 });

    // An older app sends the same words back without a side, with a note added and review turned on.
    const { side: _, ...old } = JSON.parse(pushed[0]!.value!);
    const edited = { ...old, note: "from the old app", reviewState: "active" };
    expect(applyItems(phone.sql, [{ ...pushed[0]!, value: JSON.stringify(edited), at: 500 }], { cursor: 2 })).toBe(1);
    expect(row()).toEqual({ side: "en", note: "from the old app", review_state: "paused", start_tok: 1 });

    // A phrase an older app saved names no side: it is on the original.
    expect(applyItems(phone.sql, [{ ...pushed[0]!, key: "hl-old", value: JSON.stringify(old), at: 600 }], { cursor: 3 })).toBe(1);
    expect(phone.raw.query("SELECT side FROM highlights WHERE id = 'hl-old'").get()).toEqual({ side: null });
  });

  test("a user database from before translation phrases keeps them on the original and pulls everything once more", () => {
    const raw = new Database(":memory:");
    const adapter = {
      exec: (s: string, bind?: unknown[]) => (bind ? raw.query(s).run(...(bind as SQLQueryBindings[])) : raw.exec(s)),
      tableColumns: (table: string) => raw.query<{ name: string }, []>(`PRAGMA table_info(${table})`).all().map((r) => r.name),
    };
    ensureUserDbSchema(adapter);
    raw.exec(`
      ALTER TABLE highlights DROP COLUMN side;
      ALTER TABLE highlights DROP COLUMN edited_at;
      ALTER TABLE highlights DROP COLUMN scheduled_at;
      INSERT INTO highlights (id, lang, corpus_id, work_slug, start_cite, start_tok, end_cite, end_tok, note, reviewed_at, created_at, changed_at, placed)
        VALUES ('hl-1', 'grc', 'greek', 'iliad-1', '1.1', 0, '1.1', 2, 'kept', 9, 1, 9, 0);
      INSERT INTO meta (k, v) VALUES ('sync_cursor', '42');
    `);
    ensureUserDbSchema(adapter);
    // Its last change was a rating, so the note is as old as the phrase. A phrase not found before is looked for again.
    expect(raw.query("SELECT side, start_tok, end_tok, placed, edited_at, scheduled_at FROM highlights").get())
      .toEqual({ side: null, start_tok: 0, end_tok: 2, placed: null, edited_at: 1, scheduled_at: 9 });
    expect(raw.query("SELECT v FROM meta WHERE k = 'sync_cursor'").all()).toEqual([]);
  });
});

const ILIAD = { corpusId: "greek", workSlug: "iliad-1" };
const at = (cite: string, quote: string | null = null) => ({ ...ILIAD, cite, quote });
const place = (d: Device) => d.raw.query("SELECT last_cite, furthest_ord, finished FROM progress").get();
const marks = (d: Device) => listBookmarks(d.sql).map((b) => [b.cite, b.label]);

describe("reading places and bookmarks on two devices", () => {
  test("the latest reading is the place on both, wherever it left off, and how far the work was read is kept", async () => {
    const sync = await account();
    const [laptop, phone] = [device(), device()];
    savePlace(laptop.sql, at("1.400"), 400, NOW + 10);
    await sync(laptop, NOW + 20);
    await sync(phone, NOW + 30);
    expect(place(phone)).toEqual({ last_cite: "1.400", furthest_ord: 400, finished: 0 });

    // The phone turns back to reread; the laptop's older place does not win when it syncs after.
    savePlace(phone.sql, at("1.20"), 20, NOW + 40);
    await sync(phone, NOW + 50);
    await sync(laptop, NOW + 60);
    for (const d of [laptop, phone]) expect(place(d)).toEqual({ last_cite: "1.20", furthest_ord: 400, finished: 0 });
  });

  test("a place read offline before the other device's last reading does not undo it", async () => {
    const sync = await account();
    const [laptop, phone] = [device(), device()];
    savePlace(phone.sql, at("1.50"), 50, NOW + 10);
    savePlace(laptop.sql, at("1.90"), 90, NOW + 20);
    await sync(laptop, NOW + 30);
    await sync(phone, NOW + 40);
    await sync(laptop, NOW + 50);
    for (const d of [laptop, phone]) expect(place(d)).toMatchObject({ last_cite: "1.90" });
  });

  test("reading on after a sync counts as later on a device whose clock runs behind", async () => {
    const sync = await account();
    const [laptop, slow] = [device(), device()];
    savePlace(laptop.sql, at("1.90"), 90, NOW + 1000);
    await sync(laptop, NOW + 1010);
    await sync(slow, NOW + 1020);
    savePlace(slow.sql, at("1.95"), 95, NOW + 500);
    await sync(slow, NOW + 1100);
    await sync(laptop, NOW + 1200);
    expect(place(laptop)).toMatchObject({ last_cite: "1.95" });
  });

  test("a finished mark, and taking it back, reach the other device without moving the place", async () => {
    const sync = await account();
    const [laptop, phone] = [device(), device()];
    savePlace(laptop.sql, at("1.611"), 610, NOW + 10);
    setFinished(laptop.sql, ILIAD, true, NOW + 10);
    await sync(laptop, NOW + 20);
    await sync(phone, NOW + 30);
    expect(place(phone)).toEqual({ last_cite: "1.611", furthest_ord: 610, finished: 1 });
    setFinished(phone.sql, ILIAD, false, NOW + 40);
    savePlace(laptop.sql, at("1.1"), 0, NOW + 50);
    for (const [d, t] of [[phone, 60], [laptop, 70], [phone, 80]] as const) await sync(d, NOW + t);
    for (const d of [laptop, phone]) expect(place(d)).toEqual({ last_cite: "1.1", furthest_ord: 610, finished: 0 });
  });

  test("a mark that arrives ahead of its place in one answer is kept", () => {
    const phone = device();
    const key = '["greek","iliad-1"]';
    expect(applyItems(phone.sql, [
      { kind: "finished", key, value: "1", at: 5 },
      { kind: "place", key, value: '{"cite":"1.611","quote":null,"furthest":610}', at: 5 },
    ], { cursor: 1 })).toBe(2);
    expect(place(phone)).toMatchObject({ finished: 1 });
  });

  test("a passage bookmarked on both devices is one bookmark, with its label, and goes from both when removed", async () => {
    const sync = await account();
    const [laptop, phone] = [device(), device()];
    toggleBookmark(laptop.sql, at("1.1"), "the wrath", NOW + 10);
    toggleBookmark(phone.sql, at("1.1"), null, NOW + 20);
    toggleBookmark(phone.sql, at("1.7"), null, NOW + 25);
    for (const [d, t] of [[laptop, 30], [phone, 40], [laptop, 50]] as const) await sync(d, NOW + t);
    for (const d of [laptop, phone]) expect(marks(d)).toEqual([["1.7", null], ["1.1", "the wrath"]]);

    labelBookmark(phone.sql, at("1.1"), "invocation", NOW + 60);
    await sync(phone, NOW + 70);
    await sync(laptop, NOW + 80);
    expect(marks(laptop)).toEqual([["1.7", null], ["1.1", "invocation"]]);

    expect(toggleBookmark(laptop.sql, at("1.1"), null, NOW + 90)).toBe(false);
    await sync(laptop, NOW + 100);
    await sync(phone, NOW + 110);
    for (const d of [laptop, phone]) expect(marks(d)).toEqual([["1.7", null]]);
    // Undo makes it again, and nothing is left to send afterwards.
    expect(toggleBookmark(laptop.sql, at("1.1"), "invocation", NOW + 120)).toBe(true);
    for (const [d, t] of [[laptop, 130], [phone, 140], [laptop, 150], [phone, 160]] as const) await sync(d, NOW + t);
    for (const d of [laptop, phone]) {
      expect(marks(d)).toEqual([["1.1", "invocation"], ["1.7", null]]);
      expect(collectChanges(d.sql, readSyncMeta(d.sql).pushedThrough)).toEqual([]);
    }
  });

  test("a bookmark that a rebuilt text renumbered is still the same one to a device with the old text", async () => {
    const sync = await account();
    const [updated, old] = [device(), device()];
    toggleBookmark(old.sql, at("3.5", "μῆνιν ἄειδε"), null, NOW + 10);
    await sync(old, NOW + 20);
    await sync(updated, NOW + 30);
    // As the worker does on finding the words at 3.6; then the reader marks what is 3.5 there.
    expect(updated.raw.query("SELECT cite, quote, placed FROM bookmarks").get()).toEqual({ cite: "3.5", quote: "μῆνιν ἄειδε", placed: null });
    updated.raw.query("UPDATE bookmarks SET cite = '3.6', placed = 1").run();
    toggleBookmark(updated.sql, at("3.5", "ἄνδρα μοι"), null, NOW + 40);
    expect(marks(updated)).toEqual([["3.5", null], ["3.6", null]]);

    toggleBookmark(updated.sql, at("3.6"), null, NOW + 50);
    await sync(updated, NOW + 60);
    await sync(old, NOW + 70);
    expect(old.raw.query("SELECT quote FROM bookmarks").all()).toEqual([{ quote: "ἄνδρα μοι" }]);
  });

  test("a user database from before places synced keeps them, and sends and pulls everything once more", () => {
    const { raw, sql } = device();
    const adapter = {
      exec: (s: string, bind?: unknown[]) => (bind ? raw.query(s).run(...(bind as SQLQueryBindings[])) : raw.exec(s)),
      tableColumns: (table: string) => raw.query<{ name: string }, []>(`PRAGMA table_info(${table})`).all().map((r) => r.name),
    };
    raw.exec(`
      DROP TABLE bookmarks;
      DROP TABLE bookmark_tombstones;
      ALTER TABLE progress DROP COLUMN finished_at;
      ALTER TABLE progress DROP COLUMN placed;
      CREATE TABLE bookmarks (
        corpus_id TEXT NOT NULL, work_slug TEXT NOT NULL, cite TEXT NOT NULL, label TEXT, created_at INTEGER NOT NULL, quote TEXT,
        PRIMARY KEY (corpus_id, work_slug, cite)
      ) WITHOUT ROWID;
      INSERT INTO bookmarks VALUES ('greek', 'iliad-1', '1.1', 'the wrath', 100, 'μῆνιν'), ('greek', 'iliad-1', '1.7', NULL, 200, NULL);
      INSERT INTO progress (corpus_id, work_slug, last_cite, furthest_ord, updated_at, finished) VALUES ('greek', 'iliad-1', '1.611', 610, 300, 1), ('greek', 'iliad-2', '2.1', 0, 400, 0);
      INSERT INTO meta (k, v) VALUES ('sync_cursor', '42'), ('sync_pushed_through', '900');
    `);
    ensureUserDbSchema(adapter);
    ensureUserDbSchema(adapter);
    expect(listBookmarks(sql).map((b) => [b.cite, b.label, b.created_at, b.quote])).toEqual([["1.7", null, 200, null], ["1.1", "the wrath", 100, "μῆνιν"]]);
    expect(readSyncMeta(sql)).toEqual({ cursor: 0, pushedThrough: 0 });
    expect(collectChanges(sql, 0).map((i) => [i.kind, i.at])).toEqual([
      ["bookmark", 100], ["bookmark", 200], ["place", 300], ["place", 400], ["finished", 300],
    ]);
  });
});

type Device = ReturnType<typeof device>;
const NOW = 1_000_000;

/** An account on the real server, and one sync of a device with it as account.ts and the worker make it. */
async function account() {
  const { db } = await memoryD1();
  const { token } = await createAccount(db, NOW);
  return async (d: Device, at: number) => {
    const { cursor, pushedThrough } = readSyncMeta(d.sql);
    const body = { since: cursor, items: collectChanges(d.sql, pushedThrough) };
    const res = (await (await sync(db, post("/api/sync", body, { token }), at)).json()) as SyncResponse;
    applyItems(d.sql, res.items, { cursor: res.cursor, pushedThrough: at - 1 });
  };
}

/** The learner's writes, as the worker makes them; `old` as an app from before the two times makes them. */
const ITEMS = {
  card: {
    create: (d: Device, at: number) => void saveCard(d.raw, at),
    note: (d: Device, at: number, old = false) =>
      d.raw.query(`UPDATE cards SET user_note = 'mine', changed_at = ?1${old ? "" : ", edited_at = ?1"}`).run(at),
    review: (d: Device, at: number, old = false) =>
      d.raw.query(`UPDATE cards SET due_at = 7000, stability = 9, reviewed_at = ?1, changed_at = ?1${old ? "" : ", scheduled_at = ?1"}`).run(at),
    remove: (d: Device, at: number) => void deleteCard(d.sql, d.raw.query<{ id: number }, []>("SELECT id FROM cards").get()!.id, at),
    read: (d: Device) => d.raw.query("SELECT user_note AS note, due_at, stability, reviewed_at FROM cards").all(),
  },
  highlight: {
    create: (d: Device, at: number) =>
      void d.raw.query(
        "INSERT INTO highlights (id, lang, corpus_id, work_slug, start_cite, start_tok, end_cite, end_tok, review_state, due_at, "
        + "stability, reviewed_at, created_at, changed_at, edited_at, scheduled_at) "
        + "VALUES ('hl', 'grc', 'greek', 'iliad-1', '1.1', 0, '1.1', 2, 'active', 5000, 2.5, 300, 250, ?1, 0, ?1)",
      ).run(at),
    note: (d: Device, at: number, old = false) =>
      d.raw.query(`UPDATE highlights SET note = 'mine', changed_at = ?1${old ? "" : ", edited_at = ?1"}`).run(at),
    review: (d: Device, at: number, old = false) =>
      d.raw.query(`UPDATE highlights SET due_at = 7000, stability = 9, reviewed_at = ?1, changed_at = ?1${old ? "" : ", scheduled_at = ?1"}`).run(at),
    remove: (d: Device, at: number) => void deleteHighlight(d.sql, "hl", at),
    read: (d: Device) => d.raw.query("SELECT note, due_at, stability, reviewed_at FROM highlights").all(),
  },
} as const;

/** Two devices and a third to sign in later, all after both hold one freshly saved card or phrase. */
async function shared(kind: keyof typeof ITEMS) {
  const sync = await account();
  const [desktop, phone, tablet] = [device(), device(), device()];
  ITEMS[kind].create(desktop, NOW + 10);
  await sync(desktop, NOW + 20);
  await sync(phone, NOW + 30);
  return { sync, desktop, phone, tablet, item: ITEMS[kind] };
}

const BOTH = [{ note: "mine", due_at: 7000, stability: 9, reviewed_at: expect.any(Number) }];

describe("two devices that change one card or phrase", () => {
  for (const kind of ["card", "highlight"] as const) {
    for (const [first, second] of [["note", "review"], ["review", "note"]] as const) {
      for (const early of ["noter", "reviewer"] as const) {
        test(`${kind}: a ${first} then a ${second} elsewhere are both kept, the ${early} syncing first`, async () => {
          const { sync, desktop: noter, phone: reviewer, tablet, item } = await shared(kind);
          const write = { note: () => item.note(noter, NOW + (first === "note" ? 100 : 200)), review: () => item.review(reviewer, NOW + (first === "review" ? 100 : 200)) };
          write[first]();
          write[second]();
          const order = early === "noter" ? [noter, reviewer] : [reviewer, noter];
          let at = NOW + 300;
          for (const d of [...order, ...order, ...order]) await sync(d, at += 10);
          await sync(tablet, at + 10);
          for (const d of [noter, reviewer, tablet]) expect(item.read(d)).toEqual(BOTH);
          // Nothing is left to send, so devices do not keep answering each other.
          for (const d of order) expect(collectChanges(d.sql, readSyncMeta(d.sql).pushedThrough)).toEqual([]);
        });
      }
    }

    test(`${kind}: between a deletion and an edit the later one stands, as before`, async () => {
      for (const [deletedAt, editedAt, left] of [[200, 100, 0], [100, 200, 1]] as const) {
        const { sync, desktop, phone, item } = await shared(kind);
        item.note(phone, NOW + editedAt);
        item.remove(desktop, NOW + deletedAt);
        await sync(desktop, NOW + 300);
        await sync(phone, NOW + 310);
        await sync(desktop, NOW + 320);
        expect([item.read(desktop).length, item.read(phone).length]).toEqual([left, left]);
      }
    });

    test(`${kind}: a review from an older app keeps the note written here`, async () => {
      const { sync, desktop, phone: old, tablet, item } = await shared(kind);
      item.note(desktop, NOW + 100);
      await sync(desktop, NOW + 110);
      // The older app had not pulled the note: its whole record, newer and without it, replaces ours on the server.
      item.review(old, NOW + 200, true);
      await sync(old, NOW + 210);
      await sync(desktop, NOW + 220);
      await sync(desktop, NOW + 230);
      await sync(tablet, NOW + 240);
      for (const d of [desktop, tablet]) expect(item.read(d)).toEqual(BOTH);
    });
  }

  test("an older app's undone rating reaches a device that had pulled the rating", async () => {
    const { sync, desktop, phone: old, item } = await shared("card");
    const before = item.read(old);
    item.review(old, NOW + 100, true);
    await sync(old, NOW + 110);
    await sync(desktop, NOW + 120);
    old.raw.query("UPDATE cards SET due_at = 5000, stability = 2.5, reviewed_at = 300, changed_at = ?").run(NOW + 130);
    await sync(old, NOW + 140);
    await sync(desktop, NOW + 150);
    expect(item.read(desktop)).toEqual(before);
  });
});
