// Parser for Sanskrit Wikisource Upaniṣads (Kena, Muṇḍaka, Chāndogya Prapāṭhakas I–VIII).
// Cleans MediaWiki markup, converts canonical sandhied Devanagari to stored IAST via packs/san/script.ts
// (which round-trips cleanly back to Devanagari in the reader), and segments by division & verse number.
import { devanagariToIast } from "../../../../../packs/san/script";

export interface SanskritVerse {
  /** Canonical division key: e.g. "1" (Kena), "1.1" (Muṇḍaka), "1.1" (Chāndogya Prapāṭhaka.Khaṇḍa). */
  division: string;
  /** Canonical verse / section number within the division (1-based). */
  verse: number;
  /** Verse lines (IAST, sandhied) with non-breaking daṇḍas. */
  lines: string[];
}

const DEV_DIGITS = "०१२३४५६७८९";
const devToAscii = (s: string) => s.replace(/[०-९]/gu, (c) => String(DEV_DIGITS.indexOf(c)));

const SA_ORDINALS: readonly [RegExp, number][] = [
  [/षड्विंश/u, 26], [/पञ्चविंश/u, 25], [/चतुर्विंश/u, 24], [/त्रयोविंश/u, 23], [/द्वाविंश/u, 22], [/एकविंश/u, 21],
  [/एकोनविंश/u, 19], [/विंशतितम|विंश/u, 20],
  [/अष्टादश/u, 18], [/सप्तदश/u, 17], [/षोडश/u, 16], [/पञ्चदश/u, 15], [/चतुर्दश/u, 14],
  [/त्रयोदश/u, 13], [/द्वादश/u, 12], [/एकादश/u, 11],
  [/दशम/u, 10], [/नवम/u, 9], [/अष्टम/u, 8], [/सप्तम/u, 7], [/षष्ठ/u, 6], [/पञ्चम/u, 5],
  [/चतुर्थ/u, 4], [/तृतीय/u, 3], [/द्वित[ीि]य/u, 2], [/प्रथम/u, 1],
];

function parseSaOrdinal(text: string): number | undefined {
  for (const [re, num] of SA_ORDINALS) {
    if (re.test(text)) return num;
  }
  return undefined;
}

/** Strips MediaWiki markup and normalizes Vedic Devanagari signs for clean IAST round-tripping. */
export function cleanSaWikisource(raw: string): string {
  return raw
    // Strip inline Wikisource editorial footnotes and parenthetical commentary links
    .replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/giu, "")
    .replace(/\(\[https?:\/\/[^\]]+\]\)/gu, "")
    // Unwrap external links embedded directly inside a Sanskrit word: [https://... मुद्गीथ] -> मुद्गीथ
    .replace(/\[https?:\/\/\S+\s+([^\]]+)\]/gu, "$1")
    // Drop wikilink navigation lists, audio/file embeds, and templates
    .replace(/\{\{[^}]+\}\}/gu, "")
    .replace(/<inputbox>[\s\S]*?<\/inputbox>/giu, "")
    .replace(/\[\[(?:वर्गः|File|चित्रम्):[^\]]+\]\]/giu, "")
    .replace(/\[\[[^|\]]+\|([^\]]+)\]\]/gu, "$1")
    .replace(/\[\[([^\]]+)\]\]/gu, "$1")
    // Strip HTML wrapper tags (<poem>, <span>, <br>, etc.)
    .replace(/<\/?br\s*\/?>/giu, "\n")
    .replace(/<[^>]+>/gu, "")
    // Normalize Vedic candrabindu virāma (U+A8F3 ꣳ -> anusvāra ं), non-breaking spaces, and ASCII pipes
    .replaceAll("\uA8F3", "ं")
    .replaceAll("\u00A0", " ")
    // Standardize single ASCII pipe used inside Devanagari verse lines to Devanagari daṇḍa
    .replace(/\|\|/gu, "॥")
    .replace(/\|/gu, "।")
    .replace(/\r\n/g, "\n");
}

/** Converts one Devanagari line/sentence to stored IAST with non-breaking daṇḍas. */
function devLineToIast(line: string, isLastLine: boolean): string {
  let clean = line
    .replace(/^\s*ॐ\s+(?=[क-हअ-औ])/u, (m, offset, whole) => {
      // Preserve genuine word-initial ॐ inside verses (e.g. ChU 1.1.1 "ओम्" or Muṇḍ 1.1.1 opening invocation).
      return offset === 0 && whole.length > 10 ? "" : m;
    })
    .replace(/\s+/gu, " ")
    .trim();
  // Strip trailing verse-number terminator if any leaked through
  clean = clean.replace(/\s*॥\s*[०-९0-9.\s]*॥?\s*$/u, "").trim();
  if (!clean) return "";
  let iast = devanagariToIast(clean)
    .replace(/\s*\|\|\s*$/u, "")
    .replace(/\s*\|\s*$/u, "\u00A0|")
    .replace(/\s+\|\s+/gu, "\u00A0| ")
    .replace(/\s+/gu, " ")
    .trim();
  if (!iast) return "";
  if (isLastLine && !iast.endsWith("||")) {
    iast = `${iast.replace(/\u00A0?\|$/u, "").trimEnd()}\u00A0||`;
  }
  return iast;
}

/**
 * Parses a Sanskrit Wikisource Upaniṣad page into canonical (division, verse) records.
 * - For `kena`: splits on `==प्रथमः खण्डः==` … `==चतुर्थः खण्डः==` (divisions `"1"`..`"4"`).
 * - For `mundaka`: uses embedded `॥ १.१.१ ॥` … `॥ ३.२.११ ॥` markers (divisions `"1.1"`..`"3.2"`).
 * - For `chandogya`: splits on `॥ प्रथमः खण्डः ॥` … headings within a given `prapathaka` (divisions `"P.K"`).
 */
export function parseSaUpanishad(
  raw: string,
  mode: "kena" | "mundaka" | "chandogya",
  prapathaka?: number,
): SanskritVerse[] {
  const cleaned = cleanSaWikisource(raw);
  const lines = cleaned.split("\n");
  const verses: SanskritVerse[] = [];

  let khanda = 0;
  let khandaSeq = 0;
  let started = false;
  let buf: string[] = [];

  const flushVerse = (division: string, verse: number, bodyLines: string[]) => {
    const trimmed = bodyLines.map((l) => l.trim()).filter(Boolean);
    if (!trimmed.length) return;
    if (mode === "chandogya") {
      // Chāndogya is prose (with occasional embedded verses): keep paragraph cleanly wrapped.
      const joined = trimmed.join(" ").replace(/\s+/gu, " ").trim();
      const iast = devLineToIast(joined, true);
      if (iast) verses.push({ division, verse, lines: [iast] });
      return;
    }
    // Verse Upaniṣads (Kena, Muṇḍaka): preserve poetic line breaks from <poem>.
    const outLines: string[] = [];
    for (let i = 0; i < trimmed.length; i++) {
      const iast = devLineToIast(trimmed[i]!, i === trimmed.length - 1);
      if (iast) outLines.push(iast);
    }
    if (outLines.length) verses.push({ division, verse, lines: outLines });
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Stop at wikisource footer ("== अधिकाध्ययनाय ==", "== बाह्यसम्पर्कः ==", etc.)
    if (/^==\s*(?:अधिकाध्ययनाय|बाह्यसम्पर्क|सम्बद्धाः)/u.test(line)) break;
    // Skip navigation lines ("#अध्यायः १") and colophon lines ("॥ इति ... ॥")
    if (line.startsWith("#") || /^॥\s*इति/u.test(line) || /शान्तिः\s*शान्तिः/u.test(line)) continue;

    // Detect Khaṇḍa heading
    if (mode === "kena" && /^==.*खण्डः.*==$/u.test(line)) {
      const ord = parseSaOrdinal(line);
      if (ord !== undefined) {
        khanda = ord;
        started = true;
        buf = [];
      }
      continue;
    }
    if (mode === "mundaka" && /मुण्डके.*खण्डः/u.test(line)) {
      started = true;
      buf = [];
      continue;
    }
    if (mode === "chandogya" && /^(?:[\d.०-९\s]*॥)?\s*[^।॥]*खण्डः\s*॥?[\d.०-९\s]*$/u.test(line)) {
      const ord = parseSaOrdinal(line);
      if (ord !== undefined) {
        khanda = ord;
        khandaSeq = 0;
        started = true;
        buf = [];
      }
      continue;
    }

    if (!started) continue;
    // Skip stray title/header lines ("=== ॥ प्रथमोऽध्यायः ॥ ===", "॥ श्रीः ॥")
    if (/^=+.*=+$/u.test(line) || /^॥\s*[^।॥]{1,25}\s*॥$/u.test(line)) continue;

    // Check for one or more verse terminators `॥ १ ॥` or `॥ १.१.१ ॥` inside the line.
    const markerRe = /॥\s*([०-९0-9]+(?:\.[०-९0-9]+)*)\s*॥/gu;
    let lastEnd = 0;
    let matchedAny = false;
    for (const m of line.matchAll(markerRe)) {
      matchedAny = true;
      const before = line.slice(lastEnd, m.index!).trim();
      if (before) buf.push(before);
      const rawNum = devToAscii(m[1]!);
      if (mode === "mundaka") {
        const parts = rawNum.split(".");
        if (parts.length === 3) {
          flushVerse(`${parts[0]}.${parts[1]}`, Number(parts[2]), buf);
        }
      } else if (mode === "kena") {
        flushVerse(String(khanda), Number(rawNum), buf);
      } else {
        // Sequential numbering repairs two sa.wikisource digit typos (ChU 2.3.1 printed "४", ChU 6.6.5 printed "६").
        khandaSeq++;
        flushVerse(`${prapathaka}.${khanda}`, khandaSeq, buf);
      }
      buf = [];
      lastEnd = m.index! + m[0].length;
    }
    if (matchedAny) {
      const tail = line.slice(lastEnd).trim();
      if (tail) buf.push(tail);
    } else {
      buf.push(line);
    }
  }

  return verses;
}
