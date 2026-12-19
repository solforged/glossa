import { describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hasReadable, readPinned, readText, readTextSync, sha256 } from "./pins";

describe("pins zstd-aware reads", () => {
  test("reads plain and .zst files against the uncompressed SHA-256 and rejects duplicates or mismatches", async () => {
    const dir = mkdtempSync(join(tmpdir(), "classics-pins-"));
    try {
      const content = "# sent_id = 1\n1\tHallo\thallo\tINTJ\n";
      const hash = sha256(content);
      const plain = join(dir, "a.conllu");
      writeFileSync(plain, content);
      expect(hasReadable(plain)).toBe(true);
      expect(readTextSync(plain)).toBe(content);
      expect(await readPinned(plain, hash, "a.conllu")).toBe(content);

      const compressed = join(dir, "b.conllu");
      writeFileSync(`${compressed}.zst`, Bun.zstdCompressSync(new TextEncoder().encode(content), { level: 3 }));
      expect(hasReadable(compressed)).toBe(true);
      expect(readTextSync(compressed)).toBe(content);
      expect(await readText(compressed)).toBe(content);
      expect(await readText(`${compressed}.zst`)).toBe(content);
      expect(await readPinned(compressed, hash, "b.conllu")).toBe(content);
      await expect(readPinned(compressed, "0".repeat(64), "b.conllu")).rejects.toThrow("SHA-256");

      writeFileSync(compressed, content);
      expect(() => readTextSync(compressed)).toThrow("both plain and .zst copies exist");

      const missing = join(dir, "missing.conllu");
      expect(hasReadable(missing)).toBe(false);
      expect(() => readTextSync(missing)).toThrow("missing.conllu");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
