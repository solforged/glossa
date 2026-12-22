// Passkey sign-in and keeping user.db in sync with the account (server/accounts.ts, server/sync.ts). The session token
// lives in localStorage, apart from user.db, so a user.db backup never carries it; user.db keeps the sync position.
// A device syncs when it opens, when it comes back into view or online, shortly after the learner changes something
// saved, and every so often as they read on.
import {
  browserSupportsWebAuthn,
  sendSignal,
  startAuthentication,
  startRegistration,
  WebAuthnError,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { MAX_ITEMS, type SyncItem, type SyncResponse } from "../../src/lib/sync-wire";
import { db } from "./db.client";
import type { WorkerMethodName } from "./protocol";
import { appState, readStorage, removeStorage, toast, writeStorage } from "./state";

const SESSION_KEY = "cr-sync-session";
const LAST_SYNC_KEY = "cr-sync-last";
/** Requests stay well under the server's 1 MiB body limit. */
const MAX_BATCH_BYTES = 768 * 1024;
/** How long after the last edit a sync starts. */
const EDIT_DELAY_MS = 2000;
/** How long after the reading place first moves: it moves every few seconds, and leaving the page sends it at once. */
const PLACE_DELAY_MS = 10_000;

/** Worker calls that change what syncs: each schedules a sync. A lookup can make a word Learning and start its card. */
const SYNCED_WRITES: Partial<Record<WorkerMethodName, "edit" | "place">> = {
  lookupWord: "edit",
  setVocabStatus: "edit",
  bulkSetVocabStatus: "edit",
  setGrammarStatus: "edit",
  saveCard: "edit",
  deleteCard: "edit",
  restoreCard: "edit",
  setCardNote: "edit",
  saveHighlight: "edit",
  updateHighlight: "edit",
  deleteHighlight: "edit",
  restoreHighlight: "edit",
  submitReview: "edit",
  restoreReview: "edit",
  submitHighlightReview: "edit",
  restoreHighlightReview: "edit",
  toggleBookmark: "edit",
  setBookmarkLabel: "edit",
  setFinished: "edit",
  saveProgress: "place",
  importUserDb: "edit",
};

export type SyncStatus =
  | { state: "signed-out" }
  | { state: "idle" | "syncing"; lastSyncedAt: number | null }
  | { state: "failed"; lastSyncedAt: number | null; message: string };

let status: SyncStatus = readStorage(SESSION_KEY) ? { state: "idle", lastSyncedAt: storedLastSync() } : { state: "signed-out" };
const listeners = new Set<(s: SyncStatus) => void>();

function storedLastSync(): number | null {
  const at = Number(readStorage(LAST_SYNC_KEY));
  return Number.isSafeInteger(at) && at > 0 ? at : null;
}

function setStatus(next: SyncStatus): void {
  status = next;
  for (const fn of listeners) fn(status);
}

export const syncStatus = (): SyncStatus => status;

/** Hears every change of sync status; returns the unsubscribe. */
export function onSyncStatus(listener: (s: SyncStatus) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const passkeysSupported = (): boolean => browserSupportsWebAuthn();

async function api(path: string, options: { method?: "POST" | "DELETE"; body?: unknown; token?: string | null } = {}): Promise<Response> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  return fetch(path, {
    method: options.method ?? "POST",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: "no-store",
  });
}

/** The JSON body of a successful response; otherwise throws with the server's own explanation. */
async function bodyOf(res: Response): Promise<unknown> {
  const body: unknown = await res.json().catch(() => null);
  if (res.ok) return body;
  const error = typeof body === "object" && body !== null && "error" in body && typeof body.error === "string" ? body.error : null;
  throw new Error(error ?? `The server answered ${res.status}.`);
}

function tokenOf(body: unknown): string {
  if (typeof body === "object" && body !== null && "token" in body && typeof body.token === "string") return body.token;
  throw new Error("The server sent no session.");
}

/** What a passkey failure means to the learner. */
function passkeyError(err: unknown): Error {
  if (err instanceof WebAuthnError && err.code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED") {
    return new Error("This device already holds a passkey for the account.");
  }
  if (err instanceof Error && (err.name === "NotAllowedError" || err.name === "AbortError")) {
    return new Error("The passkey request was cancelled or timed out.");
  }
  return err instanceof Error ? err : new Error(String(err));
}

/** Signs this device in with a new session: its user.db merges with the account from scratch. */
async function adopt(token: string): Promise<void> {
  writeStorage(SESSION_KEY, token);
  await db.call("resetSync");
  setStatus({ state: "idle", lastSyncedAt: null });
  await syncNow(true);
}

/** Creates an account with a new passkey and signs this device in; its words and cards become the account's. */
export async function createAccount(): Promise<void> {
  const options = (await bodyOf(await api("/api/passkeys/register-options", { body: {} }))) as PublicKeyCredentialCreationOptionsJSON;
  const response = await startRegistration({ optionsJSON: options }).catch((err) => Promise.reject(passkeyError(err)));
  await adopt(tokenOf(await bodyOf(await api("/api/passkeys/register", { body: response }))));
}

/** Signs in with a passkey the browser offers (its own, a password manager's, or a phone's) and merges with the account. */
export async function signIn(): Promise<void> {
  const options = (await bodyOf(await api("/api/passkeys/login-options", { body: {} }))) as PublicKeyCredentialRequestOptionsJSON;
  const response = await startAuthentication({ optionsJSON: options }).catch((err) => Promise.reject(passkeyError(err)));
  const res = await api("/api/passkeys/login", { body: response });
  if (res.status === 404) {
    // Its account was deleted: ask the passkey manager to stop offering it.
    await sendSignal({ signalName: "unknownCredential", rpID: options.rpId ?? location.hostname, credentialID: response.id }).catch(() => {});
    throw new Error("That passkey's account no longer exists.");
  }
  await adopt(tokenOf(await bodyOf(res)));
}

/** Adds a passkey on this device to the signed-in account, for devices whose passkeys do not sync with the first. */
export async function addPasskey(): Promise<void> {
  const token = readStorage(SESSION_KEY);
  if (!token) throw new Error("Sign in first.");
  const options = (await bodyOf(await api("/api/passkeys/register-options", { body: {}, token }))) as PublicKeyCredentialCreationOptionsJSON;
  const response = await startRegistration({ optionsJSON: options }).catch((err) => Promise.reject(passkeyError(err)));
  await bodyOf(await api("/api/passkeys/register", { body: response, token }));
}

/** Forgets this device's session; its user.db keeps everything and stops syncing. */
async function forgetSession(): Promise<void> {
  removeStorage(SESSION_KEY);
  removeStorage(LAST_SYNC_KEY);
  await db.call("resetSync");
  setStatus({ state: "signed-out" });
}

/** Signs this device out. Words and cards stay on it. */
export async function signOut(): Promise<void> {
  const token = readStorage(SESSION_KEY);
  // Offline, the session outlives this device's copy of the token, which is gone either way.
  if (token) await api("/api/session", { method: "DELETE", token }).catch(() => {});
  await forgetSession();
}

/** Deletes the account and everything synced to it. This device keeps its own copy. */
export async function deleteAccount(): Promise<void> {
  const res = await api("/api/accounts", { method: "DELETE", token: readStorage(SESSION_KEY) });
  if (!res.ok && res.status !== 401) await bodyOf(res);
  await forgetSession();
}

function parseSyncResponse(body: unknown): SyncResponse {
  if (typeof body !== "object" || body === null || !("cursor" in body) || !("items" in body)) throw new Error("The server sent no changes.");
  const { cursor, items } = body;
  if (!Number.isSafeInteger(cursor) || !Array.isArray(items)) throw new Error("The server sent no changes.");
  return {
    cursor: cursor as number,
    items: items.filter((i): i is SyncItem =>
      typeof i === "object" && i !== null && typeof i.kind === "string" && typeof i.key === "string"
      && (i.value === null || typeof i.value === "string") && Number.isSafeInteger(i.at)
    ),
  };
}

/** Splits changes into requests the server takes: at most MAX_ITEMS each, and well under its body limit. Never none. */
function batchesOf(items: readonly SyncItem[]): SyncItem[][] {
  const batches: SyncItem[][] = [[]];
  const encoder = new TextEncoder();
  let bytes = 0;
  for (const item of items) {
    const size = encoder.encode(JSON.stringify(item)).length + 1;
    const last = batches.at(-1)!;
    if (last.length > 0 && (last.length === MAX_ITEMS || bytes + size > MAX_BATCH_BYTES)) {
      batches.push([item]);
      bytes = size;
    } else {
      last.push(item);
      bytes += size;
    }
  }
  return batches;
}

/** One sync: push this device's changes in batches, merging what each answer brings back. */
async function runSync(token: string, rerender: boolean): Promise<void> {
  const lastSyncedAt = status.state === "signed-out" ? null : status.lastSyncedAt;
  // One that follows the learner's own writes goes unannounced: as they read it would flash every few seconds.
  if (rerender) setStatus({ state: "syncing", lastSyncedAt });
  try {
    const { cursor, through, items } = await db.call("getSyncChanges");
    const batches = batchesOf(items);
    let since = cursor;
    let changed = 0;
    for (const [i, batch] of batches.entries()) {
      const res = await api("/api/sync", { body: { since, items: batch }, token });
      if (res.status === 401) {
        await forgetSession();
        return;
      }
      const pulled = parseSyncResponse(await bodyOf(res));
      const applied = await db.call("applySyncItems", {
        items: pulled.items,
        cursor: pulled.cursor,
        ...(i === batches.length - 1 ? { pushedThrough: through } : {}),
      });
      since = pulled.cursor;
      changed += applied.changed;
      // Two devices' edits were joined here: push the result without waiting for the next write.
      if (applied.resend) queued = { rerender: queued?.rerender ?? false };
      appState.bootInfo.dueReviewCount = applied.dueReviewCount;
      appState.bootInfo.recentProgress = applied.recentProgress;
      appState.bootInfo.latestProgress = applied.recentProgress[0] ?? null;
    }
    window.dispatchEvent(new Event("glossa:review-updated"));
    const now = Date.now();
    writeStorage(LAST_SYNC_KEY, String(now));
    setStatus({ state: "idle", lastSyncedAt: now });
    if (changed > 0 && rerender) {
      if (reviewInProgress) {
        toast("Synced updates — finish this card to refresh", {
          actionLabel: "Refresh",
          onAction: () => void appState.renderRoute(),
        });
      } else {
        void appState.renderRoute();
      }
    }
  } catch (err) {
    setStatus({ state: "failed", lastSyncedAt, message: err instanceof Error ? err.message : String(err) });
  }
}

let running: Promise<void> | null = null;
let queued: { rerender: boolean } | null = null;
let reviewInProgress = false;

/** Marks an active review session so background syncs update badges without wiping the current card or queue. */
export function setReviewInProgress(active: boolean): void {
  reviewInProgress = active;
}

/**
 * Syncs now, or right after the sync under way. `rerender` redraws the page when other devices' changes arrived; a
 * sync that follows the learner's own write leaves the page alone, so a review session is never pulled from under them.
 */
export function syncNow(rerender: boolean): Promise<void> {
  if (running) {
    queued = { rerender: rerender || (queued?.rerender ?? false) };
    return running;
  }
  running = (async () => {
    let next: { rerender: boolean } | null = { rerender };
    while (next) {
      queued = null;
      const token = readStorage(SESSION_KEY);
      if (!token) break;
      await runSync(token, next.rerender);
      next = queued;
    }
  })().finally(() => {
    running = null;
  });
  return running;
}

let writeTimer: number | undefined;

/** Starts syncing in the background: now, after writes, and whenever the page returns to view or the network. */
export function startSync(): void {
  db.onDone((method) => {
    const write = SYNCED_WRITES[method];
    if (!write || !readStorage(SESSION_KEY)) return;
    // A sync already waiting takes the place along.
    if (write === "place" && writeTimer !== undefined) return;
    clearTimeout(writeTimer);
    writeTimer = window.setTimeout(() => {
      writeTimer = undefined;
      void syncNow(false);
    }, write === "place" ? PLACE_DELAY_MS : EDIT_DELAY_MS);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void syncNow(true);
  });
  // Leaving (hidden, another tab claiming storage, pagehide): start pushing the last changes before the worker lets go of
  // OPFS. The change list is read ahead of the pause; the merge of the answer reopens storage briefly if it must.
  db.onBeforePause(() => {
    if (writeTimer === undefined) return;
    clearTimeout(writeTimer);
    writeTimer = undefined;
    void syncNow(false);
  });
  window.addEventListener("online", () => void syncNow(true));
  void syncNow(true);
}
