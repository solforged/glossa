// Main-thread typed RPC bridge to the SQLite Web Worker (app/src/db.worker.ts).
import type { InstallProgress, RpcRequest, RpcResponse, WorkerMethodName, WorkerMethods } from "./protocol";

type Pending = {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
};

export class ReaderDbClient {
  private worker: Worker;
  private nextId = 1;
  private pending = new Map<number, Pending>();
  private progressListeners = new Set<(p: InstallProgress) => void>();

  constructor() {
    this.worker = new Worker(new URL("./db.worker.ts", import.meta.url), { type: "module" });
    this.worker.onmessage = (event: MessageEvent<RpcResponse>) => {
      const msg = event.data;
      if ("event" in msg) {
        for (const fn of this.progressListeners) fn(msg.progress);
        return;
      }
      const entry = this.pending.get(msg.id);
      if (!entry) return;
      this.pending.delete(msg.id);
      if (msg.ok) entry.resolve(msg.result);
      else entry.reject(new Error(msg.error));
    };
    this.worker.onerror = (event) => {
      const err = new Error(event.message || "SQLite worker crashed");
      for (const entry of this.pending.values()) entry.reject(err);
      this.pending.clear();
    };
  }

  onProgress(listener: (p: InstallProgress) => void): () => void {
    this.progressListeners.add(listener);
    return () => this.progressListeners.delete(listener);
  }

  call<K extends WorkerMethodName>(
    method: K,
    ...args: Parameters<WorkerMethods[K]> extends [] ? [] : [Parameters<WorkerMethods[K]>[0]]
  ): Promise<ReturnType<WorkerMethods[K]>> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      const payload: RpcRequest<K> = { id, method, args: args[0] as Parameters<WorkerMethods[K]>[0] };
      this.worker.postMessage(payload);
    });
  }
}

export const db = new ReaderDbClient();
