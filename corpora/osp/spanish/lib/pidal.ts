// Reads data/pidal.txt, Menéndez Pidal's text of the Cantar de mio Cid (Poema de mio Cid, Madrid 1913), as transcribed
// by tools/ (data/TEXT.md). "C n | title" opens a cantar, "T n | heading" a laisse (Menéndez Pidal's summary, empty for
// 89), and "P | text" is a paragraph of the prose he supplies for a lacuna. A verse is "label | first hemistich |
// second hemistich": the label is its number; two numbers ("1044-1045") where one verse stands for two; a number with
// a letter for a verse the edition adds between two numbered ones ("16b"); or "+" for an unnumbered verse the edition
// restores from the chronicles. Braces mark italics: the editor's additions to the manuscript.

export type PidalItem =
  | { kind: "verse"; label: string; halves: string[] }
  | { kind: "prose"; text: string };

export interface PidalLaisse {
  n: number;
  cantar: number;
  heading: string;
  items: PidalItem[];
}

export interface PidalCantar {
  n: number;
  title: string;
}

export function parsePidal(text: string): { cantares: PidalCantar[]; laisses: PidalLaisse[] } {
  const cantares: PidalCantar[] = [];
  const laisses: PidalLaisse[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    // A laisse without a heading of its own (89) is "T 89 |".
    const [head, ...rest] = line.replace(/ \|$/u, " | ").split(" | ");
    if (!rest.length) throw new Error(`pidal.txt: ${line}`);
    const c = /^C (\d+)$/u.exec(head!);
    const t = /^T (\d+)$/u.exec(head!);
    if (c) cantares.push({ n: Number(c[1]), title: rest.join(" | ") });
    else if (t) {
      if (!cantares.length) throw new Error(`pidal.txt: laisse ${t[1]} before a cantar`);
      laisses.push({ n: Number(t[1]), cantar: cantares.at(-1)!.n, heading: rest.join(" | "), items: [] });
    } else {
      const laisse = laisses.at(-1);
      if (!laisse) throw new Error(`pidal.txt: ${line} before a laisse`);
      if (head === "P") laisse.items.push({ kind: "prose", text: rest.join(" | ") });
      else if (/^(\d+(-\d+)?b?|\+)$/u.test(head!) && rest.length === 2) laisse.items.push({ kind: "verse", label: head!, halves: rest });
      else throw new Error(`pidal.txt: ${line}`);
    }
  }
  laisses.forEach((laisse, i) => {
    if (laisse.n !== i + 1) throw new Error(`pidal.txt: laisse ${laisse.n} where ${i + 1} belongs`);
  });
  return { cantares, laisses };
}

/** A piece of a line: text between words, or a word; `supplied` when all its letters are in italics. */
export type PidalToken = { text: string; word: false } | { text: string; word: true; supplied: boolean };

/**
 * A line's words and the text between them, without the braces. A word is a run of letters, with the apostrophe of an
 * elided vowel (d’, l’); a word partly in italics (fe{d}) counts as the manuscript's.
 */
export function tokenize(line: string): PidalToken[] {
  const out: PidalToken[] = [];
  let italic = false;
  let i = 0;
  const chars = [...line];
  const isLetter = (ch: string | undefined) => ch !== undefined && /[\p{L}\p{M}]/u.test(ch);
  while (i < chars.length) {
    const ch = chars[i]!;
    if (ch === "{" || ch === "}") {
      italic = ch === "{";
      i++;
      continue;
    }
    if (!isLetter(ch)) {
      const last = out.at(-1);
      if (last && !last.word) last.text += ch;
      else out.push({ text: ch, word: false });
      i++;
      continue;
    }
    let text = "", roman = 0, letters = 0;
    while (i < chars.length && (isLetter(chars[i]) || chars[i] === "{" || chars[i] === "}")) {
      const c = chars[i++]!;
      if (c === "{" || c === "}") italic = c === "{";
      else {
        text += c;
        letters++;
        if (!italic) roman++;
      }
    }
    // Menéndez Pidal's apostrophe for an elided letter: d’ aquent, no’ lo (nos lo), todo ’l día.
    if (chars[i] === "’") {
      text += "’";
      i++;
    }
    const before = out.at(-1);
    if (before && !before.word && before.text.endsWith(" ’")) {
      before.text = before.text.slice(0, -1);
      text = "’" + text;
    }
    out.push({ text, word: true, supplied: letters > 0 && roman === 0 });
  }
  return out;
}

/** A verse or paragraph of prose with its key in data/tags.tsv. */
export interface PidalLine {
  key: string;
  laisse: PidalLaisse;
  item: PidalItem;
}

/**
 * Every verse and paragraph of prose in order, keyed: a verse by its label, an unnumbered one by the label before it
 * and its place after it ("14+1"), a laisse's paragraphs of prose by the laisse ("L115P1").
 */
export function keyed(laisses: readonly PidalLaisse[]): PidalLine[] {
  const out: PidalLine[] = [];
  let label = "", plus = 0;
  for (const laisse of laisses) {
    let p = 0;
    for (const item of laisse.items) {
      let key: string;
      if (item.kind === "prose") key = `L${laisse.n}P${++p}`;
      else if (item.label === "+") key = `${label}+${++plus}`;
      else {
        key = label = item.label;
        plus = 0;
      }
      out.push({ key, laisse, item });
    }
  }
  return out;
}

/** The text of a verse, its hemistichs divided by " | ", or of a paragraph. */
export const lineText = (item: PidalItem): string => item.kind === "verse" ? item.halves.join(" | ") : item.text;
