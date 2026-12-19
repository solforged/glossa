import { describe, expect, test } from "bun:test";
import type { PackCatalog } from "../src/lib/pack-codec";
import { assertStagedFacsimiles, catalogIncludesMeyer, parseDeployArgs, resolveDeployConfig } from "./deploy-cloudflare";

const LIVE_WRANGLER = 'name = "classics-reader"\ndatabase_id = "11111111-2222-3333-4444-555555555555"\n';
const LOCAL_WRANGLER = 'name = "classics-reader"\ndatabase_id = "local-only"\n';

const FULL_ENV: Record<string, string> = {
  CLOUDFLARE_API_TOKEN: "cf-token",
  CLOUDFLARE_ACCOUNT_ID: "cf-acct",
  R2_ACCESS_KEY_ID: "r2-key",
  R2_SECRET_ACCESS_KEY: "r2-secret",
};

describe("deploy-cloudflare", () => {
  test("parseDeployArgs accepts known flags and rejects typos or stray arguments", () => {
    expect(parseDeployArgs(["--no-pack", "--preview", "--prune-r2"])).toEqual({
      skipPack: true,
      skipBuild: false,
      preview: true,
      stageOnly: false,
      pruneR2: true,
      allowCatalogRemovals: false,
    });
    for (const bad of [["--stageonly"], ["--dryrun"], ["--unknown"], ["prod"]]) {
      expect(() => parseDeployArgs(bad)).toThrow();
    }
  });

  test("resolveDeployConfig enforces Pages, D1, and R2 requirements for prod while exempting --preview and --stage-only", () => {
    expect(resolveDeployConfig(parseDeployArgs([]), FULL_ENV, LIVE_WRANGLER)).toEqual({
      project: "classics-reader",
      packsUrl: "https://packs.solforged.io/glossa/",
      accountId: "cf-acct",
      apiToken: "cf-token",
      r2: {
        bucket: "classics-reader-packs",
        endpoint: "https://cf-acct.r2.cloudflarestorage.com",
        accessKeyId: "r2-key",
        secretAccessKey: "r2-secret",
        prefix: "glossa",
      },
    });

    expect(() => resolveDeployConfig(parseDeployArgs([]), { ...FULL_ENV, R2_PREFIX: "/sources/sha256/" }, LIVE_WRANGLER))
      .toThrow(/reserved/);

    // Missing Cloudflare Pages credentials fail fast.
    expect(() =>
      resolveDeployConfig(
        parseDeployArgs([]),
        { R2_ACCESS_KEY_ID: "k", R2_SECRET_ACCESS_KEY: "s", R2_ACCOUNT_ID: "acct" },
        LIVE_WRANGLER,
      ),
    ).toThrow(/CLOUDFLARE_API_TOKEN/);

    // Production deploy refuses local-only D1 and missing R2 credentials.
    expect(() => resolveDeployConfig(parseDeployArgs([]), FULL_ENV, LOCAL_WRANGLER)).toThrow(/local-only/);
    expect(() =>
      resolveDeployConfig(parseDeployArgs([]), { CLOUDFLARE_API_TOKEN: "cf-token", CLOUDFLARE_ACCOUNT_ID: "cf-acct" }, LIVE_WRANGLER),
    ).toThrow(/R2_/);

    // --preview allows local-only D1 and omits R2 credentials.
    expect(
      resolveDeployConfig(
        parseDeployArgs(["--preview"]),
        { CLOUDFLARE_API_TOKEN: "cf-token", CLOUDFLARE_ACCOUNT_ID: "cf-acct" },
        LOCAL_WRANGLER,
      ).r2,
    ).toBeNull();

    // --stage-only requires no Cloudflare or R2 credentials and skips D1 validation.
    expect(resolveDeployConfig(parseDeployArgs(["--stage-only"]), {}, LOCAL_WRANGLER)).toEqual({
      project: "classics-reader",
      packsUrl: "https://packs.solforged.io/glossa/",
      accountId: "",
      apiToken: "",
      r2: null,
    });
  });

  test("catalogIncludesMeyer detects altertum/meyer only when that collection is present", () => {
    const catalog = (readers: { id: string; collections?: { id: string }[] }[]) =>
      ({ readers }) as unknown as Pick<PackCatalog, "readers">;

    expect(catalogIncludesMeyer(catalog([]))).toBe(false);
    expect(catalogIncludesMeyer(catalog([{ id: "altertum", collections: [{ id: "mommsen" }] }]))).toBe(false);
    expect(catalogIncludesMeyer(catalog([{ id: "greek", collections: [{ id: "meyer" }] }]))).toBe(false);
    expect(catalogIncludesMeyer(catalog([{ id: "altertum", collections: [{ id: "mommsen" }, { id: "meyer" }] }]))).toBe(true);
  });

  test("assertStagedFacsimiles allows deploys without Meyer and rejects missing, empty, or incomplete Meyer assets", () => {
    expect(() => assertStagedFacsimiles({ requiresMeyer: false, stagedFiles: new Set() })).not.toThrow();

    expect(() => assertStagedFacsimiles({ requiresMeyer: true, stagedFiles: new Set() }))
      .toThrow(/READER=altertum bun run fetch && READER=altertum bun run data/);
    expect(() => assertStagedFacsimiles({
      requiresMeyer: true,
      stagedFiles: new Set(["assets/facsimiles/meyer/README.txt", "assets/other.webp"]),
    })).toThrow(/missing or contains no \.webp/);
    expect(() => assertStagedFacsimiles({
      requiresMeyer: true,
      stagedFiles: new Set(["assets/facsimiles/meyer/f013.58ed75311003.webp"]),
    })).not.toThrow();

    const referenced = [
      "assets/facsimiles/meyer/f007.aaaaaaaaaaaa.webp",
      "assets/facsimiles/meyer/f013.bbbbbbbbbbbb.webp",
      "assets/facsimiles/meyer/f013.bbbbbbbbbbbb.webp",
    ];
    expect(() => assertStagedFacsimiles({
      requiresMeyer: true,
      stagedFiles: new Set(["assets/facsimiles/meyer/f007.aaaaaaaaaaaa.webp", "assets/facsimiles/meyer/f013.stalehash000.webp"]),
      referenced,
    })).toThrow(/Missing 1 of 2 Meyer facsimile file\(s\) in dist\/cloudflare\/: assets\/facsimiles\/meyer\/f013\.bbbbbbbbbbbb\.webp/);
    expect(() => assertStagedFacsimiles({
      requiresMeyer: true,
      stagedFiles: new Set(["assets/facsimiles/meyer/f007.aaaaaaaaaaaa.webp", "assets/facsimiles/meyer/f013.bbbbbbbbbbbb.webp"]),
      referenced,
    })).not.toThrow();
  });
});
