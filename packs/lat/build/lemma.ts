// The spelling both Latin readers show a lemma under, so that one word is one entry of the whole-language glossary (the
// classical reader's rēx is the Vulgate's rex): macrons as Frieze prints them, consonantal v as Lewis and Short does,
// and i for j. Words that differ only in quantity stay apart (mālus and malus, līber and liber).
import { pack as latin } from "../index";
import { friezeClasses, friezeForm, parseFrieze, type FriezeEntry } from "./frieze";
import { LEWIS_SHORT_ENTRIES, parseLewisShort, type LewisShortEntry } from "./lewis-short";

/**
 * Other headwords to look a lemma up under when Lewis and Short has none of its own, in order: spellings it prefers
 * (adolescens as adulescens, intelligo as intellego), a deponent under its active form (reuertor, reverto), and a
 * word LASLA lemmatizes as a substantive or adverb under its adjective (boni, honestum, recte under bonus, honestus,
 * rectus; maiores under maior; prudenter under prudens).
 */
const VARIANTS: readonly (readonly [RegExp, string])[] = [
  [/^adol/u, "adul"], [/llig/u, "lleg"], [/or$/u, "o"],
  [/i$/u, "us"], [/um$/u, "us"], [/e$/u, "us"], [/ae$/u, "a"], [/es$/u, ""], [/nter$/u, "ns"], [/on$/u, "o"],
];
const lookups = (key: string): string[] => [key, ...VARIANTS.flatMap(([from, to]) => (from.test(key) ? [key.replace(from, to)] : []))];

/**
 * How many times longer Lewis and Short's article on one of two words of a spelling and class must be for a reading
 * without quantities to be taken as that word: say (dīcō) is six times dedicate (dicō), but mouth (ōs) under four
 * times bone (os), so an unmarked os stays os.
 */
const DOMINANT = 4;
/** Articles shorter than this are a note on a form, not on another word (vĕro beside vērō). */
const STUB = 200;

export const isCapital = (text: string): boolean => /^-?\p{Lu}/u.test(text);
export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
const size = (entry: LewisShortEntry): number => entry.section.senses!.reduce((n, sense) => n + sense.gloss.length, 0);

/** The items the test accepts, or all of them when it accepts none: evidence that narrows a choice but cannot empty it. */
export function narrow<T>(items: readonly T[], test: (item: T) => boolean): readonly T[] {
  const kept = items.filter(test);
  return kept.length ? kept : items;
}

const MACRON = "\u0304";
const BREVE = "\u0306";
/** Each letter of a word with its combining marks. */
const letters = (text: string): string[] => text.normalize("NFD").match(/\P{M}\p{M}*/gu) ?? [];

/**
 * Whether a headword's marked quantities fit a lemma with Frieze's macrons, which mark every long vowel: Lewis and
 * Short leaves many vowels unmarked, so only its macrons and breves count.
 */
function agrees(head: string, lemma: string): boolean {
  const own = letters(lemma.replace(/^-/u, ""));
  return letters(head).every((letter, i) => {
    const long = own[i]?.includes(MACRON) ?? false;
    return !(letter.includes(MACRON) && !long) && !(letter.includes(BREVE) && !letter.includes(MACRON) && long);
  });
}

/** A lemma without the macrons on the vowels a headword marks short. */
const unlengthened = (lemma: string, head: string): string => {
  const marked = letters(head);
  return letters(lemma).map((letter, i) => (marked[i]?.includes(BREVE) && !marked[i]!.includes(MACRON)
    ? letter.replace(MACRON, "") : letter)).join("").normalize("NFC");
};

/** Lewis and Short's entry that best fits a lemma and word class: its quantities, then class, capital and length. */
export function fittingEntry(entries: readonly LewisShortEntry[], lemma: string, upos: string): LewisShortEntry | undefined {
  let fitting = narrow(entries, (entry) => agrees(entry.head, lemma));
  fitting = narrow(fitting, (entry) => entry.section.classes?.includes(upos) ?? false);
  fitting = narrow(fitting, (entry) => isCapital(entry.head) === (upos === "PROPN"));
  return [...fitting].sort((a, b) => size(b) - size(a))[0];
}

export class LatinLemmas {
  /** Frieze's entries by lemma key. */
  readonly frieze = new Map<string, FriezeEntry[]>();
  private readonly lewisShort = new Map<string, LewisShortEntry[]>();

  /** `lemmas`: every lemma to be spelled; `frieze` and `lewisShort`: the dictionaries' XML. */
  constructor(lemmas: Iterable<string>, { frieze, lewisShort }: { frieze: string; lewisShort: string }) {
    for (const entry of parseFrieze(frieze)) this.frieze.set(entry.lemma, [...this.frieze.get(entry.lemma) ?? [], entry]);
    const wanted = new Set<string>();
    for (const lemma of lemmas) for (const key of lookups(latin.fold(lemma))) wanted.add(key);
    const { entries, total } = parseLewisShort(lewisShort, (key) => wanted.has(key));
    if (total !== LEWIS_SHORT_ENTRIES) throw new Error(`Lewis and Short has ${total} entries, expected ${LEWIS_SHORT_ENTRIES}`);
    for (const entry of entries) {
      for (const key of entry.keys) this.lewisShort.set(key, [...this.lewisShort.get(key) ?? [], entry]);
    }
  }

  /** Lewis and Short's entries for a lemma key, under it or else under another headword (VARIANTS), which `via` names. */
  listed(key: string): { via: string; entries: LewisShortEntry[] } | undefined {
    for (const via of lookups(key)) {
      const entries = this.lewisShort.get(via);
      if (entries) return { via, entries };
    }
    return undefined;
  }

  /**
   * The lemma as shown, for a word of this class whose source says no more than the lemma does: Frieze's headword, or
   * the lemma unmarked when Frieze has two words of the class that differ in quantity and neither is much the commoner.
   * Frieze, a vocabulary to one poem, can also have only one of two such words (praedīcō foretells, praedicō preaches):
   * where Lewis and Short's article on the other is at least half as long, the macrons they disagree on are left out.
   */
  spell(lemma: string, upos: string): string {
    const key = latin.fold(lemma);
    let heads = (this.frieze.get(key) ?? []).flatMap((entry) => {
      const form = friezeForm(entry);
      return form ? [{ form, classes: friezeClasses(entry) }] : [];
    });
    // A source may call an adjective used as a noun a noun (mali, the wicked).
    const fits = (classes: readonly string[] | undefined) =>
      !classes || classes.includes(upos) || (upos === "NOUN" && classes.includes("ADJ"));
    heads = [...narrow(heads, ({ classes }) => fits(classes))];
    // A name is not the common word spelled like it (Pilatus, pīlātus "armed with a javelin").
    heads = upos === "PROPN" ? heads.filter(({ form }) => isCapital(form)) : [...narrow(heads, ({ form }) => !isCapital(form))];
    // An enclitic is a particle (-ne asks, nē forbids).
    heads = [...narrow(heads, ({ form }) => form.startsWith("-") === (upos === "PART"))];
    const forms = [...new Set(heads.map(({ form }) => form))];
    const entries = this.lewisShort.get(key) ?? [];
    const weight = (form: string) =>
      Math.max(0, ...narrow(entries.filter((entry) => agrees(entry.head, form)), (entry) => fits(entry.section.classes)).map(size));
    if (forms.length === 1) {
      const own = weight(forms[0]!);
      const [other] = entries.filter((entry) => latin.fold(entry.head) === key && fits(entry.section.classes)
        && !agrees(entry.head, forms[0]!) && size(entry) >= STUB && 2 * size(entry) >= own).sort((a, b) => size(b) - size(a));
      return own && other ? unlengthened(forms[0]!, other.head) : forms[0]!;
    }
    if (forms.length > 1) {
      const [first, second] = forms.map((form) => ({ form, weight: weight(form) })).sort((a, b) => b.weight - a.weight);
      if (first!.weight && first!.weight >= DOMINANT * second!.weight) return first!.form;
    }
    return this.unmarked(lemma, upos);
  }

  /** A lemma without macrons, with Lewis and Short's v and, for a word it only writes so, capital. */
  private unmarked(lemma: string, upos: string): string {
    const own = [...lemma.replace(/j/gu, "i").replace(/J/gu, "I")];
    const entries = this.lewisShort.get(latin.fold(lemma)) ?? [];
    // Entries listed under another of their forms (vitulus under vitula) do not spell this word.
    const headed = narrow(entries, (entry) => latin.fold(entry.head) === latin.fold(lemma));
    const fitting = narrow(headed, (entry) => entry.section.classes?.includes(upos) ?? false);
    const head = [...fitting].sort((a, b) => size(b) - size(a))[0]?.head;
    const base = head === undefined ? [] : letters(head).map((letter) => letter[0]!.toLowerCase());
    if (base.length === own.length) {
      base.forEach((letter, i) => {
        if (letter === "v" && own[i]!.toLowerCase() === "u") own[i] = own[i] === "U" ? "V" : "v";
      });
    }
    const spelled = own.join("");
    // A single letter is a numeral, which keeps its case.
    if (!entries.length || spelled.length === 1) return spelled;
    if (entries.every((entry) => isCapital(entry.head))) return capitalize(spelled);
    if (upos !== "PROPN" && upos !== "ADJ" && !entries.some((entry) => isCapital(entry.head))) return spelled.toLowerCase();
    return spelled;
  }
}
