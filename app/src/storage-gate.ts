// Coordinates shared queries, exclusive mutations, and OPFS pause/resume inside the SQLite worker.

export function createStorageGate() {
  let exclusiveTail: Promise<void> = Promise.resolve();
  let activeShared = 0;
  let sharedDrainedResolve: (() => void) | null = null;
  let storageGate: Promise<void> | null = null;
  let resolveGate: (() => void) | null = null;
  let rejectGate: ((err: Error) => void) | null = null;
  let pauseRequested = false;

  const close = (): void => {
    if (storageGate) return;
    storageGate = new Promise<void>((resolve, reject) => {
      resolveGate = resolve;
      rejectGate = reject;
    });
    // Parked callers attach their own handlers; avoid an unhandled rejection when nobody is waiting.
    storageGate.catch(() => {});
  };

  const open = (): void => {
    const resolve = resolveGate;
    storageGate = null;
    resolveGate = null;
    rejectGate = null;
    resolve?.();
  };

  const failParked = (err: Error): void => {
    const reject = rejectGate;
    storageGate = null;
    resolveGate = null;
    rejectGate = null;
    close();
    reject?.(err);
  };

  const waitForStorage = async (): Promise<void> => {
    while (storageGate) await storageGate;
  };

  const acquireExclusive = async (): Promise<() => void> => {
    const prev = exclusiveTail;
    let release!: () => void;
    exclusiveTail = new Promise<void>((r) => { release = r; });
    await prev;
    if (activeShared > 0) {
      await new Promise<void>((r) => { sharedDrainedResolve = r; });
    }
    return release;
  };

  const chainExclusive = async <T>(work: () => Promise<T> | T): Promise<T> => {
    const release = await acquireExclusive();
    try {
      return await work();
    } finally {
      release();
    }
  };

  return {
    get pauseRequested() {
      return pauseRequested;
    },
    async runExclusive<T>(work: () => Promise<T> | T, isPaused: () => boolean): Promise<T> {
      for (;;) {
        await waitForStorage();
        const release = await acquireExclusive();
        if (pauseRequested || isPaused()) {
          close();
          release();
          continue;
        }
        try {
          return await work();
        } finally {
          release();
        }
      }
    },
    async runShared<T>(work: () => Promise<T> | T, isPaused: () => boolean): Promise<T> {
      for (;;) {
        await waitForStorage();
        const tail = exclusiveTail;
        await tail;
        if (exclusiveTail !== tail) continue;
        if (pauseRequested || isPaused()) {
          close();
          continue;
        }
        activeShared++;
        try {
          return await work();
        } finally {
          activeShared--;
          if (activeShared === 0 && sharedDrainedResolve) {
            const resolve = sharedDrainedResolve;
            sharedDrainedResolve = null;
            resolve();
          }
        }
      }
    },
    pause<T>(work: () => Promise<T> | T): Promise<T> {
      pauseRequested = true;
      close();
      return chainExclusive(work);
    },
    resume<T>(work: () => Promise<T> | T): Promise<T> {
      pauseRequested = false;
      return chainExclusive(work);
    },
    open,
    cancelPause(): void {
      pauseRequested = false;
      open();
    },
    failParked,
  };
}
