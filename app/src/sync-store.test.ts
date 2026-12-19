import { Database, type SQLQueryBindings } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import { ensureUserDbSchema } from "../../src/lib/pack-codec";
import type { SyncItem } from "../../src/lib/sync-wire";
import { applyItems, collectChanges, deleteCard, readSyncMeta, type SyncSql } from "./sync-store";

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
  raw.query(`INSERT INTO cards (${CARD_COLUMNS}) VALUES ('grc', 'λόγος', '', 'greek', 'iliad', '1.1', 3, 'word', 'Case=Nom', ?, 5000, 2.5, 4.1, 300, 250, ?)`)
    .run(note, changedAt);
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
      { kind: "bookmark", key: '["greek","iliad","1.1"]', value: "{}", at: 1 },
      { kind: "vocab", key: "λόγος", value: "3", at: 1 },
      { kind: "vocab", key: '["grc","λόγος",""]', value: "2", at: 1 },
      { kind: "card", key: '["grc","λόγος","","greek","iliad","1.1",3,"word"]', value: '{"createdAt":"yesterday"}', at: 1 },
    ];
    expect(applyItems(phone.sql, items, { cursor: 9 })).toBe(0);
    expect(collectChanges(phone.sql, 0)).toEqual([]);
    expect(readSyncMeta(phone.sql).cursor).toBe(9);
  });
});
