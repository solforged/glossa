// Learner items synced across a signed-in account's devices (POST /api/sync). An item is a kind ("vocab", "card"), a
// key and a value the server never reads; it keeps the latest value of each item and stamps every change with the
// account's next sequence number, the cursor devices pull changes by.
import {
  MAX_ITEMS,
  MAX_KEY_CHARS,
  MAX_VALUE_CHARS,
  type SyncItem,
  type SyncRequest,
  type SyncResponse,
} from "../src/lib/sync-wire";
import { authenticate, type D1Database, json, readJson, requireJson, unauthorized } from "./api";

const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.length > 0 && v.length <= max;
const isTime = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;

/**
 * Parses a sync body into items with only the known fields, or says what is wrong with it. Each `at` is capped at
 * `now`, so a device whose clock runs ahead cannot outrank changes made after it on other devices.
 */
export function parseSyncRequest(body: unknown, now: number): SyncRequest | string {
  if (typeof body !== "object" || body === null) return "body must be an object";
  const { since, items } = body as Record<string, unknown>;
  if (!isTime(since)) return "since must be a non-negative integer";
  if (!Array.isArray(items)) return "items must be an array";
  if (items.length > MAX_ITEMS) return `at most ${MAX_ITEMS} items per sync`;
  const out: SyncRequest = { since, items: [] };
  for (const item of items as unknown[]) {
    const { kind, key, value, at } = (item ?? {}) as Record<string, unknown>;
    if (
      typeof kind !== "string" || !/^[a-z]{1,16}$/.test(kind) || !isText(key, MAX_KEY_CHARS)
      || !(value === null || isText(value, MAX_VALUE_CHARS)) || !isTime(at)
    ) {
      return "malformed item";
    }
    out.items.push({ kind, key, value, at: Math.min(at, now) });
  }
  return out;
}

// The merge runs inside the upsert, so two syncs of one account cannot interleave a read and a write. The later
// change wins; at equal times the greater value does (a deletion counting least), so every device ends on the same
// value in whatever order they sync. A pushed item that loses still takes the sync's seq unless it repeats the stored
// one exactly, so the device that pushed it pulls the winner back. Joining `accounts` stamps the sync's seq and
// writes nothing for an account deleted since it authenticated.
const SUPERSEDES = "excluded.at > items.at OR (excluded.at = items.at AND IFNULL(excluded.value, '') > IFNULL(items.value, ''))";
const UPSERT_ITEMS = `INSERT INTO items (account_id, kind, key, value, at, seq)
SELECT a.id, json_extract(c.value, '$.kind'), json_extract(c.value, '$.key'), json_extract(c.value, '$.value'),
  json_extract(c.value, '$.at'), a.seq
FROM accounts a, json_each(?2) c WHERE a.id = ?1
ON CONFLICT (account_id, kind, key) DO UPDATE SET
  value = CASE WHEN ${SUPERSEDES} THEN excluded.value ELSE items.value END,
  at = CASE WHEN ${SUPERSEDES} THEN excluded.at ELSE items.at END,
  seq = excluded.seq
WHERE NOT (excluded.at = items.at AND excluded.value IS items.value)`;

/** `POST /api/sync`: merges the device's items and returns everything stamped after its cursor, in one transaction. */
export async function sync(db: D1Database, request: Request, now: number): Promise<Response> {
  const notJson = requireJson(request);
  if (notJson) return notJson;
  const accountId = await authenticate(db, request);
  if (accountId === null) return unauthorized();
  const body = await readJson(request);
  if (!body.ok) return body.response;
  const req = parseSyncRequest(body.body, now);
  if (typeof req === "string") return json({ error: req }, 400);

  // Only a sync that writes takes a new seq; every sync records that the account is in use.
  const results = await db.batch([
    req.items.length > 0
      ? db.prepare("UPDATE accounts SET seq = seq + 1, synced_at = ?2 WHERE id = ?1 RETURNING seq").bind(accountId, now)
      : db.prepare("UPDATE accounts SET synced_at = ?2 WHERE id = ?1 RETURNING seq").bind(accountId, now),
    ...(req.items.length > 0 ? [db.prepare(UPSERT_ITEMS).bind(accountId, JSON.stringify(req.items))] : []),
    db.prepare("SELECT kind, key, value, at FROM items WHERE account_id = ? AND seq > ?").bind(accountId, req.since),
  ]);
  const cursor = (results[0]?.results[0] as { seq: number } | undefined)?.seq;
  // Deleted between authenticating and this batch.
  if (cursor === undefined) return unauthorized();
  const response: SyncResponse = { cursor, items: results.at(-1)!.results as unknown as SyncItem[] };
  return json(response);
}
