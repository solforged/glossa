// Reads one Ganjoor section's CoNLL-U (data/conllu/<section>.conllu, layout in data/ANNOTATION.md): one sentence per
// couplet, "# sent_id = <story number>", "# section = <section>.<couplet>", "# text = <hemistich> ... <hemistich>",
// "# vocalized = <the text with its vowels>", then its tokens. A written word is a surface: a plain token, or a multiword
// token's range line with its words, whose forms joined are the written word. Punctuation, the hemistich break "..."
// included, is a token of its own. Strict: a line the format does not explain throws, each sentence's surfaces must
// rebuild its # text, and its # vocalized must be that text with signs added (lib/vocalized.ts).
import { clusters, cut, vocalizationError } from "./vocalized";

export interface Token {
  form: string;
  /** The form with its vowels, from # vocalized; undefined when the couplet has none yet. */
  vocalized?: string;
  lemma: string;
  upos: string;
  /** UD features as given, "" for none. */
  feats: string;
}

export interface Surface {
  /** The written word, or a punctuation mark. */
  form: string;
  /** The written word with its vowels, as Token.vocalized. */
  vocalized?: string;
  /** Words. Empty when the surface is punctuation. */
  words: Token[];
  /** False when the annotation marks SpaceAfter=No. */
  spaceAfter: boolean;
}

export interface CoupletAnnotation {
  /** The couplet's number in the story. */
  n: number;
  /** "<section>.<couplet>", Ganjoor's numbering. */
  where: string;
  text: string;
  /** # vocalized, when the couplet has it. */
  vocalized?: string;
  /** # metre: why a vocalized couplet that does not scan by lib/meter.ts's rules is right, when it is. */
  metre?: string;
  surfaces: Surface[];
}

function misc(field: string, where: string): { spaceAfter: boolean } {
  if (field === "_") return { spaceAfter: true };
  if (field === "SpaceAfter=No") return { spaceAfter: false };
  throw new Error(`${where}: unexpected MISC ${field}`);
}

function word(cols: readonly string[], where: string): Token {
  const [, form, lemma, upos, xpos, feats, head, deprel, deps, miscField] = cols as [string, string, string, string, string, string, string, string, string, string];
  if (!form || !lemma || lemma === "_" || upos === "_") throw new Error(`${where}: ${form} has no lemma or class`);
  if (upos === "PUNCT") throw new Error(`${where}: ${form} is punctuation inside a multiword token`);
  if ([xpos, head, deprel, deps, miscField].some((col) => col !== "_")) throw new Error(`${where}: ${form} has columns this annotation leaves empty`);
  return { form, lemma, upos, feats: feats === "_" ? "" : feats };
}

function parseSurfaces(rows: readonly string[][], where: string): Surface[] {
  const surfaces: Surface[] = [];
  let i = 0;
  while (i < rows.length) {
    const cols = rows[i]!;
    const id = cols[0]!;
    if (id.includes(".")) throw new Error(`${where}: empty node ${id}`);
    const expected = surfaces.reduce((sum, surface) => sum + Math.max(1, surface.words.length), 0) + 1;
    if (id.includes("-")) {
      const [start, end] = id.split("-").map(Number) as [number, number];
      if (start !== expected || !Number.isInteger(end) || end <= start) throw new Error(`${where}: range ${id}, expected one from ${expected}`);
      if (cols.slice(2, 9).some((col) => col !== "_")) throw new Error(`${where}: range ${id} has columns beyond its form`);
      const words: Token[] = [];
      i++;
      for (let k = start; k <= end; k++, i++) {
        const part = rows[i];
        if (!part || part[0] !== String(k)) throw new Error(`${where}: range ${id} lacks word ${k}`);
        words.push(word(part, `${where}:${k}`));
      }
      const form = cols[1]!;
      if (words.map((w) => w.form).join("") !== form) throw new Error(`${where}: the words of ${form} are ${words.map((w) => w.form).join(" + ")}`);
      surfaces.push({ form, words, spaceAfter: misc(cols[9]!, `${where}:${id}`).spaceAfter });
      continue;
    }
    if (id !== String(expected)) throw new Error(`${where}: token ${id}, expected ${expected}`);
    const space = misc(cols[9]!, `${where}:${id}`).spaceAfter;
    if (cols[3] === "PUNCT") {
      if (cols[2] !== cols[1] || cols[5] !== "_") throw new Error(`${where}:${id}: punctuation is its own lemma, without features`);
      surfaces.push({ form: cols[1]!, words: [], spaceAfter: space });
    } else {
      surfaces.push({ form: cols[1]!, words: [word([...cols.slice(0, 9), "_"], `${where}:${id}`)], spaceAfter: space });
    }
    i++;
  }
  return surfaces;
}

/** The sentence as its surfaces write it, spaces included only where the annotation leaves one. */
export function surfaceText(surfaces: readonly Surface[]): string {
  return surfaces.map((surface, i) => surface.form + (i < surfaces.length - 1 && surface.spaceAfter ? " " : "")).join("");
}

/** The couplets of one section's file, in order. */
export function parseSection(source: string, section: string): CoupletAnnotation[] {
  const couplets: CoupletAnnotation[] = [];
  for (const [index, raw] of source.split(/\n\n+/u).entries()) {
    if (!raw.trim()) continue;
    const lines = raw.split("\n").filter(Boolean);
    if (!lines.some((line) => !line.startsWith("#"))) {
      if (index > 0 || !lines.every((line) => line.startsWith("# generator = "))) throw new Error(`${section}: a block without tokens that is not the header`);
      continue;
    }
    const comments = new Map<string, string>();
    const rows: string[][] = [];
    for (const line of lines) {
      if (line.startsWith("#")) {
        const found = /^# (sent_id|section|text|vocalized|metre) = (.+)$/u.exec(line);
        if (!found || comments.has(found[1]!)) throw new Error(`${section}: unexpected comment ${line}`);
        comments.set(found[1]!, found[2]!);
        continue;
      }
      const cols = line.split("\t");
      if (cols.length !== 10) throw new Error(`${section}: a token line has ${cols.length} columns: ${line}`);
      rows.push(cols);
    }
    const [id, where, text] = [comments.get("sent_id"), comments.get("section"), comments.get("text")];
    if (!id || !where || text === undefined) throw new Error(`${section}: a sentence lacks # sent_id, # section or # text`);
    if (!where.startsWith(`${section}.`)) throw new Error(`${section}: sentence ${id} is in ${where}`);
    const surfaces = parseSurfaces(rows, `${section} ${id}`);
    const rebuilt = surfaceText(surfaces);
    if (rebuilt !== text) throw new Error(`${section} ${id}: tokens rebuild ${JSON.stringify(rebuilt)}, not ${JSON.stringify(text)}`);
    const vocalized = comments.get("vocalized");
    if (vocalized !== undefined) vocalize(surfaces, vocalized, text, `${section} ${id}`);
    const metre = comments.get("metre");
    if (metre !== undefined && vocalized === undefined) throw new Error(`${section} ${id}: # metre without # vocalized`);
    couplets.push({ n: Number(id), where, text, ...(vocalized === undefined ? {} : { vocalized }), ...(metre === undefined ? {} : { metre }), surfaces });
  }
  return couplets;
}

/** Sets the vocalized form of every surface and word from the couplet's # vocalized. */
function vocalize(surfaces: readonly Surface[], vocalized: string, text: string, where: string): void {
  const error = vocalizationError(vocalized, text);
  if (error) throw new Error(`${where}: # vocalized is not the text with signs added: ${error}`);
  // The stretches of the text in order: a space between surfaces, a surface's words (or the surface, if it has one or none).
  const stretches: { form: string; set: (vocalized: string) => void }[] = [];
  surfaces.forEach((surface, i) => {
    if (i && surfaces[i - 1]!.spaceAfter) stretches.push({ form: " ", set: () => {} });
    if (surface.words.length > 1) {
      for (const token of surface.words) stretches.push({ form: token.form, set: (v) => (token.vocalized = v) });
      stretches.push({ form: "", set: () => (surface.vocalized = surface.words.map((token) => token.vocalized).join("")) });
    } else {
      stretches.push({ form: surface.form, set: (v) => (surface.vocalized = surface.words[0] ? (surface.words[0].vocalized = v) : v) });
    }
  });
  cut(vocalized, stretches.map((stretch) => clusters(stretch.form).length)).forEach((part, i) => stretches[i]!.set(part));
}
