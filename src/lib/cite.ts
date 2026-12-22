// Citations: "Vsp 45", "Gylf 12", "BhG 12.47", "Aen. 1.742", "Muq. 1.2.14". A work's abbreviation may already carry its
// outermost division ("BhG 12" is chapter 12, "Aen. 1" is book 1) or its outermost divisions ("Muq. 1.2" is chapter 1,
// discussion 2); the citation then continues it with a dot. A typed citation may name the work by its title or another
// name instead ("Völuspá 45", "Vergil Aeneid IV 305"), and names a passage only of a work that holds it (CiteSpan).
import type { CitationLevel, WorkInfo } from "../sites/types";

/**
 * A citation level. `belowAbbr` marks a first level that lies under the division the abbreviation names, which row ids
 * leave out: "RV 1" rows are cited hymn.stanza, so stanza 1.5 prints as "RV 1.1.5".
 */
export type CiteLevel = CitationLevel & { readonly belowAbbr?: true };

/**
 * What a work holds, as the catalogue carries it: its first and last citation and, for a work of several chapters cited
 * by verse, line or section, what each chapter has (citeSpan).
 */
export type CiteSpan = readonly [from: string, to: string, chapters?: string];

export type CiteWork = Pick<WorkInfo, "slug" | "abbr"> & {
  readonly levels: readonly CiteLevel[];
  readonly title?: string;
  readonly english?: string;
  /** Absent when unknown: the work then accepts any citation its levels can hold. */
  readonly span?: CiteSpan;
};

/** A work and the row or line of it; "" names the whole work. */
export interface CiteTarget<W> {
  work: W;
  cite: string;
}

const BARE_CITE = /^(?:[a-z]?\d+[a-z]?|\d+p\d*)(?:[\s.,:]+(?:\d+[a-z]?|\d+p\d*))*$/i;
const EDITION_PREFIX = /^(LXX|Vulg\.|OCS|Got\.)\s+/;
const LEADING_BOOK_TITLE = /^(?:The (?:Gospel|Book) (?:of|according to)|Secundum)\s+/i;
const LXX_WITNESS = /\s+(?:B|BA|OG)$/;
/** A dot-separated part of a row id that a span ranges over: "12", "514a", "f013", "5p2", "pr", roman "vi". */
const ID_PART = /^(?:[a-gi-z]?\d+[a-z]?|\d+p\d*|pr|[ivxl]+)$/;
/** Parts of the rows cited outside any range: headings ("h1-2", "s-end"), titles, introductions, extra stanzas, notes. */
const WORD_PART = /^(?:h\d[\w-]*|[ehps]-[\w-]+|t\d*|en\d+|anm|intro\d*|end)$/;

/** Names of one Bible book across editions (citeKey forms), the first standing for the book. */
const BOOK_NAMES: readonly (readonly string[])[] = [
  ["mt", "matt", "matthew", "matthaeum", "matthieu"],
  ["mk", "mark", "marc", "marcum", "marcus", "markus"],
  ["lk", "luke", "luc", "lucam"],
  ["jn", "john", "io", "ioannem"],
  ["1 jn", "1 john"],
  ["2 jn", "2 john"],
  ["3 jn", "3 john"],
  ["ex", "exod"],
  ["jos", "josh"],
  ["is", "isa"],
  ["ps", "psa", "psalm", "psalms"],
  ["eccles", "eccl"],
  ["cant", "song"],
  ["ecclus", "sir"],
  ["ezech", "ezek"],
  ["os", "hos"],
  ["abd", "obad"],
  ["jon", "jonah"],
  ["mich", "mic"],
  ["soph", "zeph"],
  ["agg", "hag"],
  ["zach", "zech"],
  ["1 mach", "1 macc"],
  ["2 mach", "2 macc"],
  ["apoc", "rev"],
  ["tit", "titus"],
  ["1 sam", "1 kgdms"],
  ["2 sam", "2 kgdms"],
  ["1 kgs", "3 kgdms", "3 kgs"],
  ["2 kgs", "4 kgdms", "4 kgs"],
  ["1 chr", "1 par"],
  ["2 chr", "2 par"],
];
const BOOK_OF: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  BOOK_NAMES.flatMap((names) => names.map((name) => [name, names] as const)),
);

/** Vulgate-only abbreviations whose book numbering differs from Tanakh (`Vulg. 1 Kgs` = 1 Samuel, `Vulg. 2 Esd` = Nehemiah). */
const VULGATE_ALIASES: Readonly<Record<string, string>> = { "1 kgs": "1 sam", "2 kgs": "2 sam", "2 esd": "neh" };

/** Books whose chapters are numbered differently in Hebrew and in Greek, with the editions that follow the Greek. */
const GREEK_NUMBERING: Readonly<Record<string, readonly string[]>> = { ps: ["LXX", "Vulg."], jer: ["LXX"] };

/** Other names of a work, "|"-separated, by its abbreviation without the number. */
const WORK_NAMES: Readonly<Record<string, string>> = {
  "Il.": "iliad|ilias|iliade",
  "Od.": "odyssey|odyssee|odyssea",
  "Op.": "erga|works and days",
  "O.": "ol|olymp|olympian",
  "P.": "pyth|pythian",
  "N.": "nem|nemean",
  "I.": "isth|isthm|isthmian",
  "Aesch. Ag.": "agam",
  "Aesch. Cho.": "choeph|choephori",
  "Aesch. Eum.": "eumen",
  "[Aesch.] PV": "prom",
  "Eur. Ba.": "bacch",
  "Eur. Tro.": "troad",
  "Hdt.": "herodotus|herod|herodot|herodote",
  "Liv.": "livy|livius|tite-live",
  "August. Conf.": "aug conf|augustine confessions|confessions|confess|conf",
  "Greg. Tur. Hist.": "gregory of tours|greg tur|hist franc",
  "Senn.": "sennacherib|taylor prism|chicago prism|sennacherib prism",
  "Esarh.": "esarhaddon|nineveh a|nin a",
  "Cyr. Cyl.": "cyrus cylinder|cyrus|cyl",
  "Thuc.": "thucydides|thucydide|thuk|thukydides",
  "Lys.": "lysias",
  "Theoc.": "theocritus|theocr|theokr",
  "Polyb.": "polybius|polybios|polybe",
  "Diod.": "diodorus|diodor",
  "Arr. Anab.": "arr|arrian|arrian anab|arrian anabasis|anabasis of alexander",
  "Arr. Ind.": "indica|arrian indica|arrian ind",
  "Strab.": "strabo",
  "Pl. Resp.": "r|rep|republic|politeia",
  "Pl. Ap.": "apol",
  "Pl. Symp.": "sym|conv",
  "Pl. Leg.": "laws|legg",
  "Pl. Ti.": "tim",
  "Pl. Phd.": "phaed",
  "Pl. Phdr.": "phaedr",
  "Pl. Grg.": "gorg",
  "Pl. Prt.": "prot",
  "Pl. Tht.": "theaet",
  "Pl. Euthphr.": "euthyph",
  "Arist. EN": "eth nic|nic eth",
  "Arist. Rh.": "rhet",
  "Arist. Met.": "metaph",
  "Aen.": "aeneid|aeneis|eneide|en",
  "G.": "georg|georgics|georgiques",
  "Ecl.": "eclogues|eclogue|buc",
  "Ars P.": "ars|ars poetica",
  "Prop.": "propertius|properce",
  "Tib.": "tibullus|tibulle",
  "Catull.": "catullus|catulle",
  "Lucr.": "lucretius|lucrece",
  "Juv.": "juvenal",
  "Caes. BGall.": "bg|bell gall",
  "Tac. Agr.": "agric",
  "ST I": "st 1|s th i|s th 1|summa theologiae i",
  "ST I-II": "s th i-ii",
  "SCG": "summa contra gentiles",
  "An.": "analects|lunyu|ly|論語|论语",
  "Men.": "mencius|mengzi|孟子",
  "DX": "daxue|great learning",
  "ZY": "zhongyong|doctrine of the mean",
  "Dao": "ddj|daodejing|dao de jing|laozi",
  "De": "ddj|daodejing|dao de jing|laozi",
  "ZZ": "zhuangzi",
  "HFZ": "hanfeizi|han feizi",
  "ZGC": "zhanguoce",
  "RV": "rgveda|rigveda|rg veda|rig veda",
  "BhG": "gita|bg|bhagavad gita|bhagavadgita",
  "ChU": "chandogya|chandogya upanisad|chandogya upanishad",
  "MBh.": "mahabharata",
  "Rām.": "ramayana",
  "Soh.": "sohrab|suhrab",
  "Muq.": "muqaddimah|muqaddima",
  "Prin.": "principe|il principe",
  "Disc.": "discorsi",
  "AdG.": "arte della guerra",
  "Cid": "cantar de mio cid|poema de mio cid",
  "Beow.": "beo",
  "Faust I": "faust",
  // The Tanakh by its Hebrew names.
  "Gen": "בראשית",
  "Exod": "שמות",
  "Lev": "ויקרא",
  "Num": "במדבר",
  "Deut": "דברים",
  "Josh": "יהושע",
  "Judg": "שופטים",
  "1 Sam": "שמואל א",
  "2 Sam": "שמואל ב",
  "1 Kgs": "מלכים א",
  "2 Kgs": "מלכים ב",
  "Isa": "ישעיהו|ישעיה",
  "Jer": "ירמיהו|ירמיה",
  "Ezek": "יחזקאל",
  "Hos": "הושע",
  "Joel": "יואל",
  "Amos": "עמוס",
  "Obad": "עובדיה",
  "Jonah": "יונה",
  "Mic": "מיכה",
  "Nah": "נחום",
  "Hab": "חבקוק",
  "Zeph": "צפניה",
  "Hag": "חגי",
  "Zech": "זכריה",
  "Mal": "מלאכי",
  "Ps": "תהלים|תהילים",
  "Prov": "משלי",
  "Job": "איוב",
  "Song": "שיר השירים",
  "Ruth": "רות",
  "Lam": "איכה",
  "Eccl": "קהלת",
  "Esth": "אסתר",
  "Dan": "דניאל",
  "Ezra": "עזרא",
  "Neh": "נחמיה",
  "1 Chr": "דברי הימים א",
  "2 Chr": "דברי הימים ב",
};

/**
 * Authors who may be named before a work, and their works: abbreviations without the number, one ending in a space
 * standing for every abbreviation it begins.
 */
const AUTHORS: readonly (readonly [names: string, works: readonly string[]])[] = [
  ["hom|homer|homerus|homere", ["Il.", "Od."]],
  ["hes|hesiod|hesiodus|hesiode", ["Op.", "Theog."]],
  ["pind|pindar|pindarus|pindare", ["O.", "P.", "N.", "I."]],
  ["aesch|aeschylus|aischylos|eschyle", ["Aesch. ", "[Aesch.] PV"]],
  ["soph|sophocles|sophokles|sophocle", ["Soph. "]],
  ["eur|euripides|euripide", ["Eur. "]],
  ["ar|aristoph|aristophanes|aristophane", ["Ar. "]],
  ["pl|plat|plato|platon", ["Pl. "]],
  ["arist|aristot|aristotle|aristoteles|aristote", ["Arist. "]],
  ["xen|xenophon", ["Xen. "]],
  ["plut|plutarch|plutarchus|plutarque", ["Plut. "]],
  ["joseph|josephus", ["Joseph. "]],
  ["verg|virg|vergil|virgil|virgile|vergilius", ["Aen.", "G.", "Ecl."]],
  ["hor|horace|horatius|horaz", ["Carm.", "Ars P."]],
  ["ov|ovid|ovide|ovidius", ["Ov. "]],
  ["cic|cicero|ciceron", ["Cat.", "Sen.", "Amic.", "Arch."]],
  ["caes|caesar|cesar", ["Caes. "]],
  ["sall|sallust|salluste", ["Sall. "]],
  ["tac|tacitus|tacite", ["Tac. "]],
  ["sen|seneca|seneque", ["Sen. Ep."]],
  ["boeth|boethius|boece", ["Cons."]],
];
const AUTHOR_WORKS = AUTHORS.flatMap(([names, works]) => names.split("|").map((name) => [name, works] as const));

/** Whether an abbreviation without its number is one of an author's works. */
const isBy = (stem: string, works: readonly string[]): boolean =>
  works.some((w) => w.endsWith(" ") ? stem.startsWith(w) : stem === w);

/** Words for what a number counts, which a citation may spell out ("q. 2", "c. 13", "v. 1085"). */
const LABEL = /^(?:a|art|bk|book|c|cap|ch|chap|l|lib|lines?|ll|no|p|pp|q|qu|v|verse|vv)$/;

/** Persian and Arabic figures as ASCII ones, and no end of a range: "4:35-41" cites its first verse, "514a–d" its page. */
function plain(input: string): string {
  return input
    .trim()
    .replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 0xf))
    .replace(/[٫٬]/g, ".")
    // Not inside a heading's id ("h1-2").
    .replace(/(?<![a-z-]\d*)(\d+[a-z]?)\s*[-–—]\s*(?:\d+(?:[.:,]\s*\d+)*[a-z]?|[a-e])$/i, "$1")
    .replace(/(\d)(?:\s*ff?\.|\s*ff)$/, "$1");
}

/**
 * True when `input` names a passage inside the current work with no book or work prefix (`26`, `1.1`, `2:1`,
 * `6.390`, `1698b`, `5p2`, `f013.1`, `d284a.1`), excluding numbered book citations (`1 Sam 3:1`, `1Sam 3:1`).
 */
export function isBareCite(input: string): boolean {
  return BARE_CITE.test(plain(input));
}

/** The abbreviation's trailing number ("1" in "Aen. 1", "1.2" in "Muq. 1.2"), when it names divisions. */
export const abbrNumber = (abbr: string): string | undefined => abbr.match(/\s(\d+(?:\.\d+)*)$/)?.[1];

/** The divisions an abbreviation ends with, lettered ones ("Men. 1A") included. */
const SECTION = /\s(\d+[AB]?(?:\.\d+)*)$/;

/** The abbreviation without its number: "Il." for "Il. 1". */
export const abbrStem = (abbr: string): string => abbr.replace(SECTION, "");

/** Whether a work's rows begin with its abbreviation's number, as Aeneid 1's "1.157" does and Ṛgveda 1's rows do not. */
export function rowsRepeat(number: string, [from, to]: CiteSpan): boolean {
  return from.startsWith(`${number}.`) && to.startsWith(`${number}.`);
}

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

/** A lowercase roman numeral below 400, or 0; a lone "c" or "l" is a label or a letter, not a number. */
function fromRoman(text: string): number {
  if (text === "c" || text === "l" || !/^(?=.)c{0,3}(?:xc|xl|l?x{0,3})(?:ix|iv|v?i{0,3})$/.test(text)) return 0;
  let n = 0;
  let at = 0;
  for (const [value, numeral] of ROMAN) {
    for (const lower = numeral.toLowerCase(); text.startsWith(lower, at); at += lower.length) n += value;
  }
  return n;
}

const deroman = (token: string) => String(fromRoman(token) || token);

/**
 * The title in the abbreviation's place: "Völuspá" for "Vsp". A title ending in the division its abbreviation names
 * stands for it without that number, so "Iliad, book 1" gives "Iliad" for "Il. 1" and "Inferno I" gives "Inferno" for
 * "Inf. 1". A numbered abbreviation whose title does not end in its number ("An. 1", 學而 Xué ér) has none.
 */
function titleStem(title: string, number: string | undefined): string | undefined {
  if (number === undefined) return title;
  const m = title.match(/^(.+?)(?:,\s*\p{L}+)?\s+([\d.]+|[IVXLCDM]+)$/u);
  if (!m) return undefined;
  const division = m[2]!;
  return division === number || (/^\d+$/.test(number) && division === roman(Number(number))) ? m[1] : undefined;
}

/**
 * A citation as printed: the abbreviation and a row id or numbered line. When the abbreviation ends with the
 * citation's first level ("Aen. 1" and "1.742"), that number is not repeated.
 */
export function formatCite(work: CiteWork, cite: string): string {
  const number = abbrNumber(work.abbr);
  // A section lettered like Mencius's "Men. 1A" is continued with a dot, but its letter is in no row id.
  if (number === undefined) return `${work.abbr}${/\s\d+[AB]$/.test(work.abbr) ? "." : " "}${cite}`;
  if (work.levels.length > 1 && !work.levels[0]!.belowAbbr && cite.startsWith(`${number}.`)) {
    return `${work.abbr}.${cite.slice(number.length + 1)}`;
  }
  return `${work.abbr}.${cite}`;
}

/** A section cited by its slug rather than a number, as printed: the abbreviation and the section's heading ("Urf. 1 · Leben und Kosmos"). */
export function formatSectionCite(work: Pick<CiteWork, "abbr">, heading: string): string {
  return `${work.abbr} · ${heading}`;
}

/** Lowercase, without accents, with dots, commas, colons, brackets and spaces as single spaces: "Aen. 1.157" → "aen 1 157". */
export function citeKey(text: string): string {
  return text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[\s.,:[\]§]+/g, " ").trim();
}

/** citeKey with numbers written onto names split off, in names and typed citations alike: "Ps23", "1Sam", "Men. 1A7". */
function nameKey(text: string): string {
  return citeKey(text)
    .replace(/^(\p{L}{2,})(?=\d)/u, "$1 ")
    .replace(/(^|\s)([1-4])(\p{L}{2,})(?!\p{L})/gu, "$1$2 $3")
    .replace(/(\d[a-e])(?=\d)/g, "$1 ");
}

const HOMER_BOOKS = "αβγδεζηθικλμνξοπρστυφχψω";

function typedKey(input: string): string {
  // Homer's books by their letters: "Od. α 8"; alone, "Γ 277" is the Iliad's third book and "λ 109" the Odyssey's.
  const text = plain(input).replace(
    /(^|\b(?:il|od)[\s.]+)([Α-Ωα-ω])[\s.]+(?=\d+$)/iu,
    (match, name: string, letter: string) => {
      const lower = letter.toLowerCase();
      const book = HOMER_BOOKS.indexOf(lower) + 1;
      return book ? `${name || (letter === lower ? "Od. " : "Il. ")}${book} ` : match;
    },
  );
  return nameKey(text);
}

interface Names {
  /** Each name with its rank: abbreviation, title, abbreviation less edition or a Bible book's names, other names. */
  names: (readonly [key: string, rank: number])[];
  /** The abbreviation without its number, as written. */
  stem: string;
  /** The number's parts, lowercased: ["1"], ["3", "50"], ["1a"]; empty without one. */
  number: string[];
  /** Whether row ids begin with the number. */
  repeats: boolean;
  /** The Bible book or else the abbreviation, the numbering it follows, and whether it is a Bible book. */
  book: string;
  greek: boolean;
  bible: boolean;
}

const namesCache = new WeakMap<CiteWork, Names>();

function namesOf(work: CiteWork): Names {
  const cached = namesCache.get(work);
  if (cached) return cached;
  const section = SECTION.exec(work.abbr)?.[1];
  const stem = abbrStem(work.abbr);
  const number = section === undefined ? [] : section.toLowerCase().split(".");
  const edition = stem.match(EDITION_PREFIX)?.[1];
  const bare = edition ? stem.replace(EDITION_PREFIX, "") : stem;
  const names: Names["names"] = [];
  const add = (rank: number, text: string) => {
    const key = nameKey(text);
    if (key) names.push([key, rank]);
  };

  add(0, stem);
  const title = work.title === undefined ? undefined : titleStem(work.title, section);
  if (title) add(1, title);

  const bareKey = citeKey(bare);
  const misnomer = edition === "Vulg." ? VULGATE_ALIASES[bareKey] : undefined;
  const bareKeys = [bareKey];
  if (edition) {
    add(2, bare);
    if (edition === "LXX" && LXX_WITNESS.test(bare)) {
      add(2, bare.replace(LXX_WITNESS, ""));
      bareKeys.push(citeKey(bare.replace(LXX_WITNESS, "")));
    }
  }
  const bookKey = citeKey(misnomer ?? bare.replace(LXX_WITNESS, ""));
  const synonyms = [
    ...bareKeys.flatMap((key) => BOOK_OF[key] ?? []),
    ...(misnomer ? [misnomer, ...BOOK_OF[misnomer] ?? []] : []),
  ];
  for (const synonym of synonyms) {
    // The Vulgate's "1 Kgs" is its own book, not its 3 Kings by the other Bibles' name.
    if (synonym === bareKey || (edition === "Vulg." && Object.hasOwn(VULGATE_ALIASES, synonym))) continue;
    add(2, synonym);
    if (edition) add(2, `${edition} ${synonym}`);
  }
  // Below the Bible's names: "Marc" is Mark before it is Plutarch's Marcellus.
  for (const [, works] of AUTHORS) {
    for (const prefix of works) if (prefix.endsWith(" ") && stem.startsWith(prefix)) add(3, stem.slice(prefix.length));
  }
  // "Men." covers each lettered section, "Muq." not "Muq. Pr.", whose stem has no number.
  for (const name of WORK_NAMES[stem]?.split("|") ?? []) add(3, name);
  if (title && number.length === 0) {
    const short = title.replace(LEADING_BOOK_TITLE, "");
    if (short !== title) add(3, short);
    const variant = edition && /^(.+?)\s*\(([^)]+)\)$/.exec(short);
    if (variant) {
      add(3, variant[1]!);
      if (!/^(?:Codex|Old Greek|Theodotion)\b/i.test(variant[2]!)) add(3, variant[2]!);
    }
  }
  if (work.english && number.length === 0 && !work.english.includes(" in ")) {
    add(3, work.english.replace(LEADING_BOOK_TITLE, "").replace(/^The\s+/, ""));
  }

  const repeats = section !== undefined
    && (work.span ? rowsRepeat(section.toLowerCase(), work.span) : !work.levels[0]?.belowAbbr);
  const book = BOOK_OF[bookKey]?.[0] ?? bookKey;
  const result: Names = {
    names,
    stem,
    number,
    repeats,
    book,
    greek: edition !== undefined && (GREEK_NUMBERING[book]?.includes(edition) ?? false),
    bible: edition !== undefined || Object.hasOwn(BOOK_OF, bookKey),
  };
  namesCache.set(work, result);
  return result;
}

/** A part's letter series ("f007"; roman "vi" counts as its own), number and suffix. */
function partKey(part: string): [string, number, string] {
  const m = /^([a-z]?)(\d+)(.*)$/.exec(part);
  if (m) return [m[1]!, Number(m[2]), m[3]!];
  return part === "pr" ? ["", 0, ""] : ["r", fromRoman(part), ""];
}

/**
 * Compares citations part by part. A part typed without a suffix equals every suffix ("2" holds "2a"), and a shorter
 * citation equals what it begins, unless `exact`.
 */
function compareCites(a: readonly string[], b: readonly string[], exact = false): number {
  for (let i = 0; i < a.length && i < b.length; i++) {
    const [p, n, s] = partKey(a[i]!);
    const [q, m, t] = partKey(b[i]!);
    const d = p !== q ? (p < q ? -1 : 1) : n - m || (s === t || (!exact && !s) ? 0 : s < t ? -1 : 1);
    if (d) return Math.sign(d);
  }
  return exact ? a.length - b.length : 0;
}

/** The parts before the last one, with the last of them counted on: the chapter after "1.3" is "1.4". */
const nextParent = (parent: string) => parent.replace(/\d+[a-z]?$/, (n) => String(parseInt(n, 10) + 1));

/**
 * What a work holds, from the citations of its rows, lines and verses in reading order, its innermost `level` named;
 * undefined when none is numbered. Where that level is verses, lines or sections, each chapter's are listed too,
 * space-separated: "31 25 24" is up to 31, then 25, then 24 in successive chapters; "5:15-48" names a chapter that does
 * not follow the one before and the verses it has.
 */
export function citeSpan(cites: Iterable<string>, level: string): CiteSpan | undefined {
  let from: string[] | undefined;
  let to: string[] | undefined;
  const byVerse = level === "Verse";
  const counted = byVerse || level === "Section" || level.startsWith("Line");
  const chapters = new Map<string, Set<number>>();
  for (const cite of cites) {
    const parts = cite.split(".");
    if (!parts.every((part) => ID_PART.test(part))) continue;
    if (!from || compareCites(parts, from, true) < 0) from = parts;
    if (!to || compareCites(parts, to, true) > 0) to = parts;
    if (!counted || parts.length < 2) continue;
    const parent = cite.slice(0, cite.lastIndexOf("."));
    let held = chapters.get(parent);
    if (!held) chapters.set(parent, held = new Set());
    held.add(parseInt(parts.at(-1)!, 10));
  }
  if (!from || !to) return undefined;
  // Chapters that are each one numbered row (Caesar's, printed whole) say nothing about what is inside them.
  if (chapters.size < 2 || (!byVerse && [...chapters.values()].every((held) => Math.max(...held) <= 1))) {
    return [from.join("."), to.join(".")];
  }
  const groups: string[] = [];
  let expected: string | undefined;
  for (const [parent, held] of chapters) {
    const runs: [number, number][] = [];
    // Only verses are known one by one; a line or section number is checked against the chapter's last.
    for (const verse of byVerse ? [...held].sort((a, b) => a - b) : []) {
      const run = runs.at(-1);
      if (run && verse === run[1] + 1) run[1] = verse;
      else runs.push([verse, verse]);
    }
    const listed = !byVerse
      ? String(Math.max(...held))
      : runs.length === 1 && runs[0]![0] === 1 ? String(runs[0]![1]) : runs.map((r) => r.join("-")).join(",");
    groups.push(parent === expected ? listed : `${parent}:${listed}`);
    expected = nextParent(parent);
  }
  return [from.join("."), to.join("."), groups.join(" ")];
}

/** Whether a span's chapters have the one `parts` cites, or the verse, line or section of it. */
function holdsInChapter(chapters: string, parts: readonly string[]): boolean {
  let parent = "";
  for (const group of chapters.split(" ")) {
    const colon = group.indexOf(":");
    parent = colon < 0 ? nextParent(parent) : group.slice(0, colon);
    const chapter = parent.split(".");
    if (parts.length <= chapter.length) {
      if (compareCites(parts, chapter) === 0) return true;
      continue;
    }
    // Exactly: chapter 92 is not chapter 92c.
    if (parts.length !== chapter.length + 1 || !parts.every((part, i) => i === chapter.length || part === chapter[i])) continue;
    const verse = parseInt(parts.at(-1)!, 10);
    const runs = group.slice(colon + 1);
    if (!runs.includes("-")) return verse <= Number(runs);
    return runs.split(",").some((run) => {
      const [lo, hi] = run.split("-");
      return verse >= Number(lo) && verse <= Number(hi);
    });
  }
  return false;
}

function holds(work: CiteWork, parts: readonly string[]): boolean {
  const span = work.span;
  if (!span) return parts.length <= work.levels.length;
  if (parts.some((part) => WORD_PART.test(part))) return true;
  const from = span[0].split(".");
  const to = span[1].split(".");
  if (parts.length > Math.max(from.length, to.length) || compareCites(parts, from) < 0) return false;
  // Where the chapters are listed, the last one need not be the highest: Polybius 12.28b stands after 12.28.
  return span[2] === undefined ? compareCites(parts, to) <= 0 : holdsInChapter(span[2], parts);
}

/**
 * Whether `cite` has a page letter where the work's citations show none: "Tim. 26c" is a page of the Timaeus before it
 * is a chapter of Plutarch's Timoleon.
 */
function unlettered(work: CiteWork, cite: string): boolean {
  const bounds = work.span?.slice(0, 2).map((bound) => bound!.split("."));
  return bounds !== undefined && cite.split(".").some((part, i) =>
    /\d[a-e]$/.test(part) && !bounds.some((bound) => /\d[a-e]$/.test(bound[i] ?? "")));
}

/** Drops the labels before numbers; "m. 9" after a book (`inBook`, or one among the words) is its meter m9. */
function unlabelled(tokens: readonly string[], inBook: boolean): string[] {
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    const next = tokens[i + 1];
    if (next === undefined || !(/^\d/.test(next) || fromRoman(next))) out.push(token);
    else if ((token === "m" || token === "p") && (inBook || out.length > 0)) {
      out.push(token + deroman(next));
      i++;
    } else if (!LABEL.test(token)) out.push(token);
  }
  return out;
}

const lettered = (tokens: readonly string[]) => {
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const next = tokens[i + 1];
    if (next !== undefined && /^\d+$/.test(tokens[i]!) && /^[a-e]$/.test(next) && !/^\d/.test(tokens[i + 2] ?? "")) {
      out.push(tokens[i]! + next);
      i++;
    } else out.push(tokens[i]!);
  }
  return out;
};

/** The readings of the words after a name, likeliest first: as typed, with roman numbers, then without labels. */
function readings(rest: readonly string[], inBook: boolean): string[][] {
  const typed = lettered(rest);
  const out: string[][] = [];
  for (const tokens of [typed, typed.map(deroman), unlabelled(typed, inBook).map(deroman)]) {
    if (!tokens.every((t) => ID_PART.test(t) || WORD_PART.test(t))) continue;
    out.push(tokens);
    // A line of a Bekker or Stephanus page, "1253a10": the page holds it.
    if (tokens.length > 1 && /^\d+[a-e]$/.test(tokens.at(-2)!) && /^\d+$/.test(tokens.at(-1)!)) out.push(tokens.slice(0, -1));
  }
  return out;
}

/** The citation of `work` that the words after its name give, with the name's number filled in as its rows want it. */
function citeIn(work: CiteWork, names: Names, rest: readonly string[]): string | undefined {
  const { number, repeats } = names;
  for (const tokens of readings(rest, number.length > 0)) {
    if (tokens.length === 0) return "";
    if (repeats) {
      const full = [...number, ...tokens];
      if (holds(work, full)) return full.join(".");
      // "Aen. 1 1.157" says the book twice.
      if (work.span && !number.every((n, i) => tokens[i] === n)) continue;
    }
    if (holds(work, tokens)) return tokens.join(".");
  }
  return undefined;
}

/**
 * Whether a series numbered by its abbreviations runs on through its works (Bekker and Stephanus pages, the Cid's
 * lines) rather than restarting in each, so that a citation may leave the number out.
 */
function runsOn(stem: string, works: readonly CiteWork[]): boolean {
  const spans: [string[], string[]][] = [];
  for (const work of works) {
    const names = namesOf(work);
    if (names.stem !== stem) continue;
    if (!work.span) return false;
    const skip = names.repeats ? names.number.length : 0;
    spans.push([work.span[0].split(".").slice(skip), work.span[1].split(".").slice(skip)]);
  }
  spans.sort((a, b) => compareCites(a[0], b[0], true));
  // Neighbors may share a page or a couple of lines where they meet.
  return spans.every((span, i) => i === 0
    || (compareCites(span[0], spans[i - 1]![0], true) > 0 && compareCites(span[1], spans[i - 1]![1], true) >= 0));
}

interface Match<W> extends CiteTarget<W> {
  length: number;
  rank: number;
}

const better = <W>(a: Match<W>, b: Match<W>) => a.length > b.length || (a.length === b.length && a.rank < b.rank);

/**
 * Each work of `works` that the citation names and that holds it, and the best work it names that does not. The longest
 * name wins, so "HHv 3" is not read as "HH" and "BhG 12" not as "BhG 1".
 */
function matchWorks<W extends CiteWork>(typed: string, works: readonly W[]): { held: Map<W, Match<W>>; named?: Match<W> } {
  const queries: { text: string; author: number; by?: readonly string[] }[] = [{ text: typed, author: 0 }];
  for (const [name, by] of AUTHOR_WORKS) {
    if (typed.startsWith(`${name} `)) queries.push({ text: typed.slice(name.length + 1), author: name.length + 1, by });
  }
  const held = new Map<W, Match<W>>();
  let named: Match<W> | undefined;
  const series = new Map<string, boolean>();
  for (const work of works) {
    const names = namesOf(work);
    for (const { text, author, by } of queries) {
      if (by && !isBy(names.stem, by)) continue;
      for (const [key, rank] of names.names) {
        if (text !== key && !(text.startsWith(key) && text[key.length] === " ")) continue;
        let rest = text.slice(key.length + 1).split(" ").filter(Boolean);
        let length = author + key.length;
        const { number } = names;
        if (number.length > 0 && number.every((n, i) => rest[i] !== undefined && deroman(rest[i]!) === n)) {
          rest = rest.slice(number.length);
          length += number.join(" ").length + 1;
        } else if (number.length > 0) {
          if (rest.length === 0) continue;
          let on = series.get(names.stem);
          if (on === undefined) series.set(names.stem, on = runsOn(names.stem, works));
          if (!on) rest = ["?", ...rest];
        }
        const known = held.get(work);
        const match: Match<W> = { work, cite: "", length, rank };
        if (known && !better(match, known)) continue;
        let cite = citeIn(work, names, rest);
        // A chapter printed whole is still cited with the line in it ("Laozi 1.1"), which yields to a work numbering both.
        const lined = cite === undefined && rest.length === 2 && /^\d+$/.test(rest[1]!)
          && work.levels.length === 1 && work.levels[0]!.name === "Chapter";
        if (lined) cite = citeIn(work, names, rest.slice(0, 1));
        if (cite !== undefined) {
          match.cite = cite;
          if (lined || unlettered(work, cite)) match.rank += 2;
          held.set(work, match);
        } else if (rest.some((t) => /\d/.test(t)) && (!named || better(match, named))) named = match;
      }
    }
  }
  return { held, named };
}

/** Whether `b` holds the same text as `a` under the same numbers: a version of the Bible book, or a section beside it. */
function sameText(a: Names, b: Names): boolean {
  if (a.book !== b.book || a.greek !== b.greek) return false;
  return a.bible || b.bible || a.names[0]![0] === b.names[0]![0] && a.number.join() === b.number.join();
}

export interface CiteLookup<W> {
  /** The passage in every work that has it, the best reading first. */
  targets: CiteTarget<W>[];
  /** A work the citation names, when no work holds the passage. */
  missing?: W;
}

/**
 * The passages a typed citation names among the works of the current reader (`here`) and of the others. The current
 * reader's works win; then every other version of the same Bible book with the same numbering is listed, and any other
 * work the words name equally well. With `current`, a citation of numbers alone is read in that work, then in the works
 * beside it that the same abbreviation names.
 */
export function lookupCite<W extends CiteWork>(
  input: string,
  here: readonly W[],
  elsewhere: readonly W[] = [],
  current?: W,
): CiteLookup<W> {
  // "v. 1085" inside a poem.
  const numbers = input.trim().replace(/^(?:vv?|ll?|lines?|verse)\.?\s*(?=\d)/i, "");
  if (current && isBareCite(numbers)) return lookupBare(numbers, current, here);
  const typed = typedKey(input);
  const local = matchWorks(typed, here);
  const remote = matchWorks(typed, elsewhere);
  let primary: Match<W> | undefined;
  for (const { held } of [local, remote]) {
    for (const match of held.values()) if (!primary || better(match, primary)) primary = match;
    if (primary) break;
  }
  if (!primary) {
    // Else a book we lack by an author we hold ("Tac. Ann. 1.1"): any work of theirs says the citation was understood.
    const by = /\d/.test(typed) ? AUTHOR_WORKS.find(([name]) => typed.startsWith(`${name} `))?.[1] : undefined;
    const theirs = (work: W) => by !== undefined && isBy(namesOf(work).stem, by);
    return { targets: [], missing: (local.named ?? remote.named)?.work ?? here.find(theirs) ?? elsewhere.find(theirs) };
  }

  const names = namesOf(primary.work);
  const parts = primary.cite ? primary.cite.split(".") : [];
  const targets: CiteTarget<W>[] = [{ work: primary.work, cite: primary.cite }];
  for (const { works, held } of [{ works: here, held: local.held }, { works: elsewhere, held: remote.held }]) {
    for (const work of works) {
      if (work === primary.work) continue;
      const other = namesOf(work);
      const match = held.get(work);
      if (sameText(names, other)) {
        if (parts.length === 0 || holds(work, parts)) targets.push({ work, cite: primary.cite });
      } else if (match && match.length === primary.length && match.rank === primary.rank && !(names.bible && other.bible)) {
        targets.push({ work, cite: match.cite });
      }
    }
  }
  return { targets };
}

function lookupBare<W extends CiteWork>(input: string, current: W, here: readonly W[]): CiteLookup<W> {
  const names = namesOf(current);
  const tokens = typedKey(input).split(" ");
  const own = (parts: readonly string[]) => holds(current, parts) ? { targets: [{ work: current, cite: parts.join(".") }] } : undefined;
  // "1A.7" inside Men. 1A names the section; its rows have no letter.
  const sectioned = /[a-z]$/.test(names.number[0] ?? "") && tokens[0] === names.number[0];
  if (!sectioned) {
    const found = own(tokens) ?? (tokens.length === 1 && names.repeats ? own([...names.number, ...tokens]) : undefined);
    if (found) return found;
  }
  const beside = lookupCite(`${names.stem} ${input}`, here);
  if (beside.targets.length > 0) return beside;
  return (names.repeats ? own([...names.number, ...tokens]) : undefined) ?? { targets: [], missing: current };
}

/** The work and row or line a typed citation names, or undefined when no work holds it. */
export function resolveCite<W extends CiteWork>(input: string, works: readonly W[]): CiteTarget<W> | undefined {
  return lookupCite(input, works).targets[0];
}
