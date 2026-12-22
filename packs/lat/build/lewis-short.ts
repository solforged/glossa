// Reads Lewis and Short's A Latin Dictionary (1879) as Perseus publishes it (PerseusDL/lexica, TEI P4, Greek in
// Unicode): one <entryFree> per entry, a lead of headword, inflection, part of speech and etymology, then <sense>
// elements in order, numbered I, A, 1, a by their `n`. Only the entries whose headwords a reader needs are parsed.
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import type { ArticleSection, Sense } from "../../../src/lib/dict";
import { italicGloss } from "../../../src/lib/gloss";
import { fold } from "../spelling";
import { esc } from "../../../scripts/core/html";

/** Entries in the pinned file, of every type (main, greek, hapax, gloss, spur, foreign). */
export const LEWIS_SHORT_ENTRIES = 51_645;

export interface LewisShortEntry {
  /** Lookup keys (spelling.ts fold) of the headwords: the key without its homograph number and each form before the senses. */
  keys: string[];
  /** Headword as printed, with Lewis and Short's quantities (ămīcĭtĭa). */
  head: string;
  /** Inflection and part of speech before the first sense, the senses, and the word classes they suit. */
  section: ArticleSection;
  /** The first translation, for the lexicon's short gloss ("friendship"); "" when there is none. */
  gloss: string;
}

const children = (node: Node): Node[] => Array.from(node.childNodes as unknown as ArrayLike<Node>);
const elements = (node: Node): Element[] => children(node).filter((child): child is Element => child.nodeType === 1);

const parser = new DOMParser({
  onError: (level, message) => {
    if (level !== "warning") throw new Error(`Lewis and Short XML: ${message}`);
  },
});

const plain = (html: string): string =>
  html.replace(/<[^>]+>/gu, "").replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/&amp;/gu, "&").replace(/\s+/gu, " ").trim();
const tidy = (html: string): string =>
  html.replace(/\s+/gu, " ").replace(/\s+([,;:.)\]])/gu, "$1").replace(/([([])\s+/gu, "$1").trim();

/**
 * Text with Perseus's stand-ins replaced: a Cyrillic ў for y with a breve (ăcўlos), and a ^ or _ after a vowel that
 * marks its quantity again (ā^crēdŭla).
 */
const letters = (text: string): string => text.replace(/ў/gu, "y\u0306").replace(/Ў/gu, "Y\u0306").replace(/(?<=\p{L}\p{M}*)[\^_]/gu, "");

/** Page and column breaks, dropped with their content. */
const DROPPED: Readonly<Record<string, true>> = { pb: true, cb: true, figure: true };

/** The HTML of a node: italics as printed (the translations), everything else as text. */
function render(node: Node): string {
  if (node.nodeType === 3) return esc(letters(node.nodeValue ?? "").replace(/\s+/gu, " "));
  if (node.nodeType !== 1) return "";
  const el = node as Element;
  const name = el.localName ?? "";
  if (name in DROPPED) return "";
  const inner = children(el).map(render).join("");
  return name === "tr" || (name === "hi" && el.getAttribute("rend") === "ital") ? `<i>${inner}</i>` : inner;
}

/** A sense's number as printed: I, A, 1, a, α (Perseus numbers the unnumbered opening sense I as well). */
const marker = (n: string): string | undefined => (/^(?:[IVX]+|[A-Za-z]|\d+|[α-ω]+)$/u.test(n) ? `${n}.` : undefined);

/**
 * The word classes (UD UPOS) an entry describes, from its part of speech (adj., v. a., prep.) or, without one, its
 * gender (a noun, or a name when capitalized) or a conjunction's label. LASLA calls pronominal adjectives (multus)
 * determiners and sum an auxiliary, so these go with adjectives and verbs.
 */
function classesOf(lead: Element[], head: string): string[] {
  const pos = lead.flatMap((el) => [...(el.localName === "pos" ? [el] : []), ...Array.from(el.getElementsByTagName("pos"))])
    .map((el) => plain(render(el))).join(" ");
  const text = plain(lead.map(render).join(" "));
  const out = new Set<string>();
  if (/\bv\./u.test(pos)) out.add("VERB").add("AUX");
  if (/\badj\.|\bP\. a\./iu.test(pos)) out.add("ADJ").add("DET");
  if (/\bnum\./u.test(pos)) out.add("NUM");
  if (/\badv\./u.test(pos)) out.add("ADV");
  if (/\bprep\./u.test(pos)) out.add("ADP");
  if (/\binterj\./u.test(pos)) out.add("INTJ");
  if (/\bSubst\./u.test(pos)) out.add("NOUN");
  if (!out.size && /\bpron\./u.test(text)) out.add("PRON").add("DET");
  if (!out.size && lead.some((el) => el.localName === "gen")) out.add(/^\p{Lu}/u.test(head) ? "PROPN" : "NOUN");
  if (!out.size && /(?:^|[\s,(])conj\./u.test(text)) out.add("CCONJ").add("SCONJ");
  return [...out];
}

/**
 * The entry's first translation: the first italics of its senses that state a meaning, not an inflection note or a
 * Latin form, with the italics that continue them (recreo: "to make or create anew, to remake, reproduce, restore,
 * renew"; ămīcĭtia: "friendship"). Shared with the word panel (src/lib/gloss.ts).
 */
function glossOf(senses: readonly Sense[]): string {
  for (const sense of senses) {
    const text = italicGloss(sense.gloss, plain, { foreign: true });
    if (text) return text.split(/\s*;\s*/u)[0]!.replace(/^[\s(]+|[\s,:.—)]+$/gu, "");
  }
  return "";
}

const attribute = (tag: string, name: string): string => new RegExp(`\\b${name}="([^"]*)"`, "u").exec(tag)?.[1] ?? "";
/** A headword's lookup key: hyphens that divide a compound (hŭmĕ-rus) and homograph numbers (cum2) removed. */
const headKey = (text: string): string => fold(letters(text).replace(/[-‑]/gu, "").replace(/\d+$/u, "").trim());

/** Parses the dictionary; returns the entries any of whose keys `wanted` accepts, and the file's count of entries. */
export function parseLewisShort(xml: string, wanted: (key: string) => boolean): { entries: LewisShortEntry[]; total: number } {
  const entries: LewisShortEntry[] = [];
  let total = 0;
  for (const [, tag, inner] of xml.matchAll(/<entryFree\b([^>]*)>([^]*?)<\/entryFree>/gu)) {
    total++;
    const key = attribute(tag!, "key");
    const firstSense = inner!.search(/<sense\b/u);
    const leadXml = firstSense >= 0 ? inner!.slice(0, firstSense) : inner!;
    // Forms that are only a part of the word (cūm- for cymatium, -sum for retroversum) name no entry.
    const orths = [...leadXml.matchAll(/<orth\b[^>]*>([^<]*)<\/orth>/gu)].map((m) => m[1]!.trim()).filter((form) => !/^[-‑]|[-‑]$/u.test(form));
    const keys = [...new Set([key, ...orths].map(headKey))];
    if (!keys.some(wanted)) continue;
    const what = `Lewis and Short ${key}`;
    let root: Element;
    try {
      root = parser.parseFromString(`<r>${inner}</r>`, "text/xml").documentElement!;
    } catch (error) {
      throw new Error(`${what}: ${(error as Error).message}`);
    }
    const parts = children(root);
    const start = parts.findIndex((child) => child.nodeType === 1 && (child as Element).localName === "sense");
    const lead = start < 0 ? parts : parts.slice(0, start);
    const orth = lead.find((child): child is Element => child.nodeType === 1 && (child as Element).localName === "orth");
    if (!orth) throw new Error(`${what}: no headword`);
    const head = plain(render(orth)).replace(/(?<=\p{L})[-‑](?=\p{L})/gu, "");
    let grammar = tidy(lead.filter((child) => child !== orth).map(render).join("")).replace(/^[,:;\s—–]+/u, "");
    const senseEls = elements(root).filter((el) => el.localName === "sense");
    if (root.getElementsByTagName("sense").length !== senseEls.length) throw new Error(`${what}: a sense is not a child of the entry`);
    // Perseus divides a numbered sense where a label begins (I. "who has drunk enough", I. "Prop."): the number is shown once.
    let previous = "";
    const senses: Sense[] = senseEls.flatMap((sense) => {
      // A name's translation breaks off before the clan it names ("<i>a Roman surname in the</i> gens Quintia").
      const gloss = tidy(children(sense).map(render).join("")).replace(/<\/i> (gens(?: \p{Lu}\p{Ll}+a\b)?)/u, " $1</i>");
      const n = `${sense.getAttribute("level")} ${sense.getAttribute("n")}`;
      const shown = n === previous ? undefined : marker(sense.getAttribute("n") ?? "");
      previous = n;
      return gloss ? [shown ? { marker: shown, gloss } : { gloss }] : [];
    });
    // Perseus opens the first <sense> inside the lead's parenthesis ("dĕus, i (" then "voc. sing. deus, …"), so the
    // lead ends mid-sentence: the parenthetical belongs to the sense, which is where the dictionary continues it.
    const open = grammar.lastIndexOf("(");
    if (senses.length && open >= 0 && !grammar.includes(")", open)) {
      senses[0] = { ...senses[0]!, gloss: tidy(`${grammar.slice(open)} ${senses[0]!.gloss}`) };
      grammar = grammar.slice(0, open).replace(/[\s,;:]+$/u, "");
    }
    if (!senses.length && !grammar) throw new Error(`${what}: empty entry`);
    // The part of speech is in the lead or, as often, in the opening sense (multus: "comp. plus; … adj.").
    const classes = classesOf([...lead, ...senseEls.slice(0, 1)].filter((child): child is Element => child.nodeType === 1), head);
    entries.push({
      keys,
      head,
      section: {
        ...(senses.length && grammar ? { grammar } : {}),
        senses: senses.length ? senses : [{ gloss: grammar }],
        ...(classes.length ? { classes } : {}),
      },
      gloss: glossOf(senses),
    });
  }
  return { entries, total };
}
