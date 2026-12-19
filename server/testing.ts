// Test doubles for the API: D1 over an in-memory SQLite with every migration applied, and a software passkey that
// answers WebAuthn options the way a browser and authenticator would (attestation "none", ES256).
import { Database, type SQLQueryBindings } from "bun:sqlite";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { register, registerOptions } from "./accounts";
import type { D1Database, D1PreparedStatement } from "./api";

export const ORIGIN = "https://reader.example";

/** D1's statement and batch API over an in-memory SQLite, with the production migrations applied in order. */
export async function memoryD1(): Promise<{ raw: Database; db: D1Database }> {
  const raw = new Database(":memory:");
  const dir = join(import.meta.dir, "migrations");
  for (const file of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
    raw.run(await Bun.file(join(dir, file)).text());
  }
  type Statement = D1PreparedStatement & { rows(): Record<string, unknown>[] };
  const statement = (sql: string, params: SQLQueryBindings[] = []): Statement => ({
    bind: (...values) => statement(sql, values as SQLQueryBindings[]),
    first: async <T>() => raw.query(sql).get(...params) as T | null,
    all: async <T>() => ({ results: raw.query(sql).all(...params) as T[] }),
    run: async () => raw.query(sql).run(...params),
    rows: () => raw.query(sql).all(...params) as Record<string, unknown>[],
  });
  const db: D1Database = {
    prepare: (sql) => statement(sql),
    batch: async <T>(stmts: D1PreparedStatement[]) =>
      raw.transaction(() => stmts.map((s) => ({ results: (s as Statement).rows() as T[] })))(),
  };
  return { raw, db };
}

/** A POST of `body` as JSON to `path` on ORIGIN, with a bearer token and client IP when given. */
export function post(path: string, body: unknown, options: { token?: string; ip?: string; origin?: string } = {}): Request {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.ip) headers["CF-Connecting-IP"] = options.ip;
  return new Request(`${options.origin ?? ORIGIN}${path}`, { method: "POST", headers, body: JSON.stringify(body) });
}

/** Creates an account with `passkey` (a new one by default) and returns the session token of the device that did. */
export async function createAccount(
  db: D1Database,
  now: number,
  passkey?: SoftPasskey,
  ip?: string,
): Promise<{ token: string; passkey: SoftPasskey }> {
  const key = passkey ?? await SoftPasskey.create();
  const options = await (await registerOptions(db, post("/api/passkeys/register-options", {}, { ip }), now)).json();
  const res = await register(db, post("/api/passkeys/register", await key.register(options), { ip }), now);
  if (res.status !== 201) throw new Error(`registration failed: ${res.status} ${await res.text()}`);
  return { token: ((await res.json()) as { token: string }).token, passkey: key };
}

// Just enough CBOR for an attestation object and a COSE key: unsigned and negative integers, byte and text strings, maps.
function cborHead(major: number, n: number): number[] {
  if (n < 24) return [(major << 5) | n];
  if (n < 0x100) return [(major << 5) | 24, n];
  return [(major << 5) | 25, n >> 8, n & 0xff];
}

type Cbor = number | string | Uint8Array | Map<Cbor, Cbor>;

function cbor(value: Cbor): number[] {
  if (typeof value === "number") return value >= 0 ? cborHead(0, value) : cborHead(1, -1 - value);
  if (typeof value === "string") {
    const bytes = new TextEncoder().encode(value);
    return [...cborHead(3, bytes.length), ...bytes];
  }
  if (value instanceof Uint8Array) return [...cborHead(2, value.length), ...value];
  return [...cborHead(5, value.size), ...[...value].flatMap(([k, v]) => [...cbor(k), ...cbor(v)])];
}

const sha256 = async (bytes: Uint8Array<ArrayBuffer>) => new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
const utf8 = (text: string) => new TextEncoder().encode(text);

/** An ECDSA signature as WebAuthn carries it: DER, where WebCrypto gives r and s side by side. */
function derSignature(raw: Uint8Array): Uint8Array<ArrayBuffer> {
  const int = (half: Uint8Array) => {
    let i = 0;
    while (i < half.length - 1 && half[i] === 0) i++;
    const body = half[i]! & 0x80 ? [0, ...half.subarray(i)] : [...half.subarray(i)];
    return [0x02, body.length, ...body];
  };
  const seq = [...int(raw.subarray(0, 32)), ...int(raw.subarray(32))];
  return Uint8Array.from([0x30, seq.length, ...seq]);
}

/** A discoverable ES256 passkey held in software. */
export class SoftPasskey {
  readonly id = isoBase64URL.fromBuffer(crypto.getRandomValues(new Uint8Array(16)));
  userHandle: string | null = null;

  private constructor(private readonly keys: CryptoKeyPair) {}

  static async create(): Promise<SoftPasskey> {
    return new SoftPasskey(await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]));
  }

  private clientData(type: string, challenge: string, origin: string): Uint8Array<ArrayBuffer> {
    return utf8(JSON.stringify({ type, challenge, origin, crossOrigin: false }));
  }

  /** Answers creation options: registers this passkey for the user they name. */
  async register(options: PublicKeyCredentialCreationOptionsJSON, origin = ORIGIN): Promise<RegistrationResponseJSON> {
    this.userHandle = options.user.id;
    const point = new Uint8Array(await crypto.subtle.exportKey("raw", this.keys.publicKey));
    const coseKey = cbor(new Map<Cbor, Cbor>([[1, 2], [3, -7], [-1, 1], [-2, point.subarray(1, 33)], [-3, point.subarray(33)]]));
    const credentialId = isoBase64URL.toBuffer(this.id);
    const authData = Uint8Array.from([
      ...(await sha256(utf8(options.rp.id!))),
      0x45, // user present, user verified, attested credential data
      0, 0, 0, 0,
      ...new Uint8Array(16),
      credentialId.length >> 8, credentialId.length & 0xff, ...credentialId,
      ...coseKey,
    ]);
    const attestationObject = Uint8Array.from(cbor(new Map<Cbor, Cbor>([["fmt", "none"], ["attStmt", new Map()], ["authData", authData]])));
    return {
      id: this.id,
      rawId: this.id,
      type: "public-key",
      response: {
        clientDataJSON: isoBase64URL.fromBuffer(this.clientData("webauthn.create", options.challenge, origin)),
        attestationObject: isoBase64URL.fromBuffer(attestationObject),
        transports: ["internal"],
      },
      clientExtensionResults: {},
    };
  }

  /** Answers request options: signs their challenge. */
  async assert(options: PublicKeyCredentialRequestOptionsJSON, origin = ORIGIN): Promise<AuthenticationResponseJSON> {
    const authenticatorData = Uint8Array.from([...(await sha256(utf8(options.rpId!))), 0x05, 0, 0, 0, 0]);
    const clientDataJSON = this.clientData("webauthn.get", options.challenge, origin);
    const signed = Uint8Array.from([...authenticatorData, ...(await sha256(clientDataJSON))]);
    const raw = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, this.keys.privateKey, signed));
    return {
      id: this.id,
      rawId: this.id,
      type: "public-key",
      response: {
        clientDataJSON: isoBase64URL.fromBuffer(clientDataJSON),
        authenticatorData: isoBase64URL.fromBuffer(authenticatorData),
        signature: isoBase64URL.fromBuffer(derSignature(raw)),
        ...(this.userHandle ? { userHandle: this.userHandle } : {}),
      },
      clientExtensionResults: {},
    };
  }
}
