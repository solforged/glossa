// Citations: "Vsp 45", "Gylf 12", "BhG 12.47", "Aen. 1.742", "Muq. 1.2.14". A work's abbreviation may already carry its
// outermost division ("BhG 12" is chapter 12, "Aen. 1" is book 1) or its outermost divisions ("Muq. 1.2" is chapter 1,
// discussion 2); the citation then continues it with a dot. A typed citation may name the work by its title instead:
// "Völuspá 45", "Aeneid 1.742".
import type { WorkInfo } from "../sites/types";

export type CiteWork = Pick<WorkInfo, "slug" | "abbr" | "levels"> & {
  readonly title?: string;
  readonly english?: string;
};

const BARE_CITE = /^(?:[a-z]?\d+[a-z]?|\d+p\d*)(?:[\s.,:]+(?:\d+[a-z]?|\d+p\d*))*$/i;
const EDITION_PREFIX = /^(LXX|Vulg\.|OCS|Got\.)\s+/;
const LEADING_BOOK_TITLE = /^The (?:Gospel|Book) (?:of|according to)\s+/i;
const LXX_WITNESS = /\s+(?:B|BA|OG)$/;

/** Standard Bible abbreviation synonyms keyed by `citeKey(bareAbbr)`. */
const BIBLE_ABBR_ALIASES: Readonly<Record<string, readonly string[]>> = {
  mt: ["matt"],
  matt: ["mt"],
  mk: ["mark"],
  mark: ["mk"],
  lk: ["luke"],
  luke: ["lk"],
  jn: ["john", "io"],
  john: ["jn"],
  "1 jn": ["1 john"],
  "2 jn": ["2 john"],
  "3 jn": ["3 john"],
  "1 john": ["1 jn"],
  "2 john": ["2 jn"],
  "3 john": ["3 jn"],
  ex: ["exod"],
  exod: ["ex"],
  jos: ["josh"],
  is: ["isa"],
  ps: ["psa"],
  eccles: ["eccl"],
  cant: ["song"],
  ecclus: ["sir"],
  ezech: ["ezek"],
  os: ["hos"],
  abd: ["obad"],
  jon: ["jonah"],
  mich: ["mic"],
  soph: ["zeph"],
  agg: ["hag"],
  zach: ["zech"],
  "1 mach": ["1 macc"],
  "2 mach": ["2 macc"],
  apoc: ["rev"],
  tit: ["titus"],
  "1 kgdms": ["1 sam"],
  "2 kgdms": ["2 sam"],
  "3 kgdms": ["1 kgs"],
  "4 kgdms": ["2 kgs"],
  "1 par": ["1 chr"],
  "2 par": ["2 chr"],
};

/** Vulgate-only abbreviations whose book numbering differs from Tanakh (`Vulg. 1 Kgs` = 1 Samuel, `Vulg. 2 Esd` = Nehemiah). */
const VULGATE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  "1 kgs": ["1 sam"],
  "2 kgs": ["2 sam"],
  "2 esd": ["neh"],
};

/**
 * True when `input` names a passage inside the current work with no book or work prefix (`26`, `1.1`, `2:1`,
 * `6.390`, `1698b`, `5p2`, `f013.1`, `d284a.1`), excluding numbered book citations (`1 Sam 3:1`, `1Sam 3:1`).
 */
export function isBareCite(input: string): boolean {
  return BARE_CITE.test(input.trim());
}

/** The abbreviation's trailing number ("1" in "Aen. 1", "1.2" in "Muq. 1.2"), when it names divisions. */
const abbrNumber = (abbr: string): string | undefined => abbr.match(/\s(\d+(?:\.\d+)*)$/)?.[1];

const ROMAN: readonly [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

export function roman(n: number): string {
  let out = "";
  for (const [value, numeral] of ROMAN) {
    for (; n >= value; n -= value) out += numeral;
  }
  return out;
}

/**
 * The title in the abbreviation's place: "Völuspá" for "Vsp". A title ending in the division its abbreviation names
 * gives that division in figures, so "Iliad, book 1" stands for "Il. 1" as "Iliad 1" and "Inferno I" for "Inf. 1" as
 * "Inferno 1". A numbered abbreviation whose title does not end in its number ("An. 1", 學而 Xué ér) has none.
 */
function titlePrefix(work: CiteWork): string | undefined {
  if (!work.title) return undefined;
  const number = abbrNumber(work.abbr);
  if (number === undefined) return work.title;
  const m = work.title.match(/^(.+?)(?:,\s*\p{L}+)?\s+([\d.]+|[IVXLCDM]+)$/u);
  if (!m) return undefined;
  const division = m[2]!;
  const same = division === number || (/^\d+$/.test(number) && division === roman(Number(number)));
  return same ? `${m[1]} ${number}` : undefined;
}

/**
 * A citation as printed: the abbreviation and a row id or numbered line. When the abbreviation ends with the
 * citation's first level ("Aen. 1" and "1.742"), that number is not repeated.
 */
export function formatCite(work: CiteWork, cite: string): string {
  const number = abbrNumber(work.abbr);
  if (number === undefined) return `${work.abbr} ${cite}`;
  if (work.levels.length > 1 && cite.startsWith(`${number}.`)) return `${work.abbr}.${cite.slice(number.length + 1)}`;
  return `${work.abbr}.${cite}`;
}

/** A section cited by its slug rather than a number, as printed: the abbreviation and the section's heading ("Urf. 1 · Leben und Kosmos"). */
export function formatSectionCite(work: Pick<CiteWork, "abbr">, heading: string): string {
  return `${work.abbr} · ${heading}`;
}

/** Lowercase, without accents, with dots, commas, colons and spaces as single spaces: "Aen. 1.157" → "aen 1 157". */
export function citeKey(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[\s.,:]+/g, " ").trim();
}

function abbrAliases(bare: string, edition: string | undefined): readonly string[] {
  const key = citeKey(bare);
  const base = BIBLE_ABBR_ALIASES[key] ?? [];
  const vulg = edition === "Vulg." ? (VULGATE_ALIASES[key] ?? []) : [];
  return vulg.length ? [...base, ...vulg] : base;
}

function bookNameVariants(text: string, includeParenthetical: boolean): string[] {
  const out: string[] = [];
  const bare = text.replace(LEADING_BOOK_TITLE, "");
  if (bare !== text) out.push(bare);
  if (includeParenthetical) {
    const m = bare.match(/^(.+?)\s*\(([^)]+)\)$/);
    if (m) {
      const main = m[1]!.trim();
      const alt = m[2]!.trim();
      if (main) out.push(main);
      if (alt && !/^(?:Codex|Old Greek|Theodotion)\b/i.test(alt)) out.push(alt);
    }
  }
  return out;
}

/** Edition-stripped abbreviations (`LXX Gen` → `Gen`) and explicit edition-prefixed aliases (`Vulg. Mt` → `Vulg. matt`). */
function editionPrefixes(work: CiteWork): string[] {
  const m = work.abbr.match(EDITION_PREFIX);
  if (!m) return [];
  const edition = m[1]!;
  const bare = work.abbr.slice(m[0].length);
  const out = [bare];
  if (edition === "LXX" && LXX_WITNESS.test(bare)) out.push(bare.replace(LXX_WITNESS, ""));
  for (const alias of abbrAliases(bare, edition)) out.push(`${edition} ${alias}`);
  return out;
}

/** Cleaned book names (Gospel/parenthetical/English titles) and standard unprefixed Bible abbreviation aliases. */
function aliasPrefixes(work: CiteWork): string[] {
  const m = work.abbr.match(EDITION_PREFIX);
  const edition = m?.[1];
  const bare = m ? work.abbr.slice(m[0].length) : work.abbr;
  const out: string[] = [];
  if (abbrNumber(work.abbr) === undefined) {
    if (work.title) out.push(...bookNameVariants(work.title, Boolean(edition)));
    if (edition && work.english && !work.english.includes(" in ")) {
      out.push(work.english, ...bookNameVariants(work.english, true));
    }
  }
  out.push(...abbrAliases(bare, edition));
  return out;
}

/**
 * The work and row or line a typed citation names, or undefined when it names no work. The longest abbreviation
 * that the input starts with wins, so "HHv 3" is not read as "HH" and "BhG 12" not as "BhG 1". A work is passed
 * over when the citation has more values than the work has levels: across readers, "Od 1.1" is the Odyssey
 * ("Od. 1"), not Oddrúnargrátr ("Od"), whose stanzas have one number. Exact abbreviations beat titles, which beat
 * edition-stripped prefixes (`LXX`, `Vulg.`, `OCS`, `Got.`) and standard Bible aliases, so "Mark 1:1" resolves to
 * the exact "Mark" across readers while still finding `Vulg. Mk` / `OCS Mk` / `Got. Mk` inside those readers.
 * The returned citation is "" when the input names only the work.
 */
export function resolveCite<W extends CiteWork>(input: string, works: readonly W[]): { work: W; cite: string } | undefined {
  const typed = citeKey(input).replace(/(^|\s)([1-4])(\p{L}{2,})\b/gu, "$1$2 $3");
  let best: { work: W; cite: string; length: number } | undefined;
  const passes: readonly ((work: W) => readonly string[])[] = [
    (w) => [w.abbr],
    (w) => {
      const t = titlePrefix(w);
      return t ? [t] : [];
    },
    editionPrefixes,
    aliasPrefixes,
  ];
  for (const prefixesOf of passes) {
    for (const work of works) {
      for (const prefix of prefixesOf(work)) {
        const key = citeKey(prefix);
        if (!key || (typed !== key && !typed.startsWith(`${key} `))) continue;
        if (best && key.length <= best.length) continue;
        const rest = typed.slice(key.length).split(" ").filter(Boolean);
        const outer = abbrNumber(work.abbr)?.split(".") ?? [];
        // "Aen. 1.157" cites book 1, line 157: the abbreviation supplies the outer levels the input left out.
        const parts = outer.length > 0 && rest.length > 0 && outer.length + rest.length <= work.levels.length ? [...outer, ...rest] : rest;
        if (parts.length > work.levels.length) continue;
        best = { work, cite: parts.join("."), length: key.length };
      }
    }
  }
  return best && { work: best.work, cite: best.cite };
}
