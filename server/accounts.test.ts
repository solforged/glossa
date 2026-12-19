import { describe, expect, test } from "bun:test";
import type { PublicKeyCredentialCreationOptionsJSON, PublicKeyCredentialRequestOptionsJSON } from "@simplewebauthn/server";
import { deleteAccount, login, loginOptions, RATE_LIMITS, register, registerOptions, signOut, UNSYNCED_TTL_MS } from "./accounts";
import type { D1Database } from "./api";
import { sync } from "./sync";
import { createAccount, memoryD1, post, SoftPasskey } from "./testing";

const NOW = 1_700_000_000_000;
const HOUR = 3_600_000;

async function requestOptions(db: D1Database, now = NOW): Promise<PublicKeyCredentialRequestOptionsJSON> {
  return (await loginOptions(db, post("/api/passkeys/login-options", {}), now)).json();
}

async function creationOptions(db: D1Database, token?: string, now = NOW): Promise<PublicKeyCredentialCreationOptionsJSON> {
  return (await registerOptions(db, post("/api/passkeys/register-options", {}, { token }), now)).json();
}

/** Signs in with `passkey`: the response to the login request. */
async function signIn(db: D1Database, passkey: SoftPasskey, now = NOW): Promise<Response> {
  return login(db, post("/api/passkeys/login", await passkey.assert(await requestOptions(db, now))), now);
}

async function tokenOf(res: Response): Promise<string> {
  expect(res.status).toBe(200);
  const { token } = (await res.json()) as { token: string };
  return token;
}

const word = { kind: "vocab", key: '["grc","λόγος",""]', value: "3", at: 900 };
const pushWord = (db: D1Database, token: string) => sync(db, post("/api/sync", { since: 0, items: [word] }, { token }), NOW);
const poll = (db: D1Database, token: string, now = NOW) => sync(db, post("/api/sync", { since: 0, items: [] }, { token }), now);

describe("passkey accounts", () => {
  test("a passkey creates an account, and signing in with it on another device reaches the same items", async () => {
    const { db } = await memoryD1();
    const { token, passkey } = await createAccount(db, NOW);
    expect((await pushWord(db, token)).status).toBe(200);

    const second = await tokenOf(await signIn(db, passkey));
    expect(second).not.toBe(token);
    expect(((await (await poll(db, second)).json()) as { items: unknown[] }).items).toEqual([word]);
  });

  test("a challenge answers one ceremony of its own kind, within five minutes", async () => {
    const { db } = await memoryD1();
    const passkey = await SoftPasskey.create();
    const created = await passkey.register(await creationOptions(db));
    expect((await register(db, post("/api/passkeys/register", created), NOW)).status).toBe(201);
    expect((await register(db, post("/api/passkeys/register", created), NOW)).status).toBe(400);

    const { challenge } = await creationOptions(db);
    const crossed = await passkey.assert({ challenge, rpId: "reader.example" });
    expect((await login(db, post("/api/passkeys/login", crossed), NOW)).status).toBe(400);

    const stale = await passkey.assert(await requestOptions(db));
    expect((await login(db, post("/api/passkeys/login", stale), NOW + 5 * 60_000 + 1)).status).toBe(400);
  });

  test("an assertion made for another origin, or signed by another key, is refused", async () => {
    const { db } = await memoryD1();
    const { passkey } = await createAccount(db, NOW);
    const phished = await passkey.assert(await requestOptions(db), "https://reader.evil.example");
    expect((await login(db, post("/api/passkeys/login", phished), NOW)).status).toBe(400);

    const impostor = await SoftPasskey.create();
    const forged = await impostor.assert(await requestOptions(db));
    expect((await login(db, post("/api/passkeys/login", { ...forged, id: passkey.id, rawId: passkey.id }), NOW)).status).toBe(400);
  });

  test("a signed-in device adds a passkey to its account, never another account's credential", async () => {
    const { db } = await memoryD1();
    const { token, passkey } = await createAccount(db, NOW);
    await pushWord(db, token);

    const options = await creationOptions(db, token);
    expect(options.user.id).toBe(passkey.userHandle!);
    expect(options.excludeCredentials?.map((c) => c.id)).toEqual([passkey.id]);
    const phone = await SoftPasskey.create();
    const added = await phone.register(options);
    // Only the account's own session may complete it.
    expect((await register(db, post("/api/passkeys/register", added), NOW)).status).toBe(401);
    const retry = await phone.register(await creationOptions(db, token));
    expect((await register(db, post("/api/passkeys/register", retry, { token }), NOW)).status).toBe(204);
    const phoneToken = await tokenOf(await signIn(db, phone));
    expect(((await (await poll(db, phoneToken)).json()) as { items: unknown[] }).items).toEqual([word]);

    const reused = await passkey.register(await creationOptions(db));
    expect((await register(db, post("/api/passkeys/register", reused), NOW)).status).toBe(409);
    expect((await registerOptions(db, post("/api/passkeys/register-options", {}, { token: "x".repeat(43) }), NOW)).status).toBe(401);
  });

  test("signing out ends only that session; deleting the account ends every one and forgets its passkeys", async () => {
    const { db } = await memoryD1();
    const { token, passkey } = await createAccount(db, NOW);
    const other = await tokenOf(await signIn(db, passkey));

    expect((await signOut(db, new Request("https://reader.example/api/session", { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }))).status).toBe(204);
    expect((await poll(db, token)).status).toBe(401);
    expect((await poll(db, other)).status).toBe(200);

    const del = new Request("https://reader.example/api/accounts", { method: "DELETE", headers: { Authorization: `Bearer ${other}` } });
    expect((await deleteAccount(db, del)).status).toBe(204);
    expect((await poll(db, other)).status).toBe(401);
    expect((await signIn(db, passkey)).status).toBe(404);
  });

  test("one IP starts a limited number of ceremonies of each kind an hour", async () => {
    const { db } = await memoryD1();
    const start = (ip: string, now = NOW) => registerOptions(db, post("/api/passkeys/register-options", {}, { ip }), now);
    for (let i = 0; i < RATE_LIMITS.register; i++) expect((await start("192.0.2.1")).status).toBe(200);
    expect((await start("192.0.2.1")).status).toBe(429);
    expect((await start("192.0.2.2")).status).toBe(200);
    expect((await loginOptions(db, post("/api/passkeys/login-options", {}, { ip: "192.0.2.1" }), NOW)).status).toBe(200);
    expect((await start("192.0.2.1", NOW + HOUR + 1)).status).toBe(200);
  });

  test("an account that never synced is pruned a month on, when the next registration starts", async () => {
    const { db } = await memoryD1();
    const idle = await createAccount(db, NOW);
    const used = await createAccount(db, NOW);
    await poll(db, used.token);

    const later = NOW + UNSYNCED_TTL_MS;
    await registerOptions(db, post("/api/passkeys/register-options", {}), later);
    expect((await poll(db, idle.token, later)).status).toBe(401);
    expect((await signIn(db, idle.passkey, later)).status).toBe(404);
    expect((await poll(db, used.token, later)).status).toBe(200);
  });
});
