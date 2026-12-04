// Pins Gummere's English of the letters on English Wikisource: for each letter's page ("Moral letters to
// Lucilius/Letter 47"), the current revisions of the scanned pages it transcludes, and the SHA-256 of the API's answer
// for them. Writes ../gummere.ts; run it again to take up corrections made on Wikisource since.
//   bun corpora/lat/latin/seneca/tools/pin.ts
import { join } from "node:path";
import { revisionsUrl } from "../sources";
import { sha256 } from "../../../../../scripts/core/pins";

const API = "https://en.wikisource.org/w/api.php";
const LETTERS = 124;
const headers = { "User-Agent": "ClassicsReader/1.0 (Latin; pinning Wikisource revisions)" };

/** GETs a URL, waiting out the rate limit. */
async function get(url: string): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, { headers });
    if (response.ok) return response.text();
    if (response.status !== 429 || attempt === 8) throw new Error(`${url}: HTTP ${response.status}`);
    await Bun.sleep(1000 * Number(response.headers.get("retry-after") ?? 10));
  }
}

interface Page { title: string; revisions?: { revid: number; slots?: { main: { content: string } } }[]; missing?: true }

/** The current revision of each title, with its content when `content`. */
async function revisions(titles: readonly string[], content: boolean): Promise<Map<string, Page>> {
  const out = new Map<string, Page>();
  for (let i = 0; i < titles.length; i += 50) {
    const params = new URLSearchParams({
      action: "query", format: "json", formatversion: "2", prop: "revisions",
      rvprop: content ? "ids|content" : "ids", ...(content ? { rvslots: "main" } : {}),
      titles: titles.slice(i, i + 50).join("|"),
    });
    const { query } = JSON.parse(await get(`${API}?${params}`)) as { query: { pages: Page[] } };
    for (const page of query.pages) {
      if (page.missing || !page.revisions?.length) throw new Error(`Wikisource has no page ${page.title}`);
      out.set(page.title, page);
    }
  }
  return out;
}

const letterTitle = (n: number) => `Moral letters to Lucilius/Letter ${n}`;
const letters = await revisions(Array.from({ length: LETTERS }, (_, i) => letterTitle(i + 1)), true);
const included = new Map<number, string[]>();
for (let n = 1; n <= LETTERS; n++) {
  const text = letters.get(letterTitle(n))!.revisions![0]!.slots!.main.content;
  const tags = [...text.matchAll(/<pages index="([^"]+)" include=([\d,]+) fromsection="(\w+)" tosection="\3" \/>/gu)];
  if (tags.length !== 1) throw new Error(`${letterTitle(n)}: expected one <pages> of one section`);
  const [, index, pages] = tags[0]!;
  included.set(n, pages!.split(",").map((p) => `Page:${index}/${p}`));
}
const pages = await revisions([...new Set([...included.values()].flat())], false);

const lines: string[] = [];
for (const [n, titles] of included) {
  const revids = titles.map((title) => pages.get(title)!.revisions![0]!.revid);
  const sha = sha256(await get(revisionsUrl(revids)));
  lines.push(`  [${n}, [${revids.join(", ")}], "${sha}"],`);
  await Bun.sleep(500);
}
const out = join(import.meta.dir, "..", "gummere.ts");
await Bun.write(out, `// Gummere's English of each letter on English Wikisource: the revisions of the scanned pages it transcludes, in page
// order, and the SHA-256 of the API's answer for them (sources.ts). Written by tools/pin.ts.
export const GUMMERE: readonly (readonly [letter: number, revids: readonly number[], sha: string])[] = [
${lines.join("\n")}
];
`);
console.log(`wrote ${out}: ${included.size} letters, ${pages.size} pages`);
