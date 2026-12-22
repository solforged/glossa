// Jessie L. Weston's verse translation of Parzival (1894), from Project Gutenberg's plain text of the first volume
// (ebook 47297). Each book opens "BOOK n", its title and an argument, then the heading again, centered, and the
// verse: a line is indented four spaces and carries on indented eight, a blank line parts the paragraphs, and every
// fifth line is numbered at the right. One of her long lines renders about two of Wolfram's.

export interface WestonBook {
  /** The book's title, "Gamuret". */
  title: string;
  /** The argument's paragraphs, as HTML. */
  argument: string[];
  /** Paragraphs of verse lines. */
  paragraphs: string[][];
}

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];

/** Gutenberg's plain-text conventions as print: "--" is a dash. */
const print = (text: string): string => text.replace(/--/gu, "—");

/** The first `count` books. */
export function parseWeston(text: string, count: number): WestonBook[] {
  // The transcription prints "slair" for "slain" in book VI.
  const lines = text.replace("payment slair,", "payment slain,").replace(/\r/gu, "").split("\n");
  return ROMAN.slice(0, count).map((numeral, i) => {
    const opening = lines.indexOf(`BOOK ${numeral}`, lines.findIndex((line) => line.trim() === "ARGUMENT") - 8);
    const heading = lines.findIndex((line, at) => at > opening && /^ {20,}BOOK /u.test(line) && line.trim() === `BOOK ${numeral}`);
    const end = lines.indexOf(`BOOK ${ROMAN[i + 1]!}`, heading);
    const argumentAt = lines.indexOf("ARGUMENT", opening);
    if (opening < 0 || heading < 0 || end < 0 || argumentAt < 0 || argumentAt > heading) {
      throw new Error(`Weston: book ${numeral} is not where it was`);
    }
    const argument = lines.slice(argumentAt + 1, heading).join("\n").split(/\n\s*\n/u)
      .map((paragraph) => print(paragraph.replace(/\s+/gu, " ").trim())).filter(Boolean)
      .map((paragraph) => paragraph.replace(/&/gu, "&amp;").replace(/_([^_]+)_/gu, "<i>$1</i>"));
    const body = lines.slice(heading + 1, end);
    const title = body.find((line) => line.trim())!;
    const paragraphs: string[][] = [[]];
    for (const line of body.slice(body.indexOf(title) + 1)) {
      if (!line.trim()) {
        if (paragraphs.at(-1)!.length) paragraphs.push([]);
        continue;
      }
      const verse = print(line.replace(/ {2,}\d+$/u, "").replace(/_/gu, "").trim());
      if (/^ {2,5}\S/u.test(line)) paragraphs.at(-1)!.push(verse);
      else if (/^ {6,}\S/u.test(line) && paragraphs.at(-1)!.length) {
        const current = paragraphs.at(-1)!;
        current[current.length - 1] += ` ${verse}`;
      } else throw new Error(`Weston: unexpected line in book ${numeral}: ${line}`);
    }
    if (!paragraphs.at(-1)!.length) paragraphs.pop();
    const word = title.trim().toLowerCase();
    return { title: word[0]!.toUpperCase() + word.slice(1), argument, paragraphs };
  });
}

/**
 * A name as both sides spell it, near enough: its consonants, with those the spellings vary on made one, so that
 * "Gahmuret" meets "Gamuret", "Herzeloyde" "Herzeleide" and "Azagouc" "Assagog".
 */
export function nameKey(name: string): string {
  const plain = name.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/ph/gu, "f").replace(/th/gu, "t")
    .replace(/d/gu, "t").replace(/z/gu, "s").replace(/[cg]/gu, "k");
  const first = /^[aeiou]/u.test(plain) ? "a" : plain[0] ?? "";
  return (first + plain.slice(1).replace(/[aeiouyh\s]/gu, "")).replace(/(.)\1+/gu, "$1").slice(0, 4);
}

/** Names Weston spells past recognition, by MHDBDB's lemma. */
const WESTON_NAMES: Readonly<Record<string, string>> = {
  Artus: "Arthur", Baldac: "Bagdad", Beacurs: "Beaucorps", Franzois: "French", Ginover: "Guinevere", Keie: "Kay",
  Liaze: "Liassé", Schotten: "Scotland", Uterpandragon: "Uther",
};

export const westonKey = (lemma: string): string => nameKey(WESTON_NAMES[lemma] ?? lemma);

/** Gahmuret and his sons are "the Angevin" as often as they are "of Anjou". */
const englishKey = (word: string): string => nameKey(word === "Angevin" ? "Anjou" : word);

/** A section of the German to be given its English: its length in lines and the names in it. */
export interface Section {
  lines: number;
  names: ReadonlySet<string>;
}

/** Sections that `alignSections` opens on the wrong line of Weston, by the words the right line opens with. */
export const WESTON_OPENS: Readonly<Record<string, string>> = {
  "179.1": "Thou shalt give unto me Liassé",
  "217.1": "May be one might speak unto her",
  "281.1": "Thro' many a stranger country",
  "300.1": "So came he unto the Waleis",
  "301.1": "The king of free heart forgives thee",
};

/** A line of Weston may close a section where it closes a sentence. */
const SENTENCE_END = /[.!?]['"’”)]*$/u;

/**
 * Where in the English each of a book's sections begins: the line of `english` each takes up from, such that each
 * gets about its share of the lines, ending with a sentence where it can, and has the names it mentions.
 */
export function alignSections(sections: readonly Section[], english: readonly string[]): number[] {
  const total = english.length;
  const germanTotal = sections.reduce((sum, section) => sum + section.lines, 0);
  const share = total / germanTotal;
  const names = english.map((line) => new Set((line.match(/\p{Lu}[\p{L}]+/gu) ?? []).map(englishKey)));
  const width = 70;
  // The English line each section would end before, were the translation even.
  const even: number[] = [];
  sections.reduce((sum, section) => {
    even.push(Math.round((sum + section.lines) * share));
    return sum + section.lines;
  }, 0);
  /** cost[k][b]: the best cost of giving sections 0…k the lines before b. */
  let previous = new Map<number, number>([[0, 0]]);
  const steps: Map<number, number>[] = [];
  sections.forEach((section, k) => {
    const last = k === sections.length - 1;
    const costs = new Map<number, number>();
    const from = new Map<number, number>();
    const expected = section.lines * share;
    for (let b = last ? total : Math.max(0, even[k]! - width); b <= (last ? total : Math.min(total, even[k]! + width)); b++) {
      const end = last || SENTENCE_END.test(english[b - 1] ?? "") ? 0 : 1.5;
      const drift = (b - even[k]!) ** 2 / (2 * 30 ** 2);
      const found = new Set<string>();
      let a = b;
      for (const [start, cost] of [...previous].filter(([start]) => start <= b).sort((x, y) => y[0] - x[0])) {
        while (a > start) for (const name of names[--a]!) found.add(name);
        let shared = 0;
        for (const name of section.names) if (found.has(name)) shared++;
        const length = (b - start - expected) ** 2 / (2 * 3.5 ** 2);
        const sum = cost + length + end + drift - 1.2 * shared + 0.4 * (section.names.size - shared);
        if (sum < (costs.get(b) ?? Infinity)) {
          costs.set(b, sum);
          from.set(b, start);
        }
      }
    }
    previous = costs;
    steps.push(from);
  });
  const starts: number[] = [];
  for (let k = sections.length - 1, b = total; k >= 0; k--) {
    b = steps[k]!.get(b)!;
    starts.unshift(b);
  }
  return starts;
}
