// Downloads the pinned sources (sources.ts), checks every download's SHA-256 and leaves what the build reads in
// .cache/sources/muqaddimah: each text's OpenITI file and Lane's Lexicon unpacked. The CoNLL-U, units.json and the
// Wiktionary extract are checked into data/ and are not fetched; this script only checks them against their pins.
//
//   bun corpora/muqaddimah/fetch.ts              the OpenITI files and Lane (what a build needs)
//   bun corpora/muqaddimah/fetch.ts --force      fetch again what is cached
//   bun corpora/muqaddimah/fetch.ts --kaikki     also the 868 MB kaikki.org dump, and re-derive data/wiktionary.json from it
//
// kaikki.org has deprecated its Arabic file (no complete archived copy exists), so --kaikki can fail once the file is gone; a
// build never needs it. If the dump is already in the cache (or MUQ_KAIKKI names a copy), --kaikki checks that
// copy against the pin instead of downloading it.
import { copyFile, exists, mkdir, readdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { download, downloadToFile, verifyFile } from "../../../../scripts/core/fetch";
import { ROOT, writeFileAtomic } from "../../../../scripts/core/outputs";
import { sha256 } from "../../../../scripts/core/pins";
import { CACHE, DATA, textData } from "./lib/texts";
import { CONLLU_SHA, DERIVED, KAIKKI, LANE, TEXT_IDS, TEXTS, UNITS, UNITS_SHA, WIKTIONARY_SHA, type TextId } from "./sources";
import { deriveWiktionary } from "./tools/extract";

async function cached(rel: string): Promise<boolean> {
  const hit = await exists(join(CACHE, rel));
  if (hit) console.log(`cached  muqaddimah/${rel}`);
  return hit;
}

async function cachedLane(): Promise<boolean> {
  const dir = join(CACHE, DERIVED.lane);
  if (!await exists(dir)) return false;
  const entries = await readdir(dir).catch(() => []);
  const hit = entries.some((name) => name.endsWith(".xml"));
  if (hit) console.log(`cached  muqaddimah/${DERIVED.lane}`);
  return hit;
}

async function fetchText(text: TextId): Promise<void> {
  const { url, sha256: sha, bytes: size, file } = TEXTS[text];
  const bytes = await download(url, { reader: "muqaddimah", sha });
  if (bytes.length !== size) throw new Error(`${url}: ${bytes.length} bytes, expected ${size}`);
  await writeFileAtomic(join(CACHE, file), bytes);
  console.log(`fetched muqaddimah/${file} (${bytes.length.toLocaleString()} bytes)`);
}

/** The tarball, checked against its pin, unpacked into a temp dir, validated, and swapped into place. */
async function fetchLane(): Promise<void> {
  const bytes = await download(LANE.url, { reader: "muqaddimah", sha: LANE.sha256 });
  const id = `${process.pid}-${crypto.randomUUID()}`;
  const tarball = join(CACHE, `lane.${id}.tar.gz`);
  const tmpDir = join(CACHE, `${DERIVED.lane}.tmp-${id}`);
  const dir = join(CACHE, DERIVED.lane);
  try {
    await Bun.write(tarball, bytes);
    await mkdir(tmpDir, { recursive: true });
    const untar = Bun.spawn(["tar", "-xzf", tarball, "--strip-components=1", "-C", tmpDir], { stdio: ["ignore", "inherit", "inherit"] });
    if ((await untar.exited) !== 0) throw new Error(`tar could not unpack ${tarball}`);
    if (!(await readdir(tmpDir)).some((name) => name.endsWith(".xml"))) {
      throw new Error(`tar unpacked no XML files into ${tmpDir}`);
    }
    await rm(dir, { recursive: true, force: true });
    await rename(tmpDir, dir);
  } finally {
    await rm(tarball, { force: true });
    await rm(tmpDir, { recursive: true, force: true });
  }
  console.log(`fetched muqaddimah/${DERIVED.lane}/ (Lane's Lexicon, ${LANE.credit})`);
}

/** The vendored files against their pins. */
export async function checkVendored(): Promise<void> {
  const files: [string, string][] = [
    [join(DATA, "wiktionary.json"), WIKTIONARY_SHA],
    ...TEXT_IDS.flatMap((text): [string, string][] => [
      [join(textData(text), "units.json"), UNITS_SHA[text]],
      ...UNITS[text].map((unit): [string, string] => [join(textData(text), "conllu", `${unit}.conllu`), CONLLU_SHA[`${text}/${unit}`]!]),
    ]),
  ];
  for (const [path, sha] of files) {
    const actual = sha256(await Bun.file(path).bytes());
    if (actual !== sha) throw new Error(`${path.slice(ROOT.length + 1)}: SHA-256 ${actual}, pin ${sha}; copy the reviewed file in and run tools/pins.ts`);
  }
  console.log(`checked ${files.length} vendored files against sources.ts`);
}

async function fetchKaikki(force: boolean): Promise<void> {
  const target = join(CACHE, DERIVED.kaikki);
  const given = process.env.MUQ_KAIKKI;
  if (given) {
    await copyFile(given, target);
    await verifyFile(target, KAIKKI.sha256);
  } else if (!force && await exists(target)) {
    console.log(`cached  muqaddimah/${DERIVED.kaikki}`);
    await verifyFile(target, KAIKKI.sha256);
  } else {
    await downloadToFile(target, KAIKKI.url, { reader: "muqaddimah", sha: KAIKKI.sha256 });
  }
  const derived = sha256(new TextEncoder().encode(await deriveWiktionary(target)));
  if (derived !== WIKTIONARY_SHA) throw new Error(`the extract derived from the kaikki.org dump has SHA-256 ${derived}, data/wiktionary.json is pinned as ${WIKTIONARY_SHA}`);
  console.log("data/wiktionary.json is what the kaikki.org dump gives");
}

export async function fetchAll(argv: readonly string[]): Promise<void> {
  const force = argv.includes("--force");
  await mkdir(CACHE, { recursive: true });
  for (const text of TEXT_IDS) if (force || !await cached(TEXTS[text].file)) await fetchText(text);
  if (force || !await cachedLane()) await fetchLane();
  await checkVendored();
  if (argv.includes("--kaikki")) await fetchKaikki(force);
}

if (import.meta.main) await fetchAll(process.argv);
