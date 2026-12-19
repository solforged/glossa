// Classical Arabic vocalization joining and IJMES/ALA-LC transliteration.
// The corpus stores unvocalized display tokens alongside vocalized segment strings on each analysis (in PATB/CAMeL
// style, where long ā usually omits the preceding fatha and tanwīn fatḥa often sits on the alif: قالَ, نَسَماً).
// Transliteration matches the IJMES/ALA-LC conventions used in Glossa's prose and guides (al-Ṭabarī, al-Kindī,
// Ḥunayn, Muqaddimah): `al-` does not assimilate sun letters, initial hamza is omitted, and `th kh dh sh gh` are
// digraphs. Unvocalized words (such as the House of Wisdom selections) return "" rather than consonant skeletons.
import { searchKey } from "./spelling";

const FATHATAN = "\u064B";
const DAMMATAN = "\u064C";
const KASRATAN = "\u064D";
const FATHA = "\u064E";
const DAMMA = "\u064F";
const KASRA = "\u0650";
const SHADDA = "\u0651";
const SUKUN = "\u0652";
const MADDA = "\u0653";
const HAMZA_ABOVE = "\u0654";
const HAMZA_BELOW = "\u0655";
const DAGGER_ALIF = "\u0670";

/** Any Arabic vocalization or orthography mark: tanwīn, short vowels, shadda, sukūn, or dagger alif. */
const DIACRITICS = /[\u064B-\u0652\u0670]/u;
/** Marks that confirm vocalization (short vowels, dagger alif, and non-fatḥatan tanwīn). */
const VOWEL_MARKS = /[\u064C-\u0650\u0670]/u;
const STRIP_MARKS = /[\u064B-\u0652\u0670\u0640\u200C\u200D]/gu;
const ARABIC_WORD = /[\u0621-\u063A\u0640-\u0655\u066E-\u06D3\u06D5\u200C\u200D]+/gu;
const ARABIC_LETTER = /[\u0621-\u063A\u0641-\u064A\u0671\u06A9\u06CC]/u;

/** Short unmarked words whose pronunciation is unambiguous (e.g. ما, لا, يا, ذا, في in Muqaddimah segments). */
const UNAMBIGUOUS_UNMARKED = new Set(["ما", "لا", "يا", "ذا", "في"]);
/** Arabic consonants excluding bare/madda alif (after `stripMarks` and `ک/ی` folding). */
const ARABIC_CONS = "[\\u0621\\u0623-\\u0626\\u0628-\\u063A\\u0641-\\u064A]";
/** Open-syllable alif-only forms with no unwritten short vowels (e.g. قالا, كانا, داما, البابا; rejects "اا"). */
const OPEN_ALIF_WORD = new RegExp(`^(?:ال)?(?:${ARABIC_CONS}ا)+$`, "u");
/**
 * Fatḥatan-only words whose stem vowels are all explicit alifs (e.g. باباً, مالاً, ماءً, آثاراً, تامّاً).
 * Rejects unvocalized prose words that print only a bare tanwīn fatḥa (e.g. كتاباً, قليلاً, رجلاً).
 */
const ALIF_STEM_FATHATAN = new RegExp(`^(?:آ|${ARABIC_CONS}ا)+(?:${ARABIC_CONS}(?:ا|ة)?|ة)$`, "u");

const SHORT_VOWEL: Readonly<Record<string, string>> = { [FATHA]: "a", [DAMMA]: "u", [KASRA]: "i" };
const TANWIN: Readonly<Record<string, string>> = { [FATHATAN]: "an", [DAMMATAN]: "un", [KASRATAN]: "in" };

const CONSONANTS: Readonly<Record<string, string>> = {
  "ء": "ʾ", "أ": "ʾ", "إ": "ʾ", "ؤ": "ʾ", "ئ": "ʾ",
  "ب": "b", "ت": "t", "ث": "th", "ج": "j", "ح": "ḥ", "خ": "kh", "د": "d", "ذ": "dh", "ر": "r", "ز": "z",
  "س": "s", "ش": "sh", "ص": "ṣ", "ض": "ḍ", "ط": "ṭ", "ظ": "ẓ", "ع": "ʿ", "غ": "gh", "ف": "f", "ق": "q",
  "ك": "k", "ک": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h", "و": "w", "ي": "y", "ی": "y",
};

const SUN_LETTERS = new Set(["ت", "ث", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ل", "ن"]);

/** Proclitics whose vowel precedes the definite article (e.g. وَالجَبَرُوتُ → wa-l-jabarūtu). */
const ARTICLE_PROCLITIC: Readonly<Record<string, { vowel: string; latin: string }>> = {
  "و": { vowel: "a", latin: "wa" },
  "ف": { vowel: "a", latin: "fa" },
  "ب": { vowel: "i", latin: "bi" },
  "ك": { vowel: "a", latin: "ka" },
  "ت": { vowel: "a", latin: "ta" },
  "ل": { vowel: "a", latin: "la" },
};

/** Consecutive bare segment pairs that assimilate a final nūn into the following consonant. */
const ASSIMILATIONS: Readonly<Record<string, string>> = {
  "من+ما": "مِمَّا",
  "من+نا": "مِنَّا",
  "عن+ما": "عَمَّا",
  "أن+لا": "أَلَّا",
  "إن+لا": "إِلَّا",
};

const stripMarks = (text: string): string => text.replace(STRIP_MARKS, "");

/** Search key with explicit hamza carriers collapsed so seat differences (مبدء vs مَبْدَإِ) compare equal. */
const hamzaSeatKey = (text: string): string => searchKey(text.replace(/[أإؤئ]/gu, "ء"));

/** Whether `text` contains Arabic vocalization marks (ḥarakāt, tanwīn, shadda, sukūn, or dagger alif). */
export const hasArabicVowels = (text: string): boolean => DIACRITICS.test(text);

function applyJunction(left: string, right: string): [string, string] {
  const bareLeft = stripMarks(left);
  const bareRight = stripMarks(right);
  const key = `${bareLeft}+${bareRight}`;

  if (key in ASSIMILATIONS && (bareLeft !== "من" || left.includes(KASRA))) {
    return [ASSIMILATIONS[key]!, ""];
  }
  if ((bareLeft === "من" && left.includes(KASRA) || bareLeft === "عن") && bareRight === "من" && /^مَ/u.test(right)) {
    const prefix = bareLeft === "من" ? "مِمَّ" : "عَمَّ";
    return [prefix + right.replace(/^مَ/u, ""), ""];
  }
  // Preposition لِ drops the initial alif of ال (لِ + العِبادَةِ → لِلعِبادَةِ), and the entire ال before a word
  // starting with lām so three lāms never collide (لِ + اللّٰهِ → لِلّٰهِ, لِ + اللَّيْلِ → لِلَّيْلِ).
  if (bareLeft === "ل" && left.includes(KASRA) && /^[اٱ]ل/u.test(bareRight)) {
    const drop = bareRight.startsWith("لل", 1) ? /^[اٱ]ل[\u0652]?/u : /^[اٱ]/u;
    return [left, right.replace(drop, "")];
  }

  let stem = left;
  // Tāʾ marbūṭa opens to tāʾ before a pronominal suffix (مَقالَةَ + كَ → مَقالَتَكَ).
  if (/ة[\u064B-\u0652]*$/u.test(stem)) {
    stem = stem.replace(/ة([\u064B-\u0652]*)$/u, "ت$1");
  } else if (/ى[\u064B-\u0652\u0670]*$/u.test(stem)) {
    // Alif maqṣūra becomes plain alif before a suffix (أَرَى + هُ → أَراهُ).
    stem = stem.replace(/ى([\u064B-\u0652\u0670]*)$/u, "ا$1");
  } else if (/(?:ُو|َوْ)ا$/u.test(stem)) {
    // Alif al-wiqāya drops before an attached object pronoun (مَلَّكُوا + ها → مَلَّكُوها, أَلْفَوْا + هُ → أَلْفَوْهُ).
    stem = stem.slice(0, -1);
  } else if (/[اوي]ء([ُِ])$/u.test(stem)) {
    // Final standalone hamza takes a wāw or yāʾ seat before a suffix (أَمْعاءُ + هُم → أَمْعاؤُهُم).
    stem = stem.replace(/ء([ُِ])$/u, (_, v: string) => (v === DAMMA ? `ؤ${v}` : `ئ${v}`));
  }
  return [stem, right];
}

/**
 * Reconstructs a vocalized Arabic token from its morphological segments, applying Arabic junction rules
 * (assimilations like مِنْ + ما → مِمَّا, لِ + ال → لِل, and suffix-boundary ة→ت, ى→ا, silent alif dropping, and
 * hamza-seat shifts). Returns `surface` unchanged whenever no segment is vocalized or the joined letters diverge
 * from `surface` (guarding against corpus alignment mismatches).
 */
export function joinVocalizedArabic(surface: string, segs: readonly string[]): string {
  if (!segs.length || !segs.some(hasArabicVowels)) return surface;
  const surfaceKey = searchKey(surface);
  const direct = segs.join("");
  // Keep direct concatenation when it already matches surface (e.g. وَ + قُوا + هُ → وَقُواهُ, not dropping ا).
  if (searchKey(direct) === surfaceKey) return direct;

  const parts: string[] = [segs[0]!];
  for (let i = 1; i < segs.length; i++) {
    const [left, right] = applyJunction(parts[parts.length - 1]!, segs[i]!);
    parts[parts.length - 1] = left;
    if (right) parts.push(right);
  }
  let joined = parts.join("");
  // Interrogative عَمَّ / مِمَّ drops the final alif of ما (surface عم <= ["عَ", "مَّا"]).
  if (joined.endsWith(`م${SHADDA}${FATHA}ا`) && searchKey(joined) === `${surfaceKey}ا`) {
    joined = joined.slice(0, -1);
  }
  // Restored prosthetic alif on ابن when segmented as bare بْنُ/بْنِ.
  if (searchKey(joined) !== surfaceKey && /(?:^|^[وفبل][\u064E-\u0650])بْ?ن[َُِ]?$/u.test(joined)) {
    const withAlif = joined.replace(/بْ?ن[َُِ]?$/u, (match) => `ا${KASRA}${match}`);
    if (searchKey(withAlif) === surfaceKey) return withAlif;
  }

  if (searchKey(joined) === surfaceKey || hamzaSeatKey(joined) === hamzaSeatKey(surface)) return joined;
  return surface;
}

interface Cluster {
  base: string;
  vowel?: string;
  tanwin?: string;
  shadda: boolean;
  sukun: boolean;
  dagger: boolean;
}

function parseClusters(word: string): Cluster[] {
  const out: Cluster[] = [];
  for (const ch of word) {
    if (ch === "\u0640" || ch === "\u200C" || ch === "\u200D") continue;
    const last = out.at(-1);
    if (last && ch === MADDA && last.base === "ا") { last.base = "آ"; continue; }
    if (last && ch === HAMZA_ABOVE) {
      if (last.base === "ا") { last.base = "أ"; continue; }
      if (last.base === "و") { last.base = "ؤ"; continue; }
      if (last.base === "ي" || last.base === "ی" || last.base === "ى") { last.base = "ئ"; continue; }
    }
    if (last && ch === HAMZA_BELOW && last.base === "ا") { last.base = "إ"; continue; }
    if (last && ch in SHORT_VOWEL) { last.vowel = SHORT_VOWEL[ch]; continue; }
    if (last && ch in TANWIN) { last.tanwin = TANWIN[ch]; continue; }
    if (last && ch === SHADDA) { last.shadda = true; continue; }
    if (last && ch === SUKUN) { last.sukun = true; continue; }
    if (last && ch === DAGGER_ALIF) { last.dagger = true; continue; }
    if (/\p{M}/u.test(ch)) continue;
    const base = ch === "ک" ? "ك" : ch === "ی" ? "ي" : ch;
    out.push({ base, shadda: false, sukun: false, dagger: false });
  }
  return out;
}

const isVocalizedWord = (word: string): boolean => {
  if (VOWEL_MARKS.test(word)) return true;
  const bare = stripMarks(word).replace(/ی/gu, "ي").replace(/ک/gu, "ك");
  if (word.includes(FATHATAN)) return ALIF_STEM_FATHATAN.test(bare);
  return UNAMBIGUOUS_UNMARKED.has(bare) || OPEN_ALIF_WORD.test(bare);
};

const isArticleAlif = (c: Cluster | undefined): boolean =>
  c !== undefined && (c.base === "ا" || c.base === "ٱ") && (!c.vowel || c.vowel === "a") && !c.tanwin && !c.shadda;

const isArticleLam = (c: Cluster | undefined): boolean =>
  c !== undefined && c.base === "ل" && !c.vowel && !c.tanwin && !c.shadda && !c.dagger;

const isRelativeStem = (clusters: readonly Cluster[], at: number): boolean => {
  const tail = clusters.slice(at).map((c) => c.base).join("");
  return tail === "ذي" || tail === "تي" || tail === "ذين";
};

function matchAllah(clusters: readonly Cluster[], at: number, prefix: string, afterLi: boolean): string | undefined {
  const c0 = clusters[at];
  const c1 = clusters[at + 1];
  if (!c0 || !c1) return undefined;
  let lam: Cluster;
  let ha: Cluster | undefined;
  let tailAt: number;
  if (afterLi) {
    lam = c0;
    ha = c1;
    tailAt = at + 2;
  } else {
    const c2 = clusters[at + 2];
    if (!c2 || !isArticleAlif(c0) || !isArticleLam(c1)) return undefined;
    lam = c2;
    ha = clusters[at + 3];
    tailAt = at + 4;
  }
  if (!ha || lam.base !== "ل" || ha.base !== "ه") return undefined;
  if (afterLi ? !(lam.shadda || lam.dagger) : !(!lam.vowel || lam.vowel === "a")) return undefined;
  const rest = clusters.slice(tailAt);
  let suffix = ha.tanwin ?? ha.vowel ?? "";
  if (rest.length === 1 && rest[0]!.base === "م" && rest[0]!.shadda) {
    suffix = `${ha.vowel ?? "u"}mm${rest[0]!.vowel ?? "a"}`;
  } else if (rest.length > 0) {
    return undefined;
  }
  if (afterLi) return `${prefix}lillāh${suffix}`;
  return prefix ? `${prefix}-llāh${suffix}` : `Allāh${suffix}`;
}

function transliterateWord(word: string): string {
  const clusters = parseClusters(word);
  if (!clusters.length) return "";

  // Collect leading single-letter proclitics before a definite article, Allāh, or relative الَّذِي.
  let i = 0;
  const prefixes: string[] = [];
  while (i < clusters.length) {
    const c = clusters[i]!;
    const spec = ARTICLE_PROCLITIC[c.base];
    const next = clusters[i + 1];
    const afterNext = clusters[i + 2];
    if (spec && c.vowel === spec.vowel && !c.shadda && !c.tanwin && !c.dagger &&
        (isArticleAlif(next) && (isArticleLam(afterNext) || afterNext?.base === "ل" && afterNext.shadda) ||
         (c.base === "و" || c.base === "ف") && next && (next.base === "ب" && next.vowel === "i" || next.base === "ك" && next.vowel === "a") && isArticleAlif(afterNext) ||
         (c.base === "و" || c.base === "ف") && next && next.base === "ل" && next.vowel === "i" &&
           (afterNext?.base === "ل" && (!afterNext.vowel || afterNext.shadda)))) {
      prefixes.push(spec.latin);
      i++;
      continue;
    }
    break;
  }

  let out = "";
  let suppressSunShadda = false;
  let afterArticleBoundary = false;

  const prefixStr = prefixes.join("-");
  let matchedPrefix = false;
  // Check لِلّٰهِ / وَلِلّٰهِ and اللّٰهِ / وَاللّٰهِ before the generic article rule.
  if (clusters[i]?.base === "ل" && clusters[i]!.vowel === "i" && !clusters[i]!.shadda) {
    const allahLi = matchAllah(clusters, i + 1, prefixStr ? `${prefixStr}-` : "", true);
    if (allahLi) return allahLi;
    if (isArticleLam(clusters[i + 1]) && i + 2 < clusters.length) {
      out += prefixStr ? `${prefixStr}-lil-` : "lil-";
      i += 2;
      suppressSunShadda = true;
      afterArticleBoundary = true;
      matchedPrefix = true;
    } else if (clusters[i + 1]?.base === "ل" && clusters[i + 1]!.shadda && clusters[i + 1]!.vowel &&
               i + 2 < clusters.length && !isRelativeStem(clusters, i + 2)) {
      // Elided ال before a lām-initial noun (لِلَّيْلِ → lil-layli, keeping لِلَّذِي/لِلَّتِي unhyphenated).
      out += prefixStr ? `${prefixStr}-lil-` : "lil-";
      i += 1;
      suppressSunShadda = true;
      afterArticleBoundary = true;
      matchedPrefix = true;
    }
  } else {
    const allah = matchAllah(clusters, i, prefixStr, false);
    if (allah) return allah;
    if (isArticleAlif(clusters[i]) && isArticleLam(clusters[i + 1]) && i + 2 < clusters.length) {
      out += prefixStr ? `${prefixStr}-l-` : "al-";
      i += 2;
      suppressSunShadda = true;
      afterArticleBoundary = true;
      matchedPrefix = true;
    } else if (prefixStr && isArticleAlif(clusters[i]) && clusters[i + 1]?.base === "ل" && clusters[i + 1]!.shadda) {
      out += `${prefixStr}-`;
      i += 1;
      matchedPrefix = true;
    }
  }
  if (!matchedPrefix) i = 0;

  const stemStart = i;
  let lastWasLongU = false;
  let lastWasLongA = false;

  for (; i < clusters.length; i++) {
    const c = clusters[i]!;
    const prev = i > stemStart ? clusters[i - 1] : undefined;
    const next = clusters[i + 1];
    const atStart = i === 0 || (i === stemStart && afterArticleBoundary);
    const prevLongU = lastWasLongU;
    const prevLongA = lastWasLongA;
    lastWasLongU = false;
    lastWasLongA = false;

    if (c.base === "آ") {
      out += atStart ? "ā" : "ʾā";
      lastWasLongA = true;
      suppressSunShadda = false;
      continue;
    }

    if (c.base === "ا" || c.base === "ٱ") {
      if (atStart) {
        if (c.vowel) out += c.vowel;
        else if (next?.base === "ل" && next.shadda) out += "a";
        else if (next?.sukun) out += "i";
      } else if (c.tanwin) {
        out += prev?.vowel === "a" && !prev.tanwin ? c.tanwin.slice(1) : c.tanwin;
      } else if (prev?.tanwin === "an") {
        // Silent seat of tanwīn fatḥa (كِتَابًا → kitāban).
      } else if (prev?.base === "و" && !c.vowel && !next && (prevLongU || prev.sukun && clusters[i - 2]?.vowel === "a")) {
        // Silent alif al-wiqāya after plural -ū or -aw (كَتَبُوا → katabū, أَلْفَوْا → alfaw).
      } else if (prev?.vowel === "i" && next?.base === "ئ") {
        // Silent alif in مِائَة (miʾa, "hundred") and its compounds.
      } else if (c.base === "ٱ" || ((c.vowel === "i" || c.vowel === "u") && prev?.vowel && !prev.shadda)) {
        // Elided hamzat al-waṣl after a proclitic vowel (وَاِسْتَعْمَرْنا → wa-staʿmarnā, وَبِاِنْحِرافٍ → wabi-nḥirāfin).
        if (out && !out.endsWith("-")) out += "-";
      } else if (c.vowel) {
        out += c.vowel;
      } else {
        if (prev?.vowel === "a" && !prev.tanwin && out.endsWith("a")) out = out.slice(0, -1);
        out += "ā";
        lastWasLongA = true;
      }
      suppressSunShadda = false;
      continue;
    }

    if (c.base === "ى") {
      if (prev?.tanwin === "an") {
        // Silent seat of tanwīn fatḥa (هُدًى → hudan).
      } else if (c.tanwin) {
        out += prev?.vowel === "a" && !prev.tanwin ? c.tanwin.slice(1) : c.tanwin;
      } else {
        if (prev?.vowel === "a" && !prev.tanwin && out.endsWith("a")) out = out.slice(0, -1);
        out += "ā";
        lastWasLongA = true;
      }
      suppressSunShadda = false;
      continue;
    }

    if (c.base === "ة") {
      if (c.vowel || c.tanwin) out += `t${c.tanwin ?? c.vowel}`;
      else if (prevLongA) out += "h";
      suppressSunShadda = false;
      continue;
    }

    if ((c.base === "ي" || c.base === "ی") && !c.vowel && !c.tanwin && !c.shadda && !c.sukun && !c.dagger) {
      if (prev?.vowel === "i" && !prev.tanwin && !prev.dagger && next?.base !== "ا" && out.endsWith("i")) {
        out = `${out.slice(0, -1)}ī`;
      } else if (!atStart && prev && !prev.vowel && !prev.tanwin && !prev.sukun && !prev.dagger &&
                 prev.base !== "ا" && prev.base !== "آ" && prev.base !== "و" && next?.base !== "ا") {
        out += "ī";
      } else {
        out += "y";
      }
      suppressSunShadda = false;
      continue;
    }

    if (c.base === "و" && !c.vowel && !c.tanwin && !c.shadda && !c.sukun && !c.dagger) {
      const beforeMedialAlif = next?.base === "ا" && clusters[i + 2] !== undefined;
      if (prev?.vowel === "u" && !prev.tanwin && !prev.dagger && !beforeMedialAlif && out.endsWith("u")) {
        out = `${out.slice(0, -1)}ū`;
        lastWasLongU = true;
      } else if (!atStart && prev && !prev.vowel && !prev.tanwin && !prev.sukun && !prev.dagger &&
                 prev.base !== "ا" && prev.base !== "آ" && prev.base !== "ي" && !beforeMedialAlif) {
        out += "ū";
        lastWasLongU = true;
      } else {
        out += "w";
      }
      suppressSunShadda = false;
      continue;
    }

    const sym = CONSONANTS[c.base];
    if (sym === undefined) {
      out += c.base;
      suppressSunShadda = false;
      continue;
    }

    // Omit initial hamza (and hamza right after al- / lil-): أَكْبَر → akbar, الأَرْضِ → al-arḍi.
    const omitHamza = atStart && (c.base === "أ" || c.base === "إ" || c.base === "ء");
    if (!omitHamza) {
      const double = c.shadda && !(suppressSunShadda && SUN_LETTERS.has(c.base));
      out += double ? sym + sym : sym;
    }
    if (c.dagger) {
      out += "ā";
      lastWasLongA = true;
    } else if (c.tanwin) {
      out += c.tanwin;
    } else if (c.vowel) {
      out += c.vowel;
    }
    suppressSunShadda = false;
  }

  return out;
}

/**
 * Transliterates vocalized Classical Arabic text into IJMES/ALA-LC Latin, preserving spaces and punctuation.
 * Returns "" when `text` contains no Arabic letters (e.g. blank, punctuation, digits, or bare bidi marks) or
 * contains Arabic words without sufficient vocalization, so unvocalized texts never display consonant skeletons.
 */
export function vocalizedArabicToLatin(text: string): string {
  if (!text.trim() || !ARABIC_LETTER.test(text)) return "";

  let unvocalized = false;
  const converted = text.replace(ARABIC_WORD, (word) => {
    if (!ARABIC_LETTER.test(word)) return word;
    if (!isVocalizedWord(word)) {
      unvocalized = true;
      return "";
    }
    return transliterateWord(word);
  });
  return unvocalized ? "" : converted;
}
