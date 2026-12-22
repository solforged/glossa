// Reads R. Selden Rose and Leonard Bacon's translation, The Lay of the Cid (1919), from Project Gutenberg's plain text
// (ebook 6088). After the introduction the poem runs "CANTAR I" and its English title, then each laisse under its
// Roman number ("XXIV.") in rhymed long lines, paragraphs divided by blank lines. The translators number the laisses
// as Menéndez Pidal's edition does, but the transcription misprints some numbers and runs three laisses into the one
// before them. The two lacunae Menéndez Pidal fills from the Chronicle of Twenty Kings are prose between rows of
// asterisks, each with a footnote marked "*"; a line too long for the transcription carries on at the start of the
// next line, which then begins in lower case.

export interface RoseLaisse {
  /** Menéndez Pidal's laisse number; a laisse the transcription runs into this one is in `merged`. */
  n: number;
  /** The numbers of the following laisses the transcription prints without their own number, run into this one. */
  merged: number[];
  cantar: number;
  /** Paragraphs of verse lines, or of prose for a lacuna (`prose`). */
  paragraphs: { lines: string[]; prose?: true }[];
  /** The translators' footnotes, as text. */
  notes: string[];
}

export interface RoseCantar {
  n: number;
  /** "The Banishment of the Cid". */
  title: string;
}

/** Laisse numbers the transcription misprints: "number printed@its nth time printed" → the number meant. */
const MISPRINTS: Readonly<Record<string, number>> = {
  "XXXV@2": 36, "VIII@2": 68, "LXXII@1": 82, "LXXVIII@2": 88,
};

/** Laisses the transcription gives no number of their own, by the laisse they are run into. */
export const RUN_IN: Readonly<Record<number, number[]>> = { 26: [27], 71: [72], 114: [115] };

/** Lines the transcription garbles, by the whole line. */
const LINE_FIXES: Readonly<Record<string, string>> = {
  "And very many people welcomed him on every side..": "And very many people welcomed him on every side.",
  "And Minaya Alvar Fanez came there in noble guise..": "And Minaya Alvar Fanez came there in noble guise.",
  "Now of his lord Alfonso the lord Cid took his leave..": "Now of his lord Alfonso the lord Cid took his leave.",
  "\"Now what is this my henchmen ~ What is it that ye would?\"": "\"Now what is this my henchmen? What is it that ye would?\"",
  "In the city of Medina lie his wife and danghters twain.": "In the city of Medina lie his wife and daughters twain.",
  "They hastened from Medina, o'er the Jalon they pased.": "They hastened from Medina, o'er the Jalon they passed.",
  "He was gladdened of the booty they had taken inthe attack.": "He was gladdened of the booty they had taken in the attack.",
  "As many as heheld it thought it a marvel vast.": "As many as beheld it thought it a marvel vast.",
};

const ROMAN: Readonly<Record<string, number>> = { I: 1, V: 5, X: 10, L: 50, C: 100 };
export function roman(text: string): number {
  let n = 0;
  for (let i = 0; i < text.length; i++) {
    const v = ROMAN[text[i]!]!, next = ROMAN[text[i + 1]!] ?? 0;
    n += v < next ? -v : v;
  }
  return n;
}

const titleCase = (text: string) => text.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, s, c) => s + c.toUpperCase())
  .replace(/\b(Of|The)\b/gu, (w, _1, i) => (i ? w.toLowerCase() : w)).replace(/Cid'S/gu, "Cid’s");

export function parseRose(text: string): { cantares: RoseCantar[]; laisses: RoseLaisse[] } {
  const raw = text.replace(/\r/gu, "").split("\n");
  const start = raw.indexOf("THE LAY OF THE CID");
  const end = raw.findIndex((line) => line.startsWith("End of the Project Gutenberg"));
  if (start < 0 || end < start) throw new Error("Rose and Bacon: the poem's start or end is missing");
  // Lines the transcription broke: a short line in lower case after a full one carries it on.
  const lines: string[] = [];
  for (const line of raw.slice(start + 1, end)) {
    const prev = lines.at(-1);
    if (prev !== undefined && prev.length >= 60 && /^[a-z]/u.test(line) && line.length < 30) lines[lines.length - 1] = `${prev} ${line}`;
    else lines.push(LINE_FIXES[line.trim()] ?? line);
  }

  const cantares: RoseCantar[] = [];
  const laisses: RoseLaisse[] = [];
  const seen = new Map<string, number>();
  const usedMisprints = new Set<string>();
  let paragraph: { lines: string[]; prose?: true } | undefined;
  let prose = false;
  let note = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!.trimEnd();
    const cantar = /^CANTAR (I{1,3})$/u.exec(line);
    if (cantar) {
      cantares.push({ n: roman(cantar[1]!), title: titleCase(lines.slice(i + 1).find((l) => l.trim())!.trim()) });
      i = lines.indexOf(lines.slice(i + 1).find((l) => l.trim())!, i + 1);
      paragraph = undefined;
      continue;
    }
    const number = /^([IVXLC]+)\.$/u.exec(line);
    if (number) {
      const count = (seen.get(number[1]!) ?? 0) + 1;
      seen.set(number[1]!, count);
      const misprint = `${number[1]}@${count}`;
      let n = roman(number[1]!);
      if (Object.hasOwn(MISPRINTS, misprint)) {
        n = MISPRINTS[misprint]!;
        usedMisprints.add(misprint);
      }
      const prev = laisses.at(-1);
      const expected = prev ? prev.n + 1 + prev.merged.length : 1;
      if (n !== expected) throw new Error(`Rose and Bacon: laisse ${number[1]} (${n}) where ${expected} was expected`);
      laisses.push({ n, merged: RUN_IN[n] ?? [], cantar: cantares.length, paragraphs: [], notes: [] });
      paragraph = undefined;
      prose = false;
      continue;
    }
    if (/^\*{5,}$/u.test(line)) {
      prose = !prose;
      paragraph = undefined;
      note = false;
      continue;
    }
    const laisse = laisses.at(-1);
    if (!laisse) continue;
    if (!line.trim()) {
      paragraph = undefined;
      note = false;
      continue;
    }
    if (prose && line.startsWith("*")) {
      laisse.notes.push(line.slice(1));
      note = true;
      continue;
    }
    if (note) {
      laisse.notes[laisse.notes.length - 1] += ` ${line}`;
      continue;
    }
    if (!paragraph) {
      paragraph = { lines: [], ...prose ? { prose: true as const } : {} };
      laisse.paragraphs.push(paragraph);
    }
    paragraph.lines.push(line.trim());
  }
  const unused = Object.keys(MISPRINTS).filter((k) => !usedMisprints.has(k));
  if (unused.length) throw new Error(`Rose and Bacon: misprints not found: ${unused.join(", ")}`);
  // Prose paragraphs are one paragraph of running text, a footnote mark "*" removed.
  for (const laisse of laisses) {
    for (const p of laisse.paragraphs) if (p.prose) p.lines = [p.lines.join(" ").replace(/\*/gu, "")];
  }
  return { cantares, laisses };
}
