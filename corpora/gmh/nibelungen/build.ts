// Builds the Nibelungenlied and Parzival, Books I–VI, into generated/nibelungen/. Run `READER=nibelungen bun run fetch`
// first. The Nibelungenlied is a work per adventure and a row per stanza: MHDBDB's text of manuscript B with its
// lemmas, the grammar of data/tags.tsv (lib/lemmas.ts gives the words MHDBDB leaves unlemmatized a lemma), and
// Needler's stanza of the same number. Parzival is a work per book and a row per section of thirty lines: MHDBDB's text
// with its lemmas and word classes (lib/parzival.ts) and the lines of Weston's translation set against them
// (lib/weston.ts). Every word's dictionary record holds Wright's glossary entries and Wiktionary's, found by the lemma,
// its alias (lib/lemmas.ts ALIASES) or its loose key.
import { join } from "node:path";
import { pack } from "../../../packs/gmh";
import { hitsMorph } from "../../../packs/gmh/build/hits";
import { parseWright, spellings, type WrightEntry } from "../../../packs/gmh/build/wright";
import type { Article, DictHit } from "../../../src/lib/dict";
import { briefGlossFor } from "../../../src/lib/entry-html";
import { parseMorph } from "../../../src/lib/morph";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../scripts/core/types";
import { Wiktionary } from "../../../scripts/core/wiktionary";
import { CACHE, dictionaryKey, TAGS, WIKTIONARY } from "./fetch";
import { ALIASES, LEMMAS, personalLemma } from "./lib/lemmas";
import {
  parseLexicon, parseParzival, parseStanzas, type MhdbdbLine, type MhdbdbWord, type ParzivalLine,
} from "./lib/mhdbdb";
import { parseNeedler } from "./lib/needler";
import { ParzivalReader } from "./lib/parzival";
import { alignSections, parseWeston, westonKey, WESTON_OPENS } from "./lib/weston";
import { NAMES } from "./names";
import { PARZIVAL_NAMES } from "./parzival-names";
import { PARZIVAL_BOOKS, site } from "./site";
import { identification, nameArticles } from "../../../scripts/core/names";
import { buildGlossary, glossFor, readGlossaryJsonl } from "../../../scripts/core/glossary";
import LEMMA_ALIASES from "./data/lemma-aliases.json";

/**
 * Share of the words that are not names whose lemma must have a Wright or Wiktionary entry: about 94% of the
 * Nibelungenlied's and 91% of Parzival's, whose vocabulary goes further beyond a primer's glossary.
 */
const MIN_COVERAGE = 0.92;

const read = (rel: string) => Bun.file(join(CACHE, rel)).text();
const stanzas = parseStanzas(await read("NLB.tei.xml"));
const lexicon = parseLexicon(await read("lexicon.xml"));
const adventures = parseNeedler(await read("needler.txt"));

// The tags: a line per stanza, "n<TAB>tag tag …", a tag per word, "a/b" where the two passes differ.
const tagLines = (await Bun.file(TAGS).text()).trimEnd().split("\n").map((line) => line.split("\t"));
const tagsOf = new Map(tagLines.map(([n, tags]) => [Number(n), tags!.split(" ").map((tag) => tag.split("/"))]));
if (stanzas.length !== 2379 || tagsOf.size !== stanzas.length) throw new Error(`${stanzas.length} stanzas, ${tagsOf.size} tagged`);
if (adventures.length !== site.works.length - PARZIVAL_BOOKS.length) {
  throw new Error(`Needler has ${adventures.length} adventures`);
}
if (adventures.flatMap((a) => a.stanzas).length !== stanzas.length) throw new Error("Needler's stanzas are not the German's");

/**
 * Each word's readings, [tag, morphology without the possessor]: one, or two where the passes differ; a malformed tag
 * yields to the other pass's.
 */
const readings = new Map<string, [string, string][]>();
let malformed = 0;
for (const stanza of stanzas) {
  const inStanza = stanza.lines.flat().flatMap((item) => item.kind === "w" ? [item] : []);
  const tags = tagsOf.get(stanza.n);
  if (tags?.length !== inStanza.length) throw new Error(`Stanza ${stanza.n}: ${inStanza.length} words, ${tags?.length} tags`);
  inStanza.forEach((word, i) => {
    const parsed = tags[i]!.flatMap((tag): [string, string][] => {
      const morph = hitsMorph(tag);
      return morph === undefined ? [] : [[tag, morph]];
    });
    if (!parsed.length) throw new Error(`Stanza ${stanza.n}: no usable tag for ${word.form} (${tags[i]!.join(" / ")})`);
    if (parsed.length < tags[i]!.length) malformed++;
    readings.set(word.id, parsed.filter(([, morph], j) => parsed.findIndex(([, m]) => m === morph) === j));
  });
}
const words = stanzas.flatMap((stanza) => stanza.lines.flat().flatMap((item) => item.kind === "w" ? [item] : []));

// Lemmas. MHDBDB's own where it gives one; for the rest, the rules of lib/lemmas.ts.
const upos = (morph: string) => parseMorph(morph).upos;
const majority = new Map<string, Map<string, number>>();
for (const word of words) {
  if (!word.lemmaRef) continue;
  for (const [, morph] of readings.get(word.id)!) {
    const key = `${word.form}\t${upos(morph)}`;
    const counts = majority.get(key) ?? new Map<string, number>();
    majority.set(key, counts);
    const lemma = lexicon.get(word.lemmaRef)!;
    counts.set(lemma, (counts.get(lemma) ?? 0) + 1);
  }
}
const ruleCounts = { mhdbdb: 0, pronoun: 0, possessive: 0, majority: 0, table: 0, form: 0 };
const asForm = new Map<string, number>();
const usedLemmas = new Set<string>();
function lemmaOf(word: MhdbdbWord, morph: string): string {
  if (word.lemmaRef) {
    const lemma = lexicon.get(word.lemmaRef);
    if (lemma === undefined) throw new Error(`${word.id}: ${word.lemmaRef} is not in the lexicon`);
    ruleCounts.mhdbdb++;
    return lemma;
  }
  const pronoun = personalLemma(morph);
  if (pronoun) {
    ruleCounts.pronoun++;
    return pronoun;
  }
  const { feats } = parseMorph(morph);
  if (feats.Poss && word.form.startsWith("ir")) {
    ruleCounts.possessive++;
    return "sie";
  }
  const counts = majority.get(`${word.form}\t${upos(morph)}`);
  if (counts) {
    ruleCounts.majority++;
    return [...counts].sort((a, b) => b[1] - a[1])[0]![0];
  }
  if (Object.hasOwn(LEMMAS, word.form)) {
    usedLemmas.add(word.form);
    ruleCounts.table++;
    return LEMMAS[word.form]!;
  }
  ruleCounts.form++;
  asForm.set(word.form, (asForm.get(word.form) ?? 0) + 1);
  return word.form;
}

/** MHDBDB's < and > around direct speech, as quotation marks. */
const QUOTES: Readonly<Record<string, string>> = { "<": "“", ">": "”" };

/** Lemma key → [lemma shown, is a name, words]. */
const lemmas = new Map<string, { lemma: string; name: boolean; tokens: number }>();
const labelled = new Set<string>();
const stanzaOf = new Map(stanzas.map((stanza) => [stanza.n, stanza]));

/** Counts a word under its lemma, and says whether the lemma is a name's, so that the word takes a capital. */
function tally(lemma: string, morph: string): boolean {
  if (!labelled.has(morph)) {
    pack.describeMorph(morph); // Throws on any word class, feature or value without an English label.
    labelled.add(morph);
  }
  const capital = /^\p{Lu}/u.test(lemma);
  const key = pack.fold(lemma);
  const entry = lemmas.get(key) ?? { lemma, name: capital || upos(morph) === "PROPN", tokens: 0 };
  entry.tokens++;
  lemmas.set(key, entry);
  return capital;
}

/**
 * Lines as pieces. MHDBDB's text is in lower case: a sentence's first word and a name take their capital. `state` says
 * whether the next word opens a sentence; `read` gives a word's analyses.
 */
function pieces(
  text: readonly MhdbdbLine[], state: { sentence: boolean }, read: (word: MhdbdbWord) => { name: boolean; ids: number[] },
): Piece[][] {
  return text.map((items) => {
    const line: Piece[] = [];
    let glued = true;
    for (const item of items) {
      if (item.kind === "pc") {
        const mark = QUOTES[item.text] ?? item.text;
        if (/^[.!?]$/u.test(mark)) state.sentence = true;
        if (item.join === "left") line.push(mark);
        else {
          if (!glued) line.push(" ");
          line.push(mark);
          glued = true;
        }
        continue;
      }
      const { name, ids } = read(item);
      if (!glued) line.push(" ");
      line.push([name || state.sentence ? item.form[0]!.toUpperCase() + item.form.slice(1) : item.form, ids]);
      state.sentence = false;
      glued = false;
    }
    // Adjacent strings as one.
    return line.reduce<Piece[]>((out, piece) => {
      if (typeof piece === "string" && typeof out.at(-1) === "string") out[out.length - 1] += piece;
      else out.push(piece);
      return out;
    }, []);
  });
}

const parzivalLines = parseParzival(await read("PZ.tei.xml"), PARZIVAL_BOOKS.length);
const parzivalWords = parzivalLines.flatMap((line) => line.items.flatMap((item) => item.kind === "w" ? [item] : []));
const parzival = new ParzivalReader(lexicon, parzivalWords);

/**
 * A reading with its lemma put right where MHDBDB or the rules give a form, a clitic's spelling or a variant for it. A
 * value ending in a word class ("vil ADV") corrects that too; a key ending in one renames that class alone.
 */
function renamed(lemma: string, morph: string): [lemma: string, morph: string] {
  const aliases: Readonly<Record<string, string | undefined>> = LEMMA_ALIASES;
  const alias = aliases[`${lemma}\t${parseMorph(morph).upos}`] ?? aliases[lemma];
  if (!alias) return [lemma, morph];
  const [, to, upos] = /^(.*?)(?: ([A-Z]+))?$/u.exec(alias)!;
  return [to!, upos ?? morph];
}

const nibelungen: Work[] = adventures.map((adventure, a) => {
  const analyses = new AnalysisTable();
  const notes: Record<string, string> = {};
  const rows: Row[] = adventure.stanzas.map((english) => {
    const stanza = stanzaOf.get(english.n)!;
    const lines = pieces(stanza.lines, { sentence: true }, (word) => {
      // A reading's possessor follows from its lemma, which may follow from its tag.
      let name = false;
      const ids = readings.get(word.id)!.map(([tag, base]) => {
        const tagged = lemmaOf(word, base);
        const [lemma, morph] = renamed(tagged, hitsMorph(tag, tagged)!);
        name = tally(lemma, morph) || name;
        parzival.learn(word.form, lemma, morph);
        return analyses.add([lemma, morph, "e"]);
      });
      return { name, ids };
    });
    const noteKeys = english.notes.map((note, i) => {
      const key = `n${english.n}-${i + 1}`;
      notes[key] = `<p>${note}</p>`;
      return key;
    });
    const en: TextUnit[] = [{ key: `en${english.n}`, kind: "stanza", lines: english.lines, ...noteKeys.length ? { notes: noteKeys } : {} }];
    const gmh: SourceUnit[] = [{ key: `s${english.n}`, kind: "stanza", lines }];
    return { id: `${a + 1}.${english.n}`, sides: { gmh, en } };
  });
  return { slug: site.works[a]!.slug, rows, analyses: analyses.list, notes };
});

/**
 * The book a line is read in: MHDBDB's, save that Wolfram's defense of himself, 114.5–116.4, opens Book III as in
 * Weston's translation.
 */
const bookOf = ({ book, section, n }: ParzivalLine): number =>
  (section === 114 && n >= 5) || section === 115 || (section === 116 && n <= 4) ? 3 : book;

const unopened = new Set(Object.keys(WESTON_OPENS));
const parzivalBooks: Work[] = parseWeston(await read("weston.txt"), PARZIVAL_BOOKS.length).map((book, b) => {
  const sections: ParzivalLine[][] = [];
  for (const line of parzivalLines) {
    if (bookOf(line) !== b + 1) continue;
    if (sections.at(-1)?.[0]!.section !== line.section) sections.push([]);
    sections.at(-1)!.push(line);
  }
  const english = book.paragraphs.flatMap((paragraph, p) => paragraph.map((text) => ({ text, p })));
  const starts = alignSections(sections.map((section) => ({
    lines: section.length,
    names: new Set(section.flatMap((line) => line.items).flatMap((item) => {
      const lemma = item.kind === "w" && item.lemmaRef ? lexicon.get(item.lemmaRef)! : "";
      return /^\p{Lu}/u.test(lemma) ? [westonKey(lemma)] : [];
    })),
  })), english.map((line) => line.text));
  const ids = sections.map(([first]) => `${first!.section}.${first!.n}`);
  for (const [i, id] of ids.entries()) {
    const words = WESTON_OPENS[id];
    if (words === undefined) continue;
    unopened.delete(id);
    const at = english.findIndex((line, l) => l >= (starts[i - 1] ?? 0) && line.text.startsWith(words));
    if (at < 0 || at > (starts[i + 1] ?? english.length)) throw new Error(`Weston ${id}: no "${words}" between its neighbours`);
    starts[i] = at;
  }

  const analyses = new AnalysisTable();
  const state = { sentence: true };
  const rows: Row[] = sections.map((section, i) => {
    const id = ids[i]!;
    const lines = pieces(section.map((line) => line.items), state, (word) => {
      let name = false;
      const ids = parzival.read(word).map((reading) => {
        const [lemma, morph] = renamed(reading.lemma, reading.morph);
        name = tally(lemma, morph) || name;
        return analyses.add([lemma, morph, "e"]);
      });
      return { name, ids };
    });
    const en: TextUnit[] = [];
    let paragraph: number | undefined;
    for (const { text, p } of english.slice(starts[i], starts[i + 1])) {
      if (p !== paragraph) en.push({ key: `en${id}-${en.length + 1}`, kind: "stanza", stichic: true, lines: [] });
      en.at(-1)!.lines.push(text);
      paragraph = p;
    }
    const gmh: SourceUnit[] = [{ key: `s${id}`, kind: "stanza", firstLine: section[0]!.n, lines }];
    return { id, sides: { gmh, en } };
  });
  return { slug: PARZIVAL_BOOKS[b]!.slug, rows, analyses: analyses.list, notes: {}, intro: book.argument };
});
if (parzival.unread.size) throw new Error(`Parzival: words without a reading: ${[...parzival.unread].join(", ")}`);
if (unopened.size) throw new Error(`WESTON_OPENS: no sections ${[...unopened].join(", ")}`);
const works = [...nibelungen, ...parzivalBooks];

const unusedLemmas = Object.keys(LEMMAS).filter((form) => !usedLemmas.has(form));
if (unusedLemmas.length) throw new Error(`LEMMAS that no word used: ${unusedLemmas.join(", ")}`);

// Dictionary records: Wright's entries by every spelling of their headwords, Wiktionary's; each by the fold and by the
// loose key.
const wright = parseWright(await read("wright.txt"));
// Two things in Wright's print read as glosses: an italic "or" is taken for the translation (geschëhen: "or"), and a
// paragraph number of the Primer closes some lines ("find, 9.4 note.").
for (const { article } of wright) {
  for (const sense of article.sections.flatMap((section) => section.senses ?? [])) {
    sense.gloss = sense.gloss.replace(/<i>(or|and)<\/i>/gu, "$1")
      .replace(/(?:[,;]\s*\d+(?:\.\d+)?(?:,?\s*note(?:\s+\d+)?)?)+(?=\.?$)/u, "");
  }
}
/** An entry that only sends the reader elsewhere: "die = Middle Germ. form of dër", "gan, see gunnen". */
const isReference = (entry: WrightEntry) => /^(?:=|see <i>)/u.test(entry.article.sections[0]?.senses?.[0]?.gloss ?? "");
const wrightBy = (key: (word: string) => string) => {
  const index = new Map<string, WrightEntry[]>();
  for (const entry of wright) {
    for (const spelling of new Set(entry.heads.flatMap(spellings).map(key))) {
      index.set(spelling, [...index.get(spelling) ?? [], entry]);
    }
  }
  // The keys ignore vowel length, so a reference from another word can share a real entry's key (gan beside gān), and
  // the language pack's order by headword would put it first.
  for (const [spelling, entries] of index) {
    const real = entries.filter((entry) => !isReference(entry));
    if (real.length) index.set(spelling, real);
  }
  return index;
};
/** A headword or lemma with Wright's macron written as MHDBDB's circumflex. */
const circumflexed = (word: string) => word.normalize("NFD").replace(/\u0304/gu, "\u0302").normalize("NFC");
/** The articles under a lemma's key, those headed by the lemma itself first: sîn's "his" and "be" before sin "sense". */
const ordered = (entries: readonly WrightEntry[], lemma: string): Article[] => {
  const want = circumflexed(lemma);
  const named = (entry: WrightEntry) => entry.heads.flatMap(spellings).some((head) => circumflexed(head) === want);
  return entries.toSorted((a, b) => Number(named(b)) - Number(named(a))).map((entry) => entry.article);
};
const wrightExact = wrightBy(pack.fold);
const wrightLoose = wrightBy(dictionaryKey);
const wiktText = await Bun.file(WIKTIONARY).text();
const wiktExact = new Wiktionary(wiktText, { fold: pack.fold, lemmasOnly: true });
const wiktLoose = new Wiktionary(wiktText, { fold: dictionaryKey, lemmasOnly: true });

/** A lemma's spellings to look up, best first: itself, then the dictionaries' spelling of it. */
const lookups = (lemma: string) => [lemma, ...Object.hasOwn(ALIASES, lemma) ? [ALIASES[lemma]!] : []];
const usedAliases = new Set<string>();
const records = new Map<string, DictHit>();
const wrightOf = new Map<string, WrightEntry[]>();
const coverage = { wright: 0, wikt: 0, none: 0, lemmas: 0 };
const without = new Map<string, number>();
for (const [key, { lemma, name, tokens }] of lemmas) {
  if (Object.hasOwn(ALIASES, lemma)) usedAliases.add(lemma);
  const tries = lookups(lemma);
  // An alias's entry goes before a bare reference under the lemma itself, which is how die is filed under dër.
  const exact = tries.flatMap((t) => wrightExact.get(pack.fold(t)) ? [wrightExact.get(pack.fold(t))!] : []);
  const wrightHit = exact.find((entries) => !entries.every(isReference)) ?? exact[0]
    ?? tries.map((t) => wrightLoose.get(dictionaryKey(t))).find(Boolean);
  const wiktKey = tries.find((t) => wiktExact.has(pack.fold(t)));
  const wiktLooseKey = tries.find((t) => wiktLoose.has(dictionaryKey(t)));
  const wikt = wiktKey !== undefined ? wiktExact.article(pack.fold(wiktKey), name)
    : wiktLooseKey !== undefined ? wiktLoose.article(dictionaryKey(wiktLooseKey), name) : undefined;
  const entries: Record<string, Article[]> = {};
  if (wrightHit) {
    wrightOf.set(key, wrightHit);
    entries.wright = ordered(wrightHit, lemma);
  }
  if (wikt) entries.wikt = wikt;
  if (Object.keys(entries).length) records.set(key, { entries });
  if (name) continue;
  if (wrightHit) coverage.wright += tokens;
  else if (wikt) coverage.wikt += tokens;
  else {
    coverage.none += tokens;
    without.set(lemma, tokens);
  }
  if (wrightHit || wikt) coverage.lemmas++;
}
const unusedAliases = Object.keys(ALIASES).filter((lemma) => !usedAliases.has(lemma));
if (unusedAliases.length) throw new Error(`ALIASES that no lemma used: ${unusedAliases.join(", ")}`);
// The words Wright and Wiktionary leave without a meaning, or lack.
const glossary = buildGlossary(
  readGlossaryJsonl(join(import.meta.dir, "data", "glossary.jsonl")), pack.fold, "nibelungen glossary",
);
for (const [key, { article }] of glossary) {
  records.set(key, { entries: { glossary: [article], ...records.get(key)?.entries } });
}
const nameEntries = nameArticles(NAMES, nibelungen, "gmh", pack.fold);
for (const [key, articles] of nameArticles(PARZIVAL_NAMES, parzivalBooks, "gmh", pack.fold)) {
  nameEntries.set(key, [...nameEntries.get(key) ?? [], ...articles]);
}
for (const [key, articles] of nameEntries) {
  records.set(key, { entries: { names: articles, ...records.get(key)?.entries } });
}
const counted = coverage.wright + coverage.wikt + coverage.none;
const missing = [...without].sort((a, b) => b[1] - a[1]).map(([lemma, n]) => `${lemma} (${n})`);
if (coverage.none > (1 - MIN_COVERAGE) * counted) {
  throw new Error(`${coverage.none} of ${counted} words have no dictionary entry: ${missing.slice(0, 60).join(", ")}`);
}

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
for (const work of works) await outputs.writeWork(work);
for (const work of works) console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
await outputs.writeShards("lex", records);
// The lexicon's gloss is the word panel's: Wright's first meaning (not its labels), else Wiktionary's. Lemmas that share
// a record (sin, sîn) each take their own article first.
await concordance.write(outputs, (lemma, morph) => {
  const lines = [NAMES, PARZIVAL_NAMES].flatMap((names) => Object.hasOwn(names, lemma) ? [names[lemma]!] : []);
  if (lines.length) return [...new Set(lines.map(identification))].join("; ");
  const key = pack.fold(lemma);
  const own = glossary.get(key);
  if (own) return glossFor(own, parseMorph(morph).upos);
  const record = records.get(key);
  const entries = wrightOf.get(key);
  const hit = entries ? { entries: { ...record!.entries, wright: ordered(entries, lemma) } } : record;
  return briefGlossFor(pack, hit, { lemma, morph });
});

const percent = (n: number, of: number) => `${((100 * n) / of).toFixed(2)}%`;
console.log(`Parzival words ${parzivalWords.length}`);
console.log(`words ${words.length}; two readings ${[...readings.values()].filter((r) => r.length > 1).length}; ` +
  `a malformed tag replaced by the other pass's ${malformed}; labelled morphologies ${labelled.size}`);
console.log(`lemmas by rule: ${Object.entries(ruleCounts).map(([rule, n]) => `${rule} ${n}`).join(", ")}; ` +
  `written forms as lemmas: ${[...asForm].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([f, n]) => `${f} (${n})`).join(", ")}`);
console.log(`words that are not names: ${counted}; Wright ${coverage.wright} (${percent(coverage.wright, counted)}), ` +
  `Wiktionary only ${coverage.wikt}, neither ${coverage.none} (${percent(coverage.none, counted)}): ` +
  `${missing.slice(0, 40).join(", ")}`);
console.log(`lemmas ${lemmas.size}, with a dictionary record ${records.size}; concordance lemmas ${concordance.size}`);
