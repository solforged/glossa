// The short gloss of a lemma of the reader's lexicon, chosen among the translations (the italics) of its dictionary
// entries. A reader's lemmas are of every period, so the gloss has to give the sense the word usually has, not the
// first that a dictionary happens to print: Autenrieth's is Homer's (λέγω "gather"), and the Liddell–Scott lexica open
// with the oldest sense.
import type { Sense } from "../../../src/lib/dict";
import { italicGloss } from "../../../src/lib/gloss";
import { headwordKey } from "../spelling";
import type { Found } from "./headwords";
import { headwordForm, type LexiconEntry } from "./lexica";

/** A sense that sends the reader to a part of another word's article: "v. πρότερος B." */
const PART_OF_ANOTHER = /^v\. \S+ ([A-Z]\.)$/u;
/** Latin that the dictionaries set as their own translation. */
const LATIN: Readonly<Record<string, true>> = {
  alius: true, ego: true, "oratio obliqua": true, prae: true, quantus: true, quicunque: true, sem: true, sui: true,
  "videor mihi": true,
};
/** More words than this make a definition ("the organ by which one knows"), not a gloss. */
const GLOSS_WORDS = 5;
/** A sense with its subsenses is passed over when it has less than this share of the longest one's text. */
const MINOR_SENSE = 0.1;
/** The Middle Liddell's opening senses, whose translations may stand for the word's usual one. */
const OPENING_SENSES = 3;
/** A translation heads its sense when no more than this, a note on usage ("of persons,"), stands before it. */
const NOTE_LENGTH = 24;
/** How many times as often as the first translation's words the dictionary must use another's to prefer that one. */
const PREFERRED = 2.5;
/** English words that do not tell one sense from another. */
const FUNCTION_WORDS = new Set(
  ("a an the of in on be or and with by for at from as to one ones s so that this then now there here which who whom whose " +
    "what he she it they him them me us we i any some very such all not no nay but yet also even indeed about around upon " +
    "over into out than if when how where why his her its their my thy our your yours mine thou thee thine").split(" "),
);

const plain = (html: string): string =>
  html.replace(/<[^>]+>/gu, "").replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/&amp;/gu, "&").replace(/\s+/gu, " ").trim();

const capitalized = (word: string): boolean => /^\p{Lu}/u.test(word);
const unaccented = (word: string): string => word.normalize("NFD").replace(/[\u0300\u0301\u0342]/gu, "").normalize("NFC");
/** A headword's key without the iota subscript, which editions and dictionaries write and leave out (θνῄσκω, θνήσκω). */
const spelling = (word: string): string => headwordKey(word).normalize("NFD").replace(/\u0345/gu, "");

/** The English words of a translation that tell its sense, cut to a stem. */
const senseWords = (text: string): string[] =>
  [...new Set((text.toLowerCase().replace(/\([^()]*\)/gu, " ").match(/[a-z]+/gu) ?? [])
    .filter((word) => !FUNCTION_WORDS.has(word)).map((word) => word.slice(0, 5)))];

/**
 * A sense's translation as a gloss: its first italic phrase, from its first part that is neither a definition nor
 * Latin. A parenthesis the sense only closes is the headword's (LSJ Καῖσαρ: "elephant, Lyd. Mens. 4.102) Caesar, …"),
 * and a name's sense that opens with the name in English ("Caesar, a cognomen") is glossed by it.
 */
function translation(sense: Sense, name: boolean): string {
  const html = sense.gloss.replace(/^[^(]*\)\s*/u, "");
  if (name) {
    const english = /^(\p{Lu}\p{Ll}{2,}), an? /u.exec(plain(html))?.[1];
    if (english) return english;
  }
  const italic = italicGloss(html, plain);
  const parts = italic.split(/(?<=[,;]) /u);
  const first = parts.findIndex((part) => {
    const text = part.replace(/[,;:.\s]+$/u, "");
    return !Object.hasOwn(LATIN, text) && text !== "generally" && text.split(" ").length <= GLOSS_WORDS;
  });
  return first < 0 ? "" : parts.slice(first).join(" ").replace(/[,;:.\s—]+$/u, "");
}

/** A translation that heads its sense rather than rendering one of the sense's Greek examples. */
function headline(sense: Sense, name: boolean): string {
  const gloss = translation(sense, name);
  if (!gloss || (name && !/\p{Lu}/u.test(gloss))) return "";
  const text = plain(sense.gloss);
  const before = text.slice(0, Math.max(0, text.indexOf(gloss))).replace(/\([^()]*\)/gu, "").trim();
  return before.length > NOTE_LENGTH || /\p{Script=Greek}/u.test(before) ? "" : gloss;
}

/** The senses in order, without those (each roman or capital sense with its subsenses) too short to matter. */
function mainSenses(senses: readonly Sense[]): Sense[] {
  const groups: Sense[][] = [];
  for (const sense of senses) {
    if (!groups.length || !sense.marker || /^(?:[IVX]+|[A-Z])\.$/u.test(sense.marker)) groups.push([]);
    groups.at(-1)!.push(sense);
  }
  const lengths = groups.map((group) => group.reduce((n, sense) => n + plain(sense.gloss).length, 0));
  const longest = Math.max(...lengths);
  return groups.filter((group, i) => lengths[i]! >= MINOR_SENSE * longest || (i === 0 && !group[0]!.marker)).flat();
}

const sensesOf = (entry: LexiconEntry): Sense[] => entry.article.sections.flatMap((section) => section.senses ?? []);
const length = (entry: LexiconEntry): number => sensesOf(entry).reduce((n, sense) => n + plain(sense.gloss).length, 0);

/**
 * The article of each dictionary that is the lemma's own: of a dictionary's homographs the longest (λέγω "say" rather
 * than "lay" or "gather"), among those spelled with the lemma's capital and accents. A dictionary that only has a
 * word accented otherwise (νομός for νόμος) is left out where another has the word itself; an unaccented lemma, an
 * enclitic, is accented by the dictionaries as they please. Where the lemma's article only sends to a part of another
 * ("πρῶτος: v. πρότερος B."), that part is the lemma's.
 */
function ownArticles(lemma: string, found: readonly { id: string; found: Found }[]): { id: string; senses: Sense[] }[] {
  const enclitic = lemma === unaccented(lemma);
  const written = (word: string) => (enclitic ? unaccented(word) : word).normalize("NFC").toLowerCase();
  const spelled = found.map(({ id, found: { entries } }) => ({
    id, entries, exact: enclitic ? entries : entries.filter((entry) => entry.keys.some((key) => spelling(key) === spelling(lemma))),
  }));
  const anyExact = spelled.some((dictionary) => dictionary.exact.length);
  return spelled.flatMap(({ id, entries, exact }) => {
    if (anyExact && !exact.length) return [];
    let candidates = exact.length ? exact : entries;
    for (const own of [
      (entry: LexiconEntry) => capitalized(headwordForm(entry.article)) === capitalized(lemma),
      (entry: LexiconEntry) => written(headwordForm(entry.article)) === written(lemma),
    ]) {
      const matching = candidates.filter(own);
      if (matching.length) candidates = matching;
    }
    const senses = sensesOf(candidates.reduce((best, entry) => (length(entry) > length(best) ? entry : best)));
    const marker = PART_OF_ANOTHER.exec(plain(senses[0]?.gloss ?? ""))?.[1];
    for (const other of marker ? entries.map(sensesOf) : []) {
      const at = other.findIndex((sense) => sense.marker === marker && plain(sense.gloss).includes(lemma));
      if (at >= 0) return [{ id, senses: other.slice(at) }];
    }
    return [{ id, senses }];
  });
}

/**
 * The gloss of `lemma` from the entries `found` for it (in the order the dictionaries are shown), or "" where none of
 * them translates it. It is the first translation they give, Autenrieth's before the lexica's. Unless the word is
 * mostly Homer's (`homeric`), the Middle Liddell overrules it: with its opening summary of a grammatical word
 * ("the, that"), or with the translation heading one of its first senses whose words it uses PREFERRED times as often.
 */
export function chooseGloss(lemma: string, found: readonly { id: string; found: Found }[], homeric: boolean): string {
  const name = capitalized(lemma);
  const articles = ownArticles(lemma, found);
  let first = "";
  for (const sense of articles.flatMap((article) => article.senses)) {
    first = translation(sense, name);
    if (first) break;
  }
  const liddell = articles.find((article) => article.id === "middle-liddell")?.senses;
  if (homeric || !liddell) return first;

  const [summary] = liddell;
  if (summary && !summary.marker && summary.gloss.startsWith("<i>") && liddell.some((sense) => sense.marker)) {
    const gloss = translation(summary, name);
    if (gloss && !gloss.includes(".") && !senseWords(gloss).length) return gloss;
  }

  const uses = new Map<string, number>();
  for (const sense of liddell) {
    for (const [, italic] of sense.gloss.matchAll(/<i>([^]*?)<\/i>/gu)) {
      for (const word of senseWords(plain(italic!))) uses.set(word, (uses.get(word) ?? 0) + 1);
    }
  }
  const support = (gloss: string): number => {
    const words = senseWords(gloss);
    return words.length ? words.reduce((n, word) => n + (uses.get(word) ?? 0), 0) / words.length : 0;
  };
  const headlines = mainSenses(liddell).slice(0, OPENING_SENSES).map((sense) => headline(sense, name)).filter(Boolean);
  const most = Math.max(0, ...headlines.map(support));
  if (first && (!senseWords(first).length || !most || most < PREFERRED * support(first))) return first;
  return headlines.find((gloss) => support(gloss) >= 0.8 * most) ?? first;
}
