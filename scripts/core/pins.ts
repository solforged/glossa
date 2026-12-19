// SHA-256 of vendored and downloaded files, and reads that transparently decompress `.zst` siblings while pinning
// uncompressed UTF-8 bytes (so changing compression level never invalidates SHA-256 pins in sources.ts).
import { existsSync, readFileSync } from "node:fs";

const utf8 = new TextDecoder("utf-8", { fatal: true });

/** Default zstd compression level for externalized source blobs (CoNLL-U, Wiktionary extracts). */
export const SOURCE_ZSTD_LEVEL = 12;

export const sha256 = (data: string | Uint8Array): string => new Bun.CryptoHasher("sha256").update(data).digest("hex");

/** Returns whether `path` (or `${path}.zst`) exists on disk. */
export const hasReadable = (path: string): boolean =>
  existsSync(path) || (!path.endsWith(".zst") && existsSync(`${path}.zst`));

/** Resolves `path` to `${path}.zst` when only the compressed copy exists; rejects a stale plain + `.zst` pair. */
function resolveReadable(path: string): string {
  if (path.endsWith(".zst")) return path;
  const plain = existsSync(path);
  const zst = `${path}.zst`;
  const compressed = existsSync(zst);
  if (plain && compressed) throw new Error(`${path}: both plain and .zst copies exist; remove the stale file`);
  return !plain && compressed ? zst : path;
}

/** Reads `path` (or `${path}.zst`), returning uncompressed bytes. */
export function readBytesSync(path: string): Uint8Array {
  const file = resolveReadable(path);
  const raw = readFileSync(file);
  return file.endsWith(".zst") ? Bun.zstdDecompressSync(raw) : raw;
}

/** Reads `path` (or `${path}.zst`), returning uncompressed bytes. */
export async function readBytes(path: string): Promise<Uint8Array> {
  const file = resolveReadable(path);
  const raw = await Bun.file(file).bytes();
  return file.endsWith(".zst") ? Bun.zstdDecompressSync(raw) : raw;
}

export const readTextSync = (path: string): string => utf8.decode(readBytesSync(path));
export const readText = async (path: string): Promise<string> => utf8.decode(await readBytes(path));

/** A pinned file's text, after its uncompressed bytes are checked against the pin. `label` names the file in the error. */
export async function readPinned(path: string, sha: string, label: string): Promise<string> {
  const bytes = await readBytes(path);
  const actual = sha256(bytes);
  if (actual !== sha) throw new Error(`${label}: SHA-256 ${actual}, expected ${sha}`);
  return utf8.decode(bytes);
}
