// The Persian reader's CoNLL-U (the Shahnameh's couplets and the House of Wisdom's lines) on its way to the page: each
// written word is a piece with one analysis per word in it, and every lemma is counted, so that once all the works are
// annotated `dictionary` can give each lemma its Steingass and Wiktionary entries.
import { join } from "node:path";
import { pack } from "../../../../../packs/fas";
import { Steingass } from "../../../../../packs/fas/build/steingass";
import { fold } from "../../../../../packs/fas/spelling";
import type { AnalysisTable } from "../../../../../scripts/core/analyses";
import { readPinned } from "../../../../../scripts/core/pins";
import type { Piece } from "../../../../../scripts/core/types";
import { Wiktionary } from "../../../../../scripts/core/wiktionary";
import type { Article, DictHit } from "../../../../../src/lib/dict";
import { formatMorph, parseMorph } from "../../../../../src/lib/morph";
import { CACHE, WIKTIONARY } from "../fetch";
import { DERIVED, WIKTIONARY_SHA } from "../sources";
import { STEINGASS_ALIASES } from "./aliases";
import type { CoupletAnnotation } from "./conllu";

/**
 * Share of the words that are not names whose lemma must have a Steingass or Wiktionary entry: a floor under the
 * measured figure (printed below), which fails a build whose dictionaries were made for other lemmas.
 */
const MIN_COVERAGE = 0.99;

export class Annotator {
  /** Written words so far, those of them that join several words, and the morphologies seen. */
  written = 0;
  multiword = 0;
  readonly labelled = new Set<string>();
  /** Lemma → its word classes and its words. */
  private readonly lemmas = new Map<string, { classes: Set<string>; tokens: number }>();
  /** A lemma without its zero-width non-joiners → the lemma. */
  private readonly spellings = new Map<string, string>();

  /**
   * A sentence as pieces: its written words, and the spaces, marks and hemistich break " ... " between them, vocalized
   * where the annotation is.
   */
  pieces(annotation: CoupletAnnotation, table: AnalysisTable): Piece[] {
    const out: Piece[] = [];
    const text = (s: string) => {
      if (typeof out.at(-1) === "string") out[out.length - 1] += s;
      else out.push(s);
    };
    annotation.surfaces.forEach((surface, i) => {
      if (i && annotation.surfaces[i - 1]!.spaceAfter) text(" ");
      const shown = surface.vocalized ?? surface.form;
      if (!surface.words.length) return text(shown);
      this.written++;
      if (surface.words.length > 1) this.multiword++;
      out.push([shown, surface.words.map((word) => {
        const morph = formatMorph(parseMorph(word.feats ? `${word.upos} ${word.feats}` : word.upos));
        if (!this.labelled.has(morph)) {
          pack.describeMorph(morph); // Throws on any word class, feature or value without an English label.
          this.labelled.add(morph);
        }
        const entry = this.lemmas.get(word.lemma) ?? { classes: new Set<string>(), tokens: 0 };
        entry.classes.add(word.upos);
        entry.tokens++;
        this.lemmas.set(word.lemma, entry);
        // One word, one spelling: a lemma written once with a joiner and once without would split its lexicon entry.
        const plain = word.lemma.replace(/\u200c/gu, "");
        if ((this.spellings.get(plain) ?? word.lemma) !== word.lemma) throw new Error(`${annotation.where}: the lemma ${word.lemma} is spelt ${this.spellings.get(plain)} elsewhere`);
        this.spellings.set(plain, word.lemma);
        return table.add(surface.words.length > 1 ? [word.lemma, morph, "e", word.vocalized ?? word.form] : [word.lemma, morph, "e"]);
      })]);
    });
    const rebuilt = out.map((piece) => (typeof piece === "string" ? piece : piece[0])).join("");
    if (rebuilt !== (annotation.vocalized ?? annotation.text)) throw new Error(`${annotation.where}: the pieces rebuild ${JSON.stringify(rebuilt)}`);
    return out;
  }

  /** The dictionary records and concordance glosses of every lemma annotated, and the coverage figures. */
  async dictionary(): Promise<{ records: Map<string, DictHit>; glossFor: (lemma: string, morph: string) => string; summary: string[] }> {
    const lemmas = this.lemmas;
    const steingass = new Steingass(join(CACHE, DERIVED.steingass));
    const wiktLines = (await readPinned(WIKTIONARY, WIKTIONARY_SHA, "data/wiktionary.jsonl")).split("\n").filter(Boolean);
    const isName = (line: string): boolean => {
      const entry: { pos: string } = JSON.parse(line); // a line of the pinned extract
      return entry.pos === "name";
    };
    // Wiktionary's names (نامور is also Namur) stand only for names, and its common words for the rest.
    const wiktNames = new Wiktionary(wiktLines.filter(isName).join("\n"), { fold, lemmasOnly: true });
    const wiktCommon = new Wiktionary(wiktLines.filter((line) => !isName(line)).join("\n"), { fold, lemmasOnly: true });

    const usedAliases = new Set<string>();
    const plainText = (html: string) => html.replace(/<[^>]+>/gu, "").replace(/&amp;/gu, "&").replace(/&lt;/gu, "<").replace(/&gt;/gu, ">");

    /** A lemma's Steingass articles. An aliased entry is shown under the lemma: the scrape's headword may be a typing error. */
    function steingassArticles(lemma: string): Article[] {
      if (!Object.hasOwn(STEINGASS_ALIASES, lemma)) return steingass.lookup(lemma).map((entry) => entry.article);
      usedAliases.add(lemma);
      return STEINGASS_ALIASES[lemma]!.map((id) => ({ ...steingass.entry(id).article, head: lemma }));
    }

    /** Does Steingass have the word, by spelling or alias? */
    const inSteingass = (word: string) => Object.hasOwn(STEINGASS_ALIASES, word) || steingass.lookup(word).length > 0;

    /**
     * A compound no dictionary has, as two words Steingass has: split at its zero-width non-joiner when that gives two,
     * else where most parts are lemmas of the reader, then where the shorter part is longest (پر + شتاب, not پرش + تاب;
     * شمشیر + گیر, not شم + شیرگیر), each part of two letters at least.
     */
    function compoundParts(lemma: string): [string, string] | undefined {
      const halves = lemma.split("\u200c");
      if (halves.length === 2 && halves.every(inSteingass)) return [halves[0]!, halves[1]!];
      const plain = halves.join("");
      let best: [string, string] | undefined;
      let bestScore = 0;
      for (let at = 2; at <= plain.length - 2; at++) {
        const parts: [string, string] = [plain.slice(0, at), plain.slice(at)];
        const score = parts.filter((part) => lemmas.has(part)).length * 100 + Math.min(at, plain.length - at);
        if (score > bestScore && parts.every(inSteingass)) [best, bestScore] = [parts, score];
      }
      return best;
    }

    /** The parts of the compounds shown by their parts, by lemma. */
    const compounds = new Map<string, [string, string]>();

    /**
     * The lexicon's gloss: Wiktionary's first, from an entry spelt as the lemma when one is (آز "greed" and از "from" share
     * a key), else the start of Steingass's first article. A compound shown by its parts is glossed by naming them
     * (پر + اندیشه): Steingass's first definition of a part is often another homograph's (کوه "A window").
     */
    function gloss(lemma: string, name: boolean, upos?: string): string {
      const parts = compounds.get(lemma);
      if (parts) return parts.join(" + ");
      const entries = (name ? wiktNames : wiktCommon).entries(fold(lemma), name, upos);
      const wikt = (entries.find((entry) => entry.head === lemma) ?? entries[0])?.glosses[0];
      return wikt ?? plainText(steingassArticles(lemma)[0]?.sections[0]?.text ?? "").split(/[;—]/u)[0]!.trim();
    }

    // One record per key (the fold of a lemma), with the entries of every lemma that has it.
    const records = new Map<string, DictHit>();
    const coverage = { steingass: 0, wikt: 0, parts: 0, none: 0, names: 0 };
    const without = new Map<string, number>();
    for (const [lemma, { classes, tokens }] of lemmas) {
      const key = fold(lemma);
      const stArticles = steingassArticles(lemma);
      const common = [...classes].some((upos) => upos !== "PROPN");
      const wikt = [...common ? wiktCommon.article(key) ?? [] : [], ...classes.has("PROPN") ? wiktNames.article(key) ?? [] : []];
      const hit: DictHit = records.get(key) ?? { entries: {} };
      for (const [id, articles] of [["steingass", stArticles], ["wikt", wikt]] as const) {
        const have = new Set((hit.entries[id] ?? []).map((article) => JSON.stringify(article)));
        const fresh = articles.filter((article) => !have.has(JSON.stringify(article)));
        if (fresh.length) hit.entries[id] = [...hit.entries[id] ?? [], ...fresh];
      }
      if (Object.keys(hit.entries).length) records.set(key, hit);
      if (!common) {
        coverage.names += tokens;
        continue;
      }
      if (stArticles.length) coverage.steingass += tokens;
      else if (wikt.length) coverage.wikt += tokens;
      else {
        const parts = compoundParts(lemma);
        if (!parts) {
          coverage.none += tokens;
          without.set(lemma, tokens);
          continue;
        }
        compounds.set(lemma, parts);
        records.set(key, { ...hit, parts });
        // Each part needs a record of its own, which the word panel reads for the part's first definition.
        for (const part of parts) {
          const partHit: DictHit = records.get(fold(part)) ?? { entries: {} };
          if (partHit.entries.steingass?.length) continue;
          records.set(fold(part), { ...partHit, entries: { ...partHit.entries, steingass: steingassArticles(part) } });
        }
        coverage.parts += tokens;
      }
    }
    const unusedAliases = Object.keys(STEINGASS_ALIASES).filter((lemma) => !usedAliases.has(lemma));
    if (unusedAliases.length) throw new Error(`STEINGASS_ALIASES that no lemma uses: ${unusedAliases.join(", ")}`);
    const counted = coverage.steingass + coverage.wikt + coverage.parts + coverage.none;
    const missing = [...without].sort((a, b) => b[1] - a[1]).map(([lemma, n]) => `${lemma} (${n})`);
    if (coverage.none > (1 - MIN_COVERAGE) * counted) {
      throw new Error(`${coverage.none} of ${counted} words that are not names have no dictionary entry: ${missing.slice(0, 60).join(", ")}`);
    }

    const percent = (n: number, of: number) => `${((100 * n) / of).toFixed(2)}%`;
    const summary = [
      `words that are not names: ${counted}; Steingass ${coverage.steingass} (${percent(coverage.steingass, counted)}), ` +
        `Wiktionary only ${coverage.wikt}, by their parts only ${coverage.parts}, ` +
        `neither ${coverage.none} (${percent(coverage.none, counted)}): ${missing.slice(0, 40).join(", ")}`,
      `names: ${coverage.names} words; lemmas ${lemmas.size}, with a dictionary record ${records.size}`,
    ];
    return {
      records,
      glossFor: (lemma, morph) => {
        const upos = parseMorph(morph).upos;
        return gloss(lemma, upos === "PROPN", upos);
      },
      summary,
    };
  }
}
