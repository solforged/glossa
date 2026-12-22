// Shared by every reader's build: writes what scripts/pack.ts packs for the app, under generated/<id>/.
//   data/works/<slug>.json   aligned rows, analyses, notes, intro per work
//   data/lexicon.json        lemma frequencies
//   public/lex/<shard>.json  dictionary records (src/lib/dict.ts)
//   public/para/<shard>.json inflection tables (src/lib/paradigm.ts)
import { mkdir, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { LanguagePack } from "../../src/lang/types";
import { isMeaning } from "../../src/lib/gloss";
import { parseMorph } from "../../src/lib/morph";
import { READERS, readerId } from "../../src/sites/registry";
import type { SideSpec } from "../../src/sites/types";
import { sourceUnits, type Analysis, type LemmaStat, type Row, type Work } from "./types";

export const ROOT = join(import.meta.dir, "..", "..");

/** Resolve an edition, optionally with an author or collection subdirectory. */
export function corpusDir(path: string): string {
  const id = readerId(path.split("/", 1)[0]!);
  return join(ROOT, "corpora", READERS[id].pack, path);
}

/** Writes `data` to a sibling `.part` file and renames it into place so interrupted writes never leave partial files. */
export async function writeFileAtomic(dest: string, data: Uint8Array | string): Promise<void> {
  await mkdir(dirname(dest), { recursive: true });
  const part = `${dest}.${process.pid}.${crypto.randomUUID()}.part`;
  try {
    await Bun.write(part, data);
    await rename(part, dest);
  } catch (error) {
    await rm(part, { force: true });
    throw error;
  }
}

export class Outputs {
  private readonly root: string;
  readonly data: string;
  readonly public: string;
  private readonly slugs = new Set<string>();

  constructor(readonly id: string) {
    this.root = join(ROOT, "generated", id);
    this.data = join(this.root, "data");
    this.public = join(this.root, "public");
  }

  /** Which word class of each lemma the reader's published lexicons leave unmarked (`Concordance.write`). */
  get pins(): string {
    return join(corpusDir(this.id), "unmarked.tsv");
  }

  /** The short glosses the reader's language gives itself. */
  async glosses(): Promise<NonNullable<LanguagePack["glosses"]>> {
    const { pack } = (await import(join(ROOT, "packs", READERS[readerId(this.id)].pack, "index.ts"))) as { pack: LanguagePack };
    return pack.glosses ?? {};
  }

  /** Empties the outputs. */
  async reset(): Promise<void> {
    await rm(this.root, { recursive: true, force: true });
    for (const dir of [join(this.data, "works"), join(this.public, "lex"), join(this.public, "para")]) {
      await mkdir(dir, { recursive: true });
    }
  }

  /** Writes a work's file; two works with one slug would overwrite each other, so a repeated slug is an error. */
  async writeWork(work: Work): Promise<void> {
    if (this.slugs.has(work.slug)) throw new Error(`${this.id}: two works have the slug ${work.slug}`);
    this.slugs.add(work.slug);
    await Bun.write(join(this.data, "works", `${work.slug}.json`), JSON.stringify(work));
  }

  /** Records keyed by the pack's fold(lemma), one shard file per first code point. */
  async writeShards(dir: "lex" | "para", records: ReadonlyMap<string, unknown>): Promise<void> {
    const shards = new Map<string, Record<string, unknown>>();
    for (const [key, value] of records) {
      const name = key.codePointAt(0)?.toString(16) ?? "0";
      let shard = shards.get(name);
      if (!shard) shards.set(name, shard = Object.create(null) as Record<string, unknown>);
      shard[key] = value;
    }
    for (const [name, shard] of shards) await Bun.write(join(this.public, dir, `${name}.json`), JSON.stringify(shard));
  }
}

export interface WorkCounts {
  words: number;
  /** Words with at least one analysis. */
  parsed: number;
  /** Words the edition annotates. */
  annotated: number;
}

const pct = (a: number, b: number) => `${b ? ((100 * a) / b).toFixed(1) : "0.0"}%`.padStart(6);

/** One line of build statistics for a work. */
export function statsLine(slug: string, rows: number, counts: WorkCounts): string {
  return `${slug.padEnd(28)} rows ${String(rows).padStart(4)}  words ${String(counts.words).padStart(6)}  ` +
    `annotated ${pct(counts.annotated, counts.words)}  with analysis ${pct(counts.parsed, counts.words)}`;
}

interface LemmaBucket {
  lemma: string;
  morph: string;
  morphs: string[];
  count: number;
  works: Record<string, number>;
}

/** The lexicon's lemma frequencies. Source sides supply the words. */
export class Concordance {
  private readonly lemmas = new Map<string, Map<string, LemmaBucket>>();
  private readonly sources: readonly string[];

  constructor(sides: readonly SideSpec[]) {
    this.sources = sides.filter((side) => side.role === "source").map((side) => side.id);
  }

  /** Counts a work's words: edition-annotated lemmas, plus candidates that agree on a single lemma. */
  addWork(slug: string, rows: readonly Row[], analyses: readonly Analysis[]): WorkCounts {
    const counts: WorkCounts = { words: 0, parsed: 0, annotated: 0 };
    for (const row of rows) {
      for (const u of this.sources.flatMap((side) => sourceUnits(row, side))) {
        for (const line of u.lines) {
          for (const p of line) {
            if (typeof p === "string") continue;
            counts.words++;
            if (p[1].length) counts.parsed++;
            const as = p[1].map((id) => analyses[id]!);
            if (as.some((a) => a[2] === "e")) counts.annotated++;
            const lemmaSet = new Set(as.filter((a) => a[2] === "e").map((a) => a[0]));
            if (!lemmaSet.size) {
              const cands = new Set(as.map((a) => a[0]));
              if (cands.size === 1) lemmaSet.add([...cands][0]!);
            }
            for (const lemma of lemmaSet) {
              const readings = as.filter((a) => a[0] === lemma && (!as.some((a) => a[2] === "e") || a[2] === "e"));
              const morphs = [...new Map(readings.map((a) => [parseMorph(a[1]).upos, a[1]])).values()];
              const key = morphs.map((morph) => parseMorph(morph).upos).sort().join("|");
              let buckets = this.lemmas.get(lemma);
              if (!buckets) this.lemmas.set(lemma, buckets = new Map());
              let st = buckets.get(key);
              if (!st) {
                st = { lemma, morph: readings[0]?.[1] ?? "", morphs, count: 0, works: {} };
                buckets.set(key, st);
              }
              st.count++;
              st.works[slug] = (st.works[slug] ?? 0) + 1;
            }
          }
        }
      }
    }
    return counts;
  }

  get size(): number {
    return this.lemmas.size;
  }

  /**
   * Writes lexicon.json. `glossFor` gives a lemma's full gloss; the lexicon keeps 70 characters, and none when the gloss
   * is a grammar note, a cross-reference or a page number rather than a meaning (src/lib/gloss.ts). The language's own
   * glosses (LanguagePack.glosses) come before either.
   *
   * `classFor` tells a spelling's words apart: the commonest goes unmarked, the rest carry its key as their homograph
   * number. Saved words are keyed by both, so the class once unmarked stays so however the counts change; outputs.pins,
   * which is committed, records it.
   */
  async write(
    outputs: Outputs,
    glossFor: (lemma: string, morph: string) => string,
    classFor?: (lemma: string, morph: string) => string | undefined,
  ): Promise<void> {
    const glosses = await outputs.glosses();
    const lexicon: LemmaStat[] = [];
    const pins = classFor && await readPins(outputs.pins);
    let pinned = 0;
    for (const [lemma, buckets] of this.lemmas) {
      const groups = new Map<string, LemmaBucket & { classes: Set<string>; morphCount: number }>();
      for (const bucket of buckets.values()) {
        const keys = new Set(bucket.morphs.map((morph) => classFor ? classFor(lemma, morph) : ""));
        // An unannotated reading must agree on the homograph, not merely its spelling.
        if (keys.size !== 1 || keys.has(undefined)) continue;
        const key = [...keys][0]!;
        let group = groups.get(key);
        if (!group) {
          group = { ...bucket, count: 0, works: {}, classes: new Set(), morphCount: bucket.count };
          groups.set(key, group);
        } else if (
          bucket.count > group.morphCount
          || (bucket.count === group.morphCount && bucket.morph < group.morph)
        ) {
          group.morph = bucket.morph;
          group.morphCount = bucket.count;
        }
        group.count += bucket.count;
        for (const [slug, count] of Object.entries(bucket.works)) group.works[slug] = (group.works[slug] ?? 0) + count;
        for (const morph of bucket.morphs) group.classes.add(parseMorph(morph).upos);
      }
      const sortedGroups = [...groups.entries()].sort(
        ([keyA, a], [keyB, b]) =>
          b.count - a.count || (keyA < keyB ? -1 : keyA > keyB ? 1 : 0),
      );
      const unmarked = pins?.get(lemma);
      if (unmarked) {
        const at = sortedGroups.findIndex(([, group]) => unmarked.some((upos) => group.classes.has(upos)));
        if (at > 0) sortedGroups.unshift(...sortedGroups.splice(at, 1));
      } else if (pins && sortedGroups.length) {
        pins.set(lemma, [...sortedGroups[0]![1].classes].sort());
        pinned++;
      }
      let first = true;
      for (const [key, group] of sortedGroups) {
        const { upos } = parseMorph(group.morph);
        const own = glosses[`${lemma} ${upos}`];
        const full = own ?? glossFor(lemma, group.morph);
        const works = Object.fromEntries(
          Object.entries(group.works).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
        );
        lexicon.push({
          lemma, morph: group.morph,
          ...(sortedGroups.length > 1 ? { classes: [...group.classes].sort(), ...(!first ? { homograph: key } : {}) } : {}),
          count: group.count, works,
          gloss: shortGloss(own || isMeaning(full, { numeral: upos === "NUM" }) ? full : ""),
        });
        first = false;
      }
    }
    lexicon.sort(
      (a, b) =>
        b.count - a.count
        || (a.lemma < b.lemma ? -1 : a.lemma > b.lemma ? 1 : 0)
        || ((a.homograph ?? "") < (b.homograph ?? "") ? -1 : (a.homograph ?? "") > (b.homograph ?? "") ? 1 : 0),
    );
    await Bun.write(join(outputs.data, "lexicon.json"), JSON.stringify(lexicon));
    if (pinned) {
      const lines = [...pins!].sort(([a], [b]) => (a < b ? -1 : 1)).map(([lemma, classes]) => `${lemma}\t${classes.join(" ")}\n`);
      await writeFileAtomic(outputs.pins, lines.join(""));
    }
  }
}

async function readPins(path: string): Promise<Map<string, string[]>> {
  const file = Bun.file(path);
  const text = await file.exists() ? await file.text() : "";
  return new Map(text.split("\n").filter(Boolean).map((line) => {
    const [lemma, classes] = line.split("\t") as [string, string];
    return [lemma, classes.split(" ")];
  }));
}

/** At most 70 characters, cut between words. */
const shortGloss = (gloss: string): string =>
  gloss.length <= 70 ? gloss : `${gloss.slice(0, 71).replace(/\s+\S*$/u, "").slice(0, 70).replace(/[\s,;:(]+$/u, "")}…`;
