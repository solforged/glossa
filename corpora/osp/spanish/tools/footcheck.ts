// Checks verse labels against Menéndez Pidal's footnotes: a footnote "1047 esta vida, …" quotes words of verse 1047.
/** The working directory of the transcription (data/TEXT.md). */
const DIR = process.env.CID_WORK ?? "/tmp/cid";
const key = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ç/gu, "c").replace(/[^a-zñ ]/gu, "").replace(/\s+/gu, " ").trim();
const verses = new Map<string, string>();
const order: string[] = [];
for (const line of (await Bun.file(`${DIR}/pidal.txt`).text()).split("\n")) {
  const m = /^(\d+(?:-\d+)?b?) \| (.*)$/u.exec(line);
  if (m) { verses.set(m[1]!, key(m[2]!.replace(/[{}|]/gu, " "))); order.push(m[1]!); }
}
const byNumber = (n: number) => order.filter((l) => l === String(n) || l.startsWith(`${n}-`) || l === `${n}b`);
let leaf = "", ok = 0, bad = 0, footer = false;
const out: string[] = [];
for (const line of (await Bun.file(`${DIR}/apple.txt`).text()).split("\n")) {
  const p = /^=== pages\/(\d+)/u.exec(line);
  if (p) { leaf = p[1]!; footer = false; continue; }
  const l = /^L (\S+) (\S+) (\S+) (\S+)\t(.*)$/u.exec(line);
  if (!l) continue;
  const text = l[5]!;
  // A footnote: number, then lower-case or italic words; verse lines carry quotation marks or capitals mostly.
  const m = /^(\d{1,4})(?:\s*b)?\s+([a-zñáéíóúçA-ZÁÉÍÓÚÇ¿¡'‘"“][^.,;:']{2,40})/u.exec(text);
  if (!m || Number(l[2]) > 0.024) continue;
  const n = Number(m[1]);
  if (n < 1 || n > 3730) continue;
  const words = key(m[2]!).split(" ").filter((w) => w.length > 2).slice(0, 2);
  if (!words.length) continue;
  const labels = [n - 1, n, n + 1].flatMap(byNumber);
  const at = byNumber(n);
  const hit = (lab: string) => words.every((w) => verses.get(lab)?.split(" ").some((x) => x === w || x.startsWith(w)));
  if (at.some(hit)) ok++;
  else if (labels.some(hit)) { bad++; out.push(`${leaf}\t${n}\t${words.join(" ")}\tfound at ${labels.filter(hit).join(",")}`); }
}
console.log(`footnotes matching their verse ${ok}, off by one ${bad}`);
console.log(out.join("\n"));

export {};
