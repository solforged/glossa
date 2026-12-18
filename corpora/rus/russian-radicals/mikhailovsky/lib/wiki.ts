// Parses the pinned Russian Wikisource raw wikitext of N. K. Mikhailovsky's «Герои и толпа» (1882) into
// numbered sections (I–X) and continuously numbered paragraphs, repairing known KOI8-R→Latin-1 mojibake in
// foreign words and normalizing Wikisource typographical whitespace.

export interface WikiParagraph {
  /** 1-based paragraph index across the whole essay (Section I = 1–33). */
  n: number;
  /** Clean Russian paragraph text (wikitext formatting stripped, mojibake repaired). */
  text: string;
}

export interface WikiSection {
  /** Numeric section key: "1" .. "10". */
  key: string;
  /** Section heading as printed: "I" .. "X". */
  heading: string;
  paragraphs: WikiParagraph[];
}

export interface WikiEssay {
  title: string;
  sections: WikiSection[];
}

const ROMAN_TO_KEY: Readonly<Record<string, string>> = {
  I: "1",
  II: "2",
  III: "3",
  IV: "4",
  V: "5",
  VI: "6",
  VII: "7",
  VIII: "8",
  IX: "9",
  X: "10",
};

/**
 * Exact repairs for KOI8-R→Latin-1 mojibake in French/German words inherited from az.lib.ru and one stray capital
 * in Section I ("Исследователь Должен"). Every entry matches the original 1882/1896 printings.
 */
const TEXT_FIXES: readonly (readonly [string, string])[] = [
  ["NТtre-Dame", "Notre-Dame"],
  ["Исследователь Должен", "Исследователь должен"],
  ["HЖhle", "Höhle"],
  ["BriИrre", "Brierre"],
  ["antiquitИ", "antiquité"],
  ["ИpidИmie", "épidémie"],
  ["hystИro", "hystéro"],
  ["dИmonopathie", "démonopathie"],
  ["considИrИe", "considérée"],
  ["entraНnement", "entraînement"],
  ["mИridional", "méridional"],
  ["WundertДnze", "Wundertänze"],
  ["sociИtИs", "sociétés"],
  ["comparИe", "comparée"],
  ["MeisterstЭck", "Meisterstück"],
  ["sorciИre", "sorcière"],
  ["NatsurvЖlker", "Naturvölker"],
  ["rИpondoient", "répondoient"],
];

/** Normalizes a single paragraph extracted from the Wikisource raw wikitext. */
export function cleanParagraphText(raw: string): string {
  let out = raw
    // Strip centered block wrapper used for the ellipsis divider inside the War and Peace quotation (par 25).
    .replace(/<div\b[^>]*>([\s\S]*?)<\/div>/gu, "$1")
    // Strip MediaWiki italic/bold quotes (''Героем'' -> Героем).
    .replace(/'''|''/gu, "")
    // Normalize non-breaking, figure, thin, and narrow no-break spaces to ordinary spaces.
    .replace(/[\u00a0\u2007\u2009\u202f]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
  for (const [bad, good] of TEXT_FIXES) {
    if (out.includes(bad)) out = out.replaceAll(bad, good);
  }
  return out;
}

/** Strips the Wikisource {{Отексте ...}} header and trailing source link / categories, then splits into I–X. */
export function parseWikiEssay(raw: string): WikiEssay {
  // Drop the leading {{Отексте ...}} metadata template.
  let body = raw.replace(/^\s*\{\{Отексте[\s\S]*?\n\}\}\s*/u, "");
  // Drop trailing source attribution ("Оригинал [https://...].") and [[Категория:...]] lines.
  body = body.replace(/\nОригинал\s+\[https?:\/\/[^\n]+\n[\s\S]*$/u, "");
  body = body.replace(/\n\[\[Категория:[^\n]+/gu, "");
  // Separate adjacent heading lines (e.g. `=== Title ===\n==== I ====`) into distinct blocks.
  body = body.replace(/^(={3,}[^=\n]+={3,})$/gmu, "\n\n$1\n\n").trim();

  let title = "Герои и толпа";
  const sections: WikiSection[] = [];
  let current: WikiSection | undefined;
  let n = 0;

  for (const block of body.split(/\n\s*\n/u)) {
    const trimmed = block.trim();
    if (!trimmed) continue;

    const secMatch = /^====\s*([IVX]+)\s*====$/u.exec(trimmed);
    if (secMatch) {
      const heading = secMatch[1]!;
      const key = ROMAN_TO_KEY[heading];
      if (!key) throw new Error(`unexpected section heading "${heading}"`);
      if (current && current.paragraphs.length) sections.push(current);
      current = { key, heading, paragraphs: [] };
      continue;
    }

    const titleMatch = /^===\s*([^=]+?)\s*===$/u.exec(trimmed);
    if (titleMatch) {
      title = cleanParagraphText(titleMatch[1]!);
      continue;
    }

    if (!current) throw new Error(`paragraph before first section heading: ${trimmed.slice(0, 60)}`);
    const text = cleanParagraphText(trimmed);
    if (!text) continue;
    n++;
    current.paragraphs.push({ n, text });
  }
  if (current && current.paragraphs.length) sections.push(current);
  if (!sections.length) throw new Error("no sections parsed from Wikisource text");
  return { title, sections };
}
