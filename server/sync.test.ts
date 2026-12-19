import { describe, expect, test } from "bun:test";
import { MAX_ITEMS, type SyncItem, type SyncResponse } from "../src/lib/sync-wire";
import type { D1Database } from "./api";
import { sync } from "./sync";
import { createAccount, memoryD1, ORIGIN, post } from "./testing";

const NOW = 1_000_000;
const DAY = 86_400_000;

async function account() {
  const { raw, db } = await memoryD1();
  const { token } = await createAccount(db, NOW);
  return { raw, db, token };
}

async function push(db: D1Database, token: string, since: number, items: SyncItem[], now = NOW): Promise<SyncResponse> {
  const res = await sync(db, post("/api/sync", { since, items }, { token }), now);
  expect(res.status).toBe(200);
  return (await res.json()) as SyncResponse;
}

const word = (lemma: string, value: string | null, at: number): SyncItem => ({ kind: "vocab", key: lemma, value, at });
const byKey = (items: SyncItem[]) => items.toSorted((x, y) => x.key.localeCompare(y.key));

describe("sync", () => {
  test("a second device pulls what the first pushed; a read-only poll takes no seq, and the cursor then skips it", async () => {
    const { raw, db, token } = await account();
    expect(await push(db, token, 0, [word("λόγος", "3", 900)])).toEqual({ cursor: 1, items: [word("λόγος", "3", 900)] });

    const second = await push(db, token, 0, []);
    expect(second).toEqual({ cursor: 1, items: [word("λόγος", "3", 900)] });
    expect((await push(db, token, second.cursor, [])).items).toEqual([]);
    expect(raw.query<{ seq: number }, []>("SELECT seq FROM accounts").get()).toEqual({ seq: 1 });
  });

  test("the later change wins, a deletion included; at equal times the greater value does, a deletion least", async () => {
    const { db, token } = await account();
    await push(db, token, 0, [word("a", "3", 500), word("b", "3", 500), word("c", "1", 500), word("d", null, 500)]);
    await push(db, token, 0, [word("a", "1", 400), word("b", null, 600), word("c", null, 500), word("d", "1", 500)]);
    expect(byKey((await push(db, token, 0, [])).items)).toEqual([
      word("a", "3", 500),
      word("b", null, 600),
      word("c", "1", 500),
      word("d", "1", 500),
    ]);
  });

  test("a push that loses comes back to its device with the winner; one that repeats the stored item stamps nothing", async () => {
    const { db, token } = await account();
    const first = await push(db, token, 0, [word("a", "3", 500)]);
    const stale = await push(db, token, first.cursor, [word("a", "1", 400)]);
    expect(stale.items).toEqual([word("a", "3", 500)]);

    const echo = await push(db, token, stale.cursor, [word("a", "3", 500)]);
    expect(echo.items).toEqual([]);
  });

  test("a change dated ahead of the server is stored as made when it arrived", async () => {
    const { db, token } = await account();
    expect((await push(db, token, 0, [word("a", "3", NOW + DAY)])).items).toEqual([word("a", "3", NOW)]);
    await push(db, token, 0, [word("a", "1", NOW + 1)], NOW + 2);
    expect((await push(db, token, 0, [])).items).toEqual([word("a", "1", NOW + 1)]);
  });

  test("refuses requests without a session or JSON, and malformed bodies", async () => {
    const { db, token } = await account();
    const empty = JSON.stringify({ since: 0, items: [] });
    const request = (headers: Record<string, string>, body: BodyInit = empty) =>
      new Request(`${ORIGIN}/api/sync`, { method: "POST", headers, body });

    for (const auth of [null, "Bearer nonsense", `Bearer ${"A".repeat(43)}`]) {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (auth) headers.Authorization = auth;
      expect((await sync(db, request(headers), NOW)).status).toBe(401);
    }
    for (const type of ["text/plain", "application/x-www-form-urlencoded", "multipart/form-data"]) {
      expect((await sync(db, request({ "Content-Type": type, Authorization: `Bearer ${token}` }), NOW)).status).toBe(415);
    }
    expect((await sync(db, request({ "Content-Type": "Application/JSON; charset=utf-8", Authorization: `Bearer ${token}` }), NOW)).status)
      .toBe(200);
    for (const body of [
      "{",
      JSON.stringify({ since: -1, items: [] }),
      JSON.stringify({ since: 0, items: [{ kind: "Vocab", key: "a", value: "1", at: 1 }] }),
      JSON.stringify({ since: 0, items: [{ kind: "vocab", key: "", value: "1", at: 1 }] }),
      JSON.stringify({ since: 0, items: [{ kind: "vocab", key: "a", value: 1, at: 1 }] }),
      JSON.stringify({ since: 0, items: Array.from({ length: MAX_ITEMS + 1 }, (_, i) => word(`w${i}`, "1", 1)) }),
    ]) {
      expect((await sync(db, request({ "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body), NOW)).status).toBe(400);
    }
  });

  test("enforces the body byte limit by Content-Length before reading, and while streaming without one", async () => {
    const { db, token } = await account();
    let streamRead = false;
    const precheckStream = new ReadableStream<Uint8Array>({
      pull(controller) {
        streamRead = true;
        controller.enqueue(new TextEncoder().encode("{}"));
        controller.close();
      },
    }, { highWaterMark: 0 });
    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
    const precheckReq = new Request(`${ORIGIN}/api/sync`, {
      method: "POST",
      headers: { ...headers, "Content-Length": String((1 << 20) + 1) },
      body: precheckStream,
    });
    expect((await sync(db, precheckReq, NOW)).status).toBe(413);
    expect(streamRead).toBe(false);
    expect(precheckReq.bodyUsed).toBe(false);

    let chunksPulled = 0;
    let cancelled = false;
    const chunk = new Uint8Array(256 * 1024);
    const hugeStream = new ReadableStream<Uint8Array>({
      pull(controller) {
        chunksPulled++;
        controller.enqueue(chunk);
      },
      cancel() {
        cancelled = true;
      },
    }, { highWaterMark: 0 });
    const streamed = await sync(db, new Request(`${ORIGIN}/api/sync`, { method: "POST", headers, body: hugeStream }), NOW);
    expect(streamed.status).toBe(413);
    expect(chunksPulled).toBe(5); // 4 × 256 KiB = 1 MiB; the 5th chunk crosses the limit and aborts
    expect(cancelled).toBe(true);
  });
});
