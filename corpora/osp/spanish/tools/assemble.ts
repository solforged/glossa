// Joins merged/<leaf>.txt into the poem: cantares, laisses with Menéndez Pidal's headings, numbered verses and the
// prose of the lacunae. Writes pidal.txt and reports numbering problems.
import { readdirSync } from "node:fs";

/** The working directory of the transcription (data/TEXT.md). */
const DIR = process.env.CID_WORK ?? "/tmp/cid";
const CANTARES = ["Cantar primero: Destierro del Cid", "Cantar segundo: Bodas de las hijas del Cid", "Cantar tercero: La afrenta de Corpes"];
const out: string[] = [`C 1 | ${CANTARES[0]}`];
let n = 0;
let laisse = 0;
const problems: string[] = [];
let started = false;
let lastKind = "";
/** Margin numbers misread or misplaced, by the verse's opening words: the label the footnotes and the count support. */
const OVERRIDES: Record<string, string> = {
  "“veré a la mugier": "228b", "”castigar los he": "229", "”Si el rey me lo quisiere": "230", "”Antes seré convusco": "231",
  "tantos pendones blancos": "729",
  "”a aquel rey Búcar": "2523",
  "{e Per Ansuórez,}": "3009", "e con ellos grand bando": "+",
  "”e Muño Gustioz, | {mio vassallo": "3525",
  "Essora Martín Antolínez | reçibiól": "3660",
};
/** Verses the edition's numbering passes over (99, 3663, 3679) or leaves out (1043, 2432). */
const GAPS = new Set([99, 1043, 2432, 3663, 3679]);
const usedOverrides = new Set<string>();
/** Words the transcription split, misread or marked with stray signs, as Menéndez Pidal prints them. */
const FIXES: [string, string][] = [
  ["mostrando los mir ac los,", "mostrando los miraclos,"], ["al rey Al f on sso", "al rey Alfonsso"],
  ["la cofia de r 좋아nçal", "la cofia de rançal"], ["reçebir Birch lo salen", "reçebir lo salen"],
  ["| r rancado es", "| rancado es"], ["lo ovo álgo", "lo ovo âlgo"], 
  ["vos lo mand ar.", "vos lo mandar."], ["ca mejora es en señor", "ca mejora en señor"], ["a Fita y a Guadalajara,", "a Fita y a Guadalfajara,"],
  
  
  
  ["Ya·l creçe", "Yal creçe"], ["mi‚compaña", "mi compaña"],
  ["la delantera *;", "la delantera;"], ["Dixo el Campeador: “¡valelde", "Dixo el Campeador: | “¡valelde"],
  ["Mala cueta es, señores, aver", "Mala cueta es, señores, | aver"], ["dixo el rey: “Dios vos dé den", "dixo el rey: | “Dios vos dé den"], 
  
  
  ["arrobdando.\"", "arrobdando.”"], ["{ver *, el Çid", "{ver, el Çid"],
];
const usedFixes = new Set<string>();
for (const file of readdirSync(`${DIR}/merged`).sort()) {
  const leaf = file.slice(0, 4);
  const lines = (await Bun.file(`${DIR}/merged/${file}`).text()).split("\n").filter((l) => l.trim());
  for (const line of lines) {
    if (line.startsWith("CANTAR")) {
      const c = /SEGUNDO/u.test(line) ? 2 : /TERCERO/u.test(line) ? 3 : 0;
      if (!c) problems.push(`${leaf}: cantar ${line}`);
      else out.push(`C ${c} | ${CANTARES[c - 1]}`);
      lastKind = "C";
      continue;
    }
    const t = /^T (\S+)$/u.exec(line);
    if (t) {
      laisse++;
      const printed = t[1]!.replace(/[Il]/gu, "1").replace(/[oO]/gu, "0");
      if (printed !== String(laisse) && !(laisse === 1 && t[1] === "I")) problems.push(`${leaf}: laisse ${t[1]} counted ${laisse}`);
      out.push(`T ${laisse} |`);
      lastKind = "T";
      continue;
    }
    const h = /^H (.*)$/u.exec(line);
    if (h) {
      if (lastKind !== "T") problems.push(`${leaf}: heading without laisse: ${line}`);
      out[out.length - 1] += ` ${h[1]}`;
      lastKind = "H";
      continue;
    }
    if (leaf < "0129") continue; // the reconstruction of the lost first folio, before verse 1
    started = true;
    const v = /^V (\S+) (\S+) \| (.*)$/u.exec(line);
    if (v) {
      let text = v[3]!.replace(/\u200b/gu, "");
      for (const [from, to] of FIXES) if (text.includes(from)) { text = text.replace(from, to); usedFixes.add(from); }
      const italic = text.split(" | ").every((h) => /^[“”"¿¡—]*\{[^{}]*\}[.,;:!?”"]*$/u.test(h.trim()));
      let printed = v[1]!;
      const override = Object.keys(OVERRIDES).find((k) => text.startsWith(k));
      if (override) { printed = OVERRIDES[override]!; usedOverrides.add(override); }
      if (printed === "-" && /^\d+(-\d+)?b?$/u.test(v[2]!) && !italic) printed = v[2]!;
      let label: string;
      const m = /^(\d+)(?:-(\d+))?(b?)$/u.exec(printed);
      if ((printed === "-" && italic) || printed === "+") label = "+";
      else if (!m) { n++; label = String(n); }
      else {
        const expected = m[3] ? n : n + 1;
        // The binding hides the first figures of some margin numbers: "90" for 1490.
        const p = m[1]!;
        let base = Number(p);
        if (base < expected - 20) {
          const mod = 10 ** p.length;
          base = expected - (((expected - Number(p)) % mod) + mod) % mod;
          if (expected - base > mod / 2) base += mod;
        }
        if (Math.abs(base - expected) > 0) problems.push(`${leaf}: printed ${printed} read ${base}, expected ${expected}: ${text.slice(0, 40)}`);
        if (m[3]) label = `${base}b`;
        else if (m[2]) {
          const tail = m[2];
          const last = Number(String(base).slice(0, String(base).length - tail.length) + tail);
          label = `${base}-${last}`;
          n = last;
        } else { label = String(base); n = base; }
      }
      out.push(`${label} | ${text}`);
      lastKind = "V";
      continue;
    }
    const p = /^P (.*)$/u.exec(line);
    if (p) {
      for (const [from, to] of FIXES) if (p[1]!.includes(from)) { p[1] = p[1]!.replace(from, to); usedFixes.add(from); }
      // A paragraph carried on from the page before.
      const prev = out.at(-1)!;
      if (lastKind === "P" && prev.startsWith("P |") && !/[.:!?”»)\]]\}?\]?$/u.test(prev)) {
        out[out.length - 1] = prev.endsWith("-") ? prev.slice(0, -1) + p[1] : `${prev} ${p[1]}`;
      } else out.push(`P | ${p[1]}`);
      lastKind = "P";
      out[out.length - 1] = out.at(-1)!.replace(/-\} \{/gu, "").replace(/\} \{/gu, " ").replace(/ ”(?=\p{L})/gu, " ");
      continue;
    }
    problems.push(`${leaf}: unread ${line}`);
  }
  void started;
}
await Bun.write(`${DIR}/pidal.txt`, out.join("\n") + "\n");
console.log(`laisses ${laisse}, verses ${n}, lines ${out.length}`);
console.log(problems.join("\n"));

// Every manuscript verse once: the labels, with "1044-5" read as 1044 and 1045.
const seen = new Map<number, string[]>();
for (const line of out) {
  const m = /^(\d+)(?:-(\d+))?(b?) \|/u.exec(line);
  if (!m || m[3]) continue;
  const a = Number(m[1]);
  let b = a;
  if (m[2]) { const tail = m[2]; b = Number(String(a).slice(0, String(a).length - tail.length) + tail); }
  for (let k = a; k <= b; k++) seen.set(k, [...seen.get(k) ?? [], line.slice(0, 50)]);
}
const missingV: number[] = [];
for (let k = 1; k <= 3730; k++) if (!seen.has(k) && !GAPS.has(k)) missingV.push(k);
console.log("unused fixes:", FIXES.map(([f]) => f).filter((f) => !usedFixes.has(f)).join(" | "));
console.log("unused overrides:", Object.keys(OVERRIDES).filter((k) => !usedOverrides.has(k)).join(" | "));
console.log("missing verses:", missingV.join(" "));
console.log("doubled:", [...seen].filter(([, v]) => v.length > 1).map(([k, v]) => `${k}: ${v.join(" / ")}`).join("\n"));
console.log("beyond:", [...seen.keys()].filter((k) => k > 3730 || k < 1).join(" "));
