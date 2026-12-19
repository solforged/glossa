// Tests of the shared fetch against a local server: retries, mirrors, hash checks, rate limits, a cache that is verified,
// and one archive downloaded once for all its members.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { download, downloadToFile, fetchPinned, gutenbergMirrors, retryAfterMs, stream } from "./fetch";
import { scanKaikki } from "./kaikki";
import { sha256 } from "./pins";
import { zipMember } from "./zip";

const hits = new Map<string, number>();
/** Routes may return a Response or a Promise<Response> (for timeout testing). */
const routes = new Map<string, (hit: number) => Response | Promise<Response>>();
let server: Bun.Server<undefined>;
let dir: string;
let base: string;

beforeAll(async () => {
  server = Bun.serve({
    port: 0,
    fetch(request) {
      const path = new URL(request.url).pathname;
      const hit = (hits.get(path) ?? 0) + 1;
      hits.set(path, hit);
      return routes.get(path)?.(hit) ?? new Response("not found", { status: 404 });
    },
  });
  base = `http://localhost:${server.port}`;
  dir = await mkdtemp(join(tmpdir(), "fetch-test-"));
});
afterAll(async () => {
  await server.stop(true);
  await rm(dir, { recursive: true, force: true });
});

const serve = (path: string, ...bodies: (string | number)[]) => {
  routes.set(path, (hit) => {
    const body = bodies[Math.min(hit, bodies.length) - 1]!;
    return typeof body === "number" ? new Response("failed", { status: body }) : new Response(body);
  });
  return `${base}${path}`;
};
const requests = (path: string) => hits.get(path) ?? 0;
const fast = { reader: "test", backoffMs: 1 };

/** A zip archive of stored (uncompressed) members: what zipMember reads. */
function zip(members: Record<string, string>): Blob {
  const encoder = new TextEncoder();
  const parts: BlobPart[] = [];
  const directory: BlobPart[] = [];
  let size = 0;
  let offset = 0;
  for (const [name, text] of Object.entries(members)) {
    const [nameBytes, data] = [encoder.encode(name), encoder.encode(text)];
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint32(20, data.length, true);
    entry.setUint32(24, data.length, true);
    entry.setUint16(28, nameBytes.length, true);
    entry.setUint32(42, offset, true);
    parts.push(new Uint8Array(local.buffer), nameBytes, data);
    directory.push(new Uint8Array(entry.buffer), nameBytes);
    size += 46 + nameBytes.length;
    offset += 30 + nameBytes.length + data.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(10, Object.keys(members).length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...directory, new Uint8Array(end.buffer)]);
}

describe("download", () => {
  test("retries a failed request with backoff and then succeeds", async () => {
    const url = serve("/flaky", 503, 500, "whole");
    const bytes = await download(url, { ...fast, attempts: 3 });
    expect(new TextDecoder().decode(bytes)).toBe("whole");
    expect(requests("/flaky")).toBe(3);
  });

  test("gives up after its attempts with the last failure", async () => {
    const url = serve("/down", 500, 500, 502);
    await expect(download(url, { ...fast, attempts: 2 })).rejects.toThrow("HTTP 500");
    expect(requests("/down")).toBe(2);
  });

  test("tries the mirror after the primary fails, and not before", async () => {
    const primary = serve("/primary", 500);
    const mirror = serve("/mirror", "from the mirror");
    const ok = serve("/fine", "primary");
    const fine = serve("/spare", "unused");
    expect(new TextDecoder().decode(await download(primary, { ...fast, mirrors: [mirror] }))).toBe("from the mirror");
    expect(new TextDecoder().decode(await download(ok, { ...fast, mirrors: [fine] }))).toBe("primary");
    expect(requests("/spare")).toBe(0);
  });

  test("refuses bytes that do not match the pin and tries again", async () => {
    const url = serve("/truncated", "who", "whole text");
    await expect(download(url, { ...fast, sha: sha256("whole text") })).rejects.toThrow("SHA-256");
    expect(new TextDecoder().decode(await download(url, { ...fast, attempts: 2, sha: sha256("whole text") }))).toBe("whole text");
  });

  test("falls back to the mirror when the primary serves the wrong bytes", async () => {
    const primary = serve("/stale", "old");
    const mirror = serve("/fresh", "new");
    expect(new TextDecoder().decode(await download(primary, { ...fast, sha: sha256("new"), mirrors: [mirror] }))).toBe("new");
  });

  test("waits out a rate limit as Retry-After says, and caps unbounded Retry-After values", async () => {
    routes.set("/limited", (hit) => hit < 3 ? new Response("slow down", { status: 429, headers: { "Retry-After": "0" } }) : new Response("ok"));
    expect(new TextDecoder().decode(await download(`${base}/limited`, fast))).toBe("ok");
    expect(requests("/limited")).toBe(3);

    expect(retryAfterMs("999999", 10_000, 60_000)).toBe(60_000);
    expect(retryAfterMs("-5", 10_000, 60_000)).toBe(0);
    expect(retryAfterMs("", 10_000, 60_000)).toBe(10_000);
    expect(retryAfterMs(null, 10_000, 60_000)).toBe(10_000);

    routes.set("/limited-huge", (hit) =>
      hit === 1 ? new Response("slow down", { status: 429, headers: { "Retry-After": "86400" } }) : new Response("capped"),
    );
    expect(new TextDecoder().decode(await download(`${base}/limited-huge`, { ...fast, maxRetryAfterMs: 5 }))).toBe("capped");
    expect(requests("/limited-huge")).toBe(2);
  });

  test("aborts stalled downloads via AbortSignal.timeout", async () => {
    routes.set("/slow", async () => {
      await Bun.sleep(150);
      return new Response("too late");
    });
    await expect(download(`${base}/slow`, { ...fast, timeoutMs: 25 })).rejects.toThrow();
  });

  test("checks the pin against the member of a zip archive", async () => {
    routes.set("/archive.zip", () => new Response(zip({ "a.txt": "first", "b.txt": "second" })));
    const url = `${base}/archive.zip`;
    expect(new TextDecoder().decode(await download(url, { ...fast, member: "b.txt", sha: sha256("second") }))).toBe("second");
    await expect(download(url, { ...fast, member: "b.txt", sha: sha256("first") })).rejects.toThrow("b.txt");
  });
});

describe("stream", () => {
  test("fails at the end of a stream whose hash differs, and keeps no file", async () => {
    const url = serve("/dump", "line one\nline two\n");
    const dest = join(dir, "dumps", "dump.jsonl");
    await expect(downloadToFile(dest, url, { reader: "test", sha: sha256("other") })).rejects.toThrow("SHA-256");
    expect(await Bun.file(dest).exists()).toBe(false);
    expect(await downloadToFile(dest, url, { reader: "test", sha: sha256("line one\nline two\n") })).toBe(18);
    expect(await Bun.file(dest).text()).toBe("line one\nline two\n");
    let text = "";
    for await (const chunk of stream(url, { reader: "test" })) text += new TextDecoder().decode(chunk);
    expect(text).toBe("line one\nline two\n");
  });
});

describe("fetchPinned", () => {
  test("verifies cached pinned files by default without a request, and allows opting out with verify: false", async () => {
    const url = serve("/pinned", "pinned text");
    const cache = join(dir, "verify");
    const spec = { dir: cache, sources: { "a/pinned.txt": [url, sha256("pinned text")] as const }, ...fast };
    await fetchPinned(spec, false);
    expect(requests("/pinned")).toBe(1);
    expect(await readdir(join(cache, "a"))).toEqual(["pinned.txt"]);
    await fetchPinned(spec, false);
    expect(requests("/pinned")).toBe(1);
    await Bun.write(join(cache, "a/pinned.txt"), "tampered");
    await expect(fetchPinned(spec, false)).rejects.toThrow("SHA-256");
    await fetchPinned({ ...spec, verify: false }, false);
    await fetchPinned(spec, true);
    expect(await Bun.file(join(cache, "a/pinned.txt")).text()).toBe("pinned text");
  });

  test("a missing file is an error when offline, and nothing is requested", async () => {
    const url = serve("/absent", "text");
    const spec = { reader: "test", dir: join(dir, "offline"), sources: { "absent.txt": [url, sha256("text")] as const }, offline: true };
    await expect(fetchPinned(spec, false)).rejects.toThrow("missing cached source");
    expect(requests("/absent")).toBe(0);
  });

  test("a download that stays wrong is refused and leaves nothing in the cache", async () => {
    const url = serve("/wrong", "bad", "bad");
    const cache = join(dir, "refused");
    await expect(fetchPinned({ reader: "test", dir: cache, sources: { "wrong.txt": [url, sha256("good")] }, attempts: 2, backoffMs: 1 }, false))
      .rejects.toThrow("the source changed upstream");
    expect(requests("/wrong")).toBe(2);
    expect(await Bun.file(join(cache, "wrong.txt")).exists()).toBe(false);
  });

  test("downloads an archive once for all its members", async () => {
    routes.set("/books.zip", () => new Response(zip({ "one.txt": "1", "two.txt": "2", "three.txt": "3" })));
    const url = `${base}/books.zip`;
    const cache = join(dir, "archive");
    await fetchPinned({
      dir: cache, ...fast,
      sources: { "one.txt": [url, sha256("1"), "one.txt"], "two.txt": [url, sha256("2"), "two.txt"], "three.txt": [url, sha256("3"), "three.txt"] },
    }, false);
    expect(requests("/books.zip")).toBe(1);
    expect(await Bun.file(join(cache, "three.txt")).text()).toBe("3");
  });

  test("fetches unpinned files, many at a time, under the paths it is given", async () => {
    const sources: Record<string, string> = {};
    for (let i = 0; i < 12; i++) sources[`part/${i}.txt`] = serve(`/bulk${i}`, `text ${i}`);
    const cache = join(dir, "bulk");
    await fetchPinned({ reader: "test", dir: cache, sources, concurrency: 4 }, false);
    for (let i = 0; i < 12; i++) expect(await Bun.file(join(cache, `part/${i}.txt`)).text()).toBe(`text ${i}`);
  });

  test("derives the mirrors of a source from its URL", async () => {
    const primary = serve("/gone", 500);
    const mirror = serve("/there", "mirrored");
    const cache = join(dir, "mirrors");
    await fetchPinned({
      reader: "test", dir: cache, sources: { "m.txt": [primary, sha256("mirrored")] },
      mirrors: (url) => url === primary ? [mirror] : [],
    }, false);
    expect(await Bun.file(join(cache, "m.txt")).text()).toBe("mirrored");
  });

  test("pins the part of a file that the hash covers", async () => {
    const url = serve("/commented", "<p>text</p><!-- generated 12:01 -->");
    const cache = join(dir, "part");
    const pinnedPart = (_rel: string, bytes: Uint8Array) => new TextEncoder().encode(new TextDecoder().decode(bytes).replace(/<!--.*?-->/gu, ""));
    await fetchPinned({ reader: "test", dir: cache, sources: { "c.html": [url, sha256("<p>text</p>")] }, pinnedPart, verify: true }, false);
    expect(await Bun.file(join(cache, "c.html")).text()).toContain("generated 12:01");
    await fetchPinned({ reader: "test", dir: cache, sources: { "c.html": [url, sha256("<p>text</p>")] }, pinnedPart, verify: true }, false);
  });
});

describe("gutenbergMirrors", () => {
  test("names the mirror of a Gutenberg file, in the layout of its path", () => {
    expect(gutenbergMirrors("https://www.gutenberg.org/files/73533/73533-h/73533-h.htm"))
      .toEqual(["https://gutenberg.pglaf.org/7/3/5/3/73533/73533-h/73533-h.htm"]);
    expect(gutenbergMirrors("https://www.gutenberg.org/cache/epub/1004/pg1004.txt")).toEqual(["https://gutenberg.pglaf.org/cache/epub/1004/pg1004.txt"]);
    expect(gutenbergMirrors("https://example.org/pg1004.txt")).toEqual([]);
  });
});

describe("zipMember and scanKaikki safety", () => {
  test("zipMember validates EOCD commentLength and rejects truncated or out-of-bounds entries", async () => {
    // Valid zip with a trailing archive comment containing a fake EOCD signature (0x06054b50) whose commentLength does not match EOF.
    const baseBytes = new Uint8Array(await zip({ "a.txt": "hello" }).arrayBuffer());
    const comment = new Uint8Array([0x50, 0x4b, 0x05, 0x06, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x21]);
    const withComment = new Uint8Array(baseBytes.length + comment.length);
    withComment.set(baseBytes, 0);
    withComment.set(comment, baseBytes.length);
    new DataView(withComment.buffer).setUint16(baseBytes.length - 2, comment.length, true);
    expect(new TextDecoder().decode(zipMember(withComment, "a.txt"))).toBe("hello");

    // Truncated archive and out-of-bounds local payload throw clean errors instead of clamping silently.
    expect(() => zipMember(new Uint8Array(10), "a.txt")).toThrow(/end-of-directory/);
    const corruptSize = new Uint8Array(baseBytes);
    const eocdAt = corruptSize.length - 22;
    const cdAt = new DataView(corruptSize.buffer).getUint32(eocdAt + 16, true);
    new DataView(corruptSize.buffer).setUint32(cdAt + 20, 99999, true); // packed > archive length
    expect(() => zipMember(corruptSize, "a.txt")).toThrow(/extends past end/);
  });

  test("scanKaikki matches compact and reordered JSON lines and flushes trailing UTF-8", async () => {
    const dumpPath = join(dir, "kaikki-test.jsonl");
    const content = [
      '{"lang":"Latin","pos":"verb","word":"amō"}',
      '{"word": "βίος", "lang": "Ancient Greek"}',
      '{"pos":"noun","translations":[{"lang":"Latin","word":"amō"}],"word":"love","lang":"English"}',
      '{"word":"μῆνις","lang":"Ancient Greek"}',
    ].join("\n"); // no trailing newline
    await Bun.write(dumpPath, content);

    const latHits: { word: string; lang: string }[] = [];
    for await (const e of scanKaikki<{ word: string; lang: string }>(dumpPath, "Latin", (w) => w.toLowerCase(), new Set(["amō"]))) {
      latHits.push(e);
    }
    expect(latHits).toEqual([{ lang: "Latin", pos: "verb", word: "amō" } as unknown as { word: string; lang: string }]);

    const grcHits: { word: string; lang: string }[] = [];
    for await (const e of scanKaikki<{ word: string; lang: string }>(dumpPath, "Ancient Greek", (w) => w, new Set(["μῆνις"]))) {
      grcHits.push(e);
    }
    expect(grcHits).toEqual([{ word: "μῆνις", lang: "Ancient Greek" }]);
  });
});
