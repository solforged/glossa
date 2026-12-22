// Parses E. Iliff Robson's English of the Indica (Loeb Classical Library, 1933), as the Internet Ancient History
// Sourcebook gives it (sources.ts): paragraphs in one quotation, a chapter opening each with its roman numeral. He is
// given without section numbers, so a chapter is the section "1" (corpora/grc/greek/prose.ts joinUnmarked). Straight
// quotation marks are made curly.
import * as cheerio from "cheerio";
import type { Section } from "../lib/prose";
import { tidyEnglish } from "../lib/english";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const numeral = (n: number): string => ["", "X", "XX", "XXX", "XL"][Math.floor(n / 10)]! + (n % 10 ? ROMAN[(n % 10) - 1] : "");

/** Slips of the page: [as it has them, as meant]. */
const SLIPS: readonly (readonly [string, string])[] = [["camp.Megasthenes", "camp. Megasthenes"], ["navigable,ft", "navigable,"],
  ["torrent, which ,was called", "torrent, which was called"]];

export function parseRobson(html: string, what: string): Section<string>[] {
  const $ = cheerio.load(html);
  const out: Section<string>[] = [];
  for (const el of $("blockquote").first().children("p").toArray()) {
    let text = $(el).text().replace(/\s+/gu, " ").trim();
    for (const [from, to] of SLIPS) text = text.replace(from, to);
    text = tidyEnglish(text).replace(/(?<=^|[\s(—[])'/gu, "‘").replace(/'/gu, "’").replace(/(?<=^|[\s(—[‘])"/gu, "“").replace(/"/gu, "”");
    const next = numeral(out.length + 1);
    if (new RegExp(`^${next}\\.? `, "u").test(text)) {
      out.push({ chapter: String(out.length + 1), section: "1", paragraph: false, blocks: [], notes: [] });
      text = text.slice(text.indexOf(" ") + 1);
    }
    if (!out.length) throw new Error(`${what}: text before chapter I`);
    out.at(-1)!.blocks.push({ kind: "prose", text });
  }
  return out;
}
