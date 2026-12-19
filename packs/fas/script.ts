// Classical Persian vocalization detection, IJMES transliteration, and Steingass headword-reading extraction.
// Matches the classical vowel system documented in corpora/fas/persian/shahnameh/data/VOWELS.md and Steingass (short
// a i u, long ā ī ū, diphthongs ay aw; silent final ه after a short vowel; khw for خو vāv-i maʿdūla; eżāfe as -i
// or -yi after silent ه; long vowels do not mark a separate preceding short vowel). Consonants follow IJMES Persian
// (p ch zh g, kh sh gh, s̱ ḥ ẕ ṣ ż ṭ ẓ ʿ, v), matching Glossa's guides (Abu’l-Fażl, Ḥasanak, ʿAlāʾī).
// Unvocalized words outside a small closed class and unambiguous long-vowel shapes return "". Callers rendering
// inline transliteration should gate at the row or work level with `hasPersianVowels` rather than calling
// `vocalizedPersianToLatin` token-by-token on unvocalized prose works.

import { unescapeHtml } from "../../src/lib/entry-html";

const FATHA = "\u064E";
const DAMMA = "\u064F";
const KASRA = "\u0650";
const SHADDA = "\u0651";
const SUKUN = "\u0652";
const MADDA = "\u0653";
const HAMZA_ABOVE = "\u0654";
const HAMZA_BELOW = "\u0655";
const DAGGER_ALIF = "\u0670";
const ZWNJ = "\u200C";

/** Any Persian/Arabic vocalization mark: tanwīn, short vowels, shadda, sukūn, or dagger alif. */
const DIACRITICS = /[\u064B-\u0652\u0670]/u;
/**
 * Marks that confirm vocalization (short vowels, dammatan/kasratan, sukūn, dagger alif).
 * Excludes bare shadda (قصّه, اللّه), bare fatḥatan (مثلاً, اصلاً), and decomposed eżāfe hamza U+0654 (همهٔ),
 * all of which appear in otherwise unvocalized Persian prose.
 */
const VOWEL_MARKS = /[\u064C-\u0650\u0652\u0670]/u;
const PERSIAN_WORD = /[\u0621-\u063A\u0640-\u0655\u066E-\u06D3\u06D5\u200C]+/gu;
const PERSIAN_LETTER = /[\u0621-\u063A\u0641-\u064A\u0671\u067E\u0686\u0698\u06A9\u06AF\u06C0\u06CC]/u;

const SHORT_VOWEL: Readonly<Record<string, string>> = {
  "\u064B": "a", "\u064C": "u", "\u064D": "i", [FATHA]: "a", [DAMMA]: "u", [KASRA]: "i",
};
const TANWIN_MARKS = /[\u064B-\u064D]/u;

const LONG_VOWEL: Readonly<Record<string, string>> = { "ا": "ā", "و": "ū", "ی": "ī" };

const CONSONANTS: Readonly<Record<string, string>> = {
  "ء": "ʾ", "أ": "ʾ", "إ": "ʾ", "ؤ": "ʾ", "ئ": "ʾ",
  "ب": "b", "پ": "p", "ت": "t", "ث": "s̱", "ج": "j", "چ": "ch", "ح": "ḥ", "خ": "kh", "د": "d", "ذ": "ẕ",
  "ر": "r", "ز": "z", "ژ": "zh", "س": "s", "ش": "sh", "ص": "ṣ", "ض": "ż", "ط": "ṭ", "ظ": "ẓ", "ع": "ʿ",
  "غ": "gh", "ف": "f", "ق": "q", "ک": "k", "ك": "k", "گ": "g", "ل": "l", "م": "m", "ن": "n", "و": "v",
  "ه": "h", "ة": "h", "ی": "y", "ي": "y", "ى": "y",
};

/** Common function words left unmarked in vocalized Persian (and unambiguous in isolation). */
const UNMARKED_WORDS: Readonly<Record<string, string>> = {
  "و": "u", "او": "ū", "این": "īn", "آن": "ān", "از": "az", "در": "dar", "بر": "bar", "به": "bi",
  "که": "ki", "چه": "chi", "چو": "chū", "تو": "tū", "دو": "du", "را": "rā", "با": "bā", "تا": "tā",
  "ما": "mā", "یا": "yā", "بی": "bī", "کی": "kay", "ای": "ay", "نا": "nā", "هم": "ham", "نه": "na",
  "هر": "har", "اگر": "agar", "نیست": "nīst", "چیست": "chīst", "کیست": "kīst", "اوست": "ūst",
};

/** Common unmarked Persian two-consonant final clusters after a long vowel (e.g. راست, داشت, بانگ, ماند). */
const FINAL_CLUSTERS = new Set(["ست", "شت", "خت", "فت", "ند", "نگ"]);
/**
 * High-frequency unmarked Persian words whose و/ی conceals a short vowel, diphthong, or alif maqṣūra in unvocalized
 * prose (explicitly vocalized in the Shahnameh, e.g. خوَد, شَوَد, خوَش, بَیت).
 */
const AMBIGUOUS_UNMARKED = new Set(["خود", "شود", "خوش", "بیت", "پیک", "دوم", "سوم", "مولی"]);

const normalizeLetter = (ch: string): string => (ch === "ي" || ch === "ى" ? "ی" : ch === "ك" ? "ک" : ch);

/** Whether `text` contains Persian/Arabic diacritics (short vowels, tanwīn, shadda, sukūn, or dagger alif). */
export const hasPersianVowels = (text: string): boolean => DIACRITICS.test(text);

/**
 * Checks whether an unmarked Persian word part consists strictly of explicit long-vowel syllables (no unwritten
 * short vowels), matching Shahnameh tokens like داد, راز, بیداد, آگاه, خواب, بانگ while rejecting unvocalized
 * prose words like کتاب, امیر, وزیر, آمد, دیگر, باید, خواجه, میان, روان, and قصّه.
 */
function isLongVowelOnlyPart(raw: string): boolean {
  if (raw in UNMARKED_WORDS) return true;
  if (/[\u064B-\u0655\u0670\u0649]/u.test(raw)) return false;
  const part = [...raw.replace(/\u0640|\u200D/gu, "")].map(normalizeLetter).join("");
  if (!part || AMBIGUOUS_UNMARKED.has(part)) return false;

  let i = 0;
  let hasLong = false;
  while (i < part.length) {
    const ch = part[i]!;
    const next = part[i + 1];
    const afterNext = part[i + 2];
    if (ch === "آ") {
      hasLong = true;
      i++;
    } else if (i === 0 && ch === "ا" && (next === "و" || next === "ی")) {
      // Initial او / ای (ایران, ایشان, ایدون).
      hasLong = true;
      i += 2;
    } else if (ch === "خ" && next === "و" && (afterNext === "ا" || afterNext === "ی")) {
      // خو vāv-i maʿdūla before ā/ī (خواب, خوار, خویش, خواست).
      hasLong = true;
      i += 3;
    } else if (i === 0 && (ch === "و" || ch === "ی") && next === "ا") {
      // Initial glide before ā (یاد, یال, یار).
      hasLong = true;
      i += 2;
    } else if (ch === "ا") {
      return false;
    } else if (hasLong && (ch === "و" || ch === "ی") && i === part.length - 1) {
      // Trailing glide after a long vowel (جای, پای, روی, اوی, دیو, گیو).
      i++;
    } else if (hasLong && (ch === "و" || ch === "ی") && next && (next === "ا" || next === "و" || next === "ی") && next !== ch) {
      // Intervocalic glide after a long vowel (آوا, کاووس, جویی, جایی, آیین, گویا), rejecting یوا (حیوان).
      const prev = part[i - 1];
      if ((prev === "آ" || prev === "ا" || prev === "و" || prev === "ی") && !(ch === "و" && prev === "ی" && next === "ا")) {
        hasLong = true;
        i += 2;
      } else {
        return false;
      }
    } else if (ch in CONSONANTS) {
      if (i === 0 && (ch === "و" || ch === "ی")) return false;
      if (next === "ا" || next === "آ" || next === "و" || next === "ی") {
        // Reject C + و/ی + ا (میان, روان, ضیاع), which in unvocalized text hides a short vowel.
        if ((next === "و" || next === "ی") && afterNext === "ا") return false;
        hasLong = true;
        i += 2;
      } else if (hasLong && i === part.length - 1 && (part[i - 1] === "آ" || part[i - 1] === "ا" || part[i - 1] === "و" || part[i - 1] === "ی" || ch !== "ه")) {
        i++;
      } else if (hasLong && i === part.length - 2 && next && FINAL_CLUSTERS.has(ch + next)) {
        i += 2;
      } else {
        return false;
      }
    } else {
      return false;
    }
  }
  return hasLong;
}

const isReadableWord = (word: string): boolean => {
  if (VOWEL_MARKS.test(word)) return true;
  if (word.includes(SHADDA)) return false;
  const parts = word.split(ZWNJ).filter(Boolean);
  return parts.length > 0 && parts.every(isLongVowelOnlyPart);
};

interface Sign {
  base: string;
  short?: string;
  tanwin: boolean;
  shadda: boolean;
  sukun: boolean;
  madda: boolean;
  hamza: boolean;
  dagger: boolean;
}

function parseSigns(part: string): Sign[] {
  const out: Sign[] = [];
  for (const ch of part) {
    if (ch === "\u0640" || ch === "\u200D") continue;
    if (ch === "ۀ") {
      out.push({ base: "ه", tanwin: false, shadda: false, sukun: false, madda: false, hamza: true, dagger: false });
      continue;
    }
    const last = out.at(-1);
    if (last && ch in SHORT_VOWEL) {
      last.short = SHORT_VOWEL[ch];
      last.tanwin = TANWIN_MARKS.test(ch);
      continue;
    }
    if (last && ch === SHADDA) { last.shadda = true; continue; }
    if (last && ch === SUKUN) { last.sukun = true; continue; }
    if (last && ch === MADDA) { last.madda = true; continue; }
    if (last && ch === HAMZA_ABOVE) { last.hamza = true; continue; }
    if (last && ch === HAMZA_BELOW) { continue; }
    if (last && ch === DAGGER_ALIF) { last.dagger = true; continue; }
    if (/\p{M}/u.test(ch)) continue;
    out.push({ base: normalizeLetter(ch), tanwin: false, shadda: false, sukun: false, madda: false, hamza: false, dagger: false });
  }
  return out;
}

const isBare = (s: Sign | undefined): boolean =>
  s !== undefined && !s.short && !s.shadda && !s.sukun && !s.madda && !s.hamza;

type Token = { kind: "C"; sym: string } | { kind: "V"; sym: string; long: boolean } | { kind: "SEP"; sym: string };

function transliteratePart(part: string, partIndex: number, totalParts: number, totalLetters: number): string {
  const exact = UNMARKED_WORDS[part];
  // Standalone/initial ای is vocative ay; after ZWNJ (نَه‌ای, بَندَه‌ای) it is the enclitic/indefinite -ī.
  if (exact !== undefined && (partIndex === 0 || part !== "ای")) return exact;

  const letters = parseSigns(part);
  if (!letters.length) return "";
  if (letters.length === 1 && letters[0]!.base === "و") {
    const only = letters[0]!;
    if (only.sukun) return "v";
    if (only.short) return `v${only.short}`;
    return "u";
  }

  const tokens: Token[] = [];
  const isLastPart = partIndex === totalParts - 1;
  const pushVowel = (s: Sign, isWordEnd: boolean) => {
    if (!s.short) return;
    if (s.short === "i" && !s.tanwin && isWordEnd && totalLetters > 1) {
      tokens.push({ kind: "SEP", sym: "-" });
    }
    tokens.push({ kind: "V", sym: s.short, long: false });
    if (s.tanwin) tokens.push({ kind: "C", sym: "n" });
  };
  const pushConsonant = (s: Sign, sym: string, isWordEnd: boolean) => {
    if (s.shadda) tokens.push({ kind: "C", sym });
    tokens.push({ kind: "C", sym });
    pushVowel(s, isWordEnd);
  };
  const pushLong = (base: string) => {
    const longSym = LONG_VOWEL[base]!;
    const last = tokens.at(-1);
    if (last?.kind === "V" && !last.long && (
      base === "ا" && last.sym === "a" || base === "و" && last.sym === "u" || base === "ی" && last.sym === "i"
    )) {
      last.sym = longSym;
      last.long = true;
    } else {
      tokens.push({ kind: "V", sym: longSym, long: true });
    }
  };

  for (let i = 0; i < letters.length; i++) {
    const s = letters[i]!;
    const prev = letters[i - 1];
    const next = letters[i + 1];
    const afterNext = letters[i + 2];
    const isPartStart = i === 0;
    const isPartEnd = i === letters.length - 1;
    const isWordEnd = isLastPart && isPartEnd;
    const last = tokens.at(-1);

    if (s.base === "آ" || (s.base === "ا" && s.madda)) {
      if (last?.kind === "V") tokens.push({ kind: "SEP", sym: "-" });
      tokens.push({ kind: "V", sym: "ā", long: true });
      continue;
    }

    if (s.base === "ا") {
      if (s.tanwin && isPartEnd) {
        if (last?.kind === "V" && !last.long && last.sym === "a") tokens.push({ kind: "C", sym: "n" });
        else { tokens.push({ kind: "V", sym: s.short ?? "a", long: false }, { kind: "C", sym: "n" }); }
      } else if (s.short) {
        if (s.hamza && !isPartStart && !prev?.sukun) tokens.push({ kind: "C", sym: "ʾ" });
        else if (last?.kind === "V") tokens.push({ kind: "SEP", sym: "-" });
        pushVowel(s, isWordEnd);
      } else if (isPartStart || prev?.sukun) {
        // Initial bare ا before و/ی opens ī/ū (او, ایران, کْاین → kīn, سراپرده‌ای → -ī).
        if (next && (next.base === "و" || next.base === "ی") && isBare(next)) {
          tokens.push({ kind: "V", sym: LONG_VOWEL[next.base]!, long: true });
          i++;
        } else if (prev?.sukun) {
          pushLong("ا");
        }
      } else if (prev?.tanwin && isPartEnd) {
        // Silent seat of tanwīn fatḥa.
      } else {
        pushLong("ا");
      }
      continue;
    }

    if (s.base === "و" || s.base === "ی") {
      if (s.dagger) {
        pushLong("ا");
      } else if (s.hamza) {
        tokens.push({ kind: "SEP", sym: "-" }, { kind: "C", sym: "y" }, { kind: "V", sym: "i", long: false });
      } else if (s.short || s.shadda || s.sukun) {
        if (s.base === "و" && prev?.base === "خ" && isBare(prev) && last?.kind === "C") {
          last.sym = "khw";
          pushVowel(s, isWordEnd);
        } else if (s.base === "ی" && s.sukun && !s.short && !s.shadda && isPartEnd && last?.kind === "C") {
          pushLong("ی");
        } else {
          pushConsonant(s, CONSONANTS[s.base]!, isWordEnd);
        }
      } else if (s.base === "و" && prev?.base === "خ" && !prev.shadda && !prev.sukun && (
        (!prev.short && next && (next.base === "ا" || next.base === "ی") && isBare(next)) ||
        (prev.short === "a" && next && !(next.base in LONG_VOWEL))
      )) {
        // Silent و of خوا/خوی (khwāb, khwīsh) and خَو before a consonant (khward).
        const kh = prev.short ? tokens.at(-2) : last;
        if (kh?.kind === "C") kh.sym = "khw";
      } else if (next?.base === "ا" && isBare(next) && !next.tanwin) {
        // Glide before ā (یاد, بیامد, جوان).
        tokens.push({ kind: "C", sym: CONSONANTS[s.base]! });
      } else if (s.base === "و" && isPartStart && partIndex > 0 && next && !(next.base in LONG_VOWEL)) {
        // Bare و opening the second half of a copulative pair (گُفت‌وگوی → guft-u-gūy).
        tokens.push({ kind: "V", sym: "u", long: false }, { kind: "SEP", sym: "-" });
      } else if (isPartStart) {
        tokens.push({ kind: "C", sym: CONSONANTS[s.base]! });
      } else if (s.base === "ی" && next?.base === "ی" && isBare(next)) {
        tokens.push({ kind: "C", sym: "y" });
      } else if (last?.kind === "V" && last.long) {
        tokens.push({ kind: "C", sym: CONSONANTS[s.base]! });
      } else if (last?.kind === "V" && last.sym === "a") {
        // Classical diphthong after fatha: نَو → naw, کَی → kay, خَیمَه → khayma.
        tokens.push({ kind: "C", sym: s.base === "و" ? "w" : "y" });
      } else if (s.base === "و" && last?.kind === "V" && last.sym === "u") {
        // Per VOWELS.md: damma + bare و is short u written long (تُو, سُویِ), except v before a single ی (نُوی → nuvī).
        if (next?.base === "ی" && isBare(next) && !(afterNext?.base === "ی" && isBare(afterNext))) {
          tokens.push({ kind: "C", sym: "v" });
        }
      } else {
        pushLong(s.base);
      }
      continue;
    }

    if (s.base === "ه" || s.base === "ة") {
      if (s.shadda) {
        pushConsonant(s, "h", isWordEnd);
      } else if (s.hamza) {
        tokens.push({ kind: "SEP", sym: "-" }, { kind: "C", sym: "y" }, { kind: "V", sym: "i", long: false });
      } else if (s.short) {
        pushConsonant(s, "h", isWordEnd);
      } else if (isPartEnd && last?.kind === "V" && !last.long && (!s.sukun || !isLastPart)) {
        // Silent hā-yi ghayr-i malfūẓ after a short vowel (نامَه, هَمَه, کِه, بِه, پَردَه‌سَرای).
      } else {
        pushConsonant(s, "h", isWordEnd);
      }
      continue;
    }

    const sym = CONSONANTS[s.base];
    if (sym === undefined) {
      tokens.push({ kind: "SEP", sym: s.base });
      continue;
    }
    const omitHamza = isPartStart && (s.base === "أ" || s.base === "إ" || s.base === "ء");
    if (omitHamza) {
      pushVowel(s, isWordEnd);
    } else {
      pushConsonant(s, sym, isWordEnd);
    }
    if (s.dagger) pushLong("ا");
  }

  return tokens.map((t) => t.sym).join("");
}

function transliterateWord(word: string): string {
  const parts = word.split(ZWNJ).filter(Boolean);
  const totalLetters = parts.reduce((sum, part) => sum + parseSigns(part).length, 0);
  return parts.map((part, idx) => transliteratePart(part, idx, parts.length, totalLetters)).join("-");
}

/**
 * Transliterates vocalized Classical Persian text into IJMES Latin (classical a i u / ā ī ū vowels), rendering
 * ZWNJ boundaries as hyphens and preserving spaces and punctuation. Returns "" when `text` contains no Persian
 * letters (e.g. blank, punctuation, digits, or bare bidi marks) or contains unvocalized Persian words outside the
 * closed function-word map and unambiguous long-vowel shapes. For unvocalized works, gate inline use at the row
 * or work level with `hasPersianVowels`.
 */
export function vocalizedPersianToLatin(text: string): string {
  if (!text.trim() || !PERSIAN_LETTER.test(text)) return "";

  let unreadable = false;
  const converted = text.replace(PERSIAN_WORD, (word) => {
    if (!PERSIAN_LETTER.test(word)) return word;
    if (!isReadableWord(word)) {
      unreadable = true;
      return "";
    }
    return transliterateWord(word);
  });
  return unreadable ? "" : converted;
}

/**
 * Extracts the headword transliteration from a Steingass `Article` section `grammar` HTML string produced by
 * `packs/fas/build/steingass.ts` (e.g. `"(Arabic) <i>kitāb</i>"` → `"kitāb"`). Ignores italicized cross-references
 * inside parentheticals (e.g. `"(imp. of <i>būdan</i>"`) and compound sub-entries.
 */
export function extractSteingassReading(grammar: string): string | undefined {
  const match = /^(?:\([^()]*\)\s*)*<i>([^<]+)<\/i>/u.exec(grammar.trim());
  if (!match) return undefined;
  const reading = unescapeHtml(match[1]!).replace(/\*/gu, "").trim();
  return reading || undefined;
}
