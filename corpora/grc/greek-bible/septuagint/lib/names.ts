// The Septuagint's names that neither the New Testament nor Dodson's lexicon has (Μωαβ, Ιωαβ, Μαρδοχαῖος), most of
// which no classical dictionary has either: each is glossed with the name Brenton's English writes where the Greek has
// it. Brenton keeps the Greek's forms ("Moab", "Chebron", "Elisaie"), so the two agree in their first sound and
// consonants; a people's name ends otherwise in English ("Chettite", "Assyrians" for Χετταῖος, Ἀσσύριος).
import { letters } from "../../../../../packs/grc/build/spellings";

const ROMAN: Readonly<Record<string, string>> = {
  "α": "a", "β": "b", "γ": "g", "δ": "d", "ε": "e", "ζ": "z", "η": "e", "θ": "th", "ι": "i", "κ": "c", "λ": "l",
  "μ": "m", "ν": "n", "ξ": "x", "ο": "o", "π": "p", "ρ": "r", "σ": "s", "ς": "s", "τ": "t", "υ": "u", "φ": "ph",
  "χ": "ch", "ψ": "ps", "ω": "o",
};

/** A Greek name in Latin letters: γγ as "ng", and αυ, ευ before a vowel as the "av", "ev" of David. */
export const romanize = (greek: string): string =>
  [...letters(greek).toLowerCase()].map((letter) => ROMAN[letter] ?? "").join("")
    .replace(/g(?=g|c|x)/gu, "n").replace(/(?<=[ae])u(?=[aeiou])/gu, "v");

/** What the spellings of one name share: its first sound and its consonants. */
export function sound(name: string): string {
  const spelt = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/æ/gu, "ae").replace(/œ/gu, "oe").replace(/ch|c/gu, "k").replace(/ph/gu, "f").replace(/th/gu, "t")
    .replace(/j/gu, "i").replace(/v/gu, "b").replace(/z/gu, "s").replace(/^h/u, "");
  return spelt.slice(0, 1) + spelt.slice(1).replace(/[aeiouyhw]/gu, "").replace(/(.)\1+/gu, "$1");
}

/** Whether a word of the English sounds like a Greek name, or like the people its -ιος or -αῖος names. */
function soundsLike(name: string): (word: string) => boolean {
  const roman = romanize(name);
  const whole = sound(roman);
  const people = /a?ios$/u.test(roman) ? new RegExp(`^${sound(roman.replace(/a?ios$/u, ""))}[tn]?s?$`, "u") : undefined;
  return (word) => {
    const heard = sound(word);
    return heard === whole || (people?.test(heard) ?? false);
  };
}

/** A verse: the names among its Greek lemmas, and Brenton's English of it. */
export interface NamedVerse {
  names: ReadonlySet<string>;
  english: string;
}

/**
 * The English of each name of `verses`: the capitalized word that sounds like it and stands beside it in the most
 * verses, when that is at least half of them.
 */
export function brentonNames(verses: Iterable<NamedVerse>): Map<string, string> {
  const tallies = new Map<string, { verses: number; words: Map<string, number> }>();
  for (const { names, english } of verses) {
    if (!names.size) continue;
    const words = new Set(english.match(/\p{Lu}[\p{Ll}\p{M}]+/gu));
    for (const name of names) {
      let tally = tallies.get(name);
      if (!tally) tallies.set(name, tally = { verses: 0, words: new Map() });
      tally.verses++;
      for (const word of words) tally.words.set(word, (tally.words.get(word) ?? 0) + 1);
    }
  }
  const out = new Map<string, string>();
  for (const [name, { verses: total, words }] of tallies) {
    const like = soundsLike(name);
    let best: [word: string, count: number] | undefined;
    for (const [word, count] of words) if (count > (best?.[1] ?? 0) && like(word)) best = [word, count];
    if (best && best[1] * 2 >= total) out.set(name, best[0]);
  }
  return out;
}
