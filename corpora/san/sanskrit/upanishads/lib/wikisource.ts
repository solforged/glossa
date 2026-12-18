// Downloads the Upaniṣads' pinned Wikisource revisions into .cache/sources/sanskrit/upanishads/.
import { exists, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { download } from "../../../../../scripts/core/fetch";
import { CACHE } from "../sources";

/** Fetches pinned MediaWiki revision contents in batches of up to 45 revids per API request. */
export async function fetchWikisourceBatch(
  host: "en.wikisource.org" | "sa.wikisource.org",
  items: readonly { revid: number; local: string }[],
  force: boolean,
): Promise<number> {
  const missing: { revid: number; local: string }[] = [];
  for (const item of items) {
    if (force || !(await exists(join(CACHE, item.local)))) missing.push(item);
  }
  if (!missing.length) return 0;

  let fetched = 0;
  for (let i = 0; i < missing.length; i += 45) {
    const slice = missing.slice(i, i + 45);
    const revids = slice.map((s) => s.revid).join("|");
    const url = `https://${host}/w/api.php?action=query&prop=revisions&revids=${revids}&rvprop=ids|content&rvslots=main&format=json`;
    const bytes = await download(url, { reader: "sanskrit", spacing: { [host]: 600 } });
    const data = JSON.parse(new TextDecoder().decode(bytes)) as {
      query?: { pages?: Record<string, { revisions?: { revid: number; slots?: { main?: { "*": string } } }[] }> };
    };
    const byRev = new Map<number, string>();
    for (const page of Object.values(data.query?.pages ?? {})) {
      for (const rev of page.revisions ?? []) {
        const text = rev.slots?.main?.["*"];
        if (text !== undefined) byRev.set(rev.revid, text);
      }
    }
    for (const item of slice) {
      const content = byRev.get(item.revid);
      if (content === undefined) throw new Error(`${host}: revid ${item.revid} missing from API response (${item.local})`);
      const dest = join(CACHE, item.local);
      await mkdir(dirname(dest), { recursive: true });
      await Bun.write(dest, content);
      fetched++;
    }
  }
  return fetched;
}
