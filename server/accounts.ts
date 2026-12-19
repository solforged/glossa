// Passkey-only accounts, verified with SimpleWebAuthn. Creating an account registers a discoverable passkey and signs
// the device in; another device signs in with the same passkey, synced by its provider or offered from a phone. A
// signed-in device can add a passkey of its own, sign out, or delete the account with everything synced to it.
//
// Each ceremony starts from a single-use challenge that D1 honors for five minutes. Rows stay an hour, so counting an
// IP's rows rate-limits ceremonies, and starting a registration prunes accounts that never synced within a month.
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import {
  authenticate,
  bearerHash,
  type D1Database,
  type D1PreparedStatement,
  json,
  newSession,
  readJson,
  requireJson,
  unauthorized,
} from "./api";

const RP_NAME = "Glossa";
/** EdDSA, ES256 and RS256, what passkey providers create; pinned so that options and verification agree. */
const ALGORITHMS = [-8, -7, -257];
const CEREMONY_TIMEOUT_MS = 2 * 60_000;
const CHALLENGE_TTL_MS = 5 * 60_000;
const RATE_WINDOW_MS = 60 * 60_000;
/** Ceremonies of each kind that one IP may start per hour. */
export const RATE_LIMITS = { register: 10, login: 30 } as const;
type Ceremony = keyof typeof RATE_LIMITS;
/** An account that has not synced this long after it was created is pruned, with its passkeys and sessions. */
export const UNSYNCED_TTL_MS = 30 * 86_400_000;

/** A registration challenge names the signed-in account adding a passkey, or the handle and name of a new account. */
interface ChallengeRow {
  account_id: number | null;
  user_handle: string | null;
  name: string | null;
}

/** The relying party is the host the request came to: reader.solforged.io, a preview deployment, or localhost. */
function relyingParty(request: Request): { rpID: string; origin: string } {
  const url = new URL(request.url);
  return { rpID: url.hostname, origin: url.origin };
}

const tooManyRequests = () => json({ error: "too many attempts from this network; try again within the hour" }, 429, { "Retry-After": "3600" });
const refused = (err?: unknown) => json({ error: err instanceof Error ? `passkey refused: ${err.message}` : "passkey refused" }, 400);

function parseTransports(text: string | null): string[] | undefined {
  if (!text) return undefined;
  try {
    const list: unknown = JSON.parse(text);
    return Array.isArray(list) ? list.filter((t): t is string => typeof t === "string") : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Stores `challenge` for a ceremony started from the request's IP, in one transaction with `before`, unless that IP
 * started RATE_LIMITS[kind] ceremonies of the kind in the past hour. False when refused.
 */
async function issueChallenge(
  db: D1Database,
  request: Request,
  kind: Ceremony,
  challenge: string,
  now: number,
  row: ChallengeRow,
  before: D1PreparedStatement[] = [],
): Promise<boolean> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const results = await db.batch([
    db.prepare("DELETE FROM challenges WHERE created_at <= ?").bind(now - RATE_WINDOW_MS),
    ...before,
    db.prepare(
      `INSERT INTO challenges (challenge, kind, ip, account_id, user_handle, name, created_at)
       SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7
       WHERE (SELECT COUNT(*) FROM challenges WHERE ip = ?3 AND kind = ?2) < ?8
       RETURNING 1 AS issued`,
    ).bind(challenge, kind, ip, row.account_id, row.user_handle, row.name, now, RATE_LIMITS[kind]),
  ]);
  return results.at(-1)!.results.length > 0;
}

/** Marks a challenge used and returns what it was issued for, or null if unknown, used, expired or of another kind. */
function useChallenge(db: D1Database, challenge: string, kind: Ceremony, now: number): Promise<ChallengeRow | null> {
  return db
    .prepare(
      "UPDATE challenges SET used = 1 WHERE challenge = ? AND kind = ? AND used = 0 AND created_at > ? "
      + "RETURNING account_id, user_handle, name",
    )
    .bind(challenge, kind, now - CHALLENGE_TTL_MS)
    .first<ChallengeRow>();
}

function pruneUnsynced(db: D1Database, now: number): D1PreparedStatement[] {
  const cutoff = now - UNSYNCED_TTL_MS;
  const unsynced = "SELECT id FROM accounts WHERE synced_at IS NULL AND created_at <= ?";
  return [
    db.prepare(`DELETE FROM passkeys WHERE account_id IN (${unsynced})`).bind(cutoff),
    db.prepare(`DELETE FROM sessions WHERE account_id IN (${unsynced})`).bind(cutoff),
    db.prepare("DELETE FROM accounts WHERE synced_at IS NULL AND created_at <= ?").bind(cutoff),
  ];
}

/**
 * `POST /api/passkeys/register-options`: creation options for the passkey of a new account or, with a session, for
 * one more passkey on the signed-in account.
 */
export async function registerOptions(db: D1Database, request: Request, now: number): Promise<Response> {
  const notJson = requireJson(request);
  if (notJson) return notJson;
  let account: { id: number; user_handle: string; name: string } | null = null;
  if (request.headers.has("Authorization")) {
    const accountId = await authenticate(db, request);
    if (accountId !== null) {
      account = await db.prepare("SELECT id, user_handle, name FROM accounts WHERE id = ?").bind(accountId).first();
    }
    if (!account) return unauthorized();
  }
  const userHandle = account?.user_handle ?? isoBase64URL.fromBuffer(crypto.getRandomValues(new Uint8Array(16)));
  const name = account?.name ?? `Glossa ${new Date(now).toISOString().slice(0, 10)}`;
  const existing = account
    ? (await db.prepare("SELECT id, transports FROM passkeys WHERE account_id = ?").bind(account.id)
      .all<{ id: string; transports: string | null }>()).results
    : [];
  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID: relyingParty(request).rpID,
    userName: name,
    userDisplayName: name,
    userID: isoBase64URL.toBuffer(userHandle),
    timeout: CEREMONY_TIMEOUT_MS,
    attestationType: "none",
    excludeCredentials: existing.map((p) => ({ id: p.id, transports: parseTransports(p.transports) })),
    authenticatorSelection: { residentKey: "required", requireResidentKey: true, userVerification: "preferred" },
    supportedAlgorithmIDs: ALGORITHMS,
  });
  const issued = account
    ? await issueChallenge(db, request, "register", options.challenge, now, { account_id: account.id, user_handle: null, name: null })
    : await issueChallenge(db, request, "register", options.challenge, now, { account_id: null, user_handle: userHandle, name }, pruneUnsynced(db, now));
  return issued ? json(options) : tooManyRequests();
}

/**
 * `POST /api/passkeys/register`: verifies a new passkey. For a new account, creates it and returns `{ token }`, a
 * session the server cannot show again; for a signed-in account, adds the passkey to it (204).
 */
export async function register(db: D1Database, request: Request, now: number): Promise<Response> {
  const body = await readJson(request);
  if (!body.ok) return body.response;
  const { rpID, origin } = relyingParty(request);
  let challenge = null as ChallengeRow | null;
  let credential;
  try {
    const verified = await verifyRegistrationResponse({
      response: body.body as RegistrationResponseJSON,
      expectedChallenge: async (c) => (challenge = await useChallenge(db, c, "register", now)) !== null,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: false,
      supportedAlgorithmIDs: ALGORITHMS,
    });
    if (!verified.verified || !challenge) return refused();
    credential = verified.registrationInfo.credential;
  } catch (err) {
    return refused(err);
  }
  // With attestation "none" a client picks its own credential ID: never let one displace another account's passkey.
  if (await db.prepare("SELECT 1 AS taken FROM passkeys WHERE id = ?").bind(credential.id).first()) {
    return json({ error: "passkey already registered" }, 409);
  }
  const passkey = [
    credential.id,
    isoBase64URL.fromBuffer(credential.publicKey),
    credential.counter,
    credential.transports?.length ? JSON.stringify(credential.transports) : null,
    now,
  ];

  if (challenge.account_id !== null) {
    // The device must still be signed in to the account the options were for.
    if ((await authenticate(db, request)) !== challenge.account_id) return unauthorized();
    await db
      .prepare("INSERT INTO passkeys (id, account_id, public_key, counter, transports, created_at) VALUES (?1, ?6, ?2, ?3, ?4, ?5)")
      .bind(...passkey, challenge.account_id)
      .run();
    return new Response(null, { status: 204 });
  }

  const { token, insert } = await newSession(db, "user_handle", challenge.user_handle!, now);
  await db.batch([
    db.prepare("INSERT INTO accounts (user_handle, name, created_at) VALUES (?, ?, ?)").bind(challenge.user_handle, challenge.name, now),
    db
      .prepare(
        "INSERT INTO passkeys (id, account_id, public_key, counter, transports, created_at) "
        + "SELECT ?1, id, ?2, ?3, ?4, ?5 FROM accounts WHERE user_handle = ?6",
      )
      .bind(...passkey, challenge.user_handle),
    insert,
  ]);
  return json({ token }, 201);
}

/** `POST /api/passkeys/login-options`: options to sign in with whichever of the site's passkeys the browser offers. */
export async function loginOptions(db: D1Database, request: Request, now: number): Promise<Response> {
  const notJson = requireJson(request);
  if (notJson) return notJson;
  const options = await generateAuthenticationOptions({
    rpID: relyingParty(request).rpID,
    userVerification: "preferred",
    timeout: CEREMONY_TIMEOUT_MS,
  });
  const issued = await issueChallenge(db, request, "login", options.challenge, now, { account_id: null, user_handle: null, name: null });
  return issued ? json(options) : tooManyRequests();
}

/**
 * `POST /api/passkeys/login`: verifies a passkey's assertion and returns `{ token }`, a new session on its account.
 * 404 when no account holds the passkey (it went with a deleted account), so the browser can be told to forget it.
 */
export async function login(db: D1Database, request: Request, now: number): Promise<Response> {
  const body = await readJson(request);
  if (!body.ok) return body.response;
  const assertion = body.body;
  const id = typeof assertion === "object" && assertion !== null && "id" in assertion ? assertion.id : undefined;
  if (typeof id !== "string" || !id || id.length > 1024) return refused();
  const passkey = await db
    .prepare("SELECT account_id, public_key, counter, transports FROM passkeys WHERE id = ?")
    .bind(id)
    .first<{ account_id: number; public_key: string; counter: number; transports: string | null }>();
  if (!passkey) return json({ error: "unknown passkey" }, 404);

  const { rpID, origin } = relyingParty(request);
  let newCounter: number;
  try {
    const verified = await verifyAuthenticationResponse({
      response: assertion as AuthenticationResponseJSON,
      expectedChallenge: async (c) => (await useChallenge(db, c, "login", now)) !== null,
      expectedOrigin: origin,
      expectedRPID: rpID,
      credential: {
        id,
        publicKey: isoBase64URL.toBuffer(passkey.public_key),
        counter: passkey.counter,
        transports: parseTransports(passkey.transports),
      },
      requireUserVerification: false,
    });
    if (!verified.verified) return refused();
    newCounter = verified.authenticationInfo.newCounter;
  } catch (err) {
    return refused(err);
  }
  const { token, insert } = await newSession(db, "id", passkey.account_id, now);
  await db.batch([
    db.prepare("UPDATE passkeys SET counter = ?, used_at = ? WHERE id = ?").bind(newCounter, now, id),
    insert,
  ]);
  return json({ token });
}

/** `DELETE /api/session`: signs the device out by ending the session its token names. */
export async function signOut(db: D1Database, request: Request): Promise<Response> {
  const hash = await bearerHash(request);
  if (!hash) return unauthorized();
  await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(hash).run();
  return new Response(null, { status: 204 });
}

/** `DELETE /api/accounts`: removes the signed-in account with its passkeys, sessions and every synced item. */
export async function deleteAccount(db: D1Database, request: Request): Promise<Response> {
  const accountId = await authenticate(db, request);
  if (accountId === null) return unauthorized();
  await db.batch([
    ...["items", "passkeys", "sessions", "challenges"].map((table) =>
      db.prepare(`DELETE FROM ${table} WHERE account_id = ?`).bind(accountId)
    ),
    db.prepare("DELETE FROM accounts WHERE id = ?").bind(accountId),
  ]);
  return new Response(null, { status: 204 });
}
