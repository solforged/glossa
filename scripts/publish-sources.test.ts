import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fetchR2Blobs, fetchR2Conllu, r2BlobKey, sourcesUrlFromEnv } from "./core/fetch";
import { readText, sha256 } from "./core/pins";
import { publishSourcesToR2, verifyLocalSources } from "./publish-sources";

const tempDirs: string[] = [];
async function makeTmp(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "classics-sources-test-"));
  tempDirs.push(dir);
  return dir;
}

afterAll(async () => {
  await Promise.all(tempDirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

const zst = (text: string): Uint8Array => Bun.zstdCompressSync(new TextEncoder().encode(text), { level: 3 });

describe("R2 pinned-source publish and fetch", () => {
  test("source URLs are independent of the deployed pack namespace", () => {
    expect(sourcesUrlFromEnv({})).toBe("https://packs.solforged.io/sources/");
    expect(sourcesUrlFromEnv({ PACKS_URL: "https://cdn.example.com/glossa/" })).toBe("https://packs.solforged.io/sources/");
    expect(sourcesUrlFromEnv({ SOURCES_URL: "https://mirror.example.com/s", PACKS_URL: "https://ignored.example.com" }))
      .toBe("https://mirror.example.com/s/");
  });

  test("deduplicates uploads, skips existing remote blobs, checks hashes, and round-trips fetchR2Blobs", async () => {
    const dir = await makeTmp();
    const textA = "# sent_id = 1\n1\tHallo\thallo\tINTJ\n";
    const textB = "# sent_id = 1\n1\tWelt\twelt\tNOUN\n";
    const textRemote = "# sent_id = 1\n1\tSchon\tschon\tADV\n";
    const shaA = sha256(textA);
    const shaB = sha256(textB);
    const shaRemote = sha256(textRemote);

    const fileA1 = join(dir, "a1.conllu.zst");
    const fileA2 = join(dir, "a2.conllu.zst");
    const fileB = join(dir, "b.conllu.zst");
    await writeFile(fileA1, zst(textA));
    await writeFile(fileA2, zst(textA));
    await writeFile(fileB, zst(textB));

    const objects = new Map<string, { body: Uint8Array; cacheControl?: string; contentType?: string }>([
      [`pfx/${r2BlobKey(shaRemote)}`, { body: zst(textRemote) }],
    ]);
    const gets: string[] = [];
    const puts: string[] = [];

    const xmlEscape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const server = Bun.serve({
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const parts = url.pathname.replace(/^\/+/, "").split("/");
        const bucket = parts[0]!;
        const key = decodeURIComponent(parts.slice(1).join("/"));
        if (req.method === "GET" && (!key || url.searchParams.has("list-type"))) {
          const prefix = url.searchParams.get("prefix") ?? "";
          const items = [...objects.entries()]
            .filter(([k]) => k.startsWith(prefix))
            .map(([k, v]) => `<Contents><Key>${xmlEscape(k)}</Key><Size>${v.body.byteLength}</Size></Contents>`)
            .join("");
          return new Response(
            `<?xml version="1.0" encoding="UTF-8"?><ListBucketResult><Name>${xmlEscape(bucket)}</Name><IsTruncated>false</IsTruncated>${items}</ListBucketResult>`,
            { headers: { "Content-Type": "application/xml" } },
          );
        }
        if (req.method === "GET") {
          gets.push(url.pathname);
          const obj = objects.get(key);
          return obj ? new Response(obj.body as BodyInit) : new Response(null, { status: 404 });
        }
        if (req.method === "PUT") {
          const body = new Uint8Array(await req.arrayBuffer());
          objects.set(key, {
            body,
            cacheControl: req.headers.get("cache-control") ?? undefined,
            contentType: req.headers.get("content-type") ?? undefined,
          });
          puts.push(key);
          return new Response(null, { status: 200 });
        }
        return new Response("Unsupported", { status: 405 });
      },
    });

    try {
      const base = {
        bucket: "test-bucket",
        endpoint: `http://127.0.0.1:${server.port}`,
        accessKeyId: "AKIA_TEST",
        secretAccessKey: "SECRET_TEST",
        prefix: "pfx",
        log: () => {},
      };
      const sources = [
        { group: "g", path: fileA1, sha: shaA },
        { group: "g", path: fileA2, sha: shaA },
        { group: "g", path: fileB, sha: shaB },
        // Absent locally, already present in R2: must be skipped without error.
        { group: "g", path: join(dir, "remote-only.conllu.zst"), sha: shaRemote },
      ];

      await expect(publishSourcesToR2({ ...base, sources, check: true })).rejects.toThrow(/missing 2 pinned source blob/);
      await expect(
        publishSourcesToR2({ ...base, sources: [...sources, { group: "g", path: join(dir, "missing.conllu.zst"), sha: "0".repeat(64) }] }),
      ).rejects.toThrow(/missing\.conllu\.zst/);
      await expect(
        publishSourcesToR2({ ...base, sources: [{ group: "g", path: fileA1, sha: shaB }] }),
      ).rejects.toThrow(/SHA-256/);
      expect(puts).toEqual([]);

      const dry = await publishSourcesToR2({ ...base, sources, dryRun: true });
      expect(new Set(dry.uploaded)).toEqual(new Set([shaA, shaB]));
      expect(dry.skipped).toEqual([shaRemote]);
      expect(puts).toEqual([]);

      const res = await publishSourcesToR2({ ...base, sources });
      expect(new Set(res.uploaded)).toEqual(new Set([shaA, shaB]));
      expect(res.skipped).toEqual([shaRemote]);
      expect(puts).toHaveLength(2);
      expect(objects.get(`pfx/${r2BlobKey(shaA)}`)!.cacheControl).toBe("public, max-age=31536000, immutable");
      expect(objects.get(`pfx/${r2BlobKey(shaA)}`)!.contentType).toBe("application/zstd");

      const checked = await publishSourcesToR2({ ...base, sources, check: true });
      expect(checked.skipped).toHaveLength(3);

      const local = await verifyLocalSources(sources);
      expect(local.verified).toBe(3);
      expect(local.missing).toEqual([join(dir, "remote-only.conllu.zst")]);

      // Fetch into a fresh checkout directory via the public URL layout.
      const outDir = join(dir, "checkout");
      const baseUrl = `http://127.0.0.1:${server.port}/test-bucket/pfx/sources/`;
      await fetchR2Blobs({ reader: "test", dir: outDir, files: { "a1.conllu.zst": shaA, "b.conllu.zst": shaB }, baseUrl });
      expect(gets).toHaveLength(2);
      expect(await readText(join(outDir, "a1.conllu"))).toBe(textA);
      expect(await readText(join(outDir, "b.conllu"))).toBe(textB);

      // Second fetch verifies locally without issuing HTTP requests.
      await fetchR2Blobs({ reader: "test", dir: outDir, files: { "a1.conllu.zst": shaA, "b.conllu.zst": shaB }, baseUrl });
      expect(gets).toHaveLength(2);

      // Corrupted remote blob fails SHA-256 verification before touching disk.
      objects.set(`pfx/${r2BlobKey("f".repeat(64))}`, { body: zst("tampered") });
      await expect(
        fetchR2Blobs({ reader: "test", dir: outDir, files: { "bad.conllu.zst": "f".repeat(64) }, baseUrl, attempts: 1 }),
      ).rejects.toThrow(/SHA-256/);

      // Offline fetch fails cleanly when missing, and fetchR2Conllu maps unit names to <unit>.conllu.zst.
      await expect(
        fetchR2Blobs({ reader: "test", dir: outDir, files: { "absent.conllu.zst": shaRemote }, baseUrl, offline: true }),
      ).rejects.toThrow(/missing cached source/);
      const prev = process.env.SOURCES_URL;
      process.env.SOURCES_URL = baseUrl;
      try {
        await fetchR2Conllu("test", outDir, { "remote-only": shaRemote });
        expect(await readText(join(outDir, "remote-only.conllu"))).toBe(textRemote);
      } finally {
        if (prev === undefined) delete process.env.SOURCES_URL;
        else process.env.SOURCES_URL = prev;
      }
    } finally {
      server.stop(true);
    }
  });
});
