// Tags the Clementine verses the treebank lacks with UDPipe 2 (MODEL, sources.ts) and writes
// data/clementine/<code>.conllu.gz (lib/clementine.ts). Run `READER=vulgate bun run fetch` first.
// Usage: bun corpora/lat/vulgate/tools/tag.ts [CODE …]   (books.ts's codes; every book by default)
//
// The verses are the Douay-Rheims verses that no treebank verse fills (scripts/core/proiel-bible.ts, alignment.ts),
// every verse of the Old Testament among them, in the Clementine's text as the reader prints it (lib/vpl.ts), joined
// where two of the Clementine's stand in one row (alignment.ts). The model is trained on PROIEL, whose text has no
// punctuation, divides -que, -ne and -ve from their word and capitalizes only names: so the tagger reads each verse
// as a line of its words alone, divided as the treebank divides them (divide), and with a capital the treebank writes
// in lower case lowered. UDPipe's answers are kept in the cache (udpipe/) by their input, so a rerun asks only for
// verses whose words changed. Each analysis takes PROIEL's tags back from UDPipe's (XPOS is PROIEL's part of speech)
// and goes through the treebank's conversion (latin.ts), so the Clementine's words have the treebank's morphology; a
// lemma UDPipe gets wrong for every word is corrected (lemmas.ts) and takes the treebank's spelling; one neither the
// treebank nor Wiktionary has takes the lemma kaikki's dump of Wiktionary (in the cache) makes it an alternative form
// of (praelium, proelium) or the word's form a form of (contrivit, contero), where it names one of a part of speech
// the word's UPOS allows. The review's corrections (corrections/*.json, by verse, form and its occurrence in the
// verse: "HEB 13.8 heri#1") then replace UDPipe's analyses, and the run stops if one of the books tagged leaves one
// unused.
// What needs a reader's eye goes to stdout: a division the treebank does not attest, a lemma other than the one the
// treebank always gives the form, a lemma neither the treebank nor the Wiktionary extract has (rerun after
// `fetch.ts --kaikki` has added the new lemmas' entries), and an analysis the conversion refuses (written with UPOS X
// for correction).
import { existsSync } from "node:fs";
import { mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fold } from "../../../../packs/lat/spelling";
import { formatMorph, parseMorph } from "../../../../src/lib/morph";
import { scanKaikki } from "../../../../scripts/core/kaikki";
import { treebankBooks } from "../../../../scripts/core/proiel-bible";
import { parseProiel } from "../../../../scripts/core/proiel";
import { proielMorph } from "../../../../scripts/core/proiel-morph";
import { Wiktionary } from "../../../../scripts/core/wiktionary";
import { clementineRows, JOINED, PARTIAL, RENUMBER } from "../alignment";
import { BOOKS } from "../books";
import { CACHE, CLEMENTINE_DATA, WIKTIONARY } from "../fetch";
import { kaikkiDump } from "../../../../scripts/core/fetch";
import { lemmaOf, lemmaSpellings, RULES } from "../latin";
import { formatClementine, type ClementineVerse } from "../lib/clementine";
import { parseVpl } from "../lib/vpl";
import { CLEMENTINE, DOUAY, MODEL } from "../sources";
import { LEMMAS } from "./lemmas";
import { sha256 } from "../../../../scripts/core/pins";

const API = "https://lindat.mff.cuni.cz/services/udpipe/api/process";
/** Words in a request to UDPipe at most, unless one verse has more. */
const CHUNK = 5000;
const ANSWERS = join(CACHE, "udpipe");
const extract = await Bun.file(WIKTIONARY).text();
const wiktionary = new Wiktionary(extract, { fold, lemmasOnly: true });

/**
 * The gender Wiktionary gives each noun (by lookup key), or null where it gives several ("vectis m (genitive …)"), and
 * the words it has as adjectives.
 */
const NOUN_GENDER = new Map<string, string | null>();
const ADJECTIVES = new Set<string>();
for (const line of extract.split("\n").filter(Boolean)) {
  const entry = JSON.parse(line) as { word: string; pos: string; head_templates?: { expansion?: string }[]; senses?: { tags?: string[] }[] };
  if (!entry.senses?.some((sense) => !sense.tags?.some((tag) => tag === "form-of" || tag === "alt-of"))) continue;
  const key = fold(entry.word);
  if (entry.pos === "adj") ADJECTIVES.add(key);
  if (entry.pos !== "noun") continue;
  const [, letter] = /^\S+ ([mfn])\b(?! or)/u.exec(entry.head_templates?.[0]?.expansion ?? "") ?? [];
  const gender = letter ? { m: "Masc", f: "Fem", n: "Neut" }[letter] ?? null : null;
  NOUN_GENDER.set(key, NOUN_GENDER.has(key) && NOUN_GENDER.get(key) !== gender ? null : gender);
}

/**
 * A noun's morphology with its lemma's gender, which UDPipe often misses (foedus, vectis): the one the treebank's nouns
 * of the lemma all have and Wiktionary's, where both give one and they agree or only one gives it, unless Wiktionary
 * also has the lemma as an adjective (incertus). A form the gender does not fit keeps UDPipe's: a neuter plural of a
 * noun of another gender (loca, of locus) or a feminine of a lemma in -us (amica, of amicus).
 */
function nounGender(morph: string, form: string, lemma: string): string {
  const wiktionaryGender = ADJECTIVES.has(fold(lemma)) ? null : NOUN_GENDER.get(fold(lemma));
  const own = treebankGender.get(lemma);
  const gender = !treebankGender.has(lemma) ? wiktionaryGender
    : own && (wiktionaryGender === undefined || wiktionaryGender === own) ? own : null;
  const parsed = parseMorph(morph);
  if (!gender || parsed.upos !== "NOUN" || parsed.feats.Gender?.join() === gender) return morph;
  const lower = form.toLowerCase();
  const { Number: number, Case: kase } = parsed.feats;
  if (gender !== "Neut" && number?.[0] === "Plur" && /^(Nom|Acc|Voc)$/u.test(kase?.[0] ?? "") && lower.endsWith("a")) return morph;
  if (lemma.endsWith("us") && lower.startsWith(lemma.slice(0, -2).toLowerCase()) && /^(a|ae|am|arum|as|abus)$/u.test(lower.slice(lemma.length - 2))) return morph;
  parsed.feats.Gender = [gender];
  return formatMorph(parsed);
}

/** The parts of speech of kaikki's entries a word of each UPOS may be. */
const KAIKKI_POS: Readonly<Record<string, readonly string[]>> = {
  NOUN: ["noun"], PROPN: ["name"], VERB: ["verb", "participle"], AUX: ["verb"], ADJ: ["adj", "participle"],
  ADV: ["adv"], NUM: ["num", "adj"], PRON: ["pron", "det"], DET: ["det", "pron", "adj"],
};
interface KaikkiEntry {
  word: string;
  pos: string;
  senses?: { form_of?: { word: string }[]; alt_of?: { word: string }[] }[];
}
interface Link { lemma: string; pos: string }

interface WiktionaryLinks {
  /** The keys that have an entry. */
  words: Set<string>;
  /** The parts of speech of the keys' entries that are lemmas, not forms. */
  lemmas: Map<string, Set<string>>;
  alt: Map<string, Link[]>;
  form: Map<string, Link[]>;
}

/**
 * Which of the words (by lookup key) have an entry in kaikki's dump of Wiktionary (in the cache), lemma or form, and
 * the links of those entries to the lemma each is an alternative form of (praelium, proelium) or an inflected form of
 * (contrivit, contero), with the part of speech of the linking entry. Lemmas lose their macrons and other marks.
 */
async function wiktionaryLinks(keys: ReadonlySet<string>): Promise<WiktionaryLinks> {
  const links: WiktionaryLinks = { words: new Set(), lemmas: new Map(), alt: new Map(), form: new Map() };
  const plain = (word: string) => word.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC");
  for await (const entry of scanKaikki<KaikkiEntry>(kaikkiDump("Latin"), "Latin", fold, keys)) {
    const key = fold(entry.word);
    links.words.add(key);
    for (const sense of entry.senses ?? []) {
      if (!sense.alt_of && !sense.form_of) links.lemmas.set(key, (links.lemmas.get(key) ?? new Set()).add(entry.pos));
      for (const [targets, map] of [[sense.alt_of, links.alt], [sense.form_of, links.form]] as const) {
        for (const { word } of targets ?? []) map.set(key, [...map.get(key) ?? [], { lemma: plain(word), pos: entry.pos }]);
      }
    }
  }
  return links;
}

/** The one lemma of the links, a single word, whose part of speech the UPOS allows. */
function linked(links: readonly Link[] | undefined, upos: string): string | undefined {
  const lemmas = new Set((links ?? []).filter((link) => KAIKKI_POS[upos]?.includes(link.pos) && /^\p{L}+$/u.test(link.lemma))
    .map((link) => link.lemma));
  return lemmas.size === 1 ? [...lemmas][0] : undefined;
}

/**
 * The lemma Wiktionary gives a word whose lemma neither the treebank nor Wiktionary has: the lemma Wiktionary makes the
 * word's lemma an alternative form of, unless that makes an active verb deponent (fabrico, fabricor: the Vulgate has
 * fabricavit); the one it makes the word's form a form of; the form itself, where Wiktionary has it as a lemma or, for
 * a name, the Douay-Rheims writes it (`names`); and a name UDPipe declines in -a that the Douay-Rheims writes in -as,
 * which is the masculine in -as (Sedeciam: Sedecias, not Sedecia).
 */
function relink(lemma: string, form: string, upos: string, links: WiktionaryLinks, names: ReadonlySet<string>): string | undefined {
  const alt = linked(links.alt.get(fold(lemma)), upos);
  if (alt !== undefined && !((upos === "VERB" || upos === "AUX") && alt.endsWith("or") !== lemma.endsWith("or"))) return alt;
  const inflected = linked(links.form.get(fold(form)), upos);
  if (inflected !== undefined) return inflected;
  const lemmaPos = links.lemmas.get(fold(form)) ?? new Set<string>();
  if ([...lemmaPos].some((pos) => KAIKKI_POS[upos]?.includes(pos)) || (upos === "PROPN" && names.has(fold(form)))) return form;
  if (upos === "PROPN" && lemma.endsWith("a") && names.has(fold(`${lemma}s`))) return `${lemma}s`;
  return undefined;
}

/** The names the Douay-Rheims's verse writes, by lookup key: capitalized words. */
const namesOf = (english: string) => new Set([...english.matchAll(/\p{Lu}\p{L}+/gu)].map(([word]) => fold(word)));

const read = (rel: string) => Bun.file(join(CACHE, rel)).text();
const text = parseProiel(await read("proiel/latin-nt.xml"));
const { books } = treebankBooks(text, RENUMBER, PARTIAL);
const douay = parseVpl(await read(DOUAY));
const clementine = parseVpl(await read(CLEMENTINE));

// The treebank as a lexicon: written words of one token and of several (nobis + cum, se + met, dixit + que, ne + c),
// as proielPieces joins them, and each form's capitals and lemmas, and the gender of each noun lemma (null if several).
const single = new Set<string>();
const several = new Map<string, string[]>();
const capitals = new Map<string, { lower: number; upper: number }>();
const lemmasOf = new Map<string, Map<string, number>>();
const treebankGender = new Map<string, string | null>();
for (const division of text.divisions) {
  for (const { tokens } of division.sentences) {
    for (let i = 0; i < tokens.length; i++) {
      const group = [tokens[i]!];
      while (i + 1 < tokens.length && !(tokens[i]!.after ?? "") && !(tokens[i + 1]!.before ?? "")) group.push(tokens[++i]!);
      const parts = group.map((token) => token.form.toLowerCase());
      if (parts.length > 1) several.set(parts.join(""), parts);
      else single.add(parts[0]!);
    }
    for (const token of tokens) {
      const lower = token.form.toLowerCase();
      const count = capitals.get(lower) ?? { lower: 0, upper: 0 };
      if (token.form === lower) count.lower++;
      else count.upper++;
      capitals.set(lower, count);
      const lemmas = lemmasOf.get(lower) ?? new Map<string, number>();
      const lemma = token.lemma.replace(/#\d+$/u, "");
      lemmas.set(lemma, (lemmas.get(lemma) ?? 0) + 1);
      lemmasOf.set(lower, lemmas);
      if (token.pos === "Nb") {
        const gender = { m: "Masc", f: "Fem", n: "Neut" }[token.morphology[5] ?? ""] ?? null;
        treebankGender.set(lemma, treebankGender.has(lemma) && treebankGender.get(lemma) !== gender ? null : gender);
      }
    }
  }
}
/**
 * The treebank's lemmas, and the lemmas by the lookup key of each spelling, so a lemma UDPipe spells otherwise
 * (saluator, exsultatio) takes the treebank's (salvator, ex(s)ultatio).
 */
const lemmaSet = new Set([...lemmasOf.values()].flatMap((lemmas) => [...lemmas.keys()]));
const treebankLemmas = new Map([...lemmaSet].flatMap((lemma) => lemmaSpellings(lemma).map((spelling) => [fold(spelling), lemma] as const)));

const report: string[] = [];

/** The review's corrections by "BOOK c.v form#n", and those used. */
const corrections = new Map<string, { lemma: string; morph: string }>();
const CORRECTIONS = join(import.meta.dir, "corrections");
for (const name of existsSync(CORRECTIONS) ? (await readdir(CORRECTIONS)).filter((file) => file.endsWith(".json")).sort() : []) {
  const list: unknown = await Bun.file(join(CORRECTIONS, name)).json();
  if (!Array.isArray(list)) throw new Error(`${name}: not a list`);
  for (const item of list) {
    const { word, lemma, morph } = item ?? {};
    if (typeof word !== "string" || typeof lemma !== "string" || typeof morph !== "string") throw new Error(`${name}: bad item ${JSON.stringify(item)}`);
    if (corrections.has(word)) throw new Error(`${name}: ${word} is corrected twice`);
    corrections.set(word, { lemma, morph });
  }
}
const used = new Set<string>();

const IPSE = /^(.+?)(ips(?:e|a|um|ius|i|o|am|os|as|orum|arum|is))$/u;

/**
 * The names of the Hebrew letters that head the stanzas of Psalm 118 and the verses of Lamentations 1–4, where each
 * stands before the verse's first word: the reader gives them as foreign words.
 */
const LETTERS = new RegExp("(?<!\\p{L})(Aleph|Beth|Ghimel|Daleth|He|Vau|Zain|Heth|Teth|Iod|Caph|Lamed|Mem|Nun|Samech|Ain|" +
  "Phe|Sade|Coph|Res|Sin|Tau|Thau)(?= \\p{Lu})", "u");
const ALPHABETIC = /^(PSA 118|LAM [1-4])\./u;
/** The words of quam ob rem, which UDPipe tags as adverbs, as the treebank analyses them. */
const QUAM_OB_REM = [
  { form: "quam", lemma: "qui", morph: "PRON Case=Acc|Gender=Fem|Number=Sing|PronType=Rel" },
  { form: "ob", lemma: "ob", morph: "ADP" },
  { form: "rem", lemma: "res", morph: "NOUN Case=Acc|Gender=Fem|Number=Sing" },
];

/**
 * A written word's words as the tagger reads them, as the treebank divides them: a written word the treebank writes
 * as several (vobiscum, semet, nec); a pronoun the Clementine writes with ipse (semetipsum: semet + ipsum, teipsum);
 * -que and -ve where the treebank or Wiktionary (`words`, by lookup key) has the host as a word and Wiktionary has no
 * word of the whole (namque, suave). An unattested -ne is left whole: the host of an ablative in -one would be its
 * nominative (acceptione, acceptio).
 */
function divide(word: string, where: string, words: ReadonlySet<string>): string[] {
  const lower = word.toLowerCase();
  if (single.has(lower)) return [word];
  const parts = several.get(lower);
  if (parts) {
    let at = 0;
    return parts.map((part) => word.slice(at, at += part.length));
  }
  const [, host, ipse] = IPSE.exec(word) ?? [];
  if (host && ipse && single.has(ipse.toLowerCase()) && (single.has(host.toLowerCase()) || several.has(host.toLowerCase()))) {
    return [...divide(host, where, words), ipse];
  }
  if (words.has(fold(word))) return [word];
  for (const clitic of ["que", "ve"]) {
    const stem = word.slice(0, -clitic.length);
    if (lower.endsWith(clitic) && stem.length > 1 && (single.has(stem.toLowerCase()) || words.has(fold(stem)))) {
      report.push(`${where}: divided ${word} as ${stem} + ${clitic}, which the treebank does not attest`);
      return [stem, clitic];
    }
  }
  return [word];
}

/** PROIEL's ten morphology letters for UDPipe's features (scripts/core/proiel-morph.ts reads them back). */
function proielLetters(upos: string, feats: Record<string, string[]>): string {
  const one = (name: string) => feats[name]?.join(",") ?? "";
  const pick = (table: Record<string, string>, value: string) => table[value] ?? (value ? "x" : "-");
  const verb = upos === "VERB" || upos === "AUX";
  const verbForm = one("VerbForm");
  const finite = verbForm === "Fin";
  const tense = one("Tense");
  const aspect = one("Aspect");
  const tenseLetter = !verb || !tense ? "-"
    : tense === "Pres" ? "p" : tense === "Pqp" ? "l"
    : tense === "Fut" ? (aspect === "Perf" && finite ? "t" : "f")
    : tense === "Past" ? (aspect === "Imp" && finite ? "i" : "r") : "x";
  const mood = !verb ? "-" : finite ? pick({ Ind: "i", Sub: "s", Imp: "m" }, one("Mood"))
    : pick({ Inf: "n", Part: "p", Ger: "d", Gdv: "g", Sup: "u" }, verbForm);
  const genders = [...feats.Gender ?? []].sort().join(",");
  const gender = { "": "-", Masc: "m", Fem: "f", Neut: "n", "Fem,Masc": "p", "Masc,Neut": "o", "Fem,Neut": "r", "Fem,Masc,Neut": "q" }[genders] ?? "x";
  const kase = pick({ Nom: "n", Acc: "a", Gen: "g", Dat: "d", Abl: "b", Voc: "v", Loc: "l" }, one("Case"));
  const letters = [
    one("Person") || "-", pick({ Sing: "s", Plur: "p" }, one("Number")), tenseLetter, mood,
    verb ? pick({ Act: "a", Pass: "p" }, one("Voice")) : "-", gender, kase,
    pick({ Pos: "p", Cmp: "c", Sup: "s", Abs: "s" }, one("Degree")), "-",
  ];
  return letters.join("") + (letters.some((letter) => letter !== "-") ? "i" : "n");
}

/**
 * A verse to tag: its written words as the tagger reads them, the Hebrew letter that heads it (LETTERS), and the names
 * of its row's English (namesOf).
 */
interface Planned {
  verse: ClementineVerse;
  words: { form: string; capital: boolean }[][];
  letter?: string;
  names: ReadonlySet<string>;
}

/** UDPipe's rows ("1\tform\tlemma…", split at tabs) for each line of words, a line being a sentence. */
async function udpipe(lines: readonly string[]): Promise<string[][][]> {
  await mkdir(ANSWERS, { recursive: true });
  const sentences: string[][][] = [];
  for (let start = 0; start < lines.length;) {
    let end = start;
    let words = 0;
    while (end < lines.length && (end === start || words + lines[end]!.split(" ").length <= CHUNK)) {
      words += lines[end++]!.split(" ").length;
    }
    const input = lines.slice(start, end).join("\n");
    const answer = Bun.file(join(ANSWERS, `${sha256(`${MODEL}\n${input}`)}.conllu`));
    let result: string;
    if (await answer.exists()) result = await answer.text();
    else {
      const response = await fetch(API, { method: "POST", body: new URLSearchParams({ model: MODEL, input: "horizontal", tagger: "", data: input }) });
      if (!response.ok) throw new Error(`UDPipe HTTP ${response.status}: ${await response.text()}`);
      const json: unknown = await response.json();
      if (!json || typeof json !== "object" || !("result" in json) || typeof json.result !== "string") throw new Error("UDPipe: no result");
      result = json.result;
      await Bun.write(answer, result);
    }
    const tagged = result.split("\n\n")
      .map((block) => block.split("\n").filter((row) => /^\d+\t/u.test(row)).map((row) => row.split("\t")))
      .filter((rows) => rows.length);
    if (tagged.length !== end - start) throw new Error(`UDPipe: ${end - start} lines sent, ${tagged.length} tagged`);
    sentences.push(...tagged);
    start = end;
  }
  return sentences;
}

const requested = process.argv.slice(2);
await mkdir(CLEMENTINE_DATA, { recursive: true });
const selected = BOOKS.filter((b) => !requested.length || requested.includes(b.code));
const latinRows = new Map(selected.map((book) => [book.code, clementineRows(book.code, clementine.get(book.ebible) ?? [])]));
// Wiktionary's words among the written words and their hosts if they end in -que or -ve, for dividing them.
const writtenKeys = [...latinRows.values()].flatMap((rows) => [...rows.values()]).flatMap((text) =>
  [...text.matchAll(/\p{L}+/gu)].flatMap(([word]) =>
    [word, ...["que", "ve"].filter((clitic) => word.toLowerCase().endsWith(clitic)).map((clitic) => word.slice(0, -clitic.length))]));
const { words: wiktionaryWords } = await wiktionaryLinks(new Set(writtenKeys.map(fold)));
const taggedBooks: { code: string; planned: Planned[]; sentences: string[][][] }[] = [];
for (const book of selected) {
  const english = douay.get(book.ebible);
  const latin = latinRows.get(book.code)!;
  if (!english) throw new Error(`The Douay-Rheims has no ${book.ebible}`);
  const rows = books.get(book.code)?.rows ?? new Map();
  const planned: Planned[] = [];
  /** The English of each row, with the verses joined to it. */
  const rowEnglish = new Map<string, string>();
  let last = "";
  for (const { chapter, verse, text: line } of english) {
    const id = `${chapter}.${verse}`;
    if (JOINED.includes(`${book.code} ${id}`)) rowEnglish.set(last, `${rowEnglish.get(last)} ${line}`);
    else rowEnglish.set(last = id, line);
  }
  for (const { chapter, verse } of english) {
    const id = `${chapter}.${verse}`;
    if (rows.has(id) || JOINED.includes(`${book.code} ${id}`)) continue;
    const printed = latin.get(id);
    if (!printed) throw new Error(`${book.code} ${id}: the Clementine has no such verse`);
    const tokens: ClementineVerse["tokens"] = [];
    const words: Planned["words"] = [];
    let opening = true;
    for (const [, word, other, space] of printed.matchAll(/(\p{L}+)|([^\p{L}\s]+)|(\s+)/gu)) {
      if (space) {
        tokens.at(-1)!.spaceAfter = true;
        continue;
      }
      if (other) {
        tokens.push({ form: other, spaceAfter: false, words: [] });
        if (/[.?!:]/u.test(other)) opening = true;
        continue;
      }
      const parts = divide(word!, `${book.code} ${id}`, wiktionaryWords);
      tokens.push({ form: word!, spaceAfter: false, words: parts.map((form) => ({ form, lemma: "", morph: "" })) });
      words.push(parts.map((form) => {
        const counts = capitals.get(form.toLowerCase());
        const lower = counts ? counts.lower > counts.upper : opening;
        return { form, capital: !lower };
      }));
      opening = false;
    }
    const letter = ALPHABETIC.test(`${book.code} ${id}`) ? LETTERS.exec(printed)?.[1] : undefined;
    planned.push({ verse: { book: book.code, id, text: printed, tokens }, words, letter, names: namesOf(rowEnglish.get(id)!) });
  }
  if (!planned.length) continue;
  const lines = planned.map(({ words }) => words.flat().map(({ form, capital }) => (capital ? form : form.toLowerCase())).join(" "));
  taggedBooks.push({ code: book.code, planned, sentences: await udpipe(lines) });
}

/** A lemma the treebank or Wiktionary has. */
const known = (lemma: string) => lemmaSet.has(lemma) || wiktionary.has(fold(lemmaOf(lemma, (key) => wiktionary.has(key))));
const keys = taggedBooks.flatMap(({ sentences }) => sentences.flat().flatMap(([, form = "", lemma = ""]) => [fold(form), fold(lemma)]));
const links = await wiktionaryLinks(new Set(keys));
let relinkedCount = 0;

for (const { code, planned, sentences } of taggedBooks) {
  planned.forEach(({ verse, letter, names }, s) => {
    const tagged = sentences[s]!;
    const seen = new Map<string, number>();
    let next = 0;
    const forms = verse.tokens.flatMap((token) => token.words.map((word) => word.form.toLowerCase()));
    const phrased = new Map<number, { lemma: string; morph: string }>();
    forms.forEach((_, i) => {
      if (QUAM_OB_REM.every(({ form }, k) => forms[i + k] === form)) QUAM_OB_REM.forEach((word, k) => phrased.set(i + k, word));
    });
    for (const token of verse.tokens) {
      for (const word of token.words) {
        const [, , udLemma = "", upos = "", xpos = "", featText = "_"] = tagged[next++] ?? [];
        const feats = parseMorph(`${upos} ${featText === "_" ? "" : featText}`).feats;
        const given = upos === "PROPN" ? udLemma : udLemma.toLowerCase();
        const corrected = LEMMAS[given.toLowerCase()] ?? given;
        const spelled = (lemma: string) => (lemmaSet.has(lemma) ? lemma : treebankLemmas.get(fold(lemma)) ?? lemma);
        let lemma = spelled(corrected);
        // A lemma neither the treebank nor Wiktionary has takes Wiktionary's (relink), unless lemmas.ts corrects it, in
        // the treebank's letters (Jonathas: Ionathas).
        const relinked = Object.hasOwn(LEMMAS, given.toLowerCase()) || known(lemma) ? undefined
          : relink(lemma, word.form, upos, links, names);
        if (relinked !== undefined) {
          const letters = relinked.replace(/j/gu, "i").replace(/J/gu, "I");
          lemma = spelled(upos === "PROPN" ? letters : letters.toLowerCase());
          relinkedCount++;
        }
        const n = (seen.get(word.form) ?? 0) + 1;
        seen.set(word.form, n);
        const where = `${verse.book} ${verse.id} ${word.form}#${n}`;
        word.lemma = lemma;
        if (word.form === letter && n === 1) {
          word.lemma = letter;
          word.morph = "X";
          continue;
        }
        const fix = corrections.get(where) ?? phrased.get(next - 1);
        if (fix) {
          used.add(where);
          word.lemma = fix.lemma;
          word.morph = formatMorph(parseMorph(fix.morph));
          continue;
        }
        try {
          word.morph = nounGender(proielMorph({ pos: xpos, morphology: proielLetters(upos, feats), lemma, relation: upos === "DET" ? "atr" : "" }, RULES), word.form, lemma);
        } catch (error) {
          word.morph = "X";
          report.push(`${where}: ${upos} ${xpos} ${featText} refused (${error instanceof Error ? error.message : error})`);
        }
        const attested = lemmasOf.get(word.form.toLowerCase());
        const [only, count] = attested?.size === 1 ? [...attested][0]! : [];
        if (only !== undefined && only !== lemma) report.push(`${where}: lemma ${lemma}, the treebank's ${only} (${count})`);
        else if (!known(lemma)) report.push(`${where}: lemma ${lemma} is in neither the treebank nor Wiktionary`);
      }
    }
    if (next !== tagged.length) throw new Error(`${verse.book} ${verse.id}: ${tagged.length} words tagged, ${next} read`);
  });
  const text = formatClementine(planned.map(({ verse }) => verse));
  await Bun.write(join(CLEMENTINE_DATA, `${code}.conllu.gz`), Bun.gzipSync(new TextEncoder().encode(text), { level: 9 }));
  console.log(`${code}: ${planned.length} verses, ${planned.reduce((n, p) => n + p.words.flat().length, 0)} words`);
  const unused = [...corrections.keys()].filter((word) => word.startsWith(`${code} `) && !used.has(word));
  if (unused.length) throw new Error(`${code}: corrections of no word: ${unused.join(", ")}`);
}
console.log(`lemmas taken from Wiktionary's links: ${relinkedCount}`);
console.log(report.join("\n"));
