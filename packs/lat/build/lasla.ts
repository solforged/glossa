// Reads LASLA CoNLL-UP (CIRCSE/LASLA): CoNLL-U with lemma, UPOS and UD features but no syntax, plus LiLa columns.
// Range rows join a written token's words (virumque = uirum + que); MISC cites each word's line
// (CitationHierarchy=Liber_1,Versus_12, or Liber_1,Carmen_9,Versus_5 in a book of poems; a trailing * marks lines
// outside the edition's numbering, such as the spurious proem before Aeneid 1.1) or, in prose, its section
// (Paragraphus_12, or Liber_1,Paragraphus_12,Linea_3 by the line of LASLA's edition, which is not kept; in letters,
// Capitulum_47,Paragraphus_12, the letter read as the book) and LASLAVariant numbers LASLA's homographs (ut 1–4, N for a name).

export interface LaslaWord {
  form: string;
  /** Lowercase, u and i for consonantal v and j, no homograph number (uir, cano, troia). */
  lemma: string;
  upos: string;
  /** UD FEATS as written, "_" for none. */
  feats: string;
  /** LASLA homograph index ("" when the lemma has one), e.g. "4" for the conjunction ut. */
  variant: string;
}

export interface LaslaToken {
  /** Written form: LASLA's lowercase text, capitalized only for names. */
  form: string;
  words: LaslaWord[];
}

export interface LaslaLine {
  book: number;
  /** The poem, in a book of poems (Horace's Odes). */
  poem?: number;
  /** Line label as cited: "12", or "2*" for an unnumbered line; in prose, the section. */
  line: string;
  tokens: LaslaToken[];
}

/**
 * Faults of the treebanks' lemmas (LASLA's and the Index Thomisticus's), by lemma: the lemma the word belongs under.
 * Roman numerals are spelled with u, as words are; printed words take another word's entry (sublato under tollo).
 */
const LEMMAS: Readonly<Record<string, string>> = {
  "iu": "iv", "uii": "vii", "uiii": "viii", "xu": "xv", "xciu": "xciv",
  "4-o--------": "licet", "t": "licet",
  "magne": "maxime", "parue": "parum", "ultere": "ulterius", "posterius": "postremo", "multoque": "multo",
  "acina": "acinus", "ademo": "adimo", "adico": "adicio", "aeuus": "aeuum", "apodiacula": "appodiaculum",
  "cludo": "claudo", "collaeuo": "colleuo", "deico": "deicio", "elementa": "elementum", "experiscor": "experior",
  "impollitus": "impolitus", "inferro": "infero", "inficisco": "inficio", "inimo": "inemptus", "inlumino": "illumino",
  "inspero": "insperatus", "iuror": "iuro", "ligellum": "libellus", "lle": "ille", "oporteo": "oportet", "rabo": "rabio",
  "redditus": "reditus", "rescio": "rescisco", "sanguinus": "sanguis", "sequeror": "sequor", "subfero": "tollo",
  "subpono": "suppono", "ternusi": "terni",
};

/** Words the treebanks give the wrong word class, by lemma and form: an adverb that is a pronoun or an adjective. */
const WORDS: Readonly<Record<string, Pick<LaslaWord, "lemma" | "upos" | "feats">>> = {
  "ea ea": { lemma: "is", upos: "DET", feats: "Case=Nom|Gender=Fem|InflClass=LatPron|Number=Sing|PronType=Dem" },
  "illa illa": { lemma: "ille", upos: "DET", feats: "Case=Nom|Gender=Fem|InflClass=LatPron|Number=Sing|PronType=Dem" },
  "publica publica": { lemma: "publicus", upos: "ADJ", feats: "Case=Abl|Degree=Pos|Gender=Fem|InflClass=IndEurA|Number=Sing" },
  "pote potius": { lemma: "potius", upos: "ADV", feats: "Degree=Cmp" },
};

/** A treebank's word with its lemma, and where needed its word class, put right. */
export function corrected(word: LaslaWord): LaslaWord {
  const fault = WORDS[`${word.lemma} ${word.form.toLowerCase()}`];
  if (fault) return { ...word, ...fault, variant: "" };
  const lemma = Object.hasOwn(LEMMAS, word.lemma) ? LEMMAS[word.lemma] : undefined;
  return lemma ? { ...word, lemma, variant: "" } : word;
}

function misc(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (text === "_") return out;
  for (const pair of text.split("|")) {
    const eq = pair.indexOf("=");
    if (eq < 1) throw new Error(`Malformed LASLA MISC: ${pair}`);
    out[pair.slice(0, eq)] = pair.slice(eq + 1);
  }
  return out;
}

/**
 * LASLA's CoNLL-U with its damaged token ranges repaired. In some files a joined form (nonne, etsi, quonam) holds its
 * second word twice in place of both words: the range 1-2 nonne is followed by two rows 2 ne. The first copy becomes
 * the missing word (the form less the second word: non), analysed as `reference` (the file itself, or a work of
 * several files whose one file never has the form alone: quando of quandoquidem in Aeneid 7) most often analyses
 * that form on its own. Returns the text and the forms repaired.
 */
export function repairLasla(source: string, reference = source): { source: string; repaired: string[] } {
  const damaged = /^(\d+)-(\d+)\t([^\t]+)\t[^\n]*\n(\2\t([^\t]+)\t[^\n]*)\n(?=\2\t\5\t)/gmu;
  if (!damaged.test(source)) return { source, repaired: [] };
  // The analyses of each form standing alone: [lemma, UPOS, XPOS, FEATS, LASLA variant] by frequency.
  const readings = new Map<string, Map<string, number>>();
  for (const row of reference.split(/\r?\n/u)) {
    const cols = row.split("\t");
    if (cols.length < 10 || !/^\d+$/u.test(cols[0]!)) continue;
    const key = [cols[2], cols[3], cols[4], cols[5], misc(cols[9]!).LASLAVariant ?? ""].join("\t");
    const forms = readings.get(cols[1]!.toLowerCase()) ?? new Map<string, number>();
    forms.set(key, (forms.get(key) ?? 0) + 1);
    readings.set(cols[1]!.toLowerCase(), forms);
  }
  const repaired: string[] = [];
  const text = source.replace(damaged, (match, first: string, second: string, joined: string, row: string, word: string) => {
    const form = joined.slice(0, joined.length - word.length);
    const reading = [...readings.get(form.toLowerCase())?.entries() ?? []].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (Number(second) !== Number(first) + 1 || !joined.toLowerCase().endsWith(word.toLowerCase()) || !reading) {
      throw new Error(`LASLA's range ${first}-${second} ${joined} lacks its first word, which cannot be restored`);
    }
    repaired.push(joined);
    const [lemma, upos, xpos, feats, variant] = reading.split("\t");
    const citation = misc(row.split("\t")[9]!).CitationHierarchy;
    const restored = [first, form, lemma, upos, xpos, feats, "_", "_", "_", `CitationHierarchy=${citation}${variant ? `|LASLAVariant=${variant}` : ""}`];
    return `${match.slice(0, match.length - row.length - 1)}${restored.join("\t")}\n`;
  });
  return { source: text, repaired };
}

/**
 * Every word row, ignoring token ranges and sentence structure. Other LASLA books have occasional damaged ranges
 * (Aeneid 2.583 repeats a word of etsi), so corpus-wide counts read words only.
 */
export function laslaWords(source: string): LaslaWord[] {
  const words: LaslaWord[] = [];
  for (const row of source.split(/\r?\n/u)) {
    if (!row || row.startsWith("#")) continue;
    const [id, form, lemma, upos, , feats, , , , extra] = row.split("\t");
    if (!id || id.includes("-") || !form || !lemma || !upos || feats === undefined || unanalysed(lemma, upos)) continue;
    words.push(corrected({ form, lemma, upos, feats, variant: misc(extra ?? "_").LASLAVariant ?? "" }));
  }
  return words;
}

/** A word LASLA leaves unanalysed (lemma _, UPOS X), as it does some sixty words of Seneca's letters. */
const unanalysed = (lemma: string, upos: string): boolean => lemma === "_" && upos === "X";

/**
 * Lines in text order, each with its written tokens. A token stands on the line of its first word: LASLA cites the
 * que of patrique (Aeneid 11.178) at the next line. A token with an unanalysed word is left out, so the printed word
 * is one LASLA lacks. Throws on a malformed row.
 */
export function readLasla(source: string): LaslaLine[] {
  const lines: LaslaLine[] = [];
  const byLabel = new Map<string, LaslaLine>();
  for (const block of source.trim().split(/\r?\n\s*\r?\n/u)) {
    let sentence = "";
    let expected = 1;
    let range: { end: number; token: LaslaToken; line?: LaslaLine; unanalysed?: true } | undefined;
    for (const row of block.split(/\r?\n/u)) {
      if (row.startsWith("#")) {
        sentence = /^# sent_id = (.+)$/u.exec(row)?.[1] ?? sentence;
        continue;
      }
      const cols = row.split("\t");
      if (cols.length < 10) throw new Error(`Expected CoNLL-U columns in LASLA ${sentence}: ${row}`);
      const [id, form, lemma, upos, , feats, , , , extra] = cols as [string, string, string, string, string, string, string, string, string, string];
      const span = /^(\d+)-(\d+)$/u.exec(id);
      if (span) {
        if (range || Number(span[1]) !== expected) throw new Error(`Invalid LASLA token range ${id} in ${sentence}`);
        range = { end: Number(span[2]), token: { form, words: [] } };
        continue;
      }
      if (Number(id) !== expected) throw new Error(`Nonconsecutive LASLA word ${id} in ${sentence}`);
      expected++;
      if (unanalysed(lemma, upos)) {
        if (!range) continue;
        range.unanalysed = true;
        if (Number(id) === range.end) range = undefined;
        continue;
      }
      if (!form || form === "_" || !lemma || lemma === "_" || !upos || upos === "_") {
        throw new Error(`Unanalysed LASLA word ${id} in ${sentence}`);
      }
      const fields = misc(extra);
      const cited = /^Liber_(\d+),(?:Carmen_(\d+),)?Versus_(\d+\*?)$/u.exec(fields.CitationHierarchy ?? "") ??
        /^(?:(?:Liber|Capitulum)_(\d+),)?()Paragraphus_(\d+)(?:,Linea_\d+)?$/u.exec(fields.CitationHierarchy ?? "");
      if (!cited) throw new Error(`LASLA word ${id} in ${sentence} has no line citation`);
      const label = cited.slice(1).filter(Boolean).join(".");
      let line = byLabel.get(label);
      if (!line) {
        line = { book: Number(cited[1] ?? 1), ...(cited[2] ? { poem: Number(cited[2]) } : {}), line: cited[3]!, tokens: [] };
        byLabel.set(label, line);
        lines.push(line);
      }
      if (line !== lines.at(-1)) throw new Error(`LASLA line ${label} resumes after another line (${sentence})`);
      const word = corrected({ form, lemma, upos, feats, variant: fields.LASLAVariant ?? "" });
      if (!range) {
        line.tokens.push({ form, words: [word] });
        continue;
      }
      range.line ??= line;
      range.token.words.push(word);
      if (Number(id) === range.end) {
        if (!range.unanalysed) range.line.tokens.push(range.token);
        range = undefined;
      }
    }
    if (range) throw new Error(`Incomplete LASLA token range in ${sentence}`);
  }
  return lines;
}
