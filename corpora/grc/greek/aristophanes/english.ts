// The English of Aristophanes: published translations, read from their editions and laid beside the Greek speech by
// speech. A translation names its speakers and, in Perseus's editions, marks Greek line numbers; where it has none
// (Project Gutenberg's) only the order of speakers places it. `align` pairs the two by both, a row per speech where
// speech answers speech and one row for the run where the translation divides them differently.
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import type { GlauxWord } from "../../../../packs/grc/build/glaux";
import type { Translation } from "../../../../scripts/core/translation";
import { itemsOf } from "../lib/glaux-text";
import { BREAK, tidyEnglish } from "../lib/english";

/** A speech of the translation. */
export interface Speech {
  speaker: string;
  paragraphs: string[];
  /** The Greek lines the speech opens between, as far as the edition marks them. */
  from?: number;
  to?: number;
}

/** A turn of the Greek: one speaker's words, up to the next speaker's. */
export interface Turn {
  speaker: string;
  line: number;
  words: number;
  questions: number;
  /** Its first word opens its line, so a row can begin here. */
  opensLine: boolean;
}

const collapse = (text: string): string => text.replace(/\s+/gu, " ").trim();

/** Stage directions, notes and the edition's apparatus, which the reader leaves out. */
const LEFT_OUT: Readonly<Record<string, true>> = { stage: true, note: true, speaker: true, head: true, castList: true };

/**
 * A Perseus translation (TEI): each <sp> a speech. Its lines are placed by <l n="35b"> (Hickie, the Birds) or by the
 * <milestone unit="line" n="5"/> set into its prose every five lines; the Acharnians has only the milestones of its
 * pages (unit="card").
 */
export function perseusSpeeches(xml: string, what: string): Speech[] {
  const body = new DOMParser({ onError: () => {} }).parseFromString(xml.slice(xml.indexOf("<body")).replace(/<\/body>[^]*$/u, "</body>"), "text/xml").documentElement;
  if (!body) throw new Error(`${what}: no TEI body`);
  const speeches: Speech[] = [];
  // Speeches still waiting for the mark that closes the lines they open between.
  let open: Speech[] = [];
  let mark: number | undefined;
  const marked = (n: number) => {
    for (const speech of open) speech.to = n;
    open = [];
    mark = n;
  };
  const text = (node: Node, speech: Speech | undefined, out: string[]): void => {
    if (node.nodeType === 3) {
      out.push(node.nodeValue ?? "");
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const name = el.localName!;
    if (name === "milestone") {
      out.push(BREAK);
      const n = Number.parseInt(el.getAttribute("n") ?? "", 10);
      if (Number.isInteger(n)) marked(n);
      return;
    }
    if (LEFT_OUT[name]) {
      out.push(BREAK);
      return;
    }
    if (name === "l" && speech) {
      const n = Number.parseInt(el.getAttribute("n") ?? "", 10);
      // A line number on the speech's first line places it exactly, whatever the page marks around it say.
      if (n > 0 && !speech.paragraphs.length && !tidyEnglish(out.join(""))) {
        speech.from = speech.to = n;
        open = open.filter((waiting) => waiting !== speech);
      }
    }
    if (name === "q") out.push("“");
    for (let child = el.firstChild; child; child = child.nextSibling) text(child, speech, out);
    if (name === "q") out.push("”");
    if (name === "l") out.push(" ");
  };
  const walk = (el: Element): void => {
    if (el.localName === "milestone") {
      const n = Number.parseInt(el.getAttribute("n") ?? "", 10);
      if (Number.isInteger(n)) marked(n);
      return;
    }
    if (LEFT_OUT[el.localName!]) return;
    // A paragraph outside any <sp> (a pnigos, which Perseus divides off) carries on the speech before it.
    const bare = el.localName === "p" ? speeches.at(-1) : undefined;
    if (bare) {
      const out: string[] = [];
      text(el, bare, out);
      const paragraph = tidyEnglish(out.join("").replace(/--/gu, "—"));
      if (paragraph) bare.paragraphs.push(paragraph);
      return;
    }
    if (el.localName !== "sp") {
      for (let child = el.firstChild; child; child = child.nextSibling) if (child.nodeType === 1) walk(child as Element);
      return;
    }
    // A <sp> without a speaker carries on the speech before it.
    const speaker = el.getElementsByTagName("speaker")[0]?.textContent;
    const previous = speeches.at(-1);
    if (!speaker && !previous) throw new Error(`${what}: a speech without a speaker`);
    const speech: Speech = speaker
      ? { speaker: collapse(speaker).replace(/\.$/u, ""), paragraphs: [], ...(mark !== undefined ? { from: mark } : {}) }
      : previous!;
    if (speaker && mark !== undefined) open.push(speech);
    // Prose speeches are parted into <p>; the verse editions run one speech's <l> chunks on.
    let out: string[] = [];
    const end = () => {
      const paragraph = tidyEnglish(out.join("").replace(/--/gu, "—"));
      if (paragraph) speech.paragraphs.push(paragraph);
      out = [];
    };
    for (let child = el.firstChild; child; child = child.nextSibling) {
      const isParagraph = child.nodeType === 1 && (child as Element).localName === "p";
      if (isParagraph) end();
      text(child, speech, out);
      if (isParagraph) end();
    }
    end();
    if (speaker && speech.paragraphs.length) speeches.push(speech);
  };
  walk(body);
  return speeches;
}

/**
 * A play of Project Gutenberg's "Eleven Comedies": the paragraphs between its cast and "FINIS OF", a speech opening
 * with its speaker in capitals (`labels`, the longest first). A paragraph without one carries the speech on. Stage
 * directions, the footnotes' numbers and the italics' underscores are left out.
 */
export function gutenbergSpeeches(book: string, title: string, labels: readonly string[], what: string): Speech[] {
  const text = book.replace(/\r/gu, "");
  const end = text.indexOf(`FINIS OF "${title}"`);
  const scene = text.lastIndexOf("\nSCENE:", end);
  if (end < 0 || scene < 0) throw new Error(`${what}: no play "${title}" in the book`);
  const cue = new RegExp(
    `^(${[...labels].sort((a, b) => b.length - a.length).join("|")})(?![\\p{Lu}])[.,:]?(?:\\s*\\[\\d+\\])?(?:\\s*[(\\[]_[^)\\]]*_[)\\]])?\\s*(?:[.,:](?!\\.))?\\s*`,
    "u",
  );
  const speeches: Speech[] = [];
  for (const block of text.slice(text.indexOf("\n\n", scene + 1), end).split(/\n\s*\n/u)) {
    let paragraph = collapse(block);
    if (!paragraph || /^(?:\*\s*)+$/u.test(paragraph)) continue;
    const found = cue.exec(paragraph);
    // A speaker the cast lacks would run on as part of the speech before.
    if (!found && /^(?:(?:A|AN|THE) )?\p{Lu}[\p{Lu}'’-]{2,}(?: (?:OF )?[\p{Lu}'’-]+)*[.(]/u.test(paragraph)) {
      throw new Error(`${what}: the cast does not name the speaker of ${JSON.stringify(paragraph.slice(0, 60))}`);
    }
    if (found) paragraph = paragraph.slice(found[0].length);
    paragraph = tidyEnglish(paragraph.replace(/\[\d+\]/gu, "").replace(/\s*[(\[]_[^)\]]*_[)\]]/gu, "").replace(/_/gu, "").replace(/--/gu, "—"));
    // A stage direction on its own.
    if (!found && /^[([].*[)\]]\.?$/u.test(paragraph)) continue;
    if (found) speeches.push({ speaker: found[1]!, paragraphs: [] });
    const speech = speeches.at(-1);
    if (!speech) throw new Error(`${what}: text before the first speaker: ${paragraph.slice(0, 60)}`);
    if (paragraph) speech.paragraphs.push(paragraph);
  }
  return speeches.filter((speech) => speech.paragraphs.length);
}

/** A speaker's name as a key: its capitals, without accents or breathings. */
export const speakerKey = (name: string): string => name.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase();

/** The Greek's turns, parted also where a row must begin (`breaks`, line numbers). */
export function greekTurns(tokens: readonly GlauxWord[], breaks: ReadonlySet<string>): Turn[] {
  const turns: Turn[] = [];
  let line: string | undefined;
  let speaker: string | undefined;
  let broken: string | undefined;
  for (const item of itemsOf(tokens)) {
    const own = item.speaker === undefined ? speaker : speakerKey(item.speaker);
    const opensLine = item.line !== line;
    line = item.line;
    const forced = opensLine && breaks.has(item.line) && broken !== item.line;
    if (forced) broken = item.line;
    if (!turns.length || own !== speaker || forced) {
      speaker = own;
      // The chorus, its halves and its leader are one voice to the alignment, as translations divide them differently;
      // the Lysistrata's old men and women are two.
      turns.push({ speaker: /^(?:ΗΜΙ)?ΧΟΡ(?!.* (?:ΓΕΡΟΝΤΩΝ|ΓΥΝΑΙΚΩΝ)$)/u.test(own ?? "") ? "ΧΟΡΟΣ" : own ?? "", line: Number(item.line), words: 0, questions: 0, opensLine });
    }
    if (item.kind === "word") turns.at(-1)!.words++;
    else if (/^[;\u037e]/u.test(item.text)) turns.at(-1)!.questions++;
  }
  return turns;
}

/** English speaker → the Greek speakers it may stand for (keys as `speakerKey`, a chorus as `greekTurns` names it). */
export type Cast = Readonly<Record<string, string | readonly string[]>>;

/** A run of Greek turns [g, gEnd) beside a run of speeches [e, eEnd): one row. */
export interface Pairing {
  g: number;
  gEnd: number;
  e: number;
  eEnd: number;
}

/** The longest run of turns or speeches one row may take, and how far the English may drift from the Greek's pace. */
const RUN = 16;
const BAND = 90;

/** What a speech's opening line costs when the English marks it elsewhere. */
function drift(line: number, { from, to }: Speech): number {
  // A numbered line is evidence to the line. A page mark stands where its line begins in the translator's sentence, so
  // a few lines either way are none.
  if (from !== undefined && from === to) return Math.min(Math.abs(line - from), 20) * 3;
  const off = from !== undefined && line < from - 2 ? from - line : to !== undefined && line > to + 2 ? line - to : 0;
  return Math.min(off, 60) * 0.4;
}

/**
 * Pairs the Greek's turns with the translation's speeches in order, by the sequence of speakers, the lines the
 * translation marks and the length of each side. `starts` are [line, opening words] the reviewer pins: the speech that
 * opens with those words starts a row at that line.
 */
export function align(
  greek: readonly Turn[], english: readonly Speech[], cast: Cast, starts: readonly (readonly [number, string])[] = [],
  breaks: ReadonlySet<number> = new Set(), what = "",
): Pairing[] {
  const meant = english.map((speech): readonly string[] => {
    const own = cast[speech.speaker];
    if (own === undefined) throw new Error(`${what}: the cast does not name the speaker ${JSON.stringify(speech.speaker)}`);
    return typeof own === "string" ? [own] : own;
  });
  const pins = starts.map(([line, opening]) => {
    const g = greek.findIndex((turn) => turn.line === line && turn.opensLine);
    const found = english.flatMap((speech, e) => speech.paragraphs[0]!.startsWith(opening) ? [e] : []);
    if (g < 0 || found.length !== 1) throw new Error(`${what}: pin ${line} ${JSON.stringify(opening)} matches ${g < 0 ? "no line that opens a turn" : `${found.length} speeches`}`);
    return { g, e: found[0]! };
  });
  const breakAt = greek.flatMap((turn, g) => breaks.has(turn.line) && turn.opensLine ? [g] : []);
  const G = greek.length;
  const E = english.length;
  const greekWords = greek.reduce((n, turn) => n + turn.words, 0);
  const englishWords = english.map((speech) => speech.paragraphs.join(" ").split(" ").length);
  const englishQuestions = english.map((speech) => speech.paragraphs.join(" ").split("?").length - 1);
  const rate = englishWords.reduce((n, w) => n + w, 0) / greekWords;
  const cost = new Float64Array((G + 1) * (E + 1)).fill(Infinity);
  const back = new Int32Array((G + 1) * (E + 1));
  cost[0] = 0;
  const edits = new Int32Array(RUN + 1);
  for (let g = 0; g < G; g++) {
    const centre = Math.round(g * E / G);
    for (let e = Math.max(0, centre - BAND); e <= Math.min(E - 1, centre + BAND); e++) {
      const here = cost[g * (E + 1) + e]!;
      if (here === Infinity) continue;
      let words = 0;
      let asked = 0;
      // The run's voices in order, a repeated one once: a translation may part one speech in two.
      const spoken: string[] = [];
      for (let a = 1; a <= RUN && g + a <= G; a++) {
        words += greek[g + a - 1]!.words;
        asked += greek[g + a - 1]!.questions;
        if (spoken.at(-1) !== greek[g + a - 1]!.speaker) spoken.push(greek[g + a - 1]!.speaker);
        if (g + a < G && !greek[g + a]!.opensLine) continue;
        if (breakAt.some((at) => g < at && at < g + a)) break;
        let length = 0;
        let answered = 0;
        // Edits between the run's voices and the speeches', extended a speech at a time: edits[k] is the distance of
        // the first k Greek voices from the speeches taken so far.
        for (let k = 0; k <= spoken.length; k++) edits[k] = k;
        let said = "";
        for (let b = 1; b <= RUN && e + b <= E; b++) {
          length += englishWords[e + b - 1]!;
          answered += englishQuestions[e + b - 1]!;
          const own = meant[e + b - 1]!;
          const key = own.join();
          if (key !== said) {
            said = key;
            let diagonal = edits[0]!++;
            for (let k = 1; k <= spoken.length; k++) {
              const above = edits[k]!;
              edits[k] = Math.min(diagonal + (own.includes(spoken[k - 1]!) ? 0 : 1), above + 1, edits[k - 1]! + 1);
              diagonal = above;
            }
          }
          if (pins.some((pin) => !((pin.g <= g && pin.e <= e) || (pin.g >= g + a && pin.e >= e + b)))) continue;
          const total = here
            + 6 * edits[spoken.length]!
            // Each turn or speech a run takes beyond one of each, dearer the longer the run: a long run hides a slip.
            + (a + b - 2) * (2 + 0.5 * (a + b - 2))
            + drift(greek[g]!.line, english[e]!)
            // A run's last speech numbered past the next turn belongs to a later row.
            + (b > 1 && g + a < G && (english[e + b - 1]!.from ?? 0) > greek[g + a]!.line + (english[e + b - 1]!.from === english[e + b - 1]!.to ? 0 : 2) ? 6 : 0)
            + 1.5 * Math.abs(Math.log((length + 4) / (words * rate + 4)))
            // A question is mostly translated by one: what tells apart speeches that alternate between the same two.
            + Math.min(Math.abs(asked - answered), 4);
          const to = (g + a) * (E + 1) + e + b;
          if (total < cost[to]!) {
            cost[to] = total;
            back[to] = a * (RUN + 1) + b;
          }
        }
      }
    }
  }
  if (cost[G * (E + 1) + E] === Infinity) throw new Error(`${what}: the translation cannot be laid beside the Greek`);
  const out: Pairing[] = [];
  for (let g = G, e = E; g > 0;) {
    const step = back[g * (E + 1) + e]!;
    const a = Math.floor(step / (RUN + 1));
    const b = step % (RUN + 1);
    out.push({ g: g - a, gEnd: g, e: e - b, eEnd: e });
    g -= a;
    e -= b;
  }
  return out.reverse();
}

/** The pairings as the reader's rows, each cited by the line its Greek opens on. */
export function translationOf(greek: readonly Turn[], english: readonly Speech[], pairings: readonly Pairing[]): Translation {
  return {
    intro: [],
    rows: pairings.map(({ g, e, eEnd }) => ({
      id: String(greek[g]!.line),
      notes: [],
      paragraphs: english.slice(e, eEnd).flatMap(({ speaker, paragraphs }) =>
        paragraphs.map((text, i) => i ? { text } : { text, speaker: titled(speaker) })),
    })),
  };
}

/** A speaker as the English column names it: Gutenberg's capitals as a name ("Chorus of Old Men"). */
const titled = (speaker: string): string => speaker === speaker.toUpperCase()
  ? speaker.toLowerCase().replace(/(?<![\p{L}’'])(?!(?:of|and|the|to)\b)\p{L}/gu, (letter) => letter.toUpperCase()).replace(/^\p{L}/u, (letter) => letter.toUpperCase())
  : speaker;
