import { load } from "cheerio";

export interface SladeLine {
  id: string;
  ang: string;
  en: string;
  /** Slade's printed fitt heading, when one immediately precedes this line. */
  heading?: string;
}

const CAESURA = { ang: " ... ", en: " | " };
const LACUNA = "[…]";
const SHORT_LINES = new Set([240, 389, 390, 403, 1803, 2792]);
/** Misspellings in Slade's English. */
const SPELLINGS: readonly (readonly [RegExp, string])[] = [
  [/\baccorance\b/u, "accordance"], [/\bprotetion\b/u, "protection"], [/\bharrassed\b/u, "harassed"],
  [/\bprivelege\b/u, "privilege"], [/\bwonderous\b/u, "wondrous"], [/\bpossesions\b/u, "possessions"],
  [/\bstouted-hearted\b/u, "stout-hearted"], [/\bgreated\b/u, "greatly"], [/\bchilden\b/u, "children"],
  [/\bslept throught\b/u, "slept throughout"], [/\bbredth\b/u, "breadth"], [/\bseaons\b/u, "seasons"],
  [/\bsinows\b/u, "sinews"], [/\bto heaw\b/u, "to hew"],
];

function malformed(id: number, detail: string): never {
  throw new Error(`Slade Beowulf, line ${id}: ${detail}`);
}

function verse(raw: string, id: number, side: keyof typeof CAESURA): string {
  // The manuscript is damaged here. Slade prints a blank row at 2229 and leaves
  // 2228b and 2230a empty. Make that loss visible without supplying any verse.
  if (id === 2229) {
    if (raw.trim()) malformed(id, `expected an empty ${side} cell`);
    return LACUNA;
  }
  const partialLacuna = id === 2228 || id === 2230;
  // The page's ellipses at 2275 are Windows-1252 bytes read as control characters; 1515, 1974 and 2367 double a word.
  raw = raw.replace(/\u0085/gu, "…").replace("to the the hall", "to the hall")
    .replace("going to to the", "going to the").replace("son of of", "son of");
  // And its misspellings.
  if (side === "en") for (const [typed, meant] of SPELLINGS) raw = raw.replace(typed, meant);
  // Slade usually uses four nonbreaking spaces, but also uses shorter runs,
  // including two separated by an ordinary space at 2606. Trim edge padding
  // before splitting on runs, except where the empty half-line marks a lacuna.
  const halves = (partialLacuna ? raw : raw.trim()).split(/(?:\u00a0[ \t\r\n]*){2,}/)
    .map((half) => half.replace(/\s+/g, " ").trim());
  if (partialLacuna) {
    const missing = id === 2228 ? 1 : 0;
    if (halves.length !== 2 || halves[missing] !== "" || !halves[1 - missing]) {
      malformed(id, `expected one missing ${side} half-line`);
    }
    halves[missing] = LACUNA;
  }
  if (id === 2406 && side === "en") {
    // An extra spacing run splits "he was in that group"; the real caesura follows "group".
    if (halves.length !== 3 || halves[0] !== "he was in that" || halves[1] !== "group") {
      malformed(id, "expected the extra spacing inside the English first half-line");
    }
    halves.splice(0, 2, `${halves[0]} ${halves[1]}`);
  }
  // The translation at 1288 is unsegmented on the page, unlike the Old English.
  const expected = SHORT_LINES.has(id) || (id === 1288 && side === "en") ? 1 : 2;
  if (halves.length !== expected || halves.some((half) => !half)) {
    malformed(id, `expected ${expected} nonempty ${side} verse ${expected === 1 ? "part" : "parts"}`);
  }
  // The translation types its parenthetic dashes as spaced double hyphens ("We --of the Spear-Danes"): set them as em
  // dashes, closed up to the word before.
  return (side === "en" ? halves.map((half) => half.replace(/\s*--/g, "—")) : halves).join(CAESURA[side]);
}

/** Slade's facing HTML, one citation per verse row, with the fitt headings kept in place. */
export function parseSlade(html: string): SladeLine[] {
  const $ = load(html);
  const tables = $("table.c15");
  if (tables.length !== 41) throw new Error(`Slade Beowulf: expected 41 verse tables, found ${tables.length}`);
  // Several translation cells have a table of their own with a note signpost.
  // Only the outer rows provide a paired line. Keep the verse words linking to #r notes.
  const rows = tables.children("tbody").children("tr");
  rows.find('a[href^="beowulf-rede-notes.html#e"], a[target="sydaudio"], img').remove();
  rows.find("br").replaceWith(" ");

  const lines: SladeLine[] = [];
  let heading: string | undefined;
  let headings = 0;
  let numbered = 0;
  rows.each((index, row) => {
    const cells = $(row).children();
    const id = lines.length + 1;
    // HTML5 repair leaves one empty row from the malformed opening table markup.
    if (index === 0 && cells.length === 1 && cells.is("td") && !cells.text().trim()) return;
    if (cells.length < 3 || cells.length > 4 || cells.filter("td").length !== cells.length || cells.eq(3).text().trim()) {
      malformed(id, `unexpected cells in table row ${index + 1}`);
    }
    const ang = cells.eq(0);
    const printed = cells.eq(1).text().trim();
    const en = cells.eq(2).text();
    if (ang.children("p.c13").length) {
      const label = ang.text().trim();
      if (heading !== undefined || printed || en.trim() || !/^(?:[IVXL]+|\[[IVXL]+\])$/.test(label)) {
        malformed(id, "unexpected fitt heading row");
      }
      heading = label;
      headings++;
      return;
    }
    if (printed || id === 1594) {
      // Slade prints 1593 against "brim blóde fáh · blondenfeaxe", standard line 1594.
      // Validate that exact misprint without shifting any neighbouring citations.
      const expected = id === 1594 ? "1593" : String(id);
      if (printed !== expected) malformed(id, `expected marginal number ${expected}, got ${JSON.stringify(printed)}`);
      numbered++;
    }
    lines.push({ id: String(id), ang: verse(ang.text(), id, "ang"), en: verse(en, id, "en"), ...(heading && { heading }) });
    heading = undefined;
  });
  // Slade's edition has no printed heading XXIV. Do not add one to fill the gap.
  if (lines.length !== 3182 || headings !== 42 || numbered !== 636 || heading !== undefined) {
    throw new Error(`Slade Beowulf: found ${lines.length} lines, ${headings} headings and ${numbered} marginal numbers; expected 3182, 42 and 636`);
  }
  return lines;
}
