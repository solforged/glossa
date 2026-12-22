import { btKey, btLemma, btMeaning, type BtDictionary } from "../../../../packs/ang/build/bt";
import type { Wiktionary } from "../../../../packs/ang/build/wiktionary";
import { fold } from "../../../../packs/ang/spelling";
import { identification, nameSense } from "../../../../scripts/core/names";
import { mergeDictRecords } from "../../../../scripts/core/pack";
import type { Work } from "../../../../scripts/core/types";
import type { Article, ArticleSection, DictHit } from "../../../../src/lib/dict";
import { parseMorph } from "../../../../src/lib/morph";

interface LexiconFile {
  path: string;
  text: string;
  /** The prose quotation file contains X entries only; the native files cannot cover them. */
  foreign?: true;
}

interface WorkDictionary {
  attested: ReadonlyMap<string, ReadonlyMap<string, readonly string[]>>;
  editorial: ReadonlyMap<string, ReadonlySet<string>>;
  gloss(lemma: string, upos: string, work?: string): string | undefined;
}

// The labels emitted by Wiktionary's article builder, which does not attach UPOS classes.
const WIKT_CLASSES: Readonly<Record<string, readonly string[]>> = {
  noun: ["NOUN", "PROPN"], "proper noun": ["PROPN"], adjective: ["ADJ"], adverb: ["ADV"],
  verb: ["VERB", "AUX"], preposition: ["ADP"], postposition: ["ADP"], conjunction: ["CCONJ", "SCONJ"],
  pronoun: ["PRON", "DET"], determiner: ["DET"], article: ["DET"], numeral: ["NUM"],
  particle: ["PART"], interjection: ["INTJ"],
};
const CAPITALIZED = /^\p{Lu}/u;
const REFERENCE = /^(?:\[\?\]\s*)?(?:see\s|v\.\s)/iu;
// Only Wiktionary's explicit spelling references are followed, never an inferred headword or an inflection.
const SPELLING_REFERENCE = /^(?:alternative (?:form|spelling)|(?:Northumbrian|Mercian|Anglian|West Saxon) form) of /iu;
const SPELLING_HEAD = /^([\p{L}][\p{L}\p{M}'’ \-]*?)(?: \(.+\)|[,:;] .*)?\.?$/u;
// "plural preterite indicative of …", "strong/weak genitive …": a run of grammatical terms that ends the gloss or
// names another word with "of". One term alone ("second", "strong", "present") is a meaning.
const GRAMMAR = "(?:strong|weak|nominative|accusative|genitive|dative|instrumental|masculine|feminine|neuter|singular|plural|(?:first|second|third)(?:[- ]person)?|past|present|preterite|indicative|subjunctive|imperative|participle|infinitive|inflected|inflection|comparative|superlative|degree|form)";
const INFLECTION = new RegExp(`^(?:${GRAMMAR}(?:[ /]${GRAMMAR})* of\\b|${GRAMMAR}(?:[ /]${GRAMMAR})+(?:$|[.,:;])|(?:nom|acc|gen|dat|inst|sg|pl|pret|pres|pp)\\.\\s+of\\b)`, "iu");
// "synonym of folgian (“to follow”)" says what the word means in its parenthesis.
const SYNONYM = /^synonym of [^(]+\(“([^”]+)”\)$/iu;
const plain = (html: string): string => html.replace(/<[^>]+>/gu, "").replace(/&lt;/gu, "<").replace(/&gt;/gu, ">")
  .replace(/&amp;/gu, "&").replace(/\s+/gu, " ").trim();
const escape = (text: string): string => text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;");
const reading = (lemma: string, upos: string): string => `${lemma}\t${upos}`;
const substantive = (gloss: string): boolean =>
  /\p{L}/u.test(gloss) && !REFERENCE.test(gloss) && !SPELLING_REFERENCE.test(gloss) && !INFLECTION.test(gloss);

function fitsHead(article: Article, key: string, capitalized: boolean): boolean {
  return CAPITALIZED.test(article.head) === capitalized && (!capitalized || fold(article.head) === key);
}

function btGloss(article: Article, upos?: string): string | undefined {
  for (const section of article.sections) {
    if (upos && section.classes?.length && !section.classes.includes(upos)) continue;
    for (const sense of section.senses ?? []) {
      const gloss = btMeaning(sense.gloss);
      if (substantive(gloss)) return gloss;
    }
  }
}

function* wiktSections(articles: readonly Article[], key: string, upos: string, capitalized: boolean, work: string): Iterable<[Article, ArticleSection]> {
  for (const article of articles) {
    if ((article.works && !article.works.includes(work)) || !fitsHead(article, key, capitalized)) continue;
    for (const section of article.sections) {
      if (WIKT_CLASSES[plain(section.label ?? "")]?.includes(upos)) yield [article, section];
    }
  }
}

interface WiktSense {
  article: Article;
  gloss: string;
}

function wiktSense(articles: readonly Article[], key: string, upos: string, capitalized: boolean, work: string): WiktSense | undefined {
  for (const [article, section] of wiktSections(articles, key, upos, capitalized, work)) {
    for (const sense of section.senses ?? []) {
      // "[with accusative] to take", "to be scared (+genitive)": the government is not part of the meaning.
      const gloss = plain(sense.gloss).replace(/\[[^\]]*\]\s*|\s*\(\+[^()]*\)/gu, "").replace(SYNONYM, "$1");
      if (substantive(gloss)) return { article, gloss };
    }
  }
}

/** Adds local definitions and checks exact lemma/class readings in each work. Each joined segment has its own analysis. */
export function addWorkDictionary(
  id: "beowulf" | "prose",
  works: readonly Pick<Work, "slug" | "analyses">[],
  files: readonly LexiconFile[],
  records: Map<string, DictHit>,
  bt: Pick<BtDictionary, "article">,
  wikt: Pick<Wiktionary, "article">,
): WorkDictionary {
  const prose = id === "prose";
  const label = prose ? "Old English prose" : "Beowulf";
  const attested = new Map<string, Map<string, string[]>>();
  for (const { slug, analyses } of works) for (const [lemma, morph] of analyses) {
    const upos = parseMorph(morph).upos;
    let classes = attested.get(lemma);
    if (!classes) attested.set(lemma, classes = new Map());
    const slugs = classes.get(upos);
    if (!slugs) classes.set(upos, [slug]);
    else if (slugs.at(-1) !== slug) slugs.push(slug);
  }

  const glosses = new Map<string, Map<string, string>>();
  const setGloss = (lemmaReading: string, work: string, gloss: string): void => {
    let byWork = glosses.get(lemmaReading);
    if (!byWork) glosses.set(lemmaReading, byWork = new Map());
    byWork.set(work, gloss);
  };
  const editorial = new Map<string, Set<string>>();
  const additions = new Map<string, DictHit>();
  const add = (key: string, id: string, articles: Article[], via?: string): void => {
    let hit = additions.get(key);
    if (!hit) additions.set(key, hit = { entries: {} });
    const list = hit.entries[id];
    if (list) {
      for (const article of articles) if (!list.includes(article)) list.push(article);
    } else hit.entries[id] = [...articles];
    if (via) hit.via ??= via;
  };
  for (const { path, text, foreign } of files) for (const [index, line] of text.split(/\r?\n/u).entries()) {
    if (!line || line.startsWith("#")) continue;
    const origin = `${path}:${index + 1}`;
    const fields = line.split("\t");
    if (fields.length !== 4 || fields.some((field) => !field.trim() || field !== field.trim())) {
      throw new Error(`${origin}: expected lemma, UPOS, Bosworth–Toller spelling (or -), and definition`);
    }
    const [lemma, upos, alias, definition] = fields as [string, string, string, string];
    const slugs = attested.get(lemma)?.get(upos);
    if (!slugs) throw new Error(`${origin}: no ${label} reading for ${lemma} [${upos}]`);
    if (prose && (foreign === true) !== (upos === "X")) {
      throw new Error(`${origin}: ${lemma} [${upos}] must be in the ${upos === "X" ? "foreign" : "native"} glossary`);
    }
    if (!substantive(definition)) throw new Error(`${origin}: expected a substantive definition for ${lemma} [${upos}]`);
    const lemmaReading = reading(lemma, upos);
    if (glosses.has(lemmaReading)) throw new Error(`${origin}: duplicate ${label} entry for ${lemma} [${upos}]`);
    const key = fold(lemma);
    if (alias !== "-") {
      if (upos === "PROPN") throw new Error(`${origin}: a proper name must not specify a Bosworth–Toller alias`);
      if (foreign) throw new Error(`${origin}: a foreign quotation must not specify a Bosworth–Toller alias`);
      const aliasKey = btKey(alias);
      const capitalized = CAPITALIZED.test(btLemma(alias));
      const hit = bt.article(aliasKey);
      // A capitalized article needs an explicit alias naming that head, not an accidental folded match or redirect.
      const articles = hit?.articles.filter((article) =>
        CAPITALIZED.test(article.head) === capitalized && (!capitalized || btKey(article.head) === aliasKey) && btGloss(article));
      if (!articles?.length) throw new Error(`${origin}: no substantive Bosworth–Toller article for ${alias}`);
      // The alias's actual head is shown alongside existing BT entries without relabeling them.
      const via = records.get(key)?.entries.bt?.length ? undefined : hit?.via ?? articles[0]?.head;
      add(key, "bt", articles, via === lemma ? undefined : via);
    }
    const classes = editorial.get(lemma);
    if (classes) classes.add(upos);
    else editorial.set(lemma, new Set([upos]));
    const name = upos === "PROPN";
    for (const work of slugs) setGloss(lemmaReading, work, name ? identification(definition) : definition);
    const gloss = name ? nameSense(definition) : escape(definition);
    add(key, id, [{ head: lemma, works: slugs, sections: [{ classes: [upos], senses: [{ gloss }] }] }]);
  }

  const wiktTargets = new Map<string, Article[]>();
  function lookupWikt(key: string): Article[] {
    let articles = wiktTargets.get(key);
    if (!articles) wiktTargets.set(key, articles = wikt.article(key) ?? []);
    return articles;
  }

  function resolveVariant(articles: readonly Article[], key: string, upos: string, capitalized: boolean, work: string, seen: Set<string>): WiktSense | undefined {
    seen.add(key);
    let resolved: WiktSense | undefined;
    for (const [, section] of wiktSections(articles, key, upos, capitalized, work)) {
      for (const sense of section.senses ?? []) {
        const gloss = plain(sense.gloss);
        if (!SPELLING_REFERENCE.test(gloss)) continue;
        const target = SPELLING_HEAD.exec(gloss.replace(SPELLING_REFERENCE, ""))?.[1];
        if (!target || CAPITALIZED.test(target) !== capitalized) continue;
        const targetKey = fold(target);
        if (seen.has(targetKey)) continue;
        const targets = lookupWikt(targetKey);
        const next = wiktSense(targets, targetKey, upos, capitalized, work)
          ?? resolveVariant(targets, targetKey, upos, capitalized, work, seen);
        if (!next) continue;
        if (resolved && resolved.article !== next.article) {
          seen.delete(key);
          return;
        }
        resolved = next;
      }
    }
    seen.delete(key);
    return resolved;
  }

  /** The meaning Wiktionary gives a reading under these articles, its own or that of the spelling they refer to. */
  function wiktReading(articles: readonly Article[], key: string, upos: string, capitalized: boolean, work: string):
    (WiktSense & { direct: boolean }) | undefined {
    const direct = wiktSense(articles, key, upos, capitalized, work);
    if (direct) return { ...direct, direct: true };
    const variant = resolveVariant(articles, key, upos, capitalized, work, new Set());
    return variant && { ...variant, direct: false };
  }

  const missing: string[] = [];
  for (const [lemma, classes] of attested) {
    const key = fold(lemma);
    const entries = records.get(key)?.entries;
    for (const [upos, slugs] of classes) {
      const lemmaReading = reading(lemma, upos);
      if (glosses.has(lemmaReading)) continue; // A row applies to exactly the works that attest it.
      const proper = upos === "PROPN";
      // In prose a capitalized head can be a native noun, adjective or pronoun, not necessarily a name.
      const capitalized = prose ? CAPITALIZED.test(lemma) : proper;
      for (const work of slugs) {
        let gloss: string | undefined;
        if (proper) for (const article of entries?.names ?? []) {
          if (!article.works?.includes(work) || !(prose ? article.head === lemma : fitsHead(article, key, true))) continue;
          gloss = btGloss(article, upos);
          if (gloss) break;
        }
        // Foreign quotations require their own row. Nor can a lowercase proper name borrow a common homograph.
        if (!gloss && !(prose && (upos === "X" || (proper && !capitalized)))) {
          let fromBt: string | undefined;
          for (const article of entries?.bt ?? []) {
            if ((article.works && !article.works.includes(work)) || !fitsHead(article, key, capitalized)) continue;
            fromBt = btGloss(article, upos);
            if (fromBt) {
              if (prose) fromBt = fromBt.split(";", 1)[0]!.replace(/[\s.,:]+$/u, "") || fromBt;
              break;
            }
          }
          // Wiktionary states a word's usual meaning first, where Bosworth–Toller opens with grammar, a rare sense or a
          // homograph: its entry spelled exactly as the lemma, length marks and all, glosses the word.
          const sourced = entries?.wikt;
          const sense = wiktReading(lookupWikt(key).filter((article) => article.head === lemma), key, upos, capitalized, work)
            // The primary prose lookup records only BT when it has a headword, even if no sense fits.
            ?? (fromBt ? undefined : wiktReading(sourced ?? (prose ? lookupWikt(key) : []), key, upos, capitalized, work));
          gloss = sense?.gloss ?? fromBt;
          // The panel shows Wiktionary where Bosworth–Toller does not define the word.
          if (sense && !fromBt && (!sourced || !sense.direct)) add(key, "wikt", [sense.article]);
        }
        if (gloss) setGloss(lemmaReading, work, gloss);
        else missing.push(`${prose ? `${work}: ` : ""}${lemma} [${upos}]`);
      }
    }
  }
  if (missing.length) throw new Error(`${label}: ${missing.length} reading(s) without a substantive dictionary sense\n${missing.sort().join("\n")}`);
  mergeDictRecords(records, additions);

  return {
    attested,
    editorial,
    gloss(lemma, upos, work) {
      const byWork = glosses.get(reading(lemma, upos));
      return work === undefined ? byWork?.values().next().value : byWork?.get(work);
    },
  };
}

/** Concordance groups span works: use prose's exact reading when shared; retain the poem's glosses otherwise. */
export function dictionaryConcordance(prose: WorkDictionary, poem: WorkDictionary) {
  const proseHomographs = new Set<string>();
  for (const lemma of prose.editorial.keys()) {
    const classes = prose.attested.get(lemma)!;
    if (classes.size > 1) proseHomographs.add(lemma);
    else for (const upos of poem.attested.get(lemma)?.keys() ?? []) {
      if (!classes.has(upos)) {
        proseHomographs.add(lemma);
        break;
      }
    }
  }
  return {
    glossFor(lemma: string, morph: string): string {
      const { upos } = parseMorph(morph);
      return prose.gloss(lemma, upos) ?? poem.gloss(lemma, upos) ?? "";
    },
    classFor(lemma: string, morph: string): string {
      const { upos } = parseMorph(morph);
      if (proseHomographs.has(lemma)) return upos;
      return (poem.attested.get(lemma)?.size ?? 0) > 1 && poem.editorial.get(lemma)?.has(upos) ? upos : "";
    },
  };
}
