import { btKey, macronize, type BtDictionary } from "../../../../packs/ang/build/bt";
import type { Wiktionary } from "../../../../packs/ang/build/wiktionary";
import { fold } from "../../../../packs/ang/spelling";
import type { Analysis } from "../../../../scripts/core/types";
import type { DictHit } from "../../../../src/lib/dict";
import { funeralReading } from "./beowulf-funeral";
import { normalizeBeowulf, type BeowulfGlossary } from "./beowulf-glossary";

interface OverrideFile {
  path: string;
  text: string;
}

interface AnnotatedWord {
  analyses: Analysis[];
  gloss?: string;
}

export interface BeowulfWords {
  line(id: string, surfaces: readonly string[]): (AnnotatedWord | undefined)[];
  finish(): void;
  records: Map<string, DictHit>;
}

interface Override extends AnnotatedWord {
  surface: string;
  origin: string;
}

const LEMMA = /^\p{L}[\p{L}\p{M}]*(?:[-’']\p{L}[\p{L}\p{M}]*)*$/u;
const MORPH = /^(?:ADJ|ADP|ADV|AUX|CCONJ|DET|INTJ|NOUN|NUM|PART|PRON|PROPN|SCONJ|VERB)(?: [A-Z][A-Za-z]*(?:\[[a-z]+\])?=[A-Za-z0-9]+(?:,[A-Za-z0-9]+)*(?:\|[A-Z][A-Za-z]*(?:\[[a-z]+\])?=[A-Za-z0-9]+(?:,[A-Za-z0-9]+)*)*)?$/u;
const ORDINAL = /^[1-9]\d*$/u;

function readOverrides(files: readonly OverrideFile[]): Map<string, Override> {
  const overrides = new Map<string, Override>();
  for (const { path, text } of files) {
    for (const [idx, raw] of text.split(/\r?\n/u).entries()) {
      if (!raw.trim() || raw.startsWith("#")) continue;
      const origin = `${path}:${idx + 1}`;
      const [line = "", ordinal = "", surface = "", lemma = "", morph = "", gloss = "", segment, ...extra] = raw.split("\t");
      if (!ORDINAL.test(line) || !ORDINAL.test(ordinal) || (!LEMMA.test(surface) && surface !== "&")
        || !LEMMA.test(lemma) || !MORPH.test(morph) || (segment !== undefined && !LEMMA.test(segment)) || extra.length) {
        throw new Error(`${origin}: malformed Beowulf override; expected line, word, surface, lemma, morphology, optional gloss and segment`);
      }
      const key = `${line}:${ordinal}`;
      const analysis: Analysis = segment === undefined ? [lemma, morph, "e"] : [lemma, morph, "e", segment];
      const existing = overrides.get(key);
      if (!existing) {
        overrides.set(key, { surface, origin, analyses: [analysis], ...(gloss ? { gloss } : {}) });
        continue;
      }
      if (!segment || !existing.analyses[0]?.[3] || surface !== existing.surface || (gloss && existing.gloss && gloss !== existing.gloss)) {
        throw new Error(`${origin}: conflicting Beowulf override for ${key} (first at ${existing.origin})`);
      }
      if (gloss) existing.gloss = gloss;
      existing.analyses.push(analysis);
    }
  }
  for (const [key, { surface, origin, analyses }] of overrides) {
    if (analyses[0]?.[3] && (analyses.length < 2 || analyses.map((analysis) => analysis[3]).join("") !== surface)) {
      throw new Error(`${origin}: Beowulf override ${key} segments must join to ${JSON.stringify(surface)}`);
    }
  }
  return overrides;
}

/** Slade's aé is long æ. C/g dots don't mark length. */
const display = (word: string): string => macronize(word.normalize("NFC")
  .replace(/aé/gu, "ǣ").replace(/A[éÉ]/gu, "Ǣ").normalize("NFD").replace(/\u0307/gu, ""));
const lengthKey = (word: string): string => display(word).toLowerCase().replace(/ð/gu, "þ")
  .replace(/ƿ/gu, "w").replace(/ȝ/gu, "g").replace(/-/gu, "").replace(/’/gu, "'");

const WIKT_POS: Readonly<Record<string, readonly string[]>> = {
  ADJ: ["adj"], ADP: ["prep", "postp"], ADV: ["adv"], AUX: ["verb"], CCONJ: ["conj"], DET: ["det", "article", "pron"],
  INTJ: ["intj"], NOUN: ["noun"], NUM: ["num"], PART: ["particle"], PRON: ["pron"], PROPN: ["name", "noun"],
  SCONJ: ["conj"], VERB: ["verb"],
};

export function createBeowulfWords(
  glossary: BeowulfGlossary,
  overrideFiles: readonly OverrideFile[],
  bt: BtDictionary,
  wikt: Wiktionary,
): BeowulfWords {
  const overrides = readOverrides(overrideFiles);
  const records = new Map<string, DictHit>();
  const problems: string[] = [];

  function canonicalLemma(lemma: string, morph: string, surface: string): string {
    const shown = display(lemma);
    const length = lengthKey(shown);
    const spelling = fold(length);
    const upos = morph.split(" ", 1)[0]!;
    const name = upos === "PROPN";
    const heads = new Map<string, string>();
    function add(head: string): void {
      const form = lengthKey(head);
      // The glossary identifies the lexeme. Dictionary redirects must not replace it with a different word.
      if (LEMMA.test(head) && /^\p{Lu}/u.test(head) === name && fold(form) === spelling && !heads.has(form)) {
        heads.set(form, display(head));
      }
    }
    for (const article of bt.article(btKey(shown))?.articles ?? []) {
      if (article.sections.some(({ classes }) => classes?.includes(upos))) add(article.head);
    }
    const positions = WIKT_POS[upos];
    if (positions) for (const entry of wikt.entries(fold(shown), name)) if (positions.includes(entry.pos)) add(entry.head);

    if (length !== spelling) return heads.get(length) ?? shown;
    const written = lengthKey(surface);
    const attested = heads.get(written);
    if (attested) return attested;
    if (written !== spelling && fold(written) === spelling) return shown;
    // An unmarked dictionary head is not evidence against a distinct long-vowel homograph, or vice versa.
    return heads.size === 1 ? heads.values().next().value! : shown;
  }

  function register(lemma: string, btSpelling?: string): void {
    const key = fold(lemma);
    const prior = records.get(key);
    if (prior && (!btSpelling || prior.entries.bt)) return;
    const btHit = bt.article(btKey(btSpelling ?? lemma));
    const wiktHit = prior?.entries.wikt ?? wikt.article(key);
    const via = btHit?.via ?? (btSpelling ? btHit?.articles[0]?.head : undefined);
    if (btHit || wiktHit) records.set(key, {
      entries: { ...(btHit ? { bt: btHit.articles } : {}), ...(wiktHit ? { wikt: wiktHit } : {}) },
      ...(via ? { via } : {}),
    });
  }

  function line(id: string, surfaces: readonly string[]): (AnnotatedWord | undefined)[] {
    const forms = surfaces.map((surface) => normalizeBeowulf(surface === "&" ? "ond" : surface));
    const repeated = new Set<string>();
    const seen = new Set<string>();
    for (const form of forms) {
      if (seen.has(form)) repeated.add(form);
      else seen.add(form);
    }
    return surfaces.map((surface, i) => {
      const key = `${id}:${i + 1}`;
      const where = `${key} ${JSON.stringify(surface)}`;
      const override = overrides.get(key);
      const funeral = funeralReading(id, surface);
      if (override) {
        overrides.delete(key);
        if (surface !== override.surface) {
          problems.push(`${where}: ${override.origin} expects ${JSON.stringify(override.surface)}`);
        } else if (funeral) {
          problems.push(`${where}: ${override.origin} duplicates the preserved funeral reading`);
        } else {
          for (const [lemma] of override.analyses) register(lemma);
          return override;
        }
      }
      if (funeral) {
        register(funeral.lemma, fold(funeral.lemma) === "nalæs" ? "nealles" : undefined);
        return { analyses: [[funeral.lemma, funeral.morph, "e"]], gloss: funeral.gloss };
      }
      if (override) return undefined;
      const form = forms[i]!;
      const choices = glossary.get(`${id}:${form}`);
      if (repeated.has(form)) {
        problems.push(`${where}: repeated form in Slade's line; needs an occurrence override`);
      } else if (!choices?.length) {
        problems.push(`${where}: no contextual glossary reading`);
      } else if (choices.length > 1) {
        problems.push(`${where}: ${choices.length} contextual glossary readings (${choices.map(({ lemma, morph }) => `${lemma} [${morph}]`).join("; ")})`);
      } else {
        const { lemma, morph } = choices[0]!;
        if (LEMMA.test(lemma) && MORPH.test(morph)) {
          const canonical = canonicalLemma(lemma, morph, surface);
          register(canonical);
          return { analyses: [[canonical, morph, "e"]] };
        }
        problems.push(`${where}: malformed contextual glossary reading (${lemma} [${morph}])`);
      }
      return undefined;
    });
  }

  function finish(): void {
    for (const [key, { origin, surface }] of overrides) {
      problems.push(`${key} ${JSON.stringify(surface)}: unused override at ${origin}`);
    }
    if (problems.length) throw new Error(`Beowulf annotation: ${problems.length} problem(s)\n${problems.join("\n")}`);
  }

  return { line, finish, records };
}
