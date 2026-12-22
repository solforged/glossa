// Parser for Friedrich Max Müller's The Upanishads (Sacred Books of the East, Vols. 1 & 15, 1879/1884),
// transcribed from DjVu scans on English Wikisource. Converts SBE's 19th-century italic "Missionary Alphabet"
// into modern IAST diacritics and extracts inline <ref> scholarly footnotes cleanly.

export interface SbeNote {
  num: number;
  text: string;
}

export interface SbeVerse {
  /** Canonical division key: e.g. "1" (Kena), "1.1" (Kaṭha / Muṇḍaka), "1.1" (Chāndogya Prapāṭhaka.Khaṇḍa). */
  division: string;
  /** Human-readable division heading from SBE (only set on the first verse of a division or heading). */
  heading?: string;
  /** Canonical verse / paragraph number within the division (1-based). */
  verse: number;
  /** Set when Max Müller combined consecutive verses into one entry (e.g. "1, 2." in ChU 2.13). */
  verseEnd?: number;
  /** Paragraph lines of the English translation (plain text). */
  paragraphs: string[];
  /** Scholarly footnotes attached to this verse. */
  notes: SbeNote[];
}

const ORDINALS: Readonly<Record<string, number>> = {
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8,
  ninth: 9, tenth: 10, eleventh: 11, elventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15,
  sixteenth: 16, seventeenth: 17, eighteenth: 18, nineteenth: 19, twentieth: 20,
  "twenty-first": 21, "twenty-second": 22, "twenty-third": 23, "twenty-fourth": 24,
  "twenty-fifth": 25, "twenty-sixth": 26,
};

// Max Müller's Sacred Books of the East "Missionary Alphabet" italic digraphs -> modern IAST.
const SBE_ITALIC_MAP: Readonly<Record<string, string>> = {
  k: "c", K: "C",
  kh: "ch", Kh: "Ch", KH: "CH",
  g: "j", G: "J",
  gh: "jh", Gh: "Jh",
  s: "ś", S: "Ś",
  sh: "ṣ", Sh: "Ṣ",
  t: "ṭ", T: "Ṭ",
  th: "ṭh", Th: "Ṭh", TH: "ṬH",
  d: "ḍ", D: "Ḍ",
  dh: "ḍh", Dh: "Ḍh", DH: "ḌH",
  nd: "ṇḍ", Nd: "Ṇḍ", ND: "ṆḌ",
  nt: "ṇṭ", nth: "ṇṭh",
  n: "ṇ", N: "Ṇ",
  m: "ṃ", M: "Ṃ",
  ms: "ṃś",
  h: "ḥ", H: "Ḥ",
  ri: "ṛ", Ri: "Ṛ", RI: "Ṛ",
  Rig: "Ṛg", Rik: "Ṛk",
  anda: "aṇḍa", // e.g. `Kh''anda''` typo in SBE Vol. 15 Mundaka heading
};

/** Converts Max Müller's SBE Missionary Alphabet italics and circumflex macrons into modern IAST. */
export function convertSbeDiacritics(input: string): string {
  // Replace ''X'' when X is an SBE Missionary Alphabet symbol adjacent to a word letter (or known standalone Rik/Rig).
  let out = input.replace(
    /(?<=[A-Za-zÂÎÛâîûāīūĀĪŪ])''([A-Za-z]{1,4})''|''([A-Za-z]{1,4})''(?=[A-Za-zÂÎÛâîûāīūĀĪŪ-])|''(Rik|Rig)''/gu,
    (full, a?: string, b?: string, c?: string) => {
      const key = a ?? b ?? c ?? "";
      if (key in SBE_ITALIC_MAP) return SBE_ITALIC_MAP[key]!;
      return full;
    },
  );
  // Strip remaining MediaWiki italic/bold quotes cleanly.
  out = out.replace(/'''([^']+)'''/gu, "$1").replace(/''([^']+)''/gu, "$1");
  // Convert SBE circumflexes on long Sanskrit vowels (â, î, û) to IAST macrons (ā, ī, ū).
  out = out
    .replaceAll("â", "ā").replaceAll("Â", "Ā")
    .replaceAll("î", "ī").replaceAll("Î", "Ī")
    .replaceAll("û", "ū").replaceAll("Û", "Ū");
  return out;
}

/** Unwraps nested MediaWiki templates like {{sc|...}}, {{center|...}}, {{Anchor+|id|text}}, {{sp|...}}. */
function unwrapTemplates(input: string): string {
  let text = input
    // Remove non-content formatting templates
    .replace(/\{\{(?:rule|dhr|pbr|nop)(?:\|[^}]*)?\}\}/giu, "")
    .replace(/\{\{gap(?:\|[^}]*)?\}\}/giu, " ")
    .replace(/\{\{'\}\}/gu, "'")
    // Replace {{hws|left|full}} / {{hwe|right|full}} across page boundaries
    .replace(/\{\{hws\|[^|}]*\|([^}]+)\}\}\s*\{\{hwe\|[^}]*\}\}/giu, "$1")
    .replace(/\{\{hws\|([^|}]+)(?:\|[^}]*)?\}\}/giu, "$1")
    .replace(/\{\{hwe\|([^|}]+)(?:\|[^}]*)?\}\}/giu, "$1")
    // {{SIC|wrong|right}} -> right
    .replace(/\{\{sic\|[^|}]*\|([^}]+)\}\}/giu, "$1")
    // {{lang|code|text}}, {{lsp|em|text}}, {{polytonic|text|...}} -> text
    .replace(/\{\{(?:lang|lsp)\|[^|}]*\|([^}]+)\}\}/giu, "$1")
    .replace(/\{\{polytonic\|([^|}]+)(?:\|[^}]*)?\}\}/giu, "$1")
    // {{sp|a|b}} (letter-spaced span with optional trailing non-spaced char) -> ab
    .replace(/\{\{sp\|([^|}]*)\|([^}]*)\}\}/giu, "$1$2")
    // Convert wikilinks [[target|label]] or [[target]] -> label
    .replace(/\[\[[^|\]]+\|([^\]]+)\]\]/gu, "$1")
    .replace(/\[\[([^\]]+)\]\]/gu, "$1");

  // Iteratively unwrap single-argument or Anchor+ display templates from innermost outward.
  for (let pass = 0; pass < 7; pass++) {
    const prev = text;
    text = text
      .replace(/\{\{anchor\+?\|[^|}]*\|([^{}]*)\}\}/giu, "$1")
      .replace(/\{\{(?:sc|sp|sh|h|larger|x-larger|xx-larger|smaller|center|c|float center|block center|nowrap|i|b|uc|lc|smallcaps)\|([^{}]*)\}\}/giu, "$1");
    if (text === prev) break;
  }
  return text;
}

/** Misprints of the Wikisource transcription. */
const SBE_FIXES: readonly (readonly [string, string])[] = [
  ["{''Kh''. Up.", "(''Kh''. Up."],
  ["{Mu''nd''. Up.", "(Mu''nd''. Up."],
  ["See ''Kh''., Up.", "See ''Kh''. Up."],
  ["desires,is", "desires, is"],
  ["the ud\u00EEttha (Om=Brahman)", "the udg\u00EEtha (Om=Brahman)"],
  ["instead of hrzdy-ayam", "instead of hridy-ayam"],
  ["uttama pfirusha", "uttama purusha"],
  ["He told the knowlede", "He told the knowledge"],
  // Double quotation marks where the single quotation closes or opens with a single one.
  ['"Water.\'', "'Water.'"],
  ['"We meditate', "'We meditate"],
  ['"Do you know why that', "'Do you know why that"],
  ['\'No, Sir," he', "'No, Sir,' he"],
  ['"He who knows this\'', "'He who knows this'"],
  ['my dear, "there was', "my dear, 'there was"],
  ['"It is salt.\'', "'It is salt.'"],
  ['"Very well;', "'Very well;"],
  ['tell it me."', "tell it me.'"],
  ['glory of countenance"', "glory of countenance'"],
];

/**
 * Cleans a single Wikisource Page: wikitext, removing <noinclude> headers/footers and normalizing breaks. Footnote
 * continuations (<ref follow>) go to `follows`: they close the page and would hide a word hyphenated across it.
 */
function cleanPageRaw(wikitext: string, follows: Map<string, string[]>): { body: string; endsWithNop: boolean } {
  let text = SBE_FIXES.reduce((t, [wrong, right]) => t.replaceAll(wrong, right), wikitext)
    .replace(/<ref\s+follow=["']?([^"'\s>]+)["']?\s*>([\s\S]*?)<\/ref>/giu, (_, name: string, body: string) => {
      const list = follows.get(name) ?? [];
      list.push(body.trim());
      follows.set(name, list);
      return "";
    })
    .replace(/<noinclude>[\s\S]*?<\/noinclude>/giu, "")
    .replace(/<section\b[^>]*\/?>/giu, "")
    .replace(/<!--[\s\S]*?-->/gu, "")
    .replace(/<\/?br\s*\/?>/giu, "\n");
  const endsWithNop = /\{\{nop\}\}\s*$/iu.test(text);
  text = text.replace(/\{\{nop\}\}/giu, "\n\n");
  return { body: text.trim(), endsWithNop };
}

/** Joins an ordered list of Wikisource Page: wikitexts, rejoining mid-sentence/hyphenated page breaks. */
export function joinSbePages(pages: readonly string[]): string {
  const follows = new Map<string, string[]>();
  const cleaned = pages.map((page) => cleanPageRaw(page, follows)).filter((p) => p.body.length > 0);
  if (!cleaned.length) return "";
  let out = cleaned[0]!.body;
  for (let i = 1; i < cleaned.length; i++) {
    const prev = cleaned[i - 1]!;
    const curr = cleaned[i]!;
    // Rejoin {{hws|...}} / {{hwe|...}} across page boundaries seamlessly.
    if (/\{\{hws\|[^}]*\}\}$/iu.test(out) && /^\{\{hwe\|/iu.test(curr.body)) {
      out = `${out}${curr.body}`;
      continue;
    }
    // Rejoin bare end-of-page word hyphenation ("brah-\nman" -> "brahman") unless it's a dash ("—").
    if (/[A-Za-zÂÎÛâîû']-$/u.test(out) && !/--$/u.test(out) && /^[a-zâîû']/u.test(curr.body)) {
      out = `${out.slice(0, -1)}${curr.body}`;
      continue;
    }
    // Preserve explicit paragraph breaks ({{nop}}, new verse number, centered heading, quote opener after sentence end).
    const startsBlock = /^\s*(?:\d+\.|\{\{(?:center|x-larger|larger|rule|h|sh)\b)/iu.test(curr.body);
    const endsSentence = /[.?!'"’”\]]\s*$/u.test(out);
    if (prev.endsWithNop || startsBlock || (endsSentence && /^\s*['"‘“]/u.test(curr.body))) {
      out = `${out}\n\n${curr.body}`;
    } else {
      out = `${out} ${curr.body}`;
    }
  }
  // Merge multi-page Wikisource <ref follow="id">...</ref> continuations into their opening <ref name="id">...</ref>.
  if (follows.size) {
    out = out.replace(/<ref\s+name=["']?([^"'\s>]+)["']?\s*>([\s\S]*?)<\/ref>/giu, (full, name: string, body: string) => {
      const extra = follows.get(name);
      if (!extra) return full;
      // A compound broken at its hyphen ("Sâma-" | "veda") keeps the hyphen.
      return `<ref>${extra.reduce((note, next) => note + (note.endsWith("-") ? "" : " ") + next, body.trimEnd())}</ref>`;
    });
  }
  return out;
}

function cleanPlainText(raw: string): string {
  return convertSbeDiacritics(unwrapTemplates(raw))
    .replace(/<[^>]+>/gu, "")
    .replace(/&nbsp;/giu, " ")
    .replace(/&amp;/giu, "&")
    .replace(/&lt;/giu, "<")
    .replace(/&gt;/giu, ">")
    .replace(/&quot;/giu, '"')
    .replace(/\s+/gu, " ")
    .replace(/\s+([,.;:?!])/gu, "$1")
    .trim();
}

/** Extracts inline <ref>...</ref> notes from a raw verse string, returning cleaned prose + extracted notes. */
function extractInlineRefs(raw: string, startNum: number): { text: string; notes: SbeNote[] } {
  const notes: SbeNote[] = [];
  let num = startNum;
  const withoutRefs = raw.replace(/<ref\b[^>]*>([\s\S]*?)<\/ref>/giu, (_, inner: string) => {
    const cleaned = cleanPlainText(inner);
    if (cleaned) notes.push({ num: num++, text: cleaned });
    return "";
  });
  return { text: cleanPlainText(withoutRefs), notes };
}

function parseOrdinal(word: string): number | undefined {
  return ORDINALS[word.toLowerCase().trim()];
}

const ORD_PAT = Object.keys(ORDINALS).sort((a, b) => b.length - a.length).join("|");
const MAJOR_HEADING_RE = new RegExp(`^(${ORD_PAT})\\s+(ADHYĀYA|MUṆḌAKA|PRAPĀṬHAKA)(?![\\p{L}])`, "iu");
const MINOR_HEADING_RE = new RegExp(`^(${ORD_PAT})\\s+(KHA(?:ṆḌ|NḌ|ND|ṆD)A|VALLĪ)(?![\\p{L}])`, "iu");

export type SbeStructure =
  | "kena"      // Single-level: Khaṇḍa (1..4) -> verse
  | "katha"     // Two-level: Adhyāya (1..2) × Vallī (1..3 within each Adhyāya; SBE numbers Vallīs 1..6 sequentially)
  | "mundaka"   // Two-level: Muṇḍaka (1..3) × Khaṇḍa (1..2)
  | "chandogya"; // Two-level: Prapāṭhaka (1..8) × Khaṇḍa (1..N)

/**
 * Parses a joined SBE Upaniṣad text into ordered verses with their canonical division keys and inline footnotes.
 */
export function parseSbeUpanishad(pages: readonly string[], structure: SbeStructure): SbeVerse[] {
  const joined = joinSbePages(pages);
  // Split into logical blocks while keeping <ref>...</ref> intact even if a footnote spans newlines.
  const refTokens: string[] = [];
  const safe = joined.replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/giu, (m) => {
    const id = refTokens.length;
    refTokens.push(m);
    return `\uE000REF${id}\uE001`;
  });
  const restoreRefs = (s: string) => s.replace(/\uE000REF(\d+)\uE001/gu, (_, i: string) => refTokens[Number(i)] ?? "");

  // Normalize block boundaries: split on blank lines OR before centered/heading templates OR before a verse starter `\nN. `.
  const rawBlocks = safe
    .replace(/\r\n/g, "\n")
    .replace(/\n(?=\{\{(?:center|h|sh)\|)/giu, "\n\n")
    .replace(/\n(?=\d+(?:\s*,\s*\d+)?\.\s)/gu, "\n\n")
    .split(/\n{2,}/u)
    .map((b) => b.trim())
    .filter(Boolean);

  let major = 0;
  let minor = 0;
  let pendingHeading: string | undefined;
  let pendingHeadingNotes: SbeNote[] = [];
  let noteCounter = 1;
  const verses: SbeVerse[] = [];

  const currentDivision = (): string => {
    if (structure === "kena") return String(minor || 1);
    if (structure === "katha") {
      // SBE numbers Vallīs 1..6 across Adhyāyas 1..2; canonical Kaṭha cites 1.1..1.3 and 2.1..2.3.
      const valliInAdhyaya = minor > 3 ? minor - 3 : minor;
      return `${major || 1}.${valliInAdhyaya || 1}`;
    }
    return `${major || 1}.${minor || 1}`;
  };

  for (const rawBlock of rawBlocks) {
    const withRefs = restoreRefs(rawBlock);
    // Test heading against text with refs stripped first so heading footnotes stay cleanly attached.
    const { text: probe, notes: probeNotes } = extractInlineRefs(withRefs, noteCounter);
    if (!probe) continue;

    // Skip book title banner ("KATHA-UPANISHAD.", "TALAVAKĀRA-UPANISHAD.", etc.)
    if (/^[A-ZĀĪŪṚṜṬḌṆŚṢ\s-]+UPANISHAD\.?$/u.test(probe)) continue;

    // Detect major division heading (Adhyāya, Muṇḍaka, Prapāṭhaka)
    const majMatch = MAJOR_HEADING_RE.exec(probe);
    if (majMatch && probe.length < 60) {
      const ord = parseOrdinal(majMatch[1]!);
      if (ord !== undefined) {
        major = ord;
        if (structure !== "katha") minor = 0;
        if (probeNotes.length) {
          noteCounter += probeNotes.length;
          pendingHeadingNotes.push(...probeNotes);
        }
        continue;
      }
    }

    // Detect minor division heading (Khaṇḍa, Vallī)
    const minMatch = MINOR_HEADING_RE.exec(probe);
    if (minMatch && probe.length < 60) {
      const ord = parseOrdinal(minMatch[1]!);
      if (ord !== undefined) {
        minor = ord;
        pendingHeading = probe.replace(/\.+$/u, "");
        if (probeNotes.length) {
          noteCounter += probeNotes.length;
          pendingHeadingNotes.push(...probeNotes);
        }
        continue;
      }
    }

    // Check if block begins a numbered verse ("1. ...", "29. ...", or combined "1, 2. ...").
    const verseMatch = /^(\d+)(?:\s*,\s*(\d+))?\.\s+([\s\S]+)$/u.exec(withRefs.replace(/^\s*\{\{[^}]+\}\}\s*/gu, ""));
    if (verseMatch) {
      const verseNum = Number(verseMatch[1]);
      const verseEnd = verseMatch[2] ? Number(verseMatch[2]) : undefined;
      const { text, notes } = extractInlineRefs(verseMatch[3]!, noteCounter);
      noteCounter += notes.length;
      const allNotes = [...pendingHeadingNotes, ...notes];
      pendingHeadingNotes = [];
      verses.push({
        division: currentDivision(),
        ...(pendingHeading ? { heading: pendingHeading } : {}),
        verse: verseNum,
        ...(verseEnd ? { verseEnd } : {}),
        paragraphs: text ? [text] : [],
        notes: allNotes,
      });
      pendingHeading = undefined;
    } else if (verses.length > 0) {
      // Continuation paragraph of the current verse (e.g. dialogue lines in Chāndogya 6.8.7 or Kaṭha 1.1.4).
      const { text, notes } = extractInlineRefs(withRefs, noteCounter);
      noteCounter += notes.length;
      if (text) verses[verses.length - 1]!.paragraphs.push(text);
      if (notes.length) verses[verses.length - 1]!.notes.push(...notes);
    }
  }

  return verses;
}
