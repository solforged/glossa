// Main-thread typed RPC bridge and cooperative OPFS lease handoff for the SQLite Web Worker (app/src/db.worker.ts).
// Keeps cross-tab transport inside this module so a later move to leader-elected BroadcastChannel RPC proxying stays local.
import type { BootInfo, InstallProgress, RpcRequest, RpcResponse, WorkerMethodName, WorkerMethods } from "./protocol";

const CHANNEL_NAME = "glossa-storage";

type Pending = {
  method: WorkerMethodName;
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
};

type ChannelMessage =
  | { type: "claim"; from: string }
  | { type: "released"; from: string };

type PauseReason = "hidden" | "claim" | "lifecycle";

export type StorageLease =
  | "unbooted"
  | "active"
  | "paused"
  | "locked-paused"
  | "locked-memory"
  | "unsupported";

export type StorageChangeEvent =
  | { status: "ready"; boot: BootInfo; wasLocked: boolean }
  | { status: "locked" };

export interface WorkerLike {
  onMessage(listener: (data: RpcResponse) => void): void;
  /** `fatal` is a script error that leaves the worker unusable; otherwise a single message could not be delivered. */
  onError(listener: (message: string, fatal: boolean) => void): void;
  postMessage(message: RpcRequest): void;
}

export interface ChannelLike {
  onMessage(listener: (data: unknown) => void): void;
  postMessage(message: ChannelMessage): void;
  close(): void;
}

export type LifecycleEvent = "visibilitychange" | "focus" | "pagehide" | "pageshow" | "freeze" | "resume";

export interface DbClientEnv {
  createWorker(): WorkerLike;
  createChannel(name: string): ChannelLike | null;
  isVisible(): boolean;
  hasFocus(): boolean;
  onLifecycle(event: LifecycleEvent, listener: () => void): () => void;
}

const isLockedLease = (lease: StorageLease): boolean => lease === "locked-paused" || lease === "locked-memory";
const isLifecycleMethod = (method: WorkerMethodName): boolean =>
  method === "boot" || method === "pauseStorage" || method === "resumeStorage";
const isInstallMethod = (method: WorkerMethodName): boolean =>
  method === "installReader" || method === "installCollection";

function makeTabId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function browserEnv(): DbClientEnv {
  return {
    createWorker() {
      const worker = new Worker(new URL("./db.worker.ts", import.meta.url), { type: "module" });
      return {
        onMessage: (fn) => { worker.onmessage = (event: MessageEvent<RpcResponse>) => fn(event.data); },
        onError: (fn) => {
          worker.onerror = (event) => {
            const detail = event.message || (event.error instanceof Error ? event.error.message : "");
            fn(detail || "SQLite worker crashed", true);
          };
          worker.onmessageerror = () => fn("SQLite worker message could not be deserialized", false);
        },
        postMessage: (msg) => worker.postMessage(msg),
      };
    },
    createChannel(name) {
      if (typeof BroadcastChannel === "undefined") return null;
      try {
        const channel = new BroadcastChannel(name);
        return {
          onMessage: (fn) => { channel.onmessage = (event) => fn(event.data); },
          postMessage: (msg) => channel.postMessage(msg),
          close: () => channel.close(),
        };
      } catch {
        return null;
      }
    },
    isVisible: () => document.visibilityState !== "hidden",
    hasFocus: () => (typeof document.hasFocus === "function" ? document.hasFocus() : true),
    onLifecycle(event, listener) {
      const target: EventTarget = event === "visibilitychange" || event === "freeze" || event === "resume" ? document : window;
      target.addEventListener(event, listener);
      return () => target.removeEventListener(event, listener);
    },
  };
}

function isChannelMessage(data: unknown): data is ChannelMessage {
  if (!data || typeof data !== "object") return false;
  const msg = data as { type?: unknown; from?: unknown };
  return (msg.type === "claim" || msg.type === "released") && typeof msg.from === "string";
}

/** A pack file the catalog names is gone from the server: the catalog this tab holds is older than the deployed one. */
export class PackMissingError extends Error {}

export class ReaderDbClient {
  private readonly env: DbClientEnv;
  private readonly worker: WorkerLike;
  private readonly channel: ChannelLike | null;
  private readonly id = makeTabId();
  private readonly disposers: (() => void)[] = [];
  private readonly pending = new Map<number, Pending>();
  private readonly progressListeners = new Set<(p: InstallProgress) => void>();
  private readonly doneListeners = new Set<(method: WorkerMethodName) => void>();
  private readonly storageListeners = new Set<(event: StorageChangeEvent) => void>();
  private readonly beforePauseListeners = new Set<() => void>();
  private nextId = 1;
  private lease: StorageLease = "unbooted";
  private activeInstalls = 0;
  private pauseQueued = false;
  private pausing = false;
  private inFlightResume: Promise<boolean> | null = null;
  private fatalError: Error | null = null;

  constructor(env: DbClientEnv = browserEnv()) {
    this.env = env;
    this.worker = env.createWorker();
    this.channel = env.createChannel(CHANNEL_NAME);

    this.worker.onMessage((msg) => {
      if (!msg || typeof msg !== "object") return;
      if ("event" in msg) {
        for (const fn of this.progressListeners) fn(msg.progress);
        return;
      }
      const entry = this.pending.get(msg.id);
      if (!entry) return;
      this.pending.delete(msg.id);
      if (msg.ok) {
        entry.resolve(msg.result);
        for (const fn of this.doneListeners) fn(entry.method);
      } else {
        entry.reject(msg.missingPack ? new PackMissingError(msg.error) : new Error(msg.error));
      }
    });
    this.worker.onError((message, fatal) => this.failPending(new Error(message || "SQLite worker crashed"), fatal));

    if (this.channel) {
      this.channel.onMessage((data) => {
        if (!isChannelMessage(data) || data.from === this.id) return;
        if (data.type === "claim") {
          if (this.lease === "unbooted" && (!this.env.isVisible() || !this.env.hasFocus())) {
            this.pauseQueued = true;
            return;
          }
          void this.pause("claim");
        } else if (data.type === "released") {
          if (isLockedLease(this.lease) && this.env.isVisible() && this.env.hasFocus()) {
            void this.resume({ claim: false, waitForLock: true });
          }
        }
      });
    }

    const onReturn = () => {
      const visible = this.env.isVisible();
      if (visible && this.lease === "unbooted") this.pauseQueued = false;
      if (this.lease === "paused" || isLockedLease(this.lease)) {
        void this.resume({ claim: visible, waitForLock: visible });
      }
    };
    this.disposers.push(
      env.onLifecycle("visibilitychange", () => {
        if (this.env.isVisible()) onReturn();
        else void this.pause("hidden");
      }),
      env.onLifecycle("focus", onReturn),
      // Resume whenever the lease is paused/locked — not only when pageshow.persisted is true — so a page that
      // released OPFS on pagehide cannot return with its worker gate left closed.
      env.onLifecycle("pageshow", onReturn),
      env.onLifecycle("pagehide", () => void this.pause("lifecycle")),
      env.onLifecycle("freeze", () => void this.pause("lifecycle")),
      env.onLifecycle("resume", () => {
        if (this.env.isVisible()) onReturn();
      }),
    );
  }

  dispose(): void {
    for (const off of this.disposers) off();
    this.disposers.length = 0;
    this.channel?.close();
  }

  onProgress(listener: (p: InstallProgress) => void): () => void {
    this.progressListeners.add(listener);
    return () => this.progressListeners.delete(listener);
  }

  /** Hears each call that succeeded, by method: sync learns of writes this way. */
  onDone(listener: (method: WorkerMethodName) => void): () => void {
    this.doneListeners.add(listener);
    return () => this.doneListeners.delete(listener);
  }

  onStorageChange(listener: (event: StorageChangeEvent) => void): () => void {
    this.storageListeners.add(listener);
    return () => this.storageListeners.delete(listener);
  }

  /**
   * Runs synchronously right before an active OPFS lease is paused (e.g. to flush debounced reading progress). The
   * listener added last runs first, so a page saves its place before the app's sync reads what to push.
   */
  onBeforePause(listener: () => void): () => void {
    this.beforePauseListeners.add(listener);
    return () => this.beforePauseListeners.delete(listener);
  }

  async boot(): Promise<BootInfo> {
    const startedVisible = this.env.isVisible();
    if (startedVisible) this.broadcast("claim");
    const info = await this.postRpc("boot", { waitForLock: startedVisible });
    const shouldPause = this.pauseQueued;
    this.pauseQueued = false;
    if (info.storageMode === "opfs") {
      this.lease = "active";
      if (shouldPause || (!this.env.isVisible() && this.activeInstalls === 0)) {
        void this.pause("lifecycle");
      }
    } else if (info.storageReason === "locked") {
      this.lease = "locked-memory";
      if (!startedVisible && this.env.isVisible()) {
        void this.resume({ claim: true, waitForLock: true });
      }
    } else {
      this.lease = "unsupported";
    }
    return info;
  }

  /** Asks any peer tab to yield OPFS and attempts to acquire it; returns true once this tab owns persistent storage. */
  async claimStorage(): Promise<boolean> {
    if (this.lease === "active") return true;
    if (this.lease === "unsupported" || this.lease === "unbooted") return false;
    return this.resume({ claim: true, waitForLock: true });
  }

  call<K extends WorkerMethodName>(
    method: K,
    ...args: Parameters<WorkerMethods[K]> extends [] ? [] : [Parameters<WorkerMethods[K]>[0]]
  ): Promise<ReturnType<WorkerMethods[K]>> {
    const arg = args[0] as Parameters<WorkerMethods[K]>[0];
    if (!this.pausing && !isLifecycleMethod(method)) {
      if (this.lease === "paused" || this.lease === "locked-paused") {
        const visible = this.env.isVisible();
        if (method === "saveProgress" && !visible) {
          return Promise.resolve(undefined as ReturnType<WorkerMethods[K]>);
        }
        // Post resumeStorage ahead of the RPC so the worker either reopens OPFS or fails the parked call cleanly.
        void this.resume({ claim: visible, waitForLock: visible });
      }
    }
    if (!isInstallMethod(method)) return this.postRpc(method, arg);
    this.activeInstalls++;
    return this.postRpc(method, arg).finally(() => {
      this.activeInstalls--;
      if (this.activeInstalls === 0 && !this.env.isVisible() && this.lease === "active") {
        void this.pause("hidden");
      }
    });
  }

  private broadcast(type: ChannelMessage["type"]): void {
    try {
      this.channel?.postMessage({ type, from: this.id });
    } catch {
      // Channel may already be closed during teardown.
    }
  }

  private emitStorage(event: StorageChangeEvent): void {
    for (const fn of this.storageListeners) fn(event);
  }

  /** Rejects every in-flight RPC; after a fatal worker error, later calls reject with it too. */
  private failPending(err: Error, fatal: boolean): void {
    if (fatal && !this.fatalError) this.fatalError = err;
    for (const entry of this.pending.values()) entry.reject(err);
    this.pending.clear();
  }

  private postRpc<K extends WorkerMethodName>(
    method: K,
    args: Parameters<WorkerMethods[K]>[0],
  ): Promise<ReturnType<WorkerMethods[K]>> {
    if (this.fatalError) return Promise.reject(this.fatalError);
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { method, resolve: resolve as (v: unknown) => void, reject });
      const payload: RpcRequest<K> = { id, method, args };
      try {
        this.worker.postMessage(payload);
      } catch (err) {
        this.pending.delete(id);
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }

  private async pause(reason: PauseReason): Promise<void> {
    if (this.lease === "unbooted") {
      if (reason === "lifecycle") this.pauseQueued = true;
      return;
    }
    // Keep background downloads running when switching to another app; still yield on explicit claim, pagehide, or freeze.
    if (reason === "hidden" && this.activeInstalls > 0) return;

    if (this.lease === "active" && !this.pausing) {
      this.pausing = true;
      try {
        for (const fn of [...this.beforePauseListeners].reverse()) {
          try {
            fn();
          } catch {
            // Never let a UI flush handler prevent releasing OPFS handles.
          }
        }
        this.lease = "paused";
      } finally {
        this.pausing = false;
      }
    } else if (this.inFlightResume && !this.pauseQueued) {
      this.pauseQueued = true;
    } else {
      return;
    }

    try {
      const released = await this.postRpc("pauseStorage", undefined);
      if (released) this.broadcast("released");
    } catch {
      // Ignore worker shutdown errors during unload/crash.
    }
  }

  private resume(options: { claim: boolean; waitForLock: boolean }): Promise<boolean> {
    if (this.lease === "active") return Promise.resolve(true);
    if (this.lease === "unsupported" || this.lease === "unbooted") return Promise.resolve(false);
    if (this.inFlightResume && !this.pauseQueued) return this.inFlightResume;

    this.pauseQueued = false;
    if (options.claim) this.broadcast("claim");
    const prevLease = this.lease;

    const run: Promise<boolean> = this.postRpc("resumeStorage", { waitForLock: options.waitForLock })
      .then((result) => {
        if (this.inFlightResume !== run) return this.lease === "active";
        if (result.status === "paused" || this.pauseQueued) {
          this.lease = "paused";
          return false;
        }
        if (result.status === "ready") {
          this.lease = result.boot.storageMode === "opfs" ? "active" : "unsupported";
          this.emitStorage({ status: "ready", boot: result.boot, wasLocked: isLockedLease(prevLease) });
          if (this.lease === "active" && !this.env.isVisible() && this.activeInstalls === 0) {
            void this.pause("hidden");
            return false;
          }
          return this.lease === "active";
        }
        this.lease = prevLease === "locked-memory" ? "locked-memory" : "locked-paused";
        if (!isLockedLease(prevLease)) this.emitStorage({ status: "locked" });
        return false;
      })
      .catch(() => {
        if (this.inFlightResume !== run) return this.lease === "active";
        this.lease = prevLease === "locked-memory" ? "locked-memory" : "locked-paused";
        if (!isLockedLease(prevLease)) this.emitStorage({ status: "locked" });
        return false;
      })
      .finally(() => {
        if (this.inFlightResume === run) this.inFlightResume = null;
      });

    this.inFlightResume = run;
    return run;
  }
}

export const db = typeof window !== "undefined" ? new ReaderDbClient() : (null as unknown as ReaderDbClient);
