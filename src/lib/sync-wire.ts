// The wire format of POST /api/sync, shared by the server (server/sync.ts) and the app's sync (app/src/sync-store.ts).

/** The value a learner gave an item, and when (ms since epoch). A null value deletes the item. */
export interface SyncItem {
  kind: string;
  key: string;
  value: string | null;
  at: number;
}

/** The items changed since the last sync, and the cursor it returned (0 the first time). */
export interface SyncRequest {
  since: number;
  items: SyncItem[];
}

/** Every item stamped after `since`, the device's own included as stored, and the cursor to send next time. */
export interface SyncResponse {
  cursor: number;
  items: SyncItem[];
}

export const MAX_ITEMS = 5000;
export const MAX_KEY_CHARS = 1024;
export const MAX_VALUE_CHARS = 32_768;
