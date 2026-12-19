import { describe, expect, test } from "bun:test";
import { corpusDir } from "../../scripts/core/outputs";
import { PACK_CODES, READER_VIEWS, READERS, type PackId, type ReaderId } from "./registry";
import type { LanguagePack } from "../lang/types";
import type { ReaderSite } from "./types";

// Every reader's site, by id: the module paths come from READERS, so they are imported at run time.
const sites = await Promise.all((Object.keys(READERS) as ReaderId[]).map(async (id) => {
  // A site.ts exports its ReaderSite as `site`; the path is built, so the module's type is not known statically.
  const mod: { site: ReaderSite } = await import(`${corpusDir(id)}/site.ts`);
  return mod.site;
}));

describe("collections", () => {
  test("no collection id is a reader view, whose route would hide the collection's page", () => {
    const clashes = sites.flatMap((s) => s.collections.filter((c) => READER_VIEWS.includes(c.id)).map((c) => `${s.id}/${c.id}`));
    expect(clashes).toEqual([]);
  });

  test("a reader's collections all name an index heading or none does", () => {
    const partial = sites.filter((s) => s.collections.some((c) => c.group) && !s.collections.every((c) => c.group));
    expect(partial.map((s) => s.id)).toEqual([]);
  });
});

test("PACK_CODES matches every language pack's code", async () => {
  for (const [id, code] of Object.entries(PACK_CODES) as [PackId, string][]) {
    const mod: { pack: LanguagePack } = await import(`../../packs/${id}/index.ts`);
    expect(mod.pack.code).toBe(code);
  }
});

const ISO_DATE = /^\d{4}-\d{2}(-\d{2}(T\d{2}:\d{2}:\d{2}Z)?)?$/;
const TRUST_TIERS = new Set(["unverified", "machine-confirmed", "human-reviewed"]);

interface ProvenanceFile {
  format?: unknown;
  translations?: Record<string, { generated?: { by?: unknown; at?: unknown }; reviewed?: { by?: unknown }; trust?: unknown; works?: unknown }>;
}

describe("provenance", () => {
  test("corpora/provenance.json references valid readers, collections, works, and OKF fields", async () => {
    const data: ProvenanceFile = await Bun.file(new URL("../../corpora/provenance.json", import.meta.url)).json();
    expect(data.format).toBe("okf-provenance/0.1");
    const entries = Object.entries(data.translations ?? {});
    expect(entries.length).toBeGreaterThan(0);

    const siteById = new Map(sites.map((s) => [s.id, s]));
    const errors: string[] = [];
    for (const [key, entry] of entries) {
      if (key === "tafhim") {
        if (entry.works !== undefined) errors.push(`${key}: works not allowed on shared module`);
      } else {
        const [reader, collection, ...extra] = key.split("/");
        const site = extra.length === 0 && reader ? siteById.get(reader) : undefined;
        const validCol = collection === undefined || Boolean(site?.collections.some((c) => c.id === collection));
        if (!site || !validCol) {
          errors.push(`${key}: unknown reader or collection`);
        } else if (entry.works !== undefined) {
          const validSlugs = new Set(site.works.filter((w) => collection === undefined || w.collection === collection).map((w) => w.slug));
          if (!Array.isArray(entry.works) || entry.works.length === 0) errors.push(`${key}: works must be a non-empty array`);
          else for (const slug of entry.works) if (typeof slug !== "string" || !validSlugs.has(slug)) errors.push(`${key}: unknown work "${String(slug)}"`);
        }
      }
      if (typeof entry.generated?.by !== "string" || !entry.generated.by.trim()) errors.push(`${key}: missing generated.by`);
      if (typeof entry.generated?.at !== "string" || !ISO_DATE.test(entry.generated.at)) errors.push(`${key}: invalid generated.at "${String(entry.generated?.at)}"`);
      if (typeof entry.trust !== "string" || !TRUST_TIERS.has(entry.trust)) errors.push(`${key}: invalid trust "${String(entry.trust)}"`);
      if (entry.reviewed !== undefined && (typeof entry.reviewed.by !== "string" || !entry.reviewed.by.trim())) errors.push(`${key}: invalid reviewed.by`);
    }
    expect(errors).toEqual([]);
  });
});
