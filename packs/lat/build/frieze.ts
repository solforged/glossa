// Reads Frieze's Aeneid vocabulary as Dickinson College Commentaries export it (frieze-export-xml): one item per
// entry with the headword as printed (principal parts, gender), the definition with Aeneid citations, and its number
// of occurrences in the Aeneid. DCC keys entries by LASLA lemma: the page slug is the lemma with u written v, plus
// -0, -1 … for further entries of the same lemma (vt, vt-0 … for ut).
import type { Article, ArticleSection, Sense } from "../../../src/lib/dict";
import { esc } from "../../../scripts/core/html";
import { fold } from "../spelling";

export interface FriezeEntry {
  slug: string;
  /** The LASLA lemma the entry belongs to. */
  lemma: string;
  /** Headword as printed, e.g. "canō, cecinī, 3, n. and a.". */
  headword: string;
  /** Definition, plain text. */
  body: string;
  /** Occurrences in the whole Aeneid. */
  count: number;
}

const ITEM = new RegExp(
  "<item key=\"\\d+\"><field_fr_frieze_lemma><!\\[CDATA\\[<a href=\"https://dcc\\.dickinson\\.edu/vergil/([^\"]+)\">(.*?)</a>\\]\\]>" +
    "</field_fr_frieze_lemma><body><!\\[CDATA\\[<p>([^]*?)</p>\\s*\\]\\]></body><field_fr_occurences>([\\d ]+)</field_fr_occurences></item>",
  "gu",
);

const ENTITIES: Record<string, string> = { "&#039;": "'", "&quot;": "\"", "&gt;": ">", "&lt;": "<", "&amp;": "&" };
const decode = (text: string): string => text.replace(/&(?:#039|quot|gt|lt|amp);/gu, (entity) => ENTITIES[entity]!);

/** Every entry; throws unless every item parses. Counts of 1,000 or more are printed with a space ("2 083"). */
export function parseFrieze(xml: string): FriezeEntry[] {
  const entries: FriezeEntry[] = [];
  for (const [, slug, headword, body, count] of xml.matchAll(ITEM)) {
    entries.push({
      slug: slug!, lemma: slug!.replace(/-\d+$/u, "").replaceAll("v", "u"),
      headword: decode(headword!).trim(), body: decode(body!).replace(/\s+/gu, " ").trim(),
      count: Number(count!.replaceAll(" ", "")),
    });
  }
  const items = xml.match(/<item key=/gu)?.length ?? 0;
  if (!entries.length || entries.length !== items) throw new Error(`Parsed ${entries.length} of ${items} Frieze entries`);
  return entries;
}

/** The headword form that is the entry's lemma ("ab" in "ā, ab, abs", canō, -que), if the headword prints one. */
export const friezeForm = (entry: FriezeEntry): string | undefined =>
  entry.headword.split(/,|\s+(?:or|and)\s+|[()]/u).map((part) => part.trim())
    .find((form) => form && fold(form).replace(/^-/u, "") === entry.lemma);

/**
 * The word classes (UD UPOS) a headword's parts say it is: a verb's conjugation, a noun's gender, an adjective's
 * endings. Particles, adverbs and pronouns print none.
 */
export function friezeClasses({ headword }: FriezeEntry): readonly string[] | undefined {
  if (/,\s*[1-4]\b|\birreg\b|\bdep\./u.test(headword)) return ["VERB", "AUX"];
  if (/,\s*[mfnc]\./u.test(headword)) return ["NOUN", "PROPN"];
  if (/,\s*(?:\p{L}*era,\s*\p{L}*erum|a,\s*um|e)(?:$|[\s,;)])/u.test(headword)) return ["ADJ", "DET", "NUM"];
  return undefined;
}

/** Frieze cites the Aeneid by book and line alone ("11.553"), which reads as a reference into the work at hand. */
const AENEID_REFERENCE = /\b\d{1,2}\.\d{1,4}\b/gu;

/**
 * A definition's parts: a leading parenthesis is its grammar ("(conj., denoting result), so that, …"); a definition
 * numbered 1., 2. … (names shared by several people) is one sense per number.
 */
function section(body: string): ArticleSection {
  const cited = body.replace(AENEID_REFERENCE, "Aen. $&");
  const lead = /^(\([^()]*\)),?\s*/u.exec(cited);
  const rest = lead ? cited.slice(lead[0].length) : cited;
  let senses: Sense[] = [{ gloss: esc(rest) }];
  if (/^1\.\s/u.test(rest)) {
    const parts: Sense[] = [];
    let next = 1;
    let start = 0;
    for (const match of rest.matchAll(/(?:^|\s)(\d+)\.\s/gu)) {
      if (Number(match[1]) !== next) continue;
      if (next > 1) parts.push({ marker: `${next - 1}.`, gloss: esc(rest.slice(start, match.index).trim()) });
      start = match.index + match[0].length;
      next++;
    }
    parts.push({ marker: `${next - 1}.`, gloss: esc(rest.slice(start).trim()) });
    if (parts.length > 1) senses = parts;
  }
  return { ...(lead ? { grammar: esc(lead[1]!) } : {}), senses };
}

/** The definition without its grammar note and line references, for the lexicon's short gloss. */
export const friezeGloss = (entry: FriezeEntry): string =>
  entry.body.replace(/^\([^()]*\),?\s*/u, "").replace(/,?\s*\b\d{1,2}\.\d{1,4}\b(?:,?\s*et al\.)?/gu, "")
    // The separators between references are left behind.
    .replace(/^[\s;,]+/u, "").replace(/;(?:\s*;)+/gu, ";");

/**
 * Articles for one lemma's entries, most frequent first: one article per headword, one section per entry. A section
 * lists the word classes of the readings LASLA files under it, so the panel can open the one that fits.
 */
export function friezeArticles(entries: readonly { entry: FriezeEntry; classes: readonly string[] }[]): Article[] {
  const byHead = new Map<string, { count: number; sections: { count: number; section: ArticleSection }[] }>();
  for (const { entry, classes } of entries) {
    let group = byHead.get(entry.headword);
    if (!group) byHead.set(entry.headword, group = { count: 0, sections: [] });
    group.count += entry.count;
    group.sections.push({ count: entry.count, section: { ...section(entry.body), ...(classes.length ? { classes: [...classes] } : {}) } });
  }
  return [...byHead].sort((a, b) => b[1].count - a[1].count).map(([head, group]) => ({
    head, sections: group.sections.sort((a, b) => b.count - a.count).map((s) => s.section),
  }));
}
