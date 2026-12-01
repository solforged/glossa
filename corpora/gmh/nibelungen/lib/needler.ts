// Reads George Henry Needler's translation of the Nibelungenlied (1904) from Project Gutenberg's plain text (ebook
// 7321). After the introduction the poem runs "FIRST ADVENTURE", its English heading, then each stanza's number and
// its four long lines, each line's halves divided by " / " as the German's caesura divides them; a line too long for
// the transcription carries on indented. Needler numbers the stanzas as Bartsch does, so they meet the German's one
// for one. Footnotes ("[1] …") follow the stanza whose line carries the mark.

export interface NeedlerStanza {
  n: number;
  /** The long lines, halves divided by " | " (the reader draws it as the caesura's gap). */
  lines: string[];
  /** Footnotes, as HTML. */
  notes: string[];
}

export interface NeedlerAdventure {
  n: number;
  /** The English heading: "Kriemhild's Dream". */
  title: string;
  stanzas: NeedlerStanza[];
}

const FIRST_TWENTY = [
  "FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH", "SIXTH", "SEVENTH", "EIGHTH", "NINTH", "TENTH", "ELEVENTH", "TWELFTH",
  "THIRTEENTH", "FOURTEENTH", "FIFTEENTH", "SIXTEENTH", "SEVENTEENTH", "EIGHTEENTH", "NINETEENTH", "TWENTIETH",
];
/** The headings' ordinals in order, "FIRST" to "THIRTY-NINTH". */
const ORDINALS = [
  ...FIRST_TWENTY, ...FIRST_TWENTY.slice(0, 9).map((unit) => `TWENTY-${unit}`), "THIRTIETH",
  ...FIRST_TWENTY.slice(0, 9).map((unit) => `THIRTY-${unit}`),
];

/** Stanza numbers the transcription misprints, by the number they stand for: the second "1733" is 1738. */
const MISPRINTS: Readonly<Record<number, number>> = { 1738: 1733 };

export function parseNeedler(text: string): NeedlerAdventure[] {
  const lines = text.replace(/\r/gu, "").split("\n");
  const start = lines.indexOf("FIRST ADVENTURE");
  const end = lines.findIndex((line) => line.startsWith("*** END") || line.startsWith("End of the Project Gutenberg"));
  if (start < 0 || end < start) throw new Error("Needler: the poem's start or end is missing");

  const adventures: NeedlerAdventure[] = [];
  const usedMisprints = new Set<number>();
  let stanza: NeedlerStanza | undefined;
  /** What the lines being read belong to. */
  let reading: "title" | "stanza" | "note" | "none" = "none";
  for (const line of lines.slice(start, end)) {
    // A blank line ends a stanza's lines or a note, but not a heading or the blank after a stanza's number.
    if (!line.trim()) {
      if (reading !== "title" && !(reading === "stanza" && !stanza?.lines.length)) reading = "none";
      continue;
    }
    const heading = /^([A-Z-]+) ADVENTURE\.?$/u.exec(line);
    if (heading) {
      const n = ORDINALS.indexOf(heading[1]!) + 1;
      if (n !== adventures.length + 1) throw new Error(`Needler: ${line} where adventure ${adventures.length + 1} was expected`);
      adventures.push({ n, title: "", stanzas: [] });
      reading = "title";
      continue;
    }
    const adventure = adventures.at(-1);
    if (!adventure) throw new Error(`Needler: text before the first adventure: ${line}`);
    if (/^\d+$/u.test(line)) {
      const printed = Number(line);
      const expected = (stanza?.n ?? 0) + 1;
      if (printed !== expected) {
        if (MISPRINTS[expected] !== printed) throw new Error(`Needler: stanza ${printed} where ${expected} was expected`);
        usedMisprints.add(expected);
      }
      stanza = { n: expected, lines: [], notes: [] };
      adventure.stanzas.push(stanza);
      reading = "stanza";
      continue;
    }
    if (reading === "title") {
      if (!adventure.title) adventure.title = line.trim();
      else throw new Error(`Needler: a second heading line in adventure ${adventure.n}: ${line}`);
      continue;
    }
    const note = /^\[(\d+)\] (.*)$/u.exec(line);
    if (note) {
      const mark = `[${note[1]}]`;
      const marked = stanza?.lines.findIndex((l) => l.includes(mark)) ?? -1;
      if (!stanza || marked < 0) throw new Error(`Needler: footnote ${mark} without its mark`);
      stanza.lines[marked] = stanza.lines[marked]!.replace(mark, "");
      stanza.notes.push(note[2]!);
      reading = "note";
      continue;
    }
    if (!stanza) throw new Error(`Needler: text outside a stanza: ${line}`);
    if (reading === "note") stanza.notes[stanza.notes.length - 1] += ` ${line.trim()}`;
    else if (reading === "stanza" && /^\s/u.test(line)) stanza.lines[stanza.lines.length - 1] += ` ${line.trim()}`;
    else if (reading === "stanza") stanza.lines.push(line.trim());
    else throw new Error(`Needler: unexpected line after stanza ${stanza.n}: ${line}`);
  }
  const unused = Object.keys(MISPRINTS).filter((n) => !usedMisprints.has(Number(n)));
  if (unused.length) throw new Error(`Needler: misprints that did not occur: ${unused.join(", ")}`);

  // Gutenberg's plain-text conventions as print: "--" is a dash, and _italics_ (in notes) italics.
  for (const adventure of adventures) {
    for (const s of adventure.stanzas) {
      if (s.lines.length !== 4) throw new Error(`Needler: stanza ${s.n} has ${s.lines.length} lines`);
      s.lines = s.lines.map((l) => l.replace(/--/gu, "—").replace(/\s*\/\s*/gu, " | "));
      s.notes = s.notes.map((note) => note.replace(/--/gu, "—").replace(/&/gu, "&amp;").replace(/</gu, "&lt;")
        .replace(/>/gu, "&gt;").replace(/_([^_]+)_/gu, "<i>$1</i>"));
    }
  }
  return adventures;
}
