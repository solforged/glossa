import { describe, expect, test } from "bun:test";
import {
  ReaderDbClient,
  type ChannelLike,
  type DbClientEnv,
  type LifecycleEvent,
  type StorageChangeEvent,
  type WorkerLike,
} from "./db.client";
import type { BootInfo, RpcRequest, RpcResponse } from "./protocol";
import { createStorageGate } from "./storage-gate";

const flush = () => new Promise<void>((r) => setTimeout(r, 0));

function makeBoot(overrides: Partial<BootInfo> = {}): BootInfo {
  return {
    storageMode: "opfs",
    sqliteVersion: "3.54.1",
    installed: [],
    dueReviewCount: 0,
    latestProgress: null,
    recentProgress: [],
    ...overrides,
  };
}

class FakeChannelBus {
  readonly peers = new Set<FakeChannel>();
  readonly sent: { sender: FakeChannel; data: { type: "claim" | "released"; from: string } }[] = [];

  create(): FakeChannel {
    const ch = new FakeChannel(this);
    this.peers.add(ch);
    return ch;
  }

  broadcast(sender: FakeChannel, data: { type: "claim" | "released"; from: string }): void {
    this.sent.push({ sender, data });
    for (const peer of this.peers) {
      if (peer !== sender) peer.deliver(data);
    }
  }
}

class FakeChannel implements ChannelLike {
  private listener: ((data: unknown) => void) | null = null;
  constructor(private readonly bus: FakeChannelBus) {}
  onMessage(listener: (data: unknown) => void): void {
    this.listener = listener;
  }
  deliver(data: unknown): void {
    this.listener?.(data);
  }
  postMessage(message: { type: "claim" | "released"; from: string }): void {
    this.bus.broadcast(this, message);
  }
  close(): void {
    this.bus.peers.delete(this);
  }
}

class FakeWorker implements WorkerLike {
  private messageListener: ((data: RpcResponse) => void) | null = null;
  readonly requests: RpcRequest[] = [];
  handler: ((req: RpcRequest) => unknown | Promise<unknown>) | null = null;

  onMessage(listener: (data: RpcResponse) => void): void {
    this.messageListener = listener;
  }
  onError(): void {}

  postMessage(message: RpcRequest): void {
    this.requests.push(message);
    if (!this.handler) return;
    Promise.resolve()
      .then(() => this.handler!(message))
      .then(
        (result) => this.reply({ id: message.id, ok: true, result }),
        (err) => this.reply({ id: message.id, ok: false, error: err instanceof Error ? err.message : String(err) }),
      );
  }

  reply(msg: RpcResponse): void {
    this.messageListener?.(msg);
  }
}

function createHarness(bus: FakeChannelBus, opts: { visible?: boolean; focused?: boolean } = {}) {
  let visible = opts.visible ?? true;
  let focused = opts.focused ?? true;
  const worker = new FakeWorker();
  const channel = bus.create();
  const listeners = new Map<LifecycleEvent, Set<() => void>>();
  const env: DbClientEnv = {
    createWorker: () => worker,
    createChannel: () => channel,
    isVisible: () => visible,
    hasFocus: () => focused,
    onLifecycle(event, listener) {
      let set = listeners.get(event);
      if (!set) listeners.set(event, (set = new Set()));
      set.add(listener);
      return () => set!.delete(listener);
    },
  };
  const client = new ReaderDbClient(env);
  const events: StorageChangeEvent[] = [];
  client.onStorageChange((e) => events.push(e));
  return {
    client,
    worker,
    channel,
    events,
    setVisible(v: boolean) {
      visible = v;
    },
    setFocused(f: boolean) {
      focused = f;
    },
    fire(event: LifecycleEvent) {
      for (const fn of listeners.get(event) ?? []) fn();
    },
  };
}

describe("createStorageGate", () => {
  test("pause drains active shared work and parks incoming work without starving", async () => {
    const gate = createStorageGate();
    let paused = false;
    const order: string[] = [];
    const finishShared1 = Promise.withResolvers<void>();

    const shared1 = gate.runShared(async () => {
      order.push("shared1:start");
      await finishShared1.promise;
      order.push("shared1:end");
    }, () => paused);
    await flush();

    const pauseDone = gate.pause(() => {
      order.push("pause");
      paused = true;
    });
    const shared2 = gate.runShared(() => {
      order.push("shared2");
    }, () => paused);
    const excl = gate.runExclusive(() => {
      order.push("exclusive");
    }, () => paused);
    await flush();

    expect(order).toEqual(["shared1:start"]);
    finishShared1.resolve();
    await pauseDone;
    await flush();
    expect(order).toEqual(["shared1:start", "shared1:end", "pause"]);

    await gate.resume(() => {
      order.push("resume");
      paused = false;
      gate.open();
    });
    await Promise.all([shared1, shared2, excl]);
    // Parked exclusive work claims exclusiveTail as soon as the gate opens, so parked shared work waits behind it.
    expect(order).toEqual(["shared1:start", "shared1:end", "pause", "resume", "exclusive", "shared2"]);
  });

  test("pause arriving during an in-flight resume keeps queued work parked until the next resume", async () => {
    const gate = createStorageGate();
    let paused = true;
    await gate.pause(() => { paused = true; });

    const finishUnpause = Promise.withResolvers<void>();
    const ran: string[] = [];

    const resume1 = gate.resume(async () => {
      await finishUnpause.promise;
      if (gate.pauseRequested) return "paused";
      paused = false;
      gate.open();
      return "ready";
    });
    await flush();

    const pause2 = gate.pause(() => { paused = true; });
    const parked = gate.runShared(() => { ran.push("query"); }, () => paused);

    finishUnpause.resolve();
    expect(await resume1).toBe("paused");
    await pause2;
    await flush();
    expect(ran).toEqual([]);

    await gate.resume(() => {
      paused = false;
      gate.open();
    });
    await parked;
    expect(ran).toEqual(["query"]);
  });

  test("failParked rejects currently parked callers without poisoning a later resume", async () => {
    const gate = createStorageGate();
    let paused = true;
    await gate.pause(() => { paused = true; });

    const first = gate.runShared(() => "first", () => paused);
    await flush();
    gate.failParked(new Error("locked"));
    await expect(first).rejects.toThrow("locked");

    const second = gate.runShared(() => "second", () => paused);
    await flush();
    await gate.resume(() => {
      paused = false;
      gate.open();
    });
    expect(await second).toBe("second");
  });
});

describe("ReaderDbClient handoff", () => {
  test("peer claim flushes beforePause before pauseStorage and broadcasts released", async () => {
    const bus = new FakeChannelBus();
    const tabA = createHarness(bus);
    tabA.worker.handler = (req) => {
      if (req.method === "boot") return makeBoot();
      if (req.method === "pauseStorage") return true;
      return undefined;
    };
    await tabA.client.boot();
    bus.sent.length = 0;

    tabA.client.onBeforePause(() => {
      void tabA.client.call("saveProgress", { corpusId: "greek", workSlug: "iliad-1", cite: "1.5", ord: 4 });
    });

    const peer = bus.create();
    peer.postMessage({ type: "claim", from: "tab-b" });
    await flush();

    expect(tabA.worker.requests.map((r) => r.method)).toEqual(["boot", "saveProgress", "pauseStorage"]);
    expect(bus.sent.some((m) => m.sender === tabA.channel && m.data.type === "released")).toBe(true);
    tabA.client.dispose();
  });

  test("hiding pauses immediately when idle and defers during an active install unless claimed or frozen", async () => {
    const bus = new FakeChannelBus();
    const tab = createHarness(bus);
    const installDone = Promise.withResolvers<[]>();
    tab.worker.handler = (req) => {
      if (req.method === "boot") return makeBoot();
      if (req.method === "installReader") return installDone.promise;
      if (req.method === "pauseStorage") return true;
      if (req.method === "resumeStorage") return { status: "ready", boot: makeBoot() };
      return undefined;
    };
    await tab.client.boot();

    const install = tab.client.call("installReader", {
      reader: {} as never,
      language: {} as never,
      packsBaseUrl: "/packs",
    });
    tab.setVisible(false);
    tab.fire("visibilitychange");
    await flush();
    expect(tab.worker.requests.some((r) => r.method === "pauseStorage")).toBe(false);

    installDone.resolve([]);
    await install;
    await flush();
    expect(tab.worker.requests.filter((r) => r.method === "pauseStorage")).toHaveLength(1);

    // Return via non-persisted pageshow resumes cleanly.
    tab.setVisible(true);
    tab.fire("pageshow");
    await flush();
    expect(tab.events).toHaveLength(1);
    expect(tab.events[0]?.status).toBe("ready");

    // Freeze forces a pause even while an install is active.
    const install2 = Promise.withResolvers<[]>();
    tab.worker.handler = (req) => {
      if (req.method === "installReader") return install2.promise;
      if (req.method === "pauseStorage") return true;
      return undefined;
    };
    void tab.client.call("installReader", {
      reader: {} as never,
      language: {} as never,
      packsBaseUrl: "/packs",
    });
    tab.fire("freeze");
    await flush();
    expect(tab.worker.requests.filter((r) => r.method === "pauseStorage")).toHaveLength(2);
    install2.resolve([]);
    tab.client.dispose();
  });

  test("failed resume emits locked and auto-resumes without claiming when a peer releases while focused", async () => {
    const bus = new FakeChannelBus();
    const tab = createHarness(bus);
    let locked = true;
    const refreshed = makeBoot({ dueReviewCount: 3 });
    tab.worker.handler = (req) => {
      if (req.method === "boot") return makeBoot();
      if (req.method === "pauseStorage") return true;
      if (req.method === "resumeStorage") return locked ? { status: "locked" } : { status: "ready", boot: refreshed };
      return undefined;
    };
    await tab.client.boot();

    tab.setVisible(false);
    tab.fire("visibilitychange");
    await flush();

    // Concurrent visibilitychange + focus collapse into one resumeStorage.
    tab.setVisible(true);
    tab.setFocused(true);
    tab.fire("visibilitychange");
    tab.fire("focus");
    await flush();

    expect(tab.worker.requests.filter((r) => r.method === "resumeStorage")).toHaveLength(1);
    expect(tab.events).toEqual([{ status: "locked" }]);

    // Peer releases while this tab is visible and focused: resume without rebroadcasting claim.
    locked = false;
    bus.sent.length = 0;
    const peer = bus.create();
    peer.postMessage({ type: "released", from: "tab-b" });
    await flush();

    expect(bus.sent.some((m) => m.sender === tab.channel && m.data.type === "claim")).toBe(false);
    expect(tab.events).toEqual([
      { status: "locked" },
      { status: "ready", boot: refreshed, wasLocked: true },
    ]);
    tab.client.dispose();
  });

  test("hidden boot skips claim and upgrades in place once visible", async () => {
    const bus = new FakeChannelBus();
    const tab = createHarness(bus, { visible: false, focused: false });
    const upgraded = makeBoot({ dueReviewCount: 1 });
    tab.worker.handler = (req) => {
      if (req.method === "boot") {
        expect(req.args).toEqual({ waitForLock: false });
        return makeBoot({ storageMode: "memory", storageReason: "locked" });
      }
      if (req.method === "resumeStorage") return { status: "ready", boot: upgraded };
      return undefined;
    };

    const boot = await tab.client.boot();
    expect(boot.storageReason).toBe("locked");
    expect(bus.sent).toHaveLength(0);

    tab.setVisible(true);
    tab.setFocused(true);
    tab.fire("visibilitychange");
    await flush();

    expect(bus.sent.some((m) => m.sender === tab.channel && m.data.type === "claim")).toBe(true);
    expect(tab.events).toEqual([{ status: "ready", boot: upgraded, wasLocked: true }]);
    tab.client.dispose();
  });

  test("while paused, background saveProgress is dropped and interactive calls trigger resume first", async () => {
    const bus = new FakeChannelBus();
    const tab = createHarness(bus);
    tab.worker.handler = (req) => {
      if (req.method === "boot") return makeBoot();
      if (req.method === "pauseStorage") return true;
      if (req.method === "resumeStorage") return { status: "ready", boot: makeBoot() };
      if (req.method === "getNote") return "note";
      return undefined;
    };
    await tab.client.boot();
    tab.setVisible(false);
    tab.fire("visibilitychange");
    await flush();

    const before = tab.worker.requests.length;
    await tab.client.call("saveProgress", { corpusId: "greek", workSlug: "iliad-1", cite: "1.1", ord: 0 });
    expect(tab.worker.requests).toHaveLength(before);

    tab.setVisible(true);
    const note = await tab.client.call("getNote", { readerId: "greek", workSlug: "iliad-1", key: "n1" });
    expect(note).toBe("note");
    expect(tab.worker.requests.slice(before).map((r) => r.method)).toEqual(["resumeStorage", "getNote"]);
    tab.client.dispose();
  });

  test("pause during an in-flight resume suppresses its stale ready result until a later resume wins", async () => {
    const bus = new FakeChannelBus();
    const tab = createHarness(bus);
    const resume1 = Promise.withResolvers<unknown>();
    let resumeCount = 0;
    const latestBoot = makeBoot({ dueReviewCount: 7 });
    tab.worker.handler = (req) => {
      if (req.method === "boot") return makeBoot();
      if (req.method === "pauseStorage") return true;
      if (req.method === "resumeStorage") {
        resumeCount++;
        return resumeCount === 1 ? resume1.promise : { status: "ready", boot: latestBoot };
      }
      return undefined;
    };
    await tab.client.boot();
    tab.setVisible(false);
    tab.fire("visibilitychange");
    await flush();

    tab.setVisible(true);
    tab.fire("visibilitychange");
    tab.setVisible(false);
    tab.fire("visibilitychange");

    // Stale ready arrives after pause was already requested.
    resume1.resolve({ status: "ready", boot: makeBoot({ dueReviewCount: 1 }) });
    await flush();
    expect(tab.events).toEqual([]);

    tab.setVisible(true);
    tab.fire("visibilitychange");
    await flush();
    expect(tab.events).toEqual([{ status: "ready", boot: latestBoot, wasLocked: false }]);
    tab.client.dispose();
  });
});
