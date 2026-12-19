import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { PackCatalog } from "../src/lib/pack-codec";
import {
  collectCatalogPackFiles,
  normalizeR2Prefix,
  parsePublishR2Args,
  publishPacksToR2,
  r2ConfigFromEnv,
  signS3Put,
} from "./publish-r2";

const tempDirs: string[] = [];
async function makeTmp(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "classics-r2-test-"));
  tempDirs.push(dir);
  return dir;
}

afterAll(async () => {
  await Promise.all(tempDirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

const SAMPLE_CATALOG: PackCatalog = {
  schemaVersion: 2,
  languages: {
    non: {
      id: "non",
      file: "lang-non.db",
      zstFile: "lang-non.aaaaaaaaaaaa.pack.zst",
      bytes: 1000,
      zstBytes: 400,
      sha256: "a".repeat(64),
      zstSha256: "a".repeat(64),
      code: "non",
      name: "Old Norse",
      dictEntries: 10,
      paradigmKeys: 0,
    },
  },
  readers: [
    {
      id: "beowulf",
      name: "Beowulf",
      shortName: "Beowulf",
      eyebrow: "",
      pack: "ang",
      language: "Old English",
      file: "corpus-beowulf.db",
      zstFile: "corpus-beowulf.bbbbbbbbbbbb.pack.zst",
      bytes: 500,
      zstBytes: 200,
      sha256: "b".repeat(64),
      zstSha256: "b".repeat(64),
      ftsIncluded: true,
      works: [],
      rows: 10,
      tokens: 100,
      lemmas: 50,
    },
    {
      id: "edda",
      name: "Eddas",
      shortName: "Eddas",
      eyebrow: "",
      pack: "non",
      language: "Old Norse",
      file: "corpus-edda.db",
      zstFile: "",
      bytes: 800,
      zstBytes: 300,
      sha256: "e".repeat(64),
      zstSha256: "e".repeat(64),
      ftsIncluded: true,
      works: [],
      rows: 20,
      tokens: 200,
      lemmas: 80,
      collections: [
        {
          id: "poetic",
          title: "Poetic Edda",
          file: "corpus-edda-poetic.db",
          zstFile: "corpus-edda-poetic.111111111111.pack.zst",
          bytes: 400,
          zstBytes: 150,
          sha256: "1".repeat(64),
          zstSha256: "1".repeat(64),
          works: [],
          rows: 10,
          tokens: 100,
          lemmas: 40,
        },
        {
          id: "prose",
          title: "Prose Edda",
          file: "corpus-edda-prose.db",
          zstFile: "corpus-edda-prose.222222222222.pack.zst",
          bytes: 400,
          zstBytes: 150,
          sha256: "2".repeat(64),
          zstSha256: "2".repeat(64),
          works: [],
          rows: 10,
          tokens: 100,
          lemmas: 40,
        },
      ],
    },
  ],
};

describe("publish-r2 helpers and sync", () => {
  test("collectCatalogPackFiles gathers languages, monolithic readers, per-collection packs, and site metadata", () => {
    const withSite: PackCatalog = {
      ...SAMPLE_CATALOG,
      readers: SAMPLE_CATALOG.readers.map((r) => (r.id === "edda" ? { ...r, siteFile: "site-edda.333333333333.json", siteSha256: "3".repeat(64) } : r)),
    };
    expect(collectCatalogPackFiles(withSite)).toEqual([
      "corpus-beowulf.bbbbbbbbbbbb.pack.zst",
      "corpus-edda-poetic.111111111111.pack.zst",
      "corpus-edda-prose.222222222222.pack.zst",
      "lang-non.aaaaaaaaaaaa.pack.zst",
      "site-edda.333333333333.json",
    ]);
  });

  test("signS3Put builds deterministic SigV4 PUT headers with explicit Cache-Control", () => {
    const signed = signS3Put({
      endpoint: "https://acct.r2.cloudflarestorage.com/",
      bucket: "packs-bucket",
      key: "v2/corpus-edda-poetic.111111111111.pack.zst",
      body: new Uint8Array([1, 2, 3, 4]),
      contentType: "application/zstd",
      cacheControl: "public, max-age=31536000, immutable",
      accessKeyId: "AKIA_TEST",
      secretAccessKey: "SECRET_TEST",
      now: new Date("2026-11-28T12:00:00.000Z"),
    });
    expect(signed.url).toBe("https://acct.r2.cloudflarestorage.com/packs-bucket/v2/corpus-edda-poetic.111111111111.pack.zst");
    expect(signed.headers["Cache-Control"]).toBe("public, max-age=31536000, immutable");
    expect(signed.headers["Content-Type"]).toBe("application/zstd");
    expect(signed.headers["x-amz-date"]).toBe("20261128T120000Z");
    expect(signed.headers.Authorization).toStartWith(
      "AWS4-HMAC-SHA256 Credential=AKIA_TEST/20261128/auto/s3/aws4_request, SignedHeaders=cache-control;content-type;host;x-amz-content-sha256;x-amz-date, Signature=",
    );
  });

  test("r2ConfigFromEnv resolves account-derived endpoints and validates required credentials", () => {
    expect(r2ConfigFromEnv({})).toBeNull();
    expect(
      r2ConfigFromEnv({
        R2_BUCKET: "classics",
        R2_ACCOUNT_ID: "abc123",
        R2_ACCESS_KEY_ID: "key",
        R2_SECRET_ACCESS_KEY: "secret",
      }),
    ).toEqual({
      bucket: "classics",
      endpoint: "https://abc123.r2.cloudflarestorage.com",
      accessKeyId: "key",
      secretAccessKey: "secret",
      prefix: "glossa",
    });
    expect(() => r2ConfigFromEnv({ R2_BUCKET: "classics" })).toThrow(/required/);
  });

  test("R2 sync guards catalog coverage, uploads the catalog last, and prunes only obsolete packs", async () => {
    const dir = await makeTmp();
    const catalog: PackCatalog = {
      ...SAMPLE_CATALOG,
      readers: [SAMPLE_CATALOG.readers[1]!],
    };
    const langBytes = new Uint8Array([10, 20, 30, 40]);
    const poeticBytes = new Uint8Array([1, 2, 3, 4, 5, 6]);
    const proseBytes = new Uint8Array([7, 8, 9, 10, 11]);
    await writeFile(join(dir, "lang-non.aaaaaaaaaaaa.pack.zst"), langBytes);
    await writeFile(join(dir, "corpus-edda-poetic.111111111111.pack.zst"), poeticBytes);
    await writeFile(join(dir, "corpus-edda-prose.222222222222.pack.zst"), proseBytes);
    await writeFile(join(dir, "catalog.json"), JSON.stringify(catalog, null, 2));

    // Mock S3/R2 bucket with one existing unchanged pack, one obsolete pack, and one unrelated non-pack file.
    const objects = new Map<string, { body: Uint8Array; cacheControl?: string; contentType?: string }>([
      ["packs/lang-non.aaaaaaaaaaaa.pack.zst", { body: langBytes }],
      ["packs/corpus-edda-old.000000000000.pack.zst", { body: new Uint8Array([99]) }],
      ["packs/README.txt", { body: new TextEncoder().encode("keep me") }],
      ["packs/sources/sha256/deadbeef.zst", { body: new Uint8Array([1, 2]) }],
    ]);
    const putOrder: string[] = [];
    const deletedKeys: string[] = [];

    const xmlEscape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const server = Bun.serve({
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        // Path-style S3 URLs: /<bucket> (LIST) or /<bucket>/<key...> (object operations)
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
          const object = objects.get(key);
          return object ? new Response(object.body as BodyInit) : new Response(null, { status: 404 });
        }
        if (req.method === "PUT") {
          const body = new Uint8Array(await req.arrayBuffer());
          objects.set(key, {
            body,
            cacheControl: req.headers.get("cache-control") ?? undefined,
            contentType: req.headers.get("content-type") ?? undefined,
          });
          putOrder.push(key);
          return new Response(null, { status: 200 });
        }
        if (req.method === "DELETE") {
          objects.delete(key);
          deletedKeys.push(key);
          return new Response(null, { status: 204 });
        }
        return new Response("Unsupported", { status: 405 });
      },
    });

    try {
      const options = {
        packsDir: dir,
        bucket: "test-bucket",
        endpoint: `http://127.0.0.1:${server.port}`,
        accessKeyId: "AKIA_TEST",
        secretAccessKey: "SECRET_TEST",
        prefix: "packs",
        prune: true,
        log: () => {},
      };

      // A new bucket can plan its first release without an existing catalog.
      const dry = await publishPacksToR2({ ...options, dryRun: true });
      expect(dry.skipped).toEqual(["lang-non.aaaaaaaaaaaa.pack.zst"]);
      expect(dry.pruned).toEqual(["corpus-edda-old.000000000000.pack.zst"]);
      expect(putOrder).toEqual([]);
      expect(deletedKeys).toEqual([]);

      const [beowulf, edda] = SAMPLE_CATALOG.readers;
      const work = { slug: "voluspa", abbr: "Vsp.", title: "Völuspá", english: "Prophecy", levels: [] };
      const live: PackCatalog = {
        ...SAMPLE_CATALOG,
        readers: [
          beowulf!,
          { ...edda!, works: [work], collections: [{ ...edda!.collections![0]!, works: [work] }] },
        ],
      };
      const liveBytes = new TextEncoder().encode(JSON.stringify(live));
      objects.set("packs/catalog.json", { body: liveBytes });
      await expect(publishPacksToR2(options)).rejects.toThrow(/would remove:\n  reader beowulf\n  work edda\/voluspa/);
      expect(putOrder).toEqual([]);
      expect(deletedKeys).toEqual([]);

      // An explicit override still uploads packs before replacing the catalog.
      const res = await publishPacksToR2({ ...options, allowCatalogRemovals: true });

      expect(res.skipped).toEqual(["lang-non.aaaaaaaaaaaa.pack.zst"]);
      expect(res.pruned).toEqual(["corpus-edda-old.000000000000.pack.zst"]);
      expect(putOrder.at(-1)).toBe("packs/catalog.json");
      expect(new Set(putOrder.slice(0, -1))).toEqual(new Set([
        "packs/corpus-edda-poetic.111111111111.pack.zst",
        "packs/corpus-edda-prose.222222222222.pack.zst",
      ]));
      expect(objects.get("packs/corpus-edda-poetic.111111111111.pack.zst")!.cacheControl)
        .toBe("public, max-age=31536000, immutable");
      expect(objects.get("packs/corpus-edda-poetic.111111111111.pack.zst")!.contentType)
        .toBe("application/zstd");
      expect(objects.get("packs/catalog.json")!.cacheControl)
        .toBe("public, max-age=0, must-revalidate");
      expect(objects.get("packs/catalog.json")!.contentType)
        .toBe("application/json; charset=utf-8");
      expect(JSON.parse(new TextDecoder().decode(objects.get("packs/catalog.json")!.body))).toEqual(catalog);
      expect(deletedKeys).toEqual(["packs/corpus-edda-old.000000000000.pack.zst"]);
      expect(objects.has("packs/README.txt")).toBe(true);
      expect(objects.has("packs/sources/sha256/deadbeef.zst")).toBe(true);
    } finally {
      server.stop(true);
    }
  });

  test("normalizeR2Prefix handles root slashes and parsePublishR2Args rejects unknown flags or valueless --dir", () => {
    expect(normalizeR2Prefix()).toBe("");
    expect(normalizeR2Prefix("")).toBe("");
    expect(normalizeR2Prefix("/")).toBe("");
    expect(normalizeR2Prefix("///")).toBe("");
    expect(normalizeR2Prefix("packs")).toBe("packs/");
    expect(normalizeR2Prefix("/v2/packs/")).toBe("v2/packs/");

    expect(parsePublishR2Args(["--dry-run", "--prune", "--dir", "/tmp/packs"], "/default")).toEqual({
      packsDir: "/tmp/packs",
      dryRun: true,
      prune: true,
      allowCatalogRemovals: false,
    });
    for (const bad of [["--dryrun"], ["--dir"], ["--dir", "--prune"], ["--dir", ""], ["--dir", "a", "--dir", "b"], ["extra"]]) {
      expect(() => parsePublishR2Args(bad, "/default")).toThrow();
    }
  });

  test("R2 sync blocks removed languages and schemaVersion downgrades, normalizes prefix '/', and retries transient PUT failures", async () => {
    const dir = await makeTmp();
    const catalog: PackCatalog = {
      ...SAMPLE_CATALOG,
      readers: [SAMPLE_CATALOG.readers[1]!],
    };
    const langBytes = new Uint8Array([10, 20, 30, 40]);
    const poeticBytes = new Uint8Array([1, 2, 3, 4, 5, 6]);
    const proseBytes = new Uint8Array([7, 8, 9, 10, 11]);
    await writeFile(join(dir, "lang-non.aaaaaaaaaaaa.pack.zst"), langBytes);
    await writeFile(join(dir, "corpus-edda-poetic.111111111111.pack.zst"), poeticBytes);
    await writeFile(join(dir, "corpus-edda-prose.222222222222.pack.zst"), proseBytes);
    await writeFile(join(dir, "catalog.json"), JSON.stringify(catalog, null, 2));

    const objects = new Map<string, Uint8Array>();
    const putAttempts = new Map<string, number>();
    let failFirstPut = false;
    let slowPut = false;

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
            .map(([k, v]) => `<Contents><Key>${xmlEscape(k)}</Key><Size>${v.byteLength}</Size></Contents>`)
            .join("");
          return new Response(
            `<?xml version="1.0" encoding="UTF-8"?><ListBucketResult><Name>${xmlEscape(bucket)}</Name><IsTruncated>false</IsTruncated>${items}</ListBucketResult>`,
            { headers: { "Content-Type": "application/xml" } },
          );
        }
        if (req.method === "GET") {
          const obj = objects.get(key);
          return obj ? new Response(obj as BodyInit) : new Response(null, { status: 404 });
        }
        if (req.method === "PUT") {
          const count = (putAttempts.get(key) ?? 0) + 1;
          putAttempts.set(key, count);
          if (slowPut) {
            await Bun.sleep(150);
            return new Response(null, { status: 200 });
          }
          if (failFirstPut && key === "catalog.json" && count === 1) {
            return new Response("temporary outage", { status: 503 });
          }
          objects.set(key, new Uint8Array(await req.arrayBuffer()));
          return new Response(null, { status: 200 });
        }
        return new Response("Unsupported", { status: 405 });
      },
    });

    try {
      const baseOpts = {
        packsDir: dir,
        bucket: "test-bucket",
        endpoint: `http://127.0.0.1:${server.port}`,
        accessKeyId: "AKIA_TEST",
        secretAccessKey: "SECRET_TEST",
        prefix: "/",
        retryBackoffMs: 1,
        log: () => {},
      };

      // 1. Live catalog with an extra language blocks upload unless overridden.
      const liveWithExtraLang: PackCatalog = {
        ...catalog,
        languages: {
          ...catalog.languages,
          grc: { ...catalog.languages.non!, id: "grc", code: "grc", name: "Ancient Greek" },
        },
      };
      objects.set("catalog.json", new TextEncoder().encode(JSON.stringify(liveWithExtraLang)));
      await expect(publishPacksToR2(baseOpts)).rejects.toThrow(/language grc/);
      expect(putAttempts.size).toBe(0);

      // 2. Live catalog with higher schemaVersion blocks downgrade unless overridden.
      const liveNewerSchema: PackCatalog = { ...catalog, schemaVersion: catalog.schemaVersion + 1 };
      objects.set("catalog.json", new TextEncoder().encode(JSON.stringify(liveNewerSchema)));
      await expect(publishPacksToR2(baseOpts)).rejects.toThrow(/downgrade schemaVersion from 3 to 2/);
      expect(putAttempts.size).toBe(0);

      // 3. Transient 503 on PUT is retried and succeeds with root prefix "/" normalized to "" (no leading slash).
      objects.clear();
      failFirstPut = true;
      await publishPacksToR2(baseOpts);
      expect(putAttempts.get("catalog.json")).toBe(2);
      expect(objects.has("catalog.json")).toBe(true);
      expect(objects.has("/catalog.json")).toBe(false);

      // 4. Stalled PUT hits AbortSignal.timeout.
      objects.clear();
      failFirstPut = false;
      slowPut = true;
      await expect(
        publishPacksToR2({ ...baseOpts, putTimeoutMs: 25, putAttempts: 1 }),
      ).rejects.toThrow();
    } finally {
      server.stop(true);
    }
  });
});
