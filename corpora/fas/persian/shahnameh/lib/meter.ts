// Scans a vocalized hemistich against the Shahnameh's metre, motaqāreb: u – – | u – – | u – – | u –, its last syllable
// of any weight. The letters are read as data/VOWELS.md writes them; scansion follows the usual rules of Persian
// prosody:
// - a syllable is a consonant and a vowel, and the consonants after the vowel up to the next syllable's one: short with
//   a short vowel and nothing after it, long with a long vowel or one consonant after it, and overlong (long and short)
//   with a long vowel and a consonant, or two consonants, after it;
// - a word's last short vowel (نامه، که، the ezafe, و "and") counts short or long, and so does the vowel of تو، چو، دو;
// - a vowel at the start of a word or after a prefix (از، اندر، آمد، برآمد) may drop its glottal stop and take the
//   consonant before it (dar az → da-raz), take a word's last short vowel with it (zi āhan → zā-han), or shorten a
//   word's last ī or ū to a glide (talxī az → tal-xi-yaz);
// - n after a long vowel (جان، چنین) may go uncounted;
// - the last syllable of the hemistich counts as whatever the metre needs.

/** The pattern before the hemistich's last syllable. */
const METRE = "u--u--u--u";

type Phone =
  | { kind: "C"; sym: string; glottal?: true; conjunction?: true; n?: true }
  | { kind: "V"; sym: string; long: boolean; anceps?: true; end?: true };

const FATHA = "\u064E", DAMMA = "\u064F", KASRA = "\u0650", SHADDA = "\u0651", SUKUN = "\u0652";
const MADDA = "\u0653", HAMZA = "\u0654", DAGGER = "\u0670";
const SHORT: Readonly<Record<string, string>> = { [FATHA]: "a", [KASRA]: "i", [DAMMA]: "u", "\u064B": "a", "\u064D": "i", "\u064C": "u" };
const TANWIN = /[\u064B-\u064D]/u;
const LONG: Readonly<Record<string, string>> = { "ا": "ā", "و": "ū", "ی": "ī" };
const MATCHING: Readonly<Record<string, string>> = { "ا": "a", "و": "u", "ی": "i" };

const CONSONANT: Readonly<Record<string, string>> = {
  "ب": "b", "پ": "p", "ت": "t", "ث": "s", "ج": "j", "چ": "č", "ح": "h", "خ": "x", "د": "d", "ذ": "z", "ر": "r", "ز": "z",
  "ژ": "ž", "س": "s", "ش": "š", "ص": "s", "ض": "z", "ط": "t", "ظ": "z", "ع": "ʿ", "غ": "ġ", "ف": "f", "ق": "q", "ک": "k",
  "ك": "k", "گ": "g", "ل": "l", "م": "m", "ن": "n", "و": "v", "ه": "h", "ة": "h", "ی": "y", "ي": "y", "ى": "y", "ئ": "ʾ",
  "ؤ": "ʾ", "أ": "ʾ", "ء": "ʾ",
};

/** The vowel letters' Persian forms. */
const letter = (char: string) => (char === "ي" || char === "ى" ? "ی" : char);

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

function signs(word: string): Sign[] {
  const out: Sign[] = [];
  for (const char of word) {
    const last = out.at(-1);
    if (char >= "\u064B" && char <= "\u0654" || char === DAGGER) {
      if (!last) throw new Error(`a sign before any letter in ${word}`);
      if (SHORT[char]) {
        if (last.short) throw new Error(`two vowels on one letter in ${word}`);
        last.short = SHORT[char];
        last.tanwin = TANWIN.test(char);
      }
      if (char === SHADDA) last.shadda = true;
      if (char === SUKUN) last.sukun = true;
      if (char === MADDA) last.madda = true;
      if (char === HAMZA) last.hamza = true;
      if (char === DAGGER) last.dagger = true;
    } else {
      out.push({ base: letter(char), tanwin: false, shadda: false, sukun: false, madda: false, hamza: false, dagger: false });
    }
  }
  return out;
}

/** A written word as consonants and vowels. Throws, naming the word, on a spelling the rules do not read. */
export function readWord(word: string): Phone[] {
  const all = signs(word);
  const phones: Phone[] = [];
  const fail = (why: string): never => {
    throw new Error(`${word}: ${why}`);
  };
  const vowel = (sign: Sign) => {
    if (!sign.short) return;
    phones.push({ kind: "V", sym: sign.short, long: false });
    if (sign.tanwin) phones.push({ kind: "C", sym: "n" });
  };
  const consonant = (sign: Sign, sym = CONSONANT[sign.base] ?? fail(`no reading for ${JSON.stringify(sign.base)}`)) => {
    if (sign.shadda) phones.push({ kind: "C", sym });
    phones.push({ kind: "C", sym });
    vowel(sign);
  };
  /** A vowel letter after a consonant: a long vowel. The consonant takes no sign of its own (بود، not بُود). */
  const longVowel = (base: string) => {
    const last = phones.at(-1);
    if (last?.kind === "C") phones.push({ kind: "V", sym: LONG[base]!, long: true });
    else if (last?.kind === "V" && !last.long && last.sym === MATCHING[base]) fail(`no vowel sign before a long ${base}`);
    else fail(`${base} after ${last ? last.sym : "nothing"}`);
  };
  // Letters joined across a zero-width non-joiner are one word, but a ه before the joiner ends its part (پرده‌سرای), and
  // an ا after it opens one (سراپرده‌ای).
  const letters = all.filter((sign) => sign.base !== "\u200C");
  const endsPart = (i: number) => i === all.length - 1 || all[i + 1]!.base === "\u200C";
  const index = (sign: Sign) => all.indexOf(sign);
  const startsPart = (sign: Sign) => index(sign) === 0 || all[index(sign) - 1]!.base === "\u200C";
  if (letters.length === 1 && letters[0]!.base === "و") {
    // و "and": u, which takes the consonant before it, or after a word's ī or ū stands apart or glides (پیروزی و
    // pī-rū-zi-yu); وَ va; وْ a bare v before a vowel.
    if (letters[0]!.sukun) return [{ kind: "C", sym: "v" }];
    if (letters[0]!.short !== "a") {
      return [{ kind: "C", sym: "ʾ", glottal: true, conjunction: true }, { kind: "V", sym: "u", long: false, anceps: true }];
    }
  }
  for (let i = 0; i < letters.length; i++) {
    const sign = letters[i]!;
    const next = letters[i + 1];
    const prev = letters[i - 1];
    const bareVowel = (s: Sign | undefined) => s !== undefined && !s.short && !s.shadda && !s.sukun && !s.madda && !s.hamza;
    switch (sign.base) {
      case "آ":
        // After a consonant with a sukun, ā joins it (بْآفَرین bā-fa-rīn).
        if (!prev?.sukun) phones.push({ kind: "C", sym: "ʾ", glottal: true });
        phones.push({ kind: "V", sym: "ā", long: true });
        break;
      case "ا":
        if (sign.madda) {
          if (!prev?.sukun) phones.push({ kind: "C", sym: "ʾ", glottal: true });
          phones.push({ kind: "V", sym: "ā", long: true });
        } else if (sign.hamza) {
          consonant(sign, "ʾ");
        } else if (sign.tanwin && !next) {
          vowel(sign);
        } else if (sign.short) {
          // After a consonant with a sukun the vowel joins it (کْاِمروز k-imrūz); else a glottal stop opens it.
          if (!prev?.sukun) phones.push({ kind: "C", sym: "ʾ", glottal: true });
          vowel(sign);
        } else if (startsPart(sign) || prev?.sukun) {
          // A bare ا opening a word, a part or a contraction (کْاین kīn) is a long vowel before a bare و or ی.
          if (next && (next.base === "و" || next.base === "ی") && bareVowel(next)) {
            if (!prev?.sukun) phones.push({ kind: "C", sym: "ʾ", glottal: true });
            phones.push({ kind: "V", sym: LONG[next.base]!, long: true });
            i++;
          } else if (prev?.sukun) {
            longVowel("ا");
          } else {
            fail("a bare ا opening a word needs a vowel sign");
          }
        } else if (prev?.tanwin && !next) {
          // The seat of a tanwin: silent.
        } else {
          longVowel("ا");
        }
        break;
      case "و":
      case "ی":
        if (sign.dagger) {
          longVowel("ا");
        } else if (sign.hamza) {
          // The ezafe written as a hamza on ی.
          phones.push({ kind: "C", sym: "y" }, { kind: "V", sym: "i", long: false });
        } else if (sign.short || sign.shadda || sign.sukun) {
          if (sign.base === "و" && prev?.base === "خ" && !prev.short && !prev.shadda && !prev.sukun && phones.at(-1)?.kind === "C") {
            // خو + vowel: the onset xw (خوَرد xward).
            (phones.at(-1) as { sym: string }).sym = "xw";
            vowel(sign);
          } else if (sign.base === "ی" && sign.sukun && !sign.short && !sign.shadda && !next && phones.at(-1)?.kind === "C") {
            // Ganjoor's شگفتیْ: a final ī.
            longVowel("ی");
          } else {
            consonant(sign);
          }
        } else if (sign.base === "و" && prev?.base === "خ" && !prev.shadda && !prev.sukun &&
          ((!prev.short && next && (next.base === "ا" || next.base === "ی") && bareVowel(next)) || (prev.short === "a" && next && !LONG[next.base]))) {
          // The silent و of خوا، خوی (xwāb, xwīš), and of خَو before a consonant (خَورد xward).
          (phones.at(prev.short ? -2 : -1) as { sym: string }).sym = "xw";
        } else if (next?.base === "ا" && bareVowel(next) && !next.tanwin) {
          // A glide before ā: یاد yād, بیامد bi-yā-mad, جوان ja-vān.
          phones.push({ kind: "C", sym: CONSONANT[sign.base]! });
        } else if (sign.base === "و" && i > 0 && startsPart(sign) && next && !LONG[next.base]) {
          // و "and" opening the second part of a pair: گفت‌وگوی guft-u-gūy.
          phones.push({ kind: "V", sym: "u", long: false, anceps: true });
        } else if (i === 0) {
          // A consonant before a vowel letter (ویله vīla), else unreadable.
          if (!(next && LONG[next.base] && bareVowel(next))) fail(`a word-initial ${sign.base} needs a vowel sign`);
          phones.push({ kind: "C", sym: CONSONANT[sign.base]! });
        } else if (sign.base === "ی" && next?.base === "ی" && bareVowel(next)) {
          // The first of two ی is y: تویی tu-yī.
          phones.push({ kind: "C", sym: "y" });
        } else {
          const last = phones.at(-1);
          const afterNext = letters[i + 2];
          if (last?.kind === "V" && (last.long || last.sym === "a")) {
            phones.push({ kind: "C", sym: CONSONANT[sign.base]! });
          } else if (sign.base === "و" && last?.kind === "V" && last.sym === "u") {
            // After a damma, و is v before a single ی (نُوی nu-vī), else a short u written with و (تُو، تُویی، سُویِ).
            if (next?.base === "ی" && bareVowel(next) && !(afterNext?.base === "ی" && bareVowel(afterNext))) phones.push({ kind: "C", sym: "v" });
          } else {
            longVowel(sign.base);
          }
        }
        break;
      case "ه":
      case "ة": {
        const last = phones.at(-1);
        if (sign.short || sign.shadda) {
          consonant(sign);
        } else if (sign.hamza) {
          // The ezafe written as a hamza on a silent ه: gufta-yi.
          if (last?.kind !== "V" || last.long) fail("the ezafe hamza on a ه that is not silent");
          phones.push({ kind: "C", sym: "y" }, { kind: "V", sym: "i", long: false });
        } else if (endsPart(index(sign)) && last?.kind === "V" && !last.long && (!sign.sukun || all[index(sign) + 1]?.base === "\u200C")) {
          // Silent: the short vowel before it ends the word or its part, and may count long. Ganjoor's sukun on a ه before
          // a joiner (تیرهْ‌شب) marks it silent.
          last.anceps = true;
        } else {
          consonant(sign);
        }
        break;
      }
      default:
        if (sign.dagger) fail("a dagger alif on a consonant");
        consonant(sign);
    }
  }
  if (!phones.some((phone) => phone.kind === "V")) fail("no vowel");
  if (phones[0]?.kind === "C" && phones[1]?.kind === "C") fail(`the word starts with two consonants, ${phones[0].sym}${phones[1].sym}`);
  const last = phones.at(-1)!;
  if (last.kind === "V") last.end = true;
  if (last.kind === "V" && !last.long) last.anceps = true;
  // تو، چو، دو: a short vowel the spelling writes long, which may count long.
  if (phones.length === 2 && last.kind === "V" && last.sym === "ū") Object.assign(last, { sym: "u", long: false, anceps: true });
  // n after a long vowel may go uncounted.
  phones.forEach((phone, i) => {
    const before = phones[i - 1];
    if (phone.kind === "C" && phone.sym === "n" && before?.kind === "V" && before.long && phones[i + 1]?.kind !== "V") phone.n = true;
  });
  return phones;
}

export interface Scansion {
  /** The weights, u short and - long, the last syllable as x. */
  weights: string;
  /** The syllables in transliteration, dot-separated. */
  syllables: string;
}

/** Does the hemistich scan? `scans` false carries the reading nearest the metre. */
export function scan(hemistich: string): { scans: boolean; best: Scansion } {
  const words = hemistich.replace(/[^\u0600-\u06FF\u200C\s]|[،؟؛]/gu, " ").split(/\s+/u).filter(Boolean);
  const phones: Phone[] = words.flatMap((word) => readWord(word));
  // The choices: drop a glottal stop after a consonant or a word's last vowel, count a final short vowel long, leave an
  // n uncounted. The glottal stop of و "and" always goes after a consonant, and may go only after ī or ū.
  const choices: number[] = [];
  phones.forEach((phone, i) => {
    const before = phones[i - 1];
    if (phone.kind === "C" && phone.glottal && before && !(phone.conjunction && before.kind === "C")) {
      const glide = before.kind === "V" && before.end && (before.sym === "ī" || before.sym === "ū");
      if (phone.conjunction ? glide : before.kind === "C" || (before.kind === "V" && before.end && before.sym !== "ā")) choices.push(i);
    }
    if (phone.kind === "V" && phone.anceps) choices.push(i);
    if (phone.kind === "C" && phone.n) choices.push(i);
  });
  if (choices.length > 16) throw new Error(`${hemistich}: too many readings to try`);
  let best: Scansion | undefined;
  let bestDistance = Infinity;
  for (let mask = 0; mask < 1 << choices.length; mask++) {
    const chosen = new Set(choices.filter((_, k) => mask & (1 << k)).map((i) => phones[i]!));
    const reading = syllabify(drop(phones, chosen), chosen);
    const distance = reading ? editDistance(reading.weights.slice(0, -1), METRE) : Infinity;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = reading;
    }
    if (distance === 0) return { scans: true, best: reading! };
  }
  if (!best) throw new Error(`${hemistich}: no reading`);
  return { scans: false, best };
}

/**
 * The phones without the glottal stops chosen to go. A stop after a consonant leaves it to open the vowel (dar az →
 * da-raz); after a word's last short vowel it takes the vowel with it (کِه اَز → kaz, کوهِ آبنوس → kū-hāb-nūs), and after
 * its long ī or ū it shortens the vowel to a glide (تَلخی اَز → tal-xi-yaz, بازو اَندَر → bā-zu-wan-dar).
 */
function drop(phones: readonly Phone[], chosen: ReadonlySet<Phone>): Phone[] {
  const out: Phone[] = [];
  for (const phone of phones) {
    const before = out.at(-1);
    if (!(phone.kind === "C" && phone.glottal && (chosen.has(phone) || (phone.conjunction && before?.kind === "C")))) {
      out.push(phone);
      continue;
    }
    if (before?.kind !== "V") continue;
    if (!before.long) {
      out.pop();
    } else {
      out[out.length - 1] = { kind: "V", sym: before.sym === "ī" ? "i" : "u", long: false };
      out.push({ kind: "C", sym: before.sym === "ī" ? "y" : "w" });
    }
  }
  return out;
}

/** What is wrong with a vocalized couplet's metre, a line per hemistich at fault; empty when both scan. */
export function scanCouplet(vocalized: string): string[] {
  return vocalized.split(" ... ").flatMap((hemistich, h) => {
    try {
      const { scans, best } = scan(hemistich);
      return scans ? [] : [`hemistich ${h + 1} scans ${best.weights} (${best.syllables}), not ${METRE}x`];
    } catch (error) {
      return [`hemistich ${h + 1}: ${(error as Error).message}`];
    }
  });
}

/** Syllables and weights; a phone in `chosen` takes its choice (an anceps vowel long, an n uncounted). */
function syllabify(phones: readonly Phone[], chosen: ReadonlySet<Phone>): Scansion | undefined {
  const vowels = phones.flatMap((phone, i) => (phone.kind === "V" ? [i] : []));
  if (!vowels.length || vowels[0]! > 1) return undefined;
  const weights: string[] = [];
  const syllables: string[] = [];
  vowels.forEach((at, k) => {
    const start = k === 0 ? 0 : at - (phones[at - 1]?.kind === "C" && at - 1 > vowels[k - 1]! ? 1 : 0);
    const nextVowel = vowels[k + 1] ?? phones.length;
    const end = k + 1 < vowels.length && phones[nextVowel - 1]?.kind === "C" && nextVowel - 1 > at ? nextVowel - 1 : nextVowel;
    const coda = phones.slice(at + 1, end);
    const nucleus = phones[at] as Extract<Phone, { kind: "V" }>;
    syllables.push(phones.slice(start, end).map((phone) => phone.sym).join(""));
    if (k === vowels.length - 1) return weights.push("x");
    const long = nucleus.long || (nucleus.anceps === true && chosen.has(nucleus));
    const uncountedN = coda.length === 1 && coda[0]!.kind === "C" && coda[0]!.n === true && chosen.has(coda[0]!);
    if (!long && !coda.length) weights.push("u");
    else if ((!long && coda.length === 1) || (long && !coda.length) || uncountedN) weights.push("-");
    else weights.push("-u");
  });
  return { weights: weights.join(""), syllables: syllables.join(".") };
}

function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length]!;
}
