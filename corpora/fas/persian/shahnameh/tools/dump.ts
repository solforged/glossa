// Prints the two sides for review and alignment: `bun corpora/shahnameh/tools/dump.ts fa [from] [to]` lists the Persian
// couplets by story number (with Ganjoor's section and couplet), `… en [section]` Warner's paragraphs by key with their
// first and last lines (`--full` for every line).
import { join } from "node:path";
import { CACHE, DATA } from "../fetch";
import { coupletText, readCouplets } from "../lib/ganjoor";
import { parseWarner } from "../lib/warner";
import { DERIVED } from "../sources";

const [side, a, b] = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const full = process.argv.includes("--full");

if (side === "fa") {
  const couplets = await readCouplets(join(CACHE, DERIVED.ganjoor));
  const from = Number(a ?? 1);
  const to = Number(b ?? couplets.length);
  for (const couplet of couplets.slice(from - 1, to)) console.log(`${couplet.n}\t${couplet.section}.${couplet.k}\t${coupletText(couplet)}`);
} else if (side === "en") {
  const warner = parseWarner(await Bun.file(join(DATA, "warner", "sohrab.txt")).text());
  for (const section of warner.sections) {
    if (a && section.n !== Number(a)) continue;
    console.log(`§ ${section.n} ${section.title}`);
    for (const p of section.paragraphs) {
      const lines = full || p.lines.length <= 2 ? p.lines : [p.lines[0]!, "…", p.lines.at(-1)!];
      console.log(`  ${p.key} (${p.lines.length} lines, p. ${p.page})\n    ${lines.join("\n    ")}`);
    }
  }
} else {
  throw new Error("usage: dump.ts fa [from] [to] | en [section] [--full]");
}
