// Pure dictionary-entry HTML renderer for the offline-first web shell. Takes the active LanguagePack explicitly,
// since the shell switches between languages.
import type { Dictionary, LanguagePack } from "../lang/types";
import type { Article, ArticleSection, DictHit, Sense } from "./dict";
import { type GlossStyle, isMeaning, italicGloss, withoutItalicLabels } from "./gloss";
import { parseMorph } from "./morph";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const RTL_LANGS = new Set(["ar", "fa", "hbo", "he"]);
/** Language tags for cross-lingual dictionaries whose headwords differ from the active pack's language. */
const ALIGNMENT_DICT_LANG: Readonly<Record<string, string>> = {
  greek: "grc",
  hebrew: "hbo",
  lxx: "grc",
  "wikt-es": "es",
};
const CASED_LETTER = /\p{Cased_Letter}/u;
const INITIAL_UPPER = /^\p{Lu}/u;
const MAX_BRIEF_GLOSS = 72;
const HTML_ENTITIES: Readonly<Record<string, string>> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", mdash: "—", ndash: "–", hellip: "…",
};
/** Packs whose bare headwords (names, compound parts) need `lang` for a script font (Monomakh for OCS) or Traditional Chinese glyphs. */
const LANG_TAGGED_CODES = new Set(["cu", "lzh-Hant"]);
/** Packs whose underlying script has no letter case even when headwords are stored in Latin transliteration. */
const CASELESS_PACK_CODES = new Set(["got", "pi", "sa-Latn"]);
/** Persian alef-with-madda vs. plain alef skeleton (`packs/fas/spelling.ts` folds آ into ا for lookup). */
const persianAlefs = (s: string): string => s.normalize("NFC").replace(/[^آا]/gu, "");

/** Decodes named (see `HTML_ENTITIES`) and numeric character references; anything else stays as written. */
export const unescapeHtml = (s: string): string =>
  s.replace(/&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([a-zA-Z]+));/g, (m, dec?: string, hex?: string, named?: string) => {
    if (named) return Object.hasOwn(HTML_ENTITIES, named) ? HTML_ENTITIES[named]! : m;
    const cp = dec ? Number(dec) : parseInt(hex!, 16);
    return cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
  });
/** Plain text of an HTML fragment, so truncating it and escaping the result does not escape its entities twice. */
const stripHtml = (html: string): string => unescapeHtml(html.replace(/<[^>]+>/g, ""));

/** True for RTL BCP 47 language tags (covers cross-lingual entries where `pack.dir` belongs to an LTR pack). */
export const isRtlLang = (lang?: string): boolean => (lang ? RTL_LANGS.has(lang.split("-", 1)[0]!.toLowerCase()) : false);

function headLangAttrs(pack: LanguagePack, dict?: Dictionary): string {
  const lang = (dict && ALIGNMENT_DICT_LANG[dict.id]) || pack.code;
  const rtl = lang === pack.code ? pack.dir === "rtl" || isRtlLang(lang) : isRtlLang(lang);
  return ` lang="${esc(lang)}"${rtl ? ' dir="rtl"' : ""}`;
}

function sectionFits(dict: Dictionary, section: ArticleSection, upos: string, morph?: string): boolean {
  if (section.classes) return section.classes.includes(upos);
  const grammar = (section.grammar || section.text || "").replace(/\([^)]*\)/g, "");
  return Boolean(morph && dict.fits?.(morph, grammar));
}

/** True when headwords outside an article, which carry no `lang` of their own, still need one on this pack. */
const tagsBareHeadwords = (pack: LanguagePack): boolean =>
  Boolean(pack.dir || pack.scripts?.length) || LANG_TAGGED_CODES.has(pack.code);

/** Unicameral scripts lack case, so only demote lowercase entries when both lemma (if given) and headword are cased. */
function headFitsProper(pack: LanguagePack, article: Article, lemma?: string): boolean {
  return CASELESS_PACK_CODES.has(pack.code)
    || (Boolean(lemma) && !CASED_LETTER.test(lemma!))
    || !CASED_LETTER.test(article.head)
    || INITIAL_UPPER.test(article.head);
}

function applicableNames(
  dict: Dictionary,
  all: readonly Article[],
  lemma: string | undefined,
  upos: string | undefined,
  work: string | undefined,
): Article[] {
  // Contextual glossary entries share folded keys (e.g. Eofor the warrior and eofor “boar”).
  // A class-tagged identification is only an entry for its own reading, not a general name fallback.
  const applicable = dict.anyPos ? all.filter((article) => {
    const classes = article.sections[0]?.classes;
    return !classes || ((!lemma || article.head === lemma)
      && (!upos || classes.includes(upos)) && (!work || !article.works || article.works.includes(work)));
  }) : [...all];
  if (!applicable.length) return [];
  const inWork = work ? applicable.filter((article) => article.works?.includes(work)) : [];
  return inWork.length ? inWork : applicable;
}

const abbreviationPatterns = new Map<string, RegExp | undefined>();
/** One pattern for all of a dictionary's abbreviations, longest first, not inside a longer word. */
function abbreviationPattern(packCode: string, dict: Dictionary): RegExp | undefined {
  const cacheKey = `${packCode}:${dict.id}`;
  if (abbreviationPatterns.has(cacheKey)) return abbreviationPatterns.get(cacheKey);
  const all = [...Object.keys(dict.abbreviations ?? {}), ...Object.keys(dict.grammarAbbreviations ?? {})];
  const pattern = all.length
    ? new RegExp(`(?<![\\p{L}\\p{N}-])(?:${all.sort((a, b) => b.length - a.length).map(escapeRegExp).join("|")})(?![\\p{L}-])`, "gu")
    : undefined;
  abbreviationPatterns.set(cacheKey, pattern);
  return pattern;
}

/** Marks up abbreviations and replaces the headword mark, outside tags. */
function enrich(packCode: string, dict: Dictionary, html: string, headword: string, grammar = false): string {
  const pattern = abbreviationPattern(packCode, dict);
  const mark = dict.headwordMark;
  return html.split(/(<[^>]+>)/).map((part) => {
    if (part.startsWith("<")) return part;
    let out = pattern
      ? part.replace(pattern, (abbr) => {
        const title = dict.abbreviations?.[abbr] ?? (grammar ? dict.grammarAbbreviations?.[abbr] : undefined);
        return title ? `<abbr title="${esc(title)}">${abbr}</abbr>` : abbr;
      })
      : part;
    if (mark) out = out.replaceAll(mark, `<span class="headword-repeat" data-headword-repeat>${esc(headword)}</span>`);
    return out;
  }).join("");
}

/** The headword as repeated in examples, without compound separators. */
const repeatedHead = (article: Article) => article.head.replace(/[-‑·.]/g, "");

function senseHtml(packCode: string, dict: Dictionary, sense: Sense, headword: string): string {
  // The gutter fits "12." or "b."; Toller's nested markers ("(a α)") would run into the gloss, so they go inline.
  const cls = sense.marker && sense.marker.length > 3 ? "sense-number is-long" : "sense-number";
  const marker = sense.marker ? `<span class="${cls}">${sense.marker}</span>` : "";
  const gloss = `<span class="sense-gloss">${enrich(packCode, dict, sense.gloss, headword)}</span>`;
  const examples = sense.examples ? `<span class="sense-examples">${enrich(packCode, dict, sense.examples, headword)}</span>` : "";
  return marker + gloss + examples;
}

function sectionContent(packCode: string, dict: Dictionary, section: ArticleSection, headword: string): string {
  if (section.text !== undefined) return `<p class="entry-fallback">${enrich(packCode, dict, section.text, headword)}</p>`;
  const senses = section.senses ?? [];
  if (!senses.some((s) => s.marker)) {
    return senses.map((s) => `<p class="entry-sense">${senseHtml(packCode, dict, s, headword)}</p>`).join("");
  }
  const first = senses.slice(0, 3).map((s) => `<li>${senseHtml(packCode, dict, s, headword)}</li>`).join("");
  const more = senses.slice(3).map((s) => `<li>${senseHtml(packCode, dict, s, headword)}</li>`).join("");
  let content = `<ol class="entry-senses">${first}</ol>`;
  if (more) {
    content += `<details class="more-senses">` +
      `<summary data-entry-ui>more senses (${senses.length - 3})</summary>` +
      `<ol class="entry-senses" start="4">${more}</ol></details>`;
  }
  return content;
}

/** An "article" entry: homograph sections, numbered senses; sections that do not fit the reading are collapsed. */
function articleHtml(pack: LanguagePack, dict: Dictionary, article: Article, morph?: string): string {
  const headword = repeatedHead(article);
  const upos = morph ? parseMorph(morph).upos : "";
  const byClass = article.sections.some((section) => section.classes);
  const fits = article.sections.map((section) => sectionFits(dict, section, upos, morph));
  // A dictionary's `fits` test collapses the other sections only when one section alone fits; build-time classes
  // collapse every section that does not list the reading's class.
  const fitting = fits.filter(Boolean).length;
  const collapse = (i: number) => fitting > 0 && !fits[i] && (byClass || fitting === 1);
  // A Wiktionary head line opens with the headword printed just above it ("даръ • (darŭ) m", "а! • (a!)"): show what follows.
  const repeated = new RegExp(`^${escapeRegExp(esc(article.head))}[!?]?(?: •)?(?:\\s+|$)`);
  const blocks = article.sections.map((section, i) => {
    const label = `${section.label ?? ""}${enrich(pack.code, dict, (section.grammar ?? "").replace(repeated, ""), headword, true)}`;
    const source = `${label ? `<div class="entry-grammar">${label}</div>` : ""}${sectionContent(pack.code, dict, section, headword)}`;
    if (collapse(i)) {
      const firstGloss = /<i>[^]*?<\/i>/.exec(section.senses?.[0]?.gloss ?? section.text ?? "")?.[0] ?? "";
      const textLabel = section.text ? stripHtml(section.text.split("<i>")[0] ?? "").slice(0, 120) : "";
      // Sections with build-time classes (Frieze) have plain glosses, not italic ones: show the start of the first.
      const plainLabel = byClass && !firstGloss ? stripHtml(section.senses?.[0]?.gloss ?? "") : "";
      const plainSummary = plainLabel.length > 80 ? `${plainLabel.slice(0, 80).trimEnd()}…` : plainLabel;
      const summary = label + (section.grammar ? "" : esc(textLabel)) +
        (firstGloss ? ` <span class="homograph-gloss">${enrich(pack.code, dict, firstGloss, headword)}</span>` : "") +
        (plainSummary ? ` <span class="homograph-gloss">${esc(plainSummary)}</span>` : "");
      return `<details class="entry-section other-homograph">` +
        `<summary data-entry-ui>${summary}</summary>${source}</details>`;
    }
    return `<section class="entry-section">${source}</section>`;
  }).join("");
  // HTML `lang` selects font shaping and script conversion, not bidi direction; emit `dir="rtl"` explicitly.
  return `<article class="dict-article"><b class="entry-headword"${headLangAttrs(pack, dict)} data-entry-ui>${esc(article.head)}</b>${blocks}</article>`;
}

/** First gloss of an "article" entry, for a compound's component. */
function firstGlossHtml(packCode: string, dict: Dictionary, article: Article): string {
  const first = article.sections[0];
  const html = first?.senses?.[0]?.gloss ?? first?.text ?? "";
  const gloss = /<i>([^]*?)<\/i>/.exec(html)?.[1];
  return enrich(packCode, dict, gloss ?? html, repeatedHead(article));
}

const COMMEDIA_CANTICA: Readonly<Record<string, string>> = {
  Inf: "inferno",
  Purg: "purgatorio",
  Par: "paradiso",
};
const COMMEDIA_CITE = /\b(Inf|Purg|Par)\.\s*(\d+)\.(\d+)(?:–\d+(?:\.\d+)?)?/gu;
const RIGVEDA_CITE = /\bRV\s*(\d+)\.(\d+)(?:\.(\d+))?(?:–\d+(?:\.\d+)?)?/gu;
const GITA_CITE = /\bBhG\s*(\d+)\.(\d+)(?:–\d+)?/gu;
const UPANISHAD_CITE = /\b(Kena|Kaṭha|Muṇḍ|ChU)\s*(\d+)\.(\d+)(?:\.(\d+))?(?:–\d+(?:\.\d+)?)?/gu;

/** Turns normalized Commedia, Rigveda, Upaniṣad, and Bhagavadgītā citations into links outside HTML tags. */
function linkCitations(html: string, citeHref: (workSlug: string, cite: string, targetReader?: string) => string): string {
  return html.split(/(<[^>]+>)/).map((part) => {
    if (part.startsWith("<")) return part;
    return part
      .replace(COMMEDIA_CITE, (match, abbr: string, canto: string, line: string) => {
        const cantica = COMMEDIA_CANTICA[abbr];
        if (!cantica) return match;
        return `<a class="cite-ref" href="${esc(citeHref(`${cantica}-${canto}`, `${canto}.${line}`))}">${match}</a>`;
      })
      .replace(RIGVEDA_CITE, (match, mandala: string, hymn: string, stanza?: string) => {
        const cite = `${hymn}.${stanza ?? "1"}`;
        return `<a class="cite-ref" href="${esc(citeHref(`mandala-${mandala}`, cite, "sanskrit"))}">${match}</a>`;
      })
      .replace(GITA_CITE, (match, chapter: string, verse: string) =>
        `<a class="cite-ref" href="${esc(citeHref(`bhagavad-gita-${chapter}`, verse, "sanskrit"))}">${match}</a>`)
      .replace(UPANISHAD_CITE, (match, abbr: string, a: string, b: string, c?: string) => {
        if (abbr === "Kena") return `<a class="cite-ref" href="${esc(citeHref("kena", `${a}.${b}`, "sanskrit"))}">${match}</a>`;
        if (abbr === "Kaṭha") return `<a class="cite-ref" href="${esc(citeHref("katha", `${a}.${b}.${c ?? "1"}`, "sanskrit"))}">${match}</a>`;
        if (abbr === "Muṇḍ") return `<a class="cite-ref" href="${esc(citeHref("mundaka", `${a}.${b}.${c ?? "1"}`, "sanskrit"))}">${match}</a>`;
        return `<a class="cite-ref" href="${esc(citeHref(`chandogya-${a}`, `${b}.${c ?? "1"}`, "sanskrit"))}">${match}</a>`;
      });
  }).join("");
}

/** Compact closed block for a sibling article whose tagged word classes do not fit the reading. */
function collapsedArticleHtml(pack: LanguagePack, dict: Dictionary, article: Article): string {
  const first = article.sections[0];
  const label = first?.label?.trimEnd() ?? "";
  const plain = stripHtml(first?.senses?.[0]?.gloss ?? first?.text ?? "");
  const gloss = plain.length > 80 ? `${plain.slice(0, 80).trimEnd()}…` : plain;
  const summary = `<b${headLangAttrs(pack, dict)}>${esc(article.head)}</b>`
    + (label ? ` ${label}` : "")
    + (gloss ? ` <span class="homograph-gloss">${esc(gloss)}</span>` : "");
  return `<details class="dict-article other-homograph"><summary data-entry-ui>${summary}</summary>${articleHtml(pack, dict, article)}</details>`;
}

function entriesHtml(
  pack: LanguagePack,
  dict: Dictionary,
  articles: Article[],
  morph?: string,
  citeHref?: (workSlug: string, cite: string, targetReader?: string) => string,
): string {
  switch (dict.style) {
    case "article": {
      const upos = morph ? parseMorph(morph).upos : "";
      if (upos && articles.length > 1 && articles.some((a) => a.sections.some((s) => s.classes?.includes(upos)))) {
        const shown: string[] = [];
        const collapsed: string[] = [];
        for (const article of articles) {
          const allClassed = article.sections.length > 0 && article.sections.every((s) => Boolean(s.classes?.length));
          if (allClassed && !article.sections.some((s) => s.classes!.includes(upos))) {
            collapsed.push(collapsedArticleHtml(pack, dict, article));
          } else {
            shown.push(articleHtml(pack, dict, article, morph));
          }
        }
        return shown.join("") + collapsed.join("");
      }
      return articles.map((article) => articleHtml(pack, dict, article, morph)).join("");
    }
    case "plain": {
      const attrs = headLangAttrs(pack, dict);
      return articles.map((article) =>
        `<p><b${attrs}>${esc(article.head)}</b> ${article.sections.map((s) => s.text ?? "").join(" ")}</p>`).join("");
    }
    case "glosses":
      return articles.flatMap((article) => article.sections.map((s) =>
        `<p><i>${s.grammar ?? ""}</i> ${(s.senses ?? []).map((sense) => sense.gloss).join("; ")}</p>`)).join("");
    case "names": {
      const attrs = tagsBareHeadwords(pack) ? headLangAttrs(pack, dict) : "";
      return articles.map((article) => {
        const desc = article.sections[0]?.senses?.[0]?.gloss ?? "";
        const body = citeHref && desc ? linkCitations(desc, citeHref) : desc;
        if (desc.startsWith("<p>")) {
          return `<article class="dict-article name-entry"><b class="entry-headword"${attrs} data-entry-ui>${esc(article.head)}</b>${body}</article>`;
        }
        return `<p class="name-gloss"><b${attrs}>${esc(article.head)}</b>${body ? ` — ${body}` : ""}</p>`;
      }).join("");
    }
  }
}

export interface DictionaryOptions {
  /** Exact lemma, for pack-specific senses that share a dictionary lookup key. */
  lemma?: string;
  /** The reading's UD morphology, to open the homograph section that fits it. */
  morph?: string;
  /** Current work slug, to prefer names entries that cite it. */
  work?: string;
  /** The collection being read, to leave out dictionaries written for others (Dictionary.collections). */
  collection?: string;
  properNoun?: boolean;
  parts?: ReadonlyMap<string, DictHit | undefined>;
  fullTitles?: boolean;
  /** Turns a normalized passage citation into an href in the app (optional targetReader for cross-corpus links). */
  citeHref?: (workSlug: string, cite: string, targetReader?: string) => string;
  /** Optional link target for a compound part's own lemma page. */
  lemmaHref?: (lemma: string) => string | undefined;
}

const stripGlossHtml = (html: string): string =>
  unescapeHtml(html.replace(/<span class="gloss-count">[^]*?<\/span>/g, "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .replace(/\s+([,;:.!?)\]])/g, "$1")
    .replace(/([([])\s+/g, "$1")
    .trim();

/**
 * A section's brief gloss: the first of its senses (the first only, unless `deep`, and then only numbered ones: a
 * lexicon's unnumbered lines are continuations and phrases) that states a meaning, or `""`.
 * Classic lexicons print translations in italics, so there the gloss is a sense's first italic phrase that is not an
 * inflection note, abbreviation or the like. Where there is none the first sense's plain text still counts if it has no
 * italics at all, or if the dictionary lists its abbreviations, which means it prints plain glosses and labels them in
 * italics (Wright: "and <i>cj.</i> again, but"); Lewis & Short's plain text is Latin prose. Names entries italicize
 * foreign terms in English prose, and class-tagged sections (Wiktionary, Frieze) use plain glosses with parenthetical
 * labels, unless the dictionary says its translations are italic.
 */
function sectionGloss(dict: Dictionary, section: ArticleSection, deep: boolean, numeral: boolean): string {
  const senses: Sense[] = section.senses?.length ? section.senses : [{ gloss: section.text ?? "" }];
  const italic = dict.style !== "names" && Boolean(section.senses?.length) && (!section.classes || Boolean(dict.italicGlosses));
  const style: GlossStyle = { abbreviations: dict.abbreviations, foreign: dict.italicGlosses, numeral };
  for (const [i, { gloss, marker }] of senses.entries()) {
    if (!gloss || (i > 0 && (!deep || !marker))) continue;
    const italics = italic && gloss.includes("<i>");
    if (italics) {
      const picked = italicGloss(gloss, stripGlossHtml, style);
      if (picked) return picked;
    }
    if (italic && (dict.italicGlosses || i > 0 || (italics && !dict.abbreviations))) continue;
    let text = stripGlossHtml(italic ? withoutItalicLabels(gloss, stripGlossHtml, style) : gloss);
    // A headword's label can leave the "and" or "or" that joined it to the next headword ("and <i>cj.</i> again, but").
    if (italic) text = text.replace(/^(?:and|or)\b[\s,]*(?=\p{L})/u, "");
    if (isMeaning(text, style)) return text;
  }
  return "";
}

/** False for a dictionary written for other collections than `collection`, unless no general dictionary has the word. */
export function dictionaryApplies(pack: LanguagePack, dict: Dictionary, hit: DictHit, collection: string | undefined): boolean {
  return !dict.collections || collection === undefined || dict.collections.includes(collection)
    || !pack.dictionaries.some((other) => !other.collections && other.style !== "names" && hit.entries[other.id]?.length);
}

/** Concise plain-text 1-line gloss from the highest-ranked matching entry, or `""` when none applies. */
export function briefGlossFor(
  pack: LanguagePack,
  hit: DictHit | undefined,
  options: Pick<DictionaryOptions, "lemma" | "morph" | "work" | "collection" | "properNoun"> = {},
): string {
  const upos = options.morph === undefined ? undefined : parseMorph(options.morph).upos;
  const own = pack.glosses?.[`${options.lemma} ${upos}`];
  if (own) return own;
  if (options.lemma) hit = pack.dictionaryEntry?.(options.lemma) ?? hit;
  if (!hit) return "";
  const proper = options.properNoun || upos === "PROPN";
  const capitalized = (article: Article) => headFitsProper(pack, article, options.lemma);
  const lemmaAlefs = pack.code === "fa" && options.lemma ? persianAlefs(options.lemma) : undefined;

  const gloss = (dict: Dictionary, section: ArticleSection, deep: boolean): string =>
    sectionGloss(dict, section, deep, upos === "NUM").replace(/^[\s,;:.—–-]+|[\s,;:.—–-]+$/g, "");

  // The section each dictionary's articles offer, best first; `others` are read after all of those.
  const candidates: { dict: Dictionary; section: ArticleSection }[] = [];
  const others: typeof candidates = [];
  for (const dict of pack.dictionaries) {
    const all = hit.entries[dict.id];
    if (!all?.length || !dictionaryApplies(pack, dict, hit, options.collection)) continue;
    const primary = dict.fallbackFor ? hit.entries[dict.fallbackFor] : undefined;
    if (primary?.some((a) => (!proper || capitalized(a))
      && (!upos || a.sections.some((s) => !s.classes || s.classes.includes(upos))))) continue;
    const baseArticles = dict.style === "names"
      ? (proper || dict.anyPos ? applicableNames(dict, all, options.lemma, upos, options.work) : [])
      : (proper ? all.filter(capitalized) : all);
    const sectionOf = (article: Article): ArticleSection | undefined =>
      (upos ? article.sections.find((s) => sectionFits(dict, s, upos, options.morph)) : undefined) ?? article.sections[0];
    if (dict.partialClasses && baseArticles.length > 1) {
      // Lewis and Short's record of a lemma holds its homographs, names and every entry that names the form, and the
      // long entries have no class: pŏpŭlus "people" has none, pōpŭlus "poplar" is a noun. So the lemma's own headword
      // comes first (opus, not Ŏpūs the town; os, not pyxăcanthus "or -os"), then an article whose class does not
      // contradict the reading (magis the adverb, not the platter), then the longer entry, which is the main one.
      const key = options.lemma === undefined ? undefined : pack.fold(options.lemma);
      const capital = options.lemma !== undefined && INITIAL_UPPER.test(options.lemma);
      const ranked = baseArticles.flatMap((article) => {
        const section = sectionOf(article);
        return section ? [{
          section,
          own: pack.fold(article.head) === key && INITIAL_UPPER.test(article.head) === capital,
          contradicts: Boolean(upos && article.sections.every((s) => s.classes?.includes(upos) === false)),
          length: (section.text?.length ?? 0) + (section.senses ?? []).reduce((n, sense) => n + sense.gloss.length, 0),
        }] : [];
      }).sort((a, b) => Number(b.own) - Number(a.own) || Number(a.contradicts) - Number(b.contradicts) || b.length - a.length);
      // One article speaks before the other dictionaries, so that a stray's tidy first sense does not: the first that
      // states a meaning at all ("Moyses: v. Moses" states none), unless its class contradicts the reading and an
      // earlier one's does not.
      const fit = ranked.findIndex((entry) => !entry.contradicts);
      const best = ranked.find(({ section, contradicts }, i) =>
        (!contradicts || fit < 0 || i < fit) && Boolean(gloss(dict, section, false) || gloss(dict, section, true)));
      for (const entry of ranked) (entry === best ? candidates : others).push({ dict, section: entry.section });
      continue;
    }
    // Prefer articles with a section fitting the reading's POS (skipping unrelated homographs or affixes),
    // and in Persian break ties on آ vs. ا spelling so folded headwords (آگر/اگر, آبرو/ابرو) stay distinct.
    const rankArticle = (article: Article): number =>
      (upos && article.sections.some((s) => sectionFits(dict, s, upos, options.morph)) ? 0 : 2)
      + (lemmaAlefs !== undefined && persianAlefs(article.head) === lemmaAlefs ? 0 : 1);
    const articles = dict.style !== "names" && baseArticles.length > 1 && (upos || lemmaAlefs !== undefined)
      ? [...baseArticles].sort((a, b) => rankArticle(a) - rankArticle(b))
      : baseArticles;
    for (const article of articles) {
      const section = sectionOf(article);
      if (section) candidates.push({ dict, section });
    }
  }
  // A first sense that states a meaning, in any dictionary, beats a later sense of an earlier one: Lewis and Short's
  // facio opens with inflection notes while Wiktionary's first gloss is "to do", so the later senses are a last resort.
  for (const list of [candidates, others]) {
    for (const deep of [false, true]) {
      for (const { dict, section } of list) {
        let text = gloss(dict, section, deep);
        if (!text) continue;
        if (text.length > MAX_BRIEF_GLOSS) {
          const cut = text.slice(0, MAX_BRIEF_GLOSS);
          const space = cut.lastIndexOf(" ");
          text = `${(space > 24 ? cut.slice(0, space) : cut).replace(/[\s,;:.—–-]+$/g, "")}…`;
        }
        return text;
      }
    }
  }
  return "";
}

/** Renders dictionary source blocks for a given language pack. */
export function dictionaryHtmlFor(pack: LanguagePack, hit: DictHit | undefined, options: DictionaryOptions = {}): string {
  if (options.lemma) hit = pack.dictionaryEntry?.(options.lemma) ?? hit;
  if (!hit) return `<p class="wp-empty">No dictionary entry found.</p>`;
  const blocks: string[] = [];
  const common: string[] = [];
  const upos = options.morph === undefined ? undefined : parseMorph(options.morph).upos;
  const proper = options.properNoun || upos === "PROPN";
  const heading = options.fullTitles ? "h2" : "h4";
  const via = hit.via
    ? `<p class="dict-via">Listed as ${pack.dir ? `<span${headLangAttrs(pack)}>${esc(hit.via)}</span>` : `<i>${esc(hit.via)}</i>`}.</p>`
    : "";
  const capitalized = (article: Article) => headFitsProper(pack, article, options.lemma);
  let defines = false;
  for (const dict of pack.dictionaries) {
    const all = hit.entries[dict.id];
    if (!all?.length || !dictionaryApplies(pack, dict, hit, options.collection)) continue;
    const primary = dict.fallbackFor ? hit.entries[dict.fallbackFor] : undefined;
    // An entry for a common homograph, or only for a different word class, cannot replace the fallback.
    if (primary?.some((a) => (!proper || capitalized(a))
      && (!upos || a.sections.some((s) => !s.classes || s.classes.includes(upos))))) continue;
    // A collapsed dictionary opens when it is the first to define the word (Lewis and Short beside Frieze).
    const collapsed = dict.collapsed && defines;
    const title = options.fullTitles ? dict.fullTitle : dict.title;
    if (dict.style === "names") {
      if (!proper && !dict.anyPos) continue;
      const shown = applicableNames(dict, all, options.lemma, upos, options.work);
      if (!shown.length) continue;
      const html = entriesHtml(pack, dict, shown, undefined, options.citeHref);
      blocks.push(collapsed
        ? `<details class="dict-collapsed"><summary>${title}</summary>${html}</details>`
        : `<section class="dict-source"><${heading}>${title}</${heading}>${html}</section>`);
      continue;
    }
    const noteText = hit.notes?.[dict.id];
    const note = noteText ? `<p class="dict-via">${esc(noteText)}</p>` : "";
    // For a proper noun, entries for the common word that shares its spelling go into a closed section.
    // The headword's own spelling first: dīcō "say" before dicō "dedicate", which the dictionary's key does not tell apart.
    const own = (proper ? all.filter(capitalized) : all)
      .toSorted((a, b) => Number(b.head === options.lemma) - Number(a.head === options.lemma));
    const others = proper && !primary?.length ? all.filter((article) => !capitalized(article)) : [];
    if (own.length) defines = true;
    for (const [articles, target] of [[own, blocks], [others, common]] as const) {
      if (!articles.length) continue;
      const html = entriesHtml(pack, dict, articles, options.morph);
      target.push(collapsed
        ? `<details class="dict-collapsed"><summary>${title}</summary>${via}${note}${html}</details>`
        : `<section class="dict-source"><${heading}>${title}</${heading}>${via}${note}${html}</section>`);
    }
  }
  const glossaries = pack.dictionaries.filter((dict) => dict.style === "article");
  const fallbackGlossary = glossaries.find((dict) => !dict.corpusOnly) ?? glossaries[0];
  if (hit.parts?.length && !defines && fallbackGlossary) {
    const partAttrs = tagsBareHeadwords(pack) ? headLangAttrs(pack) : "";
    const partHead = (part: string) => {
      const href = options.lemmaHref?.(part);
      return href ? `<a href="${esc(href)}"><b${partAttrs}>${esc(part)}</b></a>` : `<b${partAttrs}>${esc(part)}</b>`;
    };
    // A right-to-left pack's line runs from the right edge; the English label is isolated so its colon stays with it.
    const line = pack.dir
      ? `<p class="compound" dir="${pack.dir}"><bdi dir="ltr">Compound:</bdi> `
      : `<p class="compound">Compound: `;
    blocks.push(`${line}${hit.parts.map(partHead).join(" + ")}</p>`);
    for (const part of hit.parts) {
      const partEntries = options.parts?.get(part)?.entries;
      const glossary = glossaries.find((dict) => partEntries?.[dict.id]?.length) ?? fallbackGlossary;
      const articles = partEntries?.[glossary.id] ?? [];
      // A running text (Steingass) holds several senses, and its first homograph is often not the compound's: the
      // part's entries are shown whole, folded, where a sense-structured entry (Zoëga) gives its first gloss.
      if (articles[0] && !articles[0].sections[0]?.senses) {
        blocks.push(`<details class="compound-part"><summary>${partHead(part)}</summary>` +
          `${entriesHtml(pack, glossary, articles)}</details>`);
        continue;
      }
      const gloss = articles[0]
        ? firstGlossHtml(pack.code, glossary, articles[0])
        : `<span class="wp-empty">No ${esc(glossary.title)} entry found.</span>`;
      blocks.push(`<p class="compound-part">${partHead(part)} — ${gloss}</p>`);
    }
  }
  if (common.length) {
    blocks.push(`<details class="common-dictionary"><summary>Dictionary entries for the common word</summary>` +
      `${common.join("")}</details>`);
  }
  return blocks.join("") || `<p class="wp-empty">No dictionary entry found.</p>`;
}
