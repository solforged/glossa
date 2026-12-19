// Audits the English of the scholarship texts against the German they translate: every row and footnote has English
// of a plausible length (a dropped clause shows as a short row), and wherever a term of its collection's termbase
// (data/terms/<collection>.tsv) occurs in the German of a row, one of its fixed renderings occurs in the English of that row.
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pack } from "../../../packs/deu";
import { UDPIPE } from "../../../packs/deu/build/udpipe";
import {
  alphaWords,
  ALTERTUM_MIN_RATIO,
  ALTERTUM_MIN_RATIO_WORDS,
  GERMAN_MAX_RATIO,
} from "../../../scripts/audit-translations";
import { parseConlluUnit, type Sentence } from "../../../scripts/core/conllu";
import { hasReadable, readTextSync } from "../../../scripts/core/pins";
import { parseSourceTsv, parseTsvMap } from "../../../scripts/core/source-tsv";
import { normalizeLemma } from "./lib/lemmas";
import { loadVolume } from "./meyer/volume";
import { site } from "./site";
import { WORK_SLUGS } from "./sources";

const DATA = join(import.meta.dir, "data");
const HAS_CONLLU = WORK_SLUGS.some((slug) => hasReadable(join(DATA, "conllu", `${slug}.conllu`)));
const read = (...path: string[]) => readFileSync(join(DATA, ...path), "utf8");
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

type Termbase = Map<string, { renderings: string[]; patterns: RegExp[] }>;

/** Collection id → German lemma (folded) → word-boundary regexes for its allowed English renderings. */
const TERMS = new Map(site.collections.map((c): [string, Termbase] => [c.id, new Map(
  read("terms", `${c.id}.tsv`).split("\n").filter((l) => l && !l.startsWith("#")).map((line) => {
    const [de, en] = line.split("\t");
    const renderings = en!.split("|").map((r) => r.toLowerCase());
    const patterns = renderings.map((r) => new RegExp(`(?<!\\p{L})${escapeRegex(r)}(?!\\p{L})`, "u"));
    return [pack.fold(de!), { renderings, patterns }] as const;
  }),
)]));

function readNotes(slug: string): [string, string, string][] {
  const path = join(DATA, "notes", `${slug}.tsv`);
  if (!existsSync(path)) return [];
  return [...parseTsvMap(readFileSync(path, "utf8"), `notes/${slug}.tsv`)].map(([id, value]) => {
    const [de = "", en = ""] = value.split("\t");
    return [id, de, en];
  });
}

function checkTerms(terms: Termbase, id: string, lemmas: Iterable<string>, enText: string, misses: string[]): void {
  const en = enText.toLowerCase();
  for (const lemma of lemmas) {
    const entry = terms.get(lemma);
    if (entry && !entry.patterns.some((re) => re.test(en))) {
      misses.push(`${id}: ${lemma} → ${entry.renderings.join(" | ")}`);
    }
  }
}

// Meyer's notes are ordinary annotated blocks, not separate per-work footnotes.
const meyerPath = join(DATA, "conllu", "meyer.conllu");
test.skipIf(!hasReadable(meyerPath))("Meyer and Dümichen keep the termbase renderings across both paginations", () => {
  const { rows } = loadVolume();
  const tagged = parseConlluUnit(readTextSync(meyerPath), "meyer", UDPIPE);
  const misses: string[] = [];
  for (const { par, sentences } of tagged) {
    const { id, en } = rows[par - 1]!;
    checkTerms(TERMS.get("meyer")!, id, paragraphLemmas(sentences), en, misses);
  }
  expect(misses).toEqual([]);
});

function paragraphLemmas(sentences: readonly Sentence[]): Set<string> {
  const found = new Set<string>();
  for (const sentence of sentences) {
    for (const surface of sentence.surfaces) {
      for (const w of surface.words) found.add(pack.fold(normalizeLemma(w.lemma, w.form)));
    }
  }
  return found;
}

describe.each(WORK_SLUGS.map((slug) => [slug]))("%s", (slug) => {
  const source = parseSourceTsv(read("de", `${slug}.tsv`), `de/${slug}.tsv`);
  const english = parseTsvMap(read("en", `${slug}.tsv`), `en/${slug}.tsv`);
  const notes = readNotes(slug);
  const terms = TERMS.get(site.works.find((w) => w.slug === slug)!.collection!)!;

  test("every row's and footnote's English is of a plausible length", () => {
    const off = source.paragraphs.flatMap((p) => {
      const de = alphaWords(p.text);
      const en = alphaWords((english.get(String(p.par)) ?? "").replace(/\{\d+-(?:\d+|\*+)\}/gu, ""));
      // Short rows (a dateline, a sentence across a page break) vary too much to judge.
      return de >= ALTERTUM_MIN_RATIO_WORDS && (en / de < ALTERTUM_MIN_RATIO || en / de > GERMAN_MAX_RATIO)
        ? [`${p.rowId}: ${de} German words, ${en} English`]
        : [];
    });
    for (const [id, deText, enText] of notes) {
      const de = alphaWords(deText);
      const en = alphaWords(enText);
      if (de >= ALTERTUM_MIN_RATIO_WORDS && (en / de < ALTERTUM_MIN_RATIO || en / de > GERMAN_MAX_RATIO)) {
        off.push(`note ${id}: ${de} German words, ${en} English`);
      }
    }
    expect(off).toEqual([]);
  });

  test.skipIf(!HAS_CONLLU)("the German terms of the termbase keep their English renderings", () => {
    const conllu = new Map(parseConlluUnit(readTextSync(join(DATA, "conllu", `${slug}.conllu`)), slug, UDPIPE).map((p) => [p.par, p]));
    const misses: string[] = [];
    for (const p of source.paragraphs) {
      const found = paragraphLemmas(conllu.get(p.par)?.sentences ?? []);
      checkTerms(terms, p.rowId, found, english.get(String(p.par)) ?? "", misses);
    }
    for (const [id, deText, enText] of notes) {
      const found = new Set<string>();
      for (const token of deText.match(/\p{L}+/gu) ?? []) {
        found.add(pack.fold(normalizeLemma(token, token)));
      }
      checkTerms(terms, `note ${id}`, found, enText, misses);
    }
    expect(misses).toEqual([]);
  });
});
