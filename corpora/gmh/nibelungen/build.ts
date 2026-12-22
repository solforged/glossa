// Builds the Nibelungenlied edition into generated/nibelungen/. Run `READER=nibelungen bun run fetch` first.
// A work per adventure and a row per stanza: MHDBDB's text of manuscript B with its lemmas, the grammar of
// data/tags.tsv (lib/lemmas.ts gives the words MHDBDB leaves unlemmatized a lemma), and Needler's stanza of the same
// number. Every word's dictionary record holds Wright's glossary entry and Wiktionary's, found by the lemma, its
// alias (lib/lemmas.ts ALIASES) or its loose key.
import { join } from "node:path";
import { pack } from "../../../packs/gmh";
import { hitsMorph } from "../../../packs/gmh/build/hits";
import { parseWright, spellings } from "../../../packs/gmh/build/wright";
import type { Article, DictHit } from "../../../src/lib/dict";
import { briefGlossFor } from "../../../src/lib/entry-html";
import { parseMorph } from "../../../src/lib/morph";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../scripts/core/types";
import { Wiktionary } from "../../../scripts/core/wiktionary";
import { CACHE, dictionaryKey, TAGS, WIKTIONARY } from "./fetch";
import { ALIASES, LEMMAS, personalLemma } from "./lib/lemmas";
import { parseLexicon, parseStanzas, type MhdbdbWord } from "./lib/mhdbdb";
import { parseNeedler } from "./lib/needler";
import { NAMES } from "./names";
import { ADVENTURES, site } from "./site";
import { identification, nameArticles } from "../../../scripts/core/names";

/** Share of the words that are not names whose lemma must have a Wright or Wiktionary entry. */
const MIN_COVERAGE = 0.94;

const read = (rel: string) => Bun.file(join(CACHE, rel)).text();
const stanzas = parseStanzas(await read("NLB.tei.xml"));
const lexicon = parseLexicon(await read("lexicon.xml"));
const adventures = parseNeedler(await read("needler.txt"));

// The tags: a line per stanza, "n<TAB>tag tag …", a tag per word, "a/b" where the two passes differ.
const tagLines = (await Bun.file(TAGS).text()).trimEnd().split("\n").map((line) => line.split("\t"));
const tagsOf = new Map(tagLines.map(([n, tags]) => [Number(n), tags!.split(" ").map((tag) => tag.split("/"))]));
if (stanzas.length !== 2379 || tagsOf.size !== stanzas.length) throw new Error(`${stanzas.length} stanzas, ${tagsOf.size} tagged`);
if (adventures.length !== site.works.length) throw new Error(`Needler has ${adventures.length} adventures`);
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

const works: Work[] = adventures.map((adventure, a) => {
  const analyses = new AnalysisTable();
  const notes: Record<string, string> = {};
  const rows: Row[] = adventure.stanzas.map((english, s) => {
    const stanza = stanzaOf.get(english.n)!;
    // MHDBDB's text is in lower case: a stanza's first word, a sentence's and a name take their capital.
    let sentence = true;
    const lines: Piece[][] = stanza.lines.map((items) => {
      const line: Piece[] = [];
      let glued = true;
      for (const item of items) {
        if (item.kind === "pc") {
          const text = QUOTES[item.text] ?? item.text;
          if (/^[.!?]$/u.test(text)) sentence = true;
          if (item.join === "left") line.push(text);
          else {
            if (!glued) line.push(" ");
            line.push(text);
            glued = true;
          }
          continue;
        }
        // A reading's possessor follows from its lemma, which may follow from its tag.
        let name = false;
        const ids = readings.get(item.id)!.map(([tag, base]) => {
          const lemma = lemmaOf(item, base);
          const morph = hitsMorph(tag, lemma)!;
          if (!labelled.has(morph)) {
            pack.describeMorph(morph); // Throws on any word class, feature or value without an English label.
            labelled.add(morph);
          }
          const capital = /^\p{Lu}/u.test(lemma);
          name ||= capital;
          const key = pack.fold(lemma);
          const entry = lemmas.get(key) ?? { lemma, name: capital || upos(morph) === "PROPN", tokens: 0 };
          entry.tokens++;
          lemmas.set(key, entry);
          return analyses.add([lemma, morph, "e"]);
        });
        if (!glued) line.push(" ");
        line.push([name || sentence ? item.form[0]!.toUpperCase() + item.form.slice(1) : item.form, ids]);
        sentence = false;
        glued = false;
      }
      // Adjacent strings as one.
      return line.reduce<Piece[]>((out, piece) => {
        if (typeof piece === "string" && typeof out.at(-1) === "string") out[out.length - 1] += piece;
        else out.push(piece);
        return out;
      }, []);
    });
    const noteKeys = english.notes.map((note, i) => {
      const key = `n${english.n}-${i + 1}`;
      notes[key] = `<p>${note}</p>`;
      return key;
    });
    const en: TextUnit[] = [
      ...s ? [] : [{ key: `h${adventure.n}`, kind: "head" as const, lines: [ADVENTURES[a]![0]] }],
      { key: `en${english.n}`, kind: "stanza", lines: english.lines, ...noteKeys.length ? { notes: noteKeys } : {} },
    ];
    const gmh: SourceUnit[] = [{ key: `s${english.n}`, kind: "stanza", lines }];
    return { id: `${a + 1}.${english.n}`, sides: { gmh, en } };
  });
  return { slug: site.works[a]!.slug, rows, analyses: analyses.list, notes };
});

const unusedLemmas = Object.keys(LEMMAS).filter((form) => !usedLemmas.has(form));
if (unusedLemmas.length) throw new Error(`LEMMAS that no word used: ${unusedLemmas.join(", ")}`);

// Dictionary records: Wright's entries by every spelling of their headwords, Wiktionary's; each by the fold and by the
// loose key.
const wright = parseWright(await read("wright.txt"));
const wrightBy = (key: (word: string) => string) => {
  const index = new Map<string, Article[]>();
  for (const entry of wright) {
    for (const spelling of new Set(entry.heads.flatMap(spellings).map(key))) {
      index.set(spelling, [...index.get(spelling) ?? [], entry.article]);
    }
  }
  return index;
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
const coverage = { wright: 0, wikt: 0, none: 0, lemmas: 0 };
const without = new Map<string, number>();
const glosses = new Map<string, string>();
for (const [key, { lemma, name, tokens }] of lemmas) {
  if (Object.hasOwn(ALIASES, lemma)) usedAliases.add(lemma);
  const tries = lookups(lemma);
  const wrightHit = tries.map((t) => wrightExact.get(pack.fold(t))).find(Boolean)
    ?? tries.map((t) => wrightLoose.get(dictionaryKey(t))).find(Boolean);
  const wiktKey = tries.find((t) => wiktExact.has(pack.fold(t)));
  const wiktLooseKey = tries.find((t) => wiktLoose.has(dictionaryKey(t)));
  const wikt = wiktKey !== undefined ? wiktExact.article(pack.fold(wiktKey), name)
    : wiktLooseKey !== undefined ? wiktLoose.article(dictionaryKey(wiktLooseKey), name) : undefined;
  const entries: Record<string, Article[]> = {};
  if (wrightHit) entries.wright = wrightHit;
  if (wikt) entries.wikt = wikt;
  if (Object.keys(entries).length) records.set(key, { entries });
  // The lexicon's gloss is the word panel's: Wright's first meaning (not its labels and paragraph numbers), else Wiktionary's.
  glosses.set(key, briefGlossFor(pack, records.get(key), { lemma }));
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
for (const [key, articles] of nameArticles(NAMES, works, "gmh", pack.fold)) {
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
await concordance.write(outputs, (lemma) => Object.hasOwn(NAMES, lemma)
  ? identification(NAMES[lemma]!) : glosses.get(pack.fold(lemma)) ?? "");

const percent = (n: number, of: number) => `${((100 * n) / of).toFixed(2)}%`;
console.log(`words ${words.length}; two readings ${[...readings.values()].filter((r) => r.length > 1).length}; ` +
  `a malformed tag replaced by the other pass's ${malformed}; labelled morphologies ${labelled.size}`);
console.log(`lemmas by rule: ${Object.entries(ruleCounts).map(([rule, n]) => `${rule} ${n}`).join(", ")}; ` +
  `written forms as lemmas: ${[...asForm].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([f, n]) => `${f} (${n})`).join(", ")}`);
console.log(`words that are not names: ${counted}; Wright ${coverage.wright} (${percent(coverage.wright, counted)}), ` +
  `Wiktionary only ${coverage.wikt}, neither ${coverage.none} (${percent(coverage.none, counted)}): ` +
  `${missing.slice(0, 40).join(", ")}`);
console.log(`lemmas ${lemmas.size}, with a dictionary record ${records.size}; concordance lemmas ${concordance.size}`);
