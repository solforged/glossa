// Tags numbered paragraphs with UDPipe 2 (LINDAT's REST service) into the CoNLL-U that scripts/core/conllu.ts reads:
// one `# unit`, `# par`, `# sent_id` and `# text` per sentence, checked to rebuild every paragraph exactly. The tools/tag.ts
// of the Russian and German readers call it with their paragraphs and their language's model (packs/<lang>/build/udpipe.ts).
import { mkdir, rm } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { parseConlluUnit, type UdpipeModel } from "./conllu";
import { retryAfterMs } from "./fetch";
import { ROOT } from "./outputs";
import { sha256, SOURCE_ZSTD_LEVEL } from "./pins";
import { parseSourceTsv } from "./source-tsv";

const API = "https://lindat.mff.cuni.cz/services/udpipe/api/process";
const ATTEMPTS = 5;
const TIMEOUT_MS = 60_000;
const MAX_RETRY_AFTER_MS = 60_000;

export interface TagParagraph {
  n: number;
  text: string;
}

/** One paragraph's CoNLL-U as the service returns it, with quotes (and apostrophes) the model cannot read restored. */
async function tagParagraph(text: string, model: UdpipeModel): Promise<string> {
  // Capture every typographic quote (and apostrophe, when configured) in order, pass ASCII to UDPipe, then restore.
  const quotes: string[] = [];
  let normalized = text.replace(model.quotes, (q) => {
    quotes.push(q);
    return '"';
  });
  const apostrophes: string[] = [];
  if (model.apostrophes) {
    normalized = normalized.replace(model.apostrophes, (a) => {
      apostrophes.push(a);
      return "'";
    });
  }
  const body = new URLSearchParams({ model: model.name, tokenizer: "", tagger: "", data: normalized });
  let failure: unknown;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const response = await fetch(API, { method: "POST", body, signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (response.status === 429 && attempt < ATTEMPTS) {
        await response.body?.cancel();
        await Bun.sleep(retryAfterMs(response.headers.get("retry-after"), attempt * 1500, MAX_RETRY_AFTER_MS));
        continue;
      }
      if (!response.ok) throw new Error(`UDPipe HTTP ${response.status}: ${await response.text()}`);
      const json = (await response.json()) as { result: string };
      if (!quotes.length && !apostrophes.length) return json.result;

      const out: string[] = [];
      let textQuote = 0;
      let tokenQuote = 0;
      let textApos = 0;
      let tokenApos = 0;
      let rangeEnd = 0;
      for (const line of json.result.split("\n")) {
        if (line.startsWith("# text = ")) {
          let s = line.slice("# text = ".length);
          if (quotes.length) s = s.replaceAll('"', () => quotes[textQuote++]!);
          if (apostrophes.length) s = s.replaceAll("'", () => apostrophes[textApos++]!);
          out.push("# text = " + s);
        } else if (!line || line.startsWith("#")) {
          if (!line) rangeEnd = 0;
          out.push(line);
        } else {
          const cols = line.split("\t");
          const id = cols[0]!;
          const isRange = id.includes("-");
          const inRange = !isRange && !id.includes(".") && Number(id) <= rangeEnd;
          if (isRange) rangeEnd = Number(id.split("-")[1]!);
          if (!inRange) {
            if (quotes.length && cols[1]!.includes('"')) {
              const first = tokenQuote;
              cols[1] = cols[1]!.replaceAll('"', () => quotes[tokenQuote++]!);
              let lemmaQuote = first;
              cols[2] = cols[2]!.replaceAll('"', () => quotes[lemmaQuote++]!);
            }
            if (apostrophes.length && cols[1]!.includes("'")) {
              // Restore typographic apostrophes in surface forms only; lemmas keep ASCII ' to match Wiktionary.
              cols[1] = cols[1]!.replaceAll("'", () => apostrophes[tokenApos++]!);
            }
          }
          out.push(cols.join("\t"));
        }
      }
      if (textQuote !== quotes.length || tokenQuote !== quotes.length) {
        throw new Error(`Quote restore mismatch: expected ${quotes.length}, text=${textQuote}, tokens=${tokenQuote}`);
      }
      if (textApos !== apostrophes.length || tokenApos !== apostrophes.length) {
        throw new Error(`Apostrophe restore mismatch: expected ${apostrophes.length}, text=${textApos}, tokens=${tokenApos}`);
      }
      return out.join("\n");
    } catch (error) {
      failure = error;
      if (attempt < ATTEMPTS) await Bun.sleep(attempt * 1500);
    }
  }
  throw failure;
}

function stripSpacesAfter(misc: string): string {
  if (misc === "_") return "_";
  const parts = misc.split("|").filter((p) => !p.startsWith("SpacesAfter=") && !p.startsWith("SpacesBefore="));
  return parts.length ? parts.join("|") : "_";
}

const shiftId = (id: string, offset: number): string =>
  id.includes("-") ? id.split("-").map((n) => String(Number(n) + offset)).join("-") : String(Number(id) + offset);

/** A paragraph's sentences from the service's output: its `# text` and token lines, and the header comments if any. */
function sentencesOf(raw: string): { header: string[]; sentences: { text: string; tokens: string[] }[] } {
  const header: string[] = [];
  const sentences: { text: string; tokens: string[] }[] = [];
  for (const block of raw.trim().split(/\n\n+/u).filter(Boolean)) {
    const tokens: string[] = [];
    let text = "";
    const meta: string[] = [];
    for (const line of block.split("\n")) {
      if (line.startsWith("# generator = ") || line.startsWith("# udpipe_model")) {
        if (!header.length) meta.push(line);
      } else if (line.startsWith("# text = ")) {
        text = line.slice("# text = ".length).trim();
      } else if (!line.startsWith("#")) {
        const cols = line.split("\t");
        cols[9] = stripSpacesAfter(cols[9]!);
        tokens.push(cols.join("\t"));
      }
    }
    if (!tokens.length) continue;
    if (!header.length) header.push(...meta);
    // UDPipe occasionally splits a sentence without whitespace ("(usw.)." → "…usw.)" + "."): the previous sentence's
    // last token carries SpaceAfter=No, so this one carries it on.
    const prev = sentences.at(-1);
    const prevLast = prev?.tokens.at(-1)?.split("\t");
    if (prev && prevLast && prevLast[9]!.includes("SpaceAfter=No")) {
      const offset = Number(prevLast[0]!);
      for (const token of tokens) {
        const cols = token.split("\t");
        cols[0] = shiftId(cols[0]!, offset);
        if (cols[6] && /^\d+$/u.test(cols[6]) && cols[6] !== "0") cols[6] = String(Number(cols[6]) + offset);
        prev.tokens.push(cols.join("\t"));
      }
      prev.text += text;
    } else {
      sentences.push({ text, tokens });
    }
  }
  return { header, sentences };
}

/**
 * Tags a unit's paragraphs (`concurrency` requests at a time) and returns its CoNLL-U, after checking that it rebuilds
 * each paragraph.
 */
export async function tagParagraphs(
  unit: string,
  paragraphs: readonly TagParagraph[],
  model: UdpipeModel,
  concurrency = 1,
): Promise<{ conllu: string; sentences: number }> {
  const raw: string[] = new Array(paragraphs.length);
  let next = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < paragraphs.length) {
      const i = next++;
      raw[i] = await tagParagraph(paragraphs[i]!.text, model);
    }
  }));

  const blocks: string[] = [];
  let header: string[] = [];
  for (const [i, par] of paragraphs.entries()) {
    const tagged = sentencesOf(raw[i]!);
    if (!header.length) header = tagged.header;
    for (const [s, { text, tokens }] of tagged.sentences.entries()) {
      blocks.push([
        ...(blocks.length === 0 ? header : []),
        `# unit = ${unit}`,
        `# par = ${par.n}`,
        `# sent_id = ${unit}-p${par.n}-s${s + 1}`,
        `# text = ${text}`,
        ...tokens,
      ].join("\n"));
    }
  }
  const conllu = blocks.join("\n\n") + "\n";
  const parsed = parseConlluUnit(conllu, unit, model);
  if (parsed.length !== paragraphs.length) {
    throw new Error(`${unit}: parsed ${parsed.length} paragraphs, the source has ${paragraphs.length}`);
  }
  for (let i = 0; i < parsed.length; i++) {
    const got = parsed[i]!.text;
    const want = paragraphs[i]!.text;
    if (got !== want) {
      throw new Error(`${unit} par ${paragraphs[i]!.n}: CoNLL-U text differs from source\n  got:  ${got}\n  want: ${want}`);
    }
  }
  return { conllu, sentences: blocks.length };
}

/** Tags a unit's paragraphs into `path` (compressing when it ends with `.zst`) and prints the uncompressed SHA-256 to pin. */
export async function tagToFile(
  path: string,
  unit: string,
  paragraphs: readonly TagParagraph[],
  model: UdpipeModel,
  concurrency = 1,
): Promise<void> {
  const { conllu, sentences } = await tagParagraphs(unit, paragraphs, model, concurrency);
  await mkdir(dirname(path), { recursive: true });
  const compressed = path.endsWith(".zst");
  if (compressed) {
    await Bun.write(path, Bun.zstdCompressSync(new TextEncoder().encode(conllu), { level: SOURCE_ZSTD_LEVEL }));
    await rm(path.slice(0, -".zst".length), { force: true });
  } else {
    await Bun.write(path, conllu);
  }
  const hint = compressed ? " (pin in sources.ts, then run `bun run publish:sources`)" : "";
  console.log(`wrote ${relative(ROOT, path)} (${paragraphs.length} pars, ${sentences} sentences) SHA-256 ${sha256(conllu)}${hint}`);
}

/** Tags <dataDir>/<lang>/<unit>.tsv (source TSV, scripts/core/source-tsv.ts) for each unit into <dataDir>/conllu/<unit>.conllu.zst. */
export async function tagSourceTsvs(dataDir: string, units: readonly string[], model: UdpipeModel, lang = "de"): Promise<void> {
  for (const unit of units) {
    const source = parseSourceTsv(await Bun.file(join(dataDir, lang, `${unit}.tsv`)).text(), `data/${lang}/${unit}.tsv`);
    await tagToFile(join(dataDir, "conllu", `${unit}.conllu.zst`), unit, source.paragraphs.map((p) => ({ n: p.par, text: p.text })), model);
  }
}
