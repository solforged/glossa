// C. K. Scott-Moncrieff's The Song of Roland (Project Gutenberg 391): each laisse under its roman number, the refrain
// "AOI." on a line of its own, which stands here at the end of the line before, as in the Old French.

export interface EnglishLaisse {
  /** His number, by position. */
  n: number;
  lines: string[];
}

/** The headings Gutenberg's text misnumbers: position → what it prints. */
const MISPRINTS: Readonly<Record<number, string>> = {
  134: "CXXIV", 136: "CXXVI", 137: "CCXXXVII", 154: "CLI", 215: "CCXC",
};

export function roman(n: number): string {
  const digits: [number, string][] = [[100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  for (const [value, letters] of digits) while (n >= value) { out += letters; n -= value; }
  return out;
}

/** Gutenberg's straight quotation marks as curly ones, an apostrophe as ’, "--" as a dash. */
export function typeset(text: string): string {
  // Three words elide their first letters ("'Twas"), so their mark is an apostrophe.
  return text.replace(/'(?=(?:Twas|Tis|Twill|Twould|gainst|neath|twixt)\b)/giu, "’")
    .replace(/(^|[\s([—-])"/gu, "$1“").replace(/"/gu, "”")
    .replace(/(^|[\s([—-])'/gu, "$1‘").replace(/'/gu, "’").replace(/--/gu, "—").replace(/\s{2,}/gu, " ");
}

export function parseTranslation(source: string): EnglishLaisse[] {
  const body = source.replace(/\r/gu, "").split("*** START")[1]?.split("*** END")[0];
  if (!body) throw new Error("Scott-Moncrieff: no Gutenberg markers");
  const laisses: EnglishLaisse[] = [];
  for (const raw of body.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (/^[IVXLC]+\.?$/u.test(line)) {
      const n = laisses.length + 1;
      const printed = line.replace(".", "");
      if (printed !== (MISPRINTS[n] ?? roman(n))) throw new Error(`Scott-Moncrieff: laisse ${n} headed ${printed}`);
      laisses.push({ n, lines: [] });
      continue;
    }
    const laisse = laisses.at(-1);
    if (!laisse) continue;
    if (line === "AOI.") {
      laisse.lines[laisse.lines.length - 1] += " AOI.";
      continue;
    }
    // A stray scanned letter stands before one verse ("l    Stands a fald-stool"); one "burns" is read as "bums".
    laisse.lines.push(typeset(line.replace(/^l {2,}/u, "").replace("Light bums again", "Light burns again")));
  }
  return laisses;
}

/**
 * Moignet's laisse → Scott-Moncrieff's. The two editions order one stretch of the battle differently: Moignet's 113 and
 * 114 (Abisme and the Archbishop) are his 125 and 126, and Moignet's 115–126 are his 113–124.
 */
export function englishNumber(n: number): number {
  if (n === 113 || n === 114) return n + 12;
  return n >= 115 && n <= 126 ? n - 2 : n;
}
