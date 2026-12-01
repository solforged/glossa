// Strict parser for Chinese Wikisource's Wang Bi edition of the Daodejing (道德經 (王弼本)).
// Extracts Chapters 1–81 before the Song colophons (=跋), drops Wang Bi's indented commentary lines (:{{*|…}}),
// resolves -{谷}- anti-conversion markup, normalizes the four non-standard CJK punctuation glyphs (﹕﹗﹑,),
// and rejects any leftover markup or unexpected characters.

export interface DaodejingChapter {
  /** Chapter number 1–81. */
  number: number;
  /** Chinese chapter heading in the Wikisource page (e.g. "一章"). */
  heading: string;
  /** Clean punctuated Traditional Chinese text of the chapter. */
  text: string;
}

const PUNCT_NORM: Readonly<Record<string, string>> = {
  "﹕": "：",
  "﹗": "！",
  "﹑": "、",
  ",": "，",
};

const ALLOWED = /^[\p{Script=Han}，。、；：？！「」『』]+$/u;

export function parseDaodejingWangBi(raw: string): DaodejingChapter[] {
  const colophon = raw.indexOf("\n=跋");
  if (colophon < 0) throw new Error("daodejing: could not locate Song colophon boundary (=跋)");
  const body = raw.slice(0, colophon);

  const chapters: DaodejingChapter[] = [];
  let cur: { heading: string; lines: string[] } | undefined;

  const flush = () => {
    if (!cur) return;
    const text = cur.lines.join("");
    if (!text) throw new Error(`daodejing: chapter ${chapters.length + 1} (${cur.heading}) is empty`);
    if (!ALLOWED.test(text)) {
      const bad = [...text].find((c) => !ALLOWED.test(c));
      throw new Error(`daodejing ch. ${chapters.length + 1}: unexpected character ${JSON.stringify(bad)} (U+${bad?.codePointAt(0)?.toString(16)})`);
    }
    chapters.push({ number: chapters.length + 1, heading: cur.heading, text });
    cur = undefined;
  };

  for (const line of body.split("\n")) {
    const heading = /^==([^=]+)==$/u.exec(line.trim());
    if (heading) {
      flush();
      cur = { heading: heading[1]!.trim(), lines: [] };
      continue;
    }
    if (!cur) continue;
    // Skip Wang Bi's indented commentary lines and section headers/templates.
    if (line.startsWith(":") || line.startsWith("=") || line.startsWith("{{")) continue;
    const cleaned = line
      .replace(/-\{([^}]+)\}-/gu, "$1")
      .replace(/[﹕﹗﹑,]/gu, (ch) => PUNCT_NORM[ch]!)
      .replace(/\s+/gu, "")
      .trim();
    if (cleaned) cur.lines.push(cleaned);
  }
  flush();

  if (chapters.length !== 81) throw new Error(`daodejing: parsed ${chapters.length} chapters, expected 81`);
  return chapters;
}
