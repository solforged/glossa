// Reads the Consolation of Philosophy from Project Gutenberg's #13316, the Loeb volume of 1918 (Stewart and Rand):
// Rand's Latin and I. T.'s English of 1609 as Stewart revised it. The transcription prints each Latin section and
// then its English, both headed by the section's Roman numeral, so the numerals come in pairs: Latin meter 1,
// English meter 1, Latin prose 1, English prose 1, and so on. Book I opens with a meter, the other books with a
// prose, and the two kinds alternate. Indentation does not tell the languages apart (the transcription indents the
// English and every second line of Rand's elegiacs, but not always), so the pairing does.
//
// Notes follow the section they belong to, each opening with its number in brackets: under the Latin, Rand's
// apparatus ("[86] uilitatis Glareanus; uilitas codd."), under the English, Stewart's notes. The text marks a note
// with the same number ("Grief.[79]").

export interface Section {
  book: number;
  /** "m" for a meter (verse), "p" for a prose. */
  kind: "m" | "p";
  n: number;
  /** A meter's stanzas, each its lines; a prose's paragraphs, each one line. */
  latin: string[][];
  english: string[][];
  /** Rand's apparatus and Stewart's notes, by number. */
  apparatus: Map<string, string>;
  notes: Map<string, string>;
  /** A note of Stewart's on the whole section, marked at its numeral ("IX.[133]"). */
  sectionNote?: string;
}

/** Lines of the edition's apparatus, not of the text: titles, explicits, the English book titles. */
const FURNITURE = /^(?:ANICII MANLII SEVERINI BOETHII|V\.C\. ET INL\..*|PHILOSOPHIAE CONSOLATIONIS|LIBER [IVX]+\.?|LIBER \w+ EXPLICIT|INCIPIT LIBER [IVX]+\.?|THE \w+ BOOK OF BOETHIUS|CONTAINING .*)$/u;
/** A section's numeral, which the transcription once prints without its point (the English of II.m1) and three times with a note's mark (IX.[133]). */
const NUMERAL = /^([IVXL]+)\.?(?:\[(\d+)\])?$/u;
/** A note's first line: its number in brackets. */
const NOTE = /^\[(\d+)\]\s+(.*)$/u;
/** Rand numbers every fifth line of verse at the right margin. */
const LINE_NUMBER = /\s{3,}\d+$/u;

const roman = (numeral: string): number => {
  const values: Record<string, number> = { I: 1, V: 5, X: 10, L: 50 };
  let total = 0;
  for (let i = 0; i < numeral.length; i++) {
    const value = values[numeral[i]!]!;
    total += value < (values[numeral[i + 1]!] ?? 0) ? -value : value;
  }
  return total;
};

/** The text of a block, without its notes, split at blank lines; and the notes, by number. */
function readBlock(lines: readonly string[]): { groups: string[][]; notes: Map<string, string> } {
  const groups: string[][] = [];
  const notes = new Map<string, string>();
  let note: string | undefined;
  let group: string[] = [];
  const close = () => {
    if (group.length) groups.push(group);
    group = [];
  };
  for (const raw of lines) {
    const line = raw.trim();
    const opening = NOTE.exec(line);
    if (opening) {
      note = opening[1]!;
      if (notes.has(note)) throw new Error(`Note [${note}] twice`);
      notes.set(note, opening[2]!);
      continue;
    }
    if (note !== undefined) {
      // A note runs to the next note; everything after the first note is notes.
      if (line) notes.set(note, `${notes.get(note)!} ${line}`);
      continue;
    }
    if (!line) close();
    else group.push(raw.trimEnd());
  }
  close();
  return { groups, notes };
}

/** The sections of the five books in reading order. */
export function readConsolation(source: string): Section[] {
  const all = source.replace(/\r\n?/gu, "\n").split("\n");
  const start = all.findIndex((line, i) => line === "PHILOSOPHIAE CONSOLATIONIS" && all.slice(i, i + 4).includes("LIBER I."));
  const end = all.indexOf("SYMMACHI VERSVS");
  if (start < 0 || end < start) throw new Error("The Consolation's opening or the Symmachus verses after it are missing");

  // The blocks under each numeral, by book.
  const blocks: { book: number; numeral: string; note: string | undefined; lines: string[] }[] = [];
  let book = 1;
  for (const line of all.slice(start, end)) {
    const trimmed = line.trim();
    const incipit = /^INCIPIT LIBER ([IVX]+)\.?$/u.exec(trimmed);
    if (incipit) {
      book = roman(incipit[1]!);
      continue;
    }
    if (FURNITURE.test(trimmed)) continue;
    const numeral = NUMERAL.exec(trimmed);
    if (numeral) blocks.push({ book, numeral: numeral[1]!, note: numeral[2], lines: [] });
    else if (trimmed && !blocks.length) throw new Error(`Text before the first section: ${trimmed}`);
    else blocks.at(-1)?.lines.push(line);
  }

  const sections: Section[] = [];
  for (let i = 0; i < blocks.length; i += 2) {
    const latin = blocks[i]!;
    const english = blocks[i + 1];
    if (!english || english.book !== latin.book || english.numeral !== latin.numeral) {
      throw new Error(`Book ${latin.book}, section ${latin.numeral}: no English section follows the Latin`);
    }
    const previous = sections.at(-1);
    const first = previous?.book !== latin.book;
    const kind: Section["kind"] = first ? (latin.book === 1 ? "m" : "p") : previous!.kind === "m" ? "p" : "m";
    const n = roman(latin.numeral);
    const expected = sections.filter((s) => s.book === latin.book && s.kind === kind).length + 1;
    if (n !== expected) throw new Error(`Book ${latin.book}: ${kind}${expected} is numbered ${latin.numeral}`);
    const la = readBlock(latin.lines);
    const en = readBlock(english.lines);
    // Verse keeps its lines without Rand's numbers; prose joins the transcription's lines into one per paragraph.
    const shape = (groups: string[][]) => (kind === "m"
      ? groups.map((group) => group.map((line) => line.replace(LINE_NUMBER, "").trim()))
      // A compound broken at a line's end ("well-" / "ordered") is closed up.
      : groups.map((group) => [group.map((line) => line.trim()).join(" ").replace(/(?<=\p{L}-) (?=\p{Ll})/gu, "")]));
    sections.push({
      book: latin.book,
      kind,
      n,
      latin: shape(la.groups),
      english: shape(en.groups),
      apparatus: la.notes,
      notes: en.notes,
      ...(english.note ? { sectionNote: english.note } : {}),
    });
    if (latin.note) throw new Error(`Book ${latin.book}, section ${latin.numeral}: a note on the Latin's numeral`);
  }
  return sections;
}
