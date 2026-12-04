// Merges the language model's page transcriptions (llm/<leaf>.txt: structure, hemistichs, italics, quotation marks)
// with Apple Vision's OCR of the same pages (apple.txt: letters and accents as printed). Writes merged/<leaf>.txt in
// the model's format and flags.tsv with every word where the two disagree beyond accents.
import { readdirSync, mkdirSync } from "node:fs";

/** The working directory of the transcription (data/TEXT.md). */
const DIR = process.env.CID_WORK ?? "/tmp/cid";
const key = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}]/gu, "");
const letters = (s: string) => s.replace(/[^\p{L}\p{M}]/gu, "");

// Apple OCR lines per leaf.
type AppleLine = { y: number; h: number; x: number; text: string; num?: string };
const apple = new Map<string, AppleLine[]>();
let leaf = "";
for (const line of (await Bun.file(`${DIR}/apple.txt`).text()).split("\n")) {
  const m = line.match(/^=== pages\/(\d+)\.jpg/);
  if (m) { leaf = m[1]!; apple.set(leaf, []); continue; }
  const l = line.match(/^L (\S+) (\S+) (\S+) (\S+)\t(.*)$/);
  if (l && Number(l[1]) < 0.885) apple.get(leaf)!.push({ y: Number(l[1]), h: Number(l[2]), x: Number(l[3]), text: l[5]! });
}
/** Old-style figures as Apple reads them, as digits. */
const digits = (s: string) => s.replace(/[oO]/gu, "0").replace(/[lıIi]/gu, "1").replace(/[З]/gu, "3").replace(/[°º]/gu, "0");
const NUM = /^([\doOlıIЗ°º][\doOlıIЗ°º]+(?:[-–][\doOlıIЗ°º]+)?b?)(?=\s|["“”¿¡\p{L}]|$)/u;
// Margin numbers: printed at the start of a verse line, or read as a line of their own beside it.
for (const lines of apple.values()) {
  for (const line of lines) {
    const m = NUM.exec(line.text);
    if (m && /\d/u.test(m[1]!) && line.x < 0.2) line.num = digits(m[1]!).replace(/–/gu, "-");
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (!/^[\doOlıIЗ°º\-–b]+$/u.test(line.text) || !/\d/u.test(line.text)) continue;
    const mid = line.y + line.h / 2;
    let best: AppleLine | undefined, dist = 0.015;
    for (const other of lines) {
      if (other === line || /^[\doOlıIЗ°º\-–b]+$/u.test(other.text)) continue;
      const d = Math.abs(other.y + other.h / 2 - mid);
      if (d < dist && other.x > line.x) { dist = d; best = other; }
    }
    if (best && !best.num) best.num = digits(line.text).replace(/–/gu, "-");
    line.text = "";
  }
}

function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return d[a.length]![b.length]!;
}

/** Aligns a to b (semi-global: b's unmatched ends are free). Returns for each a index the b index or -1. */
function align(a: string[], b: string[]): number[] {
  const n = a.length, m = b.length;
  const cost = (i: number, j: number) => {
    if (a[i] === b[j]) return 0;
    if (!a[i] || !b[j]) return 1.2;
    const d = editDistance(a[i]!, b[j]!) / Math.max(a[i]!.length, b[j]!.length);
    return d <= 0.5 ? 0.3 + d : 2.5;
  };
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const P = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
  for (let i = 1; i <= n; i++) { D[i]![0] = i; P[i]![0] = 1; }
  for (let j = 1; j <= m; j++) { D[0]![j] = 0; P[0]![j] = 2; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const diag = D[i - 1]![j - 1]! + cost(i - 1, j - 1);
    const up = D[i - 1]![j]! + 1; // a token without a match
    const left = D[i]![j - 1]! + (i === n ? 0 : 0.05);
    let best = diag, p = 0;
    if (up < best) { best = up; p = 1; }
    if (left < best) { best = left; p = 2; }
    D[i]![j] = best; P[i]![j] = p;
  }
  const out = Array(n).fill(-1);
  let i = n, j = m;
  // free trailing b
  let bestJ = m, bestCost = Infinity;
  for (let jj = 0; jj <= m; jj++) if (D[n]![jj]! < bestCost) { bestCost = D[n]![jj]!; bestJ = jj; }
  j = bestJ;
  while (i > 0 && j > 0) {
    const p = P[i]![j];
    if (p === 0) { if (cost(i - 1, j - 1) < 2.5) out[i - 1] = j - 1; i--; j--; }
    else if (p === 1) i--;
    else j--;
  }
  return out;
}

mkdirSync(`${DIR}/merged`, { recursive: true });
/** Decisions on the disagreements, read from the page: leaf, the model's token, "a" (Apple's), "m" (model's) or "=text". */
const decisions = new Map<string, string>();
for (const line of (await Bun.file(`${import.meta.dir}/decisions.tsv`).text()).split("\n")) {
  const [leaf, token, choice] = line.split("\t");
  if (choice) decisions.set(`${leaf}\t${token}`, choice);
}
const usedDecisions = new Set<string>();
const abbyy: Record<string, [number[], string][][]> = JSON.parse(await Bun.file(`${DIR}/abbyy.json`).text());
const voteKey = (s: string) => key(s.replace(/[£(]/gu, "ç")).replace(/[çq]/gu, "c");
/** Which of two spellings the IA's ABBYY OCR of the page has: "a", "b", or "" when both or neither. */
function vote(leaf: string, a: string, b: string): string {
  const words = new Set((abbyy[leaf] ?? []).flat().map(([, w]) => voteKey(w)));
  const ha = words.has(voteKey(a)), hb = words.has(voteKey(b));
  return ha && !hb ? "a" : hb && !ha ? "b" : "";
}
const flags: string[] = [];
let total = 0, changed = 0;
for (const file of readdirSync(`${DIR}/llm`).sort()) {
  const leaf = file.slice(0, 4);
  const text = (await Bun.file(`${DIR}/llm/${file}`).text()).replace(/(\S)(V|P|T|H) (?=- \||\d)/gu, "$1\n$2 ");
  const lines = text.split("\n").filter((l) => l.trim());
  // Apple tokens, without margin numbers.
  const appleLines = apple.get(leaf)!;
  const appleItems = appleLines.flatMap((l, li) => l.text.split(/\s+/u).filter(Boolean).map((t) => ({ t, li })))
    .map(({ t, li }) => ({ li, t: t.replace(/^[\doOlıIЗ°º][\doOlıIЗ°º]+b?(?=\P{N})/u, (m) => (/\d/u.test(m) ? "" : m)).replace(/^\d[\dol]*b?(?=\P{N})/u, "").replace(/^([“”"]?)[ẠạỊịồ]+[iI]?(?=\p{L})/u, "$1") }))
    .filter(({ t }) => t && !/^\d[\dol]*b?$/u.test(t) && key(t));
  const appleTokens = appleItems.map(({ t }) => t);
  const appleLineOf = appleItems.map(({ li }) => li);
  // Model tokens in V and P lines.
  type Tok = { line: number; text: string };
  const toks: Tok[] = [];
  const parts = lines.map((line, i) => {
    const m = line.match(/^(V \S+ \| |P |H |T |CANTAR )(.*)$/u);
    if (!m) return [line];
    if (!/^[VP]/u.test(m[1]!)) return [line];
    const body = m[2]!.split(/( \| | )/u);
    for (let k = 0; k < body.length; k++) if (k % 2 === 0 && key(body[k]!)) toks.push({ line: i, text: body[k]! });
    return [m[1]!, ...body];
  });
  const map = align(toks.map((t) => key(t.text)), appleTokens.map(key));
  const box = (li: number | undefined) => li === undefined ? "\t\t" : `\t${appleLines[li]!.y}\t${appleLines[li]!.h}`;
  const lineOfTok = (i: number): number | undefined => {
    for (let k = i; k >= 0; k--) if (map[k]! >= 0) return appleLineOf[map[k]!];
    for (let k = i; k < map.length; k++) if (map[k]! >= 0) return appleLineOf[map[k]!];
    return undefined;
  };
  const matched = map.filter((j) => j >= 0);
  if (matched.length) {
    const used = new Set(matched);
    const lo = Math.min(...matched), hi = Math.max(...matched);
    for (let j = lo; j <= hi; j++) {
      const t = appleTokens[j]!;
      if (used.has(j) || t === t.toUpperCase()) continue; // headings are in capitals
      flags.push(`${leaf}\tskipped\t\t${t}\t${appleTokens.slice(Math.max(lo, j - 3), j + 4).join(" ")}${box(appleLineOf[j])}`);
    }
  }
  const lineNum = new Map<number, string>();
  toks.forEach((tok, i) => {
    if (lineNum.has(tok.line) || map[i]! < 0) return;
    lineNum.set(tok.line, appleLines[appleLineOf[map[i]!]!]!.num ?? "");
  });
  const replaced = new Map<Tok, string>();
  // Words the model split at a change of type ("Al f on sso"): a fragment without a match of its own whose neighbour's
  // match contains it is dropped, and the neighbour takes the whole word from Apple.
  const dropped = new Set<Tok>();
  const whole = new Map<Tok, string>();
  for (let i = 0; i < toks.length; i++) {
    if (map[i]! >= 0) continue;
    const k = key(toks[i]!.text);
    if (!k) continue;
    for (const d of [-1, 1, -2, 2, -3, 3]) {
      const n = i + d;
      if (n < 0 || n >= toks.length || map[n]! < 0 || toks[n]!.line !== toks[i]!.line) continue;
      const a = appleTokens[map[n]!]!;
      const ak = key(a), nk = key(toks[n]!.text);
      if (ak.length > nk.length && ak.includes(k) && (d < 0 ? ak.startsWith(nk) : ak.endsWith(nk) || ak.includes(nk))) {
        dropped.add(toks[i]!);
        whole.set(toks[n]!, a);
        flags.push(`${leaf}\tjoined\t${toks[i]!.text}\t${a}`);
        break;
      }
    }
  }
  toks.forEach((tok, i) => {
    if (dropped.has(tok)) return;
    if (whole.has(tok)) {
      const a = whole.get(tok)!;
      const pre = tok.text.replace(/[{}]/gu, "").match(/^[^\p{L}]*/u)![0];
      const core = a.replace(/^[^\p{L}]*/u, "");
      replaced.set(tok, pre + core);
      return;
    }
    total++;
    const j = map[i]!;
    const a = j >= 0 ? appleTokens[j]! : undefined;
    const early = decisions.get(`${leaf}\t${tok.text}`);
    if (early?.startsWith("=")) { usedDecisions.add(`${leaf}\t${tok.text}`); replaced.set(tok, early.slice(1)); return; }
    if (a === undefined) { flags.push(`${leaf}\tmissing\t${tok.text}\t${box(lineOfTok(i))}`); return; }
    const mine = letters(tok.text.replace(/[{}]/gu, "")), theirs = letters(a);
    if (mine.normalize("NFC") === theirs.normalize("NFC")) return;
    // Replace the letters of the model's token with Apple's, keeping braces and punctuation, when lengths allow.
    const plain = tok.text.replace(/[{}]/gu, "");
    const pre = plain.match(/^[^\p{L}]*/u)![0], post = plain.match(/[^\p{L}]*$/u)![0];
    const core = plain.slice(pre.length, plain.length - post.length);
    const appleCore = a.replace(/^[^\p{L}]*/u, "").replace(/[^\p{L}]*$/u, "");
    if (/[^\p{L}\p{M}]/u.test(core) || /[^\p{L}\p{M}]/u.test(appleCore)) { flags.push(`${leaf}\tinner\t${tok.text}\t${a}${box(appleLineOf[j])}`); return; }
    let out: string;
    if (!tok.text.includes("{")) out = pre + appleCore + post;
    else if ([...core].length === [...appleCore].length) {
      // Put braces back at the same character offsets.
      const chars = [...appleCore];
      let k = 0, rebuilt = "";
      for (const ch of tok.text) {
        if (ch === "{" || ch === "}") { rebuilt += ch; continue; }
        rebuilt += ch;
      }
      // Simple path: braces around the whole token or inside; rebuild by walking.
      rebuilt = "";
      let ci = -[...pre].length;
      for (const ch of tok.text) {
        if (ch === "{" || ch === "}") { rebuilt += ch; continue; }
        if (ci >= 0 && ci < chars.length) rebuilt += chars[ci]; else rebuilt += ch;
        ci++;
      }
      out = rebuilt;
      void k;
    } else { flags.push(`${leaf}\tbraces\t${tok.text}\t${a}${box(appleLineOf[j])}`); return; }
    if (key(theirs).endsWith(key(mine)) && key(theirs).length > key(mine).length && key(theirs).length - key(mine).length <= 4 && key(mine).length >= 2) {
      flags.push(`${leaf}\tprefix-model\t${tok.text}\t${a}${box(appleLineOf[j])}`);
      return;
    }
    const decided = decisions.get(`${leaf}\t${tok.text}`);
    if (decided !== undefined) {
      usedDecisions.add(`${leaf}\t${tok.text}`);
      if (decided === "m") return;
      if (decided.startsWith("=")) { changed++; replaced.set(tok, decided.slice(1)); return; }
    }
    if (decided === undefined && key(mine) === key(theirs)) {
      // Same letters, different marks. Character by character: the cedilla is Apple's (the model drops it), case is the
      // model's, and Apple's circumflexes (or graves) are Menéndez Pidal's. Acutes and tildes go by the ABBYY OCR, else review.
      const m = [...mine.normalize("NFC")], t = [...theirs.normalize("NFC")];
      const base = (c: string) => c.normalize("NFD").replace(/\p{M}/gu, "");
      const acute = (c: string) => c.normalize("NFD").includes("\u0301") || c.normalize("NFD").includes("\u0303");
      const cedilla = (c: string) => c.normalize("NFD").includes("\u0327");
      let withApple = "", withModel = "";
      m.forEach((mc, k) => {
        const tc = t[k]!;
        let b = base(mc);
        if (cedilla(tc)) b += "\u0327";
        // Menéndez Pidal's circumflex marks a contraction (lâ = la ha); Apple sometimes reads it as a grave.
        if (/[\u0302\u0300]/u.test(tc.normalize("NFD"))) { withApple += (b + "\u0302").normalize("NFC"); withModel += (b + "\u0302").normalize("NFC"); return; }
        const upper = (s: string) => s.normalize("NFC");
        withModel += upper(b + (acute(mc) ? (mc.normalize("NFD").includes("\u0303") ? "\u0303" : "\u0301") : ""));
        withApple += upper(b + (acute(tc) ? (tc.normalize("NFD").includes("\u0303") ? "\u0303" : "\u0301") : ""));
      });
      const ws = new Set((abbyy[leaf] ?? []).flat().map(([, w]) => letters(w).normalize("NFC").toLowerCase()));
      const hm = ws.has(withModel.toLowerCase()), ht = ws.has(withApple.toLowerCase());
      const pick = withModel === withApple ? withModel : hm && !ht ? withModel : withApple;
      if (withModel !== withApple) flags.push(`${leaf}\taccent-${hm && !ht ? "model" : ht && !hm ? "apple" : "open"}\t${tok.text}\t${withApple}${box(appleLineOf[j])}`);
      const early2 = decisions.get(`${leaf}\t${tok.text}`);
      const chosen = early2 === "m" ? withModel : early2 === "a" ? withApple : pick;
      if (early2) usedDecisions.add(`${leaf}\t${tok.text}`);
      if (chosen === mine.normalize("NFC")) return;
      // Put the chosen letters back into the token, keeping braces and punctuation.
      const cs = [...chosen];
      let ci = 0, rebuilt = "";
      for (const ch of tok.text.normalize("NFC")) rebuilt += /[\p{L}]/u.test(ch) && ci < cs.length ? cs[ci++] : ch;
      changed++;
      replaced.set(tok, rebuilt);
      return;
    }
    if (decided === undefined && key(mine) !== key(theirs)) {
      const v = vote(leaf, mine, theirs);
      flags.push(`${leaf}\tletters-${v === "a" ? "model" : v === "b" ? "apple" : "open"}\t${tok.text}\t${out}${box(appleLineOf[j])}`);
      if (v === "a") return;
    }
    changed++;
    replaced.set(tok, out);
  });
  // Rebuild lines.
  let ti = 0;
  const outLines = parts.map((p, i) => {
    if (p.length === 1) return p[0];
    const body = p.slice(1).map((piece, k) => {
      if (k % 2 === 1 || !key(piece)) return piece;
      const tok = toks[ti++]!;
      if (tok.line !== i) throw new Error(`${leaf}: token order`);
      if (dropped.has(tok)) return "\u0000";
      return replaced.get(tok) ?? piece;
    });
    let head = p[0]!;
    const vm = /^V (\S+) \| $/u.exec(head);
    if (vm) {
      const a = lineNum.get(i) ?? "";
      if (a && a !== vm[1]) flags.push(`${leaf}\tnumber\t${vm[1]}\t${a}`);
      head = `V ${vm[1]} ${a || "-"} | `;
    }
    return head + body.join("").replace(/ ?\u0000/gu, "").replace(/\u0000 ?/gu, "");
  });
  await Bun.write(`${DIR}/merged/${leaf}.txt`, outLines.join("\n") + "\n");
}
const unusedDecisions = [...decisions.keys()].filter((k) => !usedDecisions.has(k));
if (unusedDecisions.length) console.log("unused decisions:", unusedDecisions);
await Bun.write(`${DIR}/flags.tsv`, flags.join("\n") + "\n");
console.log(`tokens ${total}, letters replaced ${changed}, flags ${flags.length}`);
const kinds = new Map<string, number>();
for (const f of flags) kinds.set(f.split("\t")[1]!, (kinds.get(f.split("\t")[1]!) ?? 0) + 1);
console.log(kinds);
