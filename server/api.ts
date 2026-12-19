// Plumbing shared by the Pages Functions under functions/api/: the part of D1's binding they use, JSON responses and
// request bodies, and the bearer tokens that keep a device signed in.
import { isoBase64URL } from "@simplewebauthn/server/helpers";

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

export interface D1Database {
  prepare(sql: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<{ results: T[] }[]>;
}

/** What Pages hands a Function: the request and the bindings in wrangler.toml. */
export interface ApiContext {
  request: Request;
  env: { SYNC_DB: D1Database };
}

const MAX_BODY_BYTES = 1 << 20;

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });
}

export const unauthorized = () => json({ error: "not signed in" }, 401, { "WWW-Authenticate": "Bearer" });

/**
 * Refuses a POST that is not `application/json`. Browsers preflight that type across sites, and the API answers no
 * preflight, so a page elsewhere cannot make a learner's browser post to it.
 */
export function requireJson(request: Request): Response | null {
  const type = request.headers.get("Content-Type")?.split(";", 1)[0]!.trim().toLowerCase();
  return type === "application/json" ? null : json({ error: "Content-Type must be application/json" }, 415);
}

type BodyReadResult =
  | { ok: true; text: string }
  | { ok: false; status: 400 | 413; error: string };

async function readBoundedText(request: Request, maxBytes: number): Promise<BodyReadResult> {
  const contentLength = request.headers.get("Content-Length")?.trim();
  if (contentLength && Number(contentLength) > maxBytes) return { ok: false, status: 413, error: "body too large" };
  if (!request.body) return { ok: true, text: "" };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, status: 413, error: "body too large" };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return { ok: true, text: new TextDecoder("utf-8", { fatal: true }).decode(combined) };
  } catch {
    return { ok: false, status: 400, error: "body must be valid UTF-8 JSON" };
  }
}

/** A JSON request body of at most 1 MiB, or the response refusing it. */
export async function readJson(request: Request): Promise<{ ok: true; body: unknown } | { ok: false; response: Response }> {
  const refused = requireJson(request);
  if (refused) return { ok: false, response: refused };
  const read = await readBoundedText(request, MAX_BODY_BYTES);
  if (!read.ok) return { ok: false, response: json({ error: read.error }, read.status) };
  try {
    return { ok: true, body: JSON.parse(read.text) };
  } catch {
    return { ok: false, response: json({ error: "body must be JSON" }, 400) };
  }
}

async function sha256Hex(text: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** The stored hash of the session token in `Authorization: Bearer <token>`, or null without a well-formed one. */
export async function bearerHash(request: Request): Promise<string | null> {
  const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get("Authorization") ?? "")?.[1];
  return token ? sha256Hex(token) : null;
}

/** The account whose session the request's bearer token names, or null. */
export async function authenticate(db: D1Database, request: Request): Promise<number | null> {
  const hash = await bearerHash(request);
  if (!hash) return null;
  const row = await db.prepare("SELECT account_id FROM sessions WHERE token_hash = ?").bind(hash).first<{ account_id: number }>();
  return row?.account_id ?? null;
}

/**
 * A new session token (256 random bits, base64url) and the statement storing its hash for the account whose `column`
 * is `value`, so it can join the batch that creates the account.
 */
export async function newSession(
  db: D1Database,
  column: "id" | "user_handle",
  value: number | string,
  now: number,
): Promise<{ token: string; insert: D1PreparedStatement }> {
  const token = isoBase64URL.fromBuffer(crypto.getRandomValues(new Uint8Array(32)));
  const insert = db
    .prepare(`INSERT INTO sessions (token_hash, account_id, created_at) SELECT ?1, id, ?2 FROM accounts WHERE ${column} = ?3`)
    .bind(await sha256Hex(token), now, value);
  return { token, insert };
}
