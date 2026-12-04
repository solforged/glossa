// Tags the Alexiad's Greek and writes data/<slug>.conllu, which build.ts reads. The words are the build's own
// (build.ts readGreek), sent to UDPipe 2 (sources.ts UDPIPE_MODEL) already divided, with their punctuation, a sentence
// to a line, so that each word is one token. Where UDPipe's lemma is no headword of the Middle Liddell or the LSJ, the
// form's lemma in CLTK's table of Morpheus analyses takes its place if a dictionary has that one and it is a verb just
// when UDPipe's tag is; MISC keeps UDPipe's lemma as UDPipe=. The table writes a compound's prepositions apart
// (ὑπέρλαμβάνω), numbers homographs (λέγω1) and writes the iota subscript adscript (σώιζω): its lemma is read as the
// dictionaries spell it.
// Reifferscheid capitalizes names, words made from them and a paragraph's first word. A capitalized word that opens a
// sentence, and is nowhere capitalized inside one, is read as a common word; any other is a name, or made from one, and
// only the table's entry for the capitalized form serves it. Prints each file's SHA-256 for CONLLU_SHA.
// Usage: READER=greek bun run fetch, then bun corpora/grc/greek/anna/tools/tag.ts
import { exists, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { HeadwordIndex } from "../../../../../packs/grc/build/headwords";
import { parseLiddell, parseLsj, type LexiconEntry } from "../../../../../packs/grc/build/lexica";
import { CACHE, cached } from "../../common";
import { LSJ_PARTS, lsjFile } from "../../../../../packs/grc/build/sources";
import type { Part } from "../../lib/text";
import { conlluFile, readGreek, WORKS } from "../build";
import { MORPHEUS_TABLE, UDPIPE_MODEL } from "../sources";
import { sha256 } from "../../../../../scripts/core/pins";

const API = "https://lindat.mff.cuni.cz/services/udpipe/api/process";

const read = cached();
const entries: LexiconEntry[] = parseLiddell(await read("middle-liddell.xml"), () => true);
for (let n = 1; n <= LSJ_PARTS; n++) entries.push(...parseLsj(await read(lsjFile(n)), () => true).entries);
const headwords = new HeadwordIndex(entries);

const morpheus = await morpheusTable();

/** CLTK's form → lemma table, from the cache (fetched and checked on first use): a Python dict literal, its keys in NFC. */
async function morpheusTable(): Promise<Map<string, string>> {
  const path = join(CACHE, "anna", MORPHEUS_TABLE.file);
  if (!await exists(path)) {
    const response = await fetch(MORPHEUS_TABLE.url);
    if (!response.ok) throw new Error(`${MORPHEUS_TABLE.url}: HTTP ${response.status}`);
    await Bun.write(path, await response.text());
  }
  const text = await Bun.file(path).text();
  if (sha256(text) !== MORPHEUS_TABLE.sha) throw new Error(`${path}: SHA-256 ${sha256(text)}, expected ${MORPHEUS_TABLE.sha}`);
  const table = new Map<string, string>();
  for (const [, form, lemma] of text.matchAll(/'([^']*)': '([^']*)'/gu)) table.set(form!.normalize("NFC"), lemma!.normalize("NFC"));
  return table;
}

/** Prepositions as the table writes them at the head of a compound's lemma (ὑπέρλαμβάνω, πρός,ἐπίφιλοτιμέομαι). */
const PREPOSITIONS = ["ἀμφί", "ἀνά", "ἀντί", "ἀπό", "διά", "εἰς", "ἐκ", "ἐν", "ἐπί", "κατά", "μετά", "παρά", "περί", "πρό", "πρός", "σύν", "ξύν", "ὑπέρ", "ὑπό"];
const ASPIRATED: Readonly<Record<string, string>> = { π: "φ", τ: "θ", κ: "χ" };
const without = (word: string, marks: RegExp): string => word.normalize("NFD").replace(marks, "").normalize("NFC");

/** A preposition joined to the word it is compounded with: κατά + ἕζομαι → καθέζομαι, σύν + λέγω → συλλέγω. */
function compound(preposition: string, word: string): string {
  let head = without(preposition, /[\u0300\u0301\u0342]/gu).replace(/ς$/u, "σ");
  const initial = word.normalize("NFD");
  if (/^[αεηιουω]/u.test(initial)) {
    if (head !== "περι" && head !== "προ") head = head.replace(/[αιο]$/u, "");
    if (head === "ἐκ") head = "ἐξ";
    if (/^[αεηιουω]{1,2}\p{M}*\u0314/u.test(initial)) head = head.replace(/[πτκ]$/u, (c) => ASPIRATED[c]!);
    return head + without(word, /[\u0313\u0314]/u);
  }
  if (head.endsWith("ν")) head = head.slice(0, -1) + (/^[πβφψμ]/u.test(initial) ? "μ" : /^[κγχξ]/u.test(initial) ? "γ" : /^[λρ]/u.test(initial) ? initial[0] : "ν");
  // A rho loses its breathing, and doubles after a vowel: ἀνά + ῥιπίζω → ἀναρριπίζω.
  if (initial.startsWith("ρ")) return `${head}${/[αεηιουω]$/u.test(head) ? "ρ" : ""}${without(word, /\u0314/u)}`;
  return head + word;
}

/** The table's lemma as a dictionary spells it, if a dictionary has it. */
function headwordOf(lemma: string): string | undefined {
  const word = lemma.replace(/\d+$/u, "").normalize("NFD")
    .replace(/([ωη]\p{M}*|α\p{M}+)ι(?!\p{M})/gu, "$1\u0345").normalize("NFC");
  if (headwords.find(word)) return word;
  const prepositions = word.split(",");
  const last = prepositions.pop()!;
  const glued = PREPOSITIONS.find((p) => last.startsWith(p) && last.length > p.length);
  if (!glued) return undefined;
  const joined = [...prepositions, glued].reduceRight((w, p) => compound(p, w), last.slice(glued.length));
  return headwords.find(joined) ? joined : undefined;
}

/** A lemma a dictionary lists: the tagger's, or the table's for the form (see above); otherwise the tagger's. */
function lemmaOf(form: string, tagged: string, postag: string, named: boolean): { lemma: string; replaced: boolean } {
  if (headwords.find(tagged)) return { lemma: tagged, replaced: false };
  // The table writes the elision mark ’, and the acute where a grave stands before another word.
  const key = form.replace(/ʼ/gu, "’").normalize("NFD").replace(/\u0300/gu, "\u0301").normalize("NFC");
  const found = morpheus.get(key) ?? (named ? undefined : morpheus.get(key.toLowerCase()));
  const lemma = found && headwordOf(found);
  const verb = (word: string) => /(?:ω|μι|μαι)$/u.test(word.normalize("NFD").replace(/\p{M}/gu, ""));
  if (!lemma || verb(lemma) !== (postag[0] === "v")) return { lemma: tagged, replaced: false };
  return { lemma, replaced: true };
}

/**
 * A chapter's sentences, as word indices and the punctuation between them (the tagger was trained on punctuated text):
 * one ends at a full stop, a colon or a question mark, and at a paragraph's end.
 */
function sentencesOf(paragraphs: readonly Part[][]): (number | string)[][] {
  const sentences: (number | string)[][] = [];
  for (const parts of paragraphs) {
    let sentence: (number | string)[] = [];
    for (const part of parts) {
      if (typeof part === "number") {
        sentence.push(part);
        continue;
      }
      if (!sentence.length) continue;
      for (const mark of part.match(/[,.;·!?]/gu) ?? []) sentence.push(mark);
      if (/[.;·!?]/u.test(part)) {
        sentences.push(sentence);
        sentence = [];
      }
    }
    if (sentence.length) sentences.push(sentence);
  }
  return sentences;
}
const wordsOf = (sentence: readonly (number | string)[]): number[] => sentence.filter((t) => typeof t === "number");

/** UDPipe's CoNLL-U for sentences of words divided by spaces, one sentence to a line. */
async function tag(lines: readonly string[]): Promise<string> {
  const body = new URLSearchParams({ model: UDPIPE_MODEL, input: "horizontal", tagger: "", data: lines.join("\n") });
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(API, { method: "POST", body });
    if (response.ok) {
      const json: unknown = await response.json();
      if (json && typeof json === "object" && "result" in json && typeof json.result === "string") return json.result;
      throw new Error(`UDPipe: no result in ${JSON.stringify(json).slice(0, 200)}`);
    }
    if (attempt === 4) throw new Error(`UDPipe: HTTP ${response.status} ${await response.text()}`);
    await Bun.sleep(2000 * attempt);
  }
}

const texts = await Promise.all(WORKS.map(async (work) => ({ work, chapters: await readGreek(work) })));
/** Capitalized words inside a sentence somewhere: names, and words made from them. */
const names = new Set<string>();
for (const { chapters } of texts) {
  for (const { paragraphs, words } of chapters) {
    for (const sentence of sentencesOf(paragraphs)) for (const w of wordsOf(sentence).slice(1)) if (/^\p{Lu}/u.test(words[w]!.surface)) names.add(words[w]!.surface);
  }
}

await mkdir(join(import.meta.dir, "..", "data"), { recursive: true });
for (const { work, chapters } of texts) {
  const out: string[] = [];
  let replaced = 0;
  let tokens = 0;
  for (const { id, paragraphs, words } of chapters) {
    const sentences = sentencesOf(paragraphs);
    // A capitalized word opening a sentence, and capitalized nowhere else, is a common word: the tagger reads it lowercased.
    const common = new Set(sentences.map((s) => wordsOf(s)[0]!).filter((w) => /^\p{Lu}/u.test(words[w]!.surface) && !names.has(words[w]!.surface)));
    const input = sentences.map((s) => s.map((t) => {
      if (typeof t === "string") return t;
      const surface = words[t]!.surface.replace(/ʼ/gu, "’");
      return common.has(t) ? surface.toLowerCase() : surface;
    }).join(" "));
    const tagged = (await tag(input)).trim().split(/\n\n+/u)
      .map((block) => block.split("\n").filter((line) => /^\d+\t/u.test(line)).map((line) => line.split("\t")));
    if (tagged.length !== sentences.length) throw new Error(`${work.info.abbr} ${id}: UDPipe returned ${tagged.length} sentences for ${sentences.length}`);
    sentences.forEach((sentence, s) => {
      const cols = tagged[s]!;
      if (cols.length !== sentence.length) throw new Error(`${work.info.abbr} ${id}: UDPipe divided sentence ${s + 1} otherwise`);
      const sentenceWords = wordsOf(sentence);
      out.push(`# sent_id = ${id}-${s + 1}`, `# text = ${sentenceWords.map((w) => words[w]!.surface).join(" ")}`);
      let k = 0;
      sentence.forEach((w, t) => {
        if (typeof w === "string") return;
        const [, , udLemma, upos, xpos, feats] = cols[t]!;
        const surface = words[w]!.surface;
        const chosen = lemmaOf(surface, udLemma!.normalize("NFC"), xpos!, /^\p{Lu}/u.test(surface) && !common.has(w));
        if (chosen.replaced) replaced++;
        tokens++;
        out.push([++k, surface, chosen.lemma, upos, xpos, feats, "_", "_", "_", chosen.replaced ? `UDPipe=${udLemma}` : "_"].join("\t"));
      });
      out.push("");
    });
  }
  const text = `${out.join("\n")}`;
  await Bun.write(conlluFile(work.info.slug), text);
  console.log(`wrote data/${work.info.slug}.conllu: ${tokens} tokens, ${replaced} lemmas from Morpheus; SHA-256 ${sha256(text)}`);
}
