// What may stand as a word's brief gloss. A lexicon prints a translation among inflection notes, abbreviations,
// cross-references and citations ("voc. sing.", "tempp. perff.: tetuli, Plaut. Am. 2, 2, 84", "= ἐριδαίνω, θ 225",
// "v. facio init.", a page number), often in the same italics, so the first phrase of an entry is not always a meaning.
// Shared by the word panel (entry-html.ts) and the data builds that write each reader's lexicon glosses.

/** What a dictionary says about how it prints its glosses (see `Dictionary` in src/lang/types.ts). */
export interface GlossStyle {
  /** The dictionary's own abbreviations ("av." in Wright): labels, so a phrase made of them is no translation. */
  abbreviations?: Readonly<Record<string, string>>;
  /** The text is an italic phrase, where a full stop inside it marks an abbreviation, however long ("conject."). */
  italic?: boolean;
  /** The word is a numeral, so a number is its meaning ("1,000"). */
  numeral?: boolean;
  /**
   * The dictionary italicizes the source language's own words too (Lewis & Short's "quocum", "afuolunt"), so an italic
   * phrase is a translation only where it is not a cited form (see `italicGloss`).
   */
  foreign?: boolean;
}

/** Grammatical terms and abbreviations (without their full stops) that name a form and are never a translation. */
const TERMS = new Set([
  "ao", "aor", "pf", "plpf", "ppf", "impf", "imperf", "praes", "fut", "futur", "perf", "perff", "tempp", "subj", "indic",
  "imper", "inf", "infin", "pple", "ptc", "plur", "sg", "pl", "du", "nom", "gen", "dat",
  "acc", "abl", "voc", "loc", "inst", "instr", "masc", "fem", "neut", "neutr", "trans", "intrans", "absol", "impers",
  "init", "esp", "syn", "dep", "depon", "pers", "constr", "demonstr",
]);
/** Names of forms that are English words too: notes in italics ("<i>Supine</i>"), meanings in plain text ("supine"). */
const ITALIC_TERMS = new Set(["supine", "gerund", "gerundive"]);
/** Titles before a name ("St. Gallen"), which are no more a note than "and". */
const TITLES = new Set(["st", "mt", "dr", "mr", "mrs", "ms", "prof"]);
/** Word classes, which label a gloss ("adv. (aequus), equally") without being a note about the form. */
const CLASSES = new Set(["adj", "adv", "subst", "prep", "conj", "interj", "pron", "num", "indecl", "dem", "indef", "interrog", "rel", "poss", "refl", "comp", "superl"]);
/** Grammatical terms that are also English words ("voc. sing"; but "sing" alone is a meaning): notes only beside other notes. */
const AMBIGUOUS_TERMS = new Set(["sing", "part", "pass", "act", "pres", "opt", "dim", "med", "mid", "fin", "fig", "lit", "prop", "imp", "sub"]);
/** "first pers.": a note beside other notes, a number word otherwise, also alone. */
const ORDINALS = new Set(["first", "second", "third"]);
/** Words that join phrases or trail a citation ("Il. 5.172 et al."), counting for neither a translation nor a note. */
const CONNECTORS = new Set(["and", "or", "et", "al", "id", "ib", "sc", "sq", "sqq", "cf", "viz"]);

type Kind = "number" | "abbreviation" | "term" | "class" | "ambiguous" | "ordinal" | "letter" | "connector" | "word";

/** `last`: the full stop of a phrase's last word closes the phrase; it does not abbreviate the word. */
const kindOf = (token: string, { abbreviations, italic }: GlossStyle, last = false): Kind => {
  if (!/\p{L}/u.test(token)) return "number";
  if (abbreviations && Object.hasOwn(abbreviations, token)) return "class";
  if (last) token = token.replace(/\.$/u, "");
  const bare = token.replace(/\.$/u, "");
  const lower = bare.toLowerCase();
  if (TERMS.has(lower) || (italic && ITALIC_TERMS.has(lower))) return "term";
  if (CLASSES.has(lower)) return "class";
  if (TITLES.has(lower)) return "connector";
  // A capitalized word with a full stop is an author or a work (Plaut., Inscr.); a short lowercase one an abbreviation (usu.).
  // A longer lowercase one ends a sentence ("mighty. powerful").
  if (/^\p{Lu}\p{L}{0,8}\.$|^\p{L}\.$|^\p{Ll}{2,4}\.$/u.test(token) || (italic && !last && /^\p{L}+\.$/u.test(token))) return "abbreviation";
  // "2d pers.", "1st sing."
  if (/^(?:\d+d|d|st|nd|rd|th)$/u.test(token)) return "term";
  if (/^\p{L}$|^[IVX]{1,4}$/u.test(token)) return "letter";
  if (AMBIGUOUS_TERMS.has(lower)) return "ambiguous";
  if (ORDINALS.has(lower)) return "ordinal";
  return CONNECTORS.has(lower) ? "connector" : "word";
};

/** Sense numbers and letters that open a text ("I.", "A.", "2)"). */
const ENUMERATOR = /^(?:(?:[IVXLCDM]+|\p{L}|\d+)[.)]\s+)+/u;
/** "= X", "v. X", "cf. X", "see X" (X a headword in capitals or another script) and "X 1 (q.v.)" point elsewhere instead of translating. */
const CROSS_REFERENCE = /^(?:=|(?:v|vid|cf|cp)\.\s(?!(?:a|n)\.)|q\.\s?v\.\s|see\s+(?:\p{Lu}|\P{ASCII})|\p{Lu}\p{L}*\.\s+(?:Compare|See)\b|\p{L}+\s*\d*\s*\(q\.\s?v\.\))/u;
/** A parenthesis standing alone is a label or a citation ("(prob.) darkness", "(Il.)"), not part of the meaning. */
const ASIDE = /\([^()]*\)(?=\s|$|[.,;:])/gu;

/**
 * Whether text (plain) opens with a meaning. Not a meaning: text without letters (a page number), a cross-reference, a
 * parenthesis alone, and a note that has more abbreviations and grammatical terms than words ("voc. sing", "init.",
 * "praes. DEICO, Inscr. Orell. 4848", "a, um, Part. and P. a., from effreno"). Numbers, single letters and "and"/"or"
 * count for neither, and a citation after the translation ("a god, deity, 1.9, et al.", "a Roman cognomen, Tac. Or. 2")
 * does not matter: only the first clause, up to a number, to its last word, is judged, without its parentheses. A lone
 * word is a meaning unless it is such a note.
 */
export function isMeaning(text: string, style: GlossStyle = {}): boolean {
  const { numeral } = style;
  const trimmed = text.trim();
  const lead = trimmed.replace(ENUMERATOR, "");
  if (CROSS_REFERENCE.test(trimmed) || CROSS_REFERENCE.test(lead)) return false;
  // The first clause with a word in it (or a number, for a numeral): a gloss can open with the citations or the
  // semicolon that follow a grammar note ("1.37; 4.32; (in indirect questions), whether", "; w. acc., into, to").
  const split = (s: string): string[] => {
    const parts = s.split(";");
    return (parts.find((part) => /\p{L}/u.test(part)) ?? parts.find((part) => /\p{N}/u.test(part)) ?? "")
      .replace(/[‘’“”"]/gu, "").split(/(?:[\s:[\]—–/]|,(?=\s|$))+/u).filter((token) => /[\p{L}\p{N}]/u.test(token));
  };
  // A parenthesis alone is judged by what it holds: "(Agni)" is a meaning, "(Il.)" a citation.
  const clause = split(lead.replace(ASIDE, " "));
  const parenthesized = !clause.length;
  if (parenthesized) clause.push(...split(lead.replace(/[()]/gu, " ")));
  // A citation ("a bee, 1.430") or a reference ("a whoop, cry. v. here-wōp") ends the phrase, once it has a word.
  const cited = clause.findIndex((token, i) => i > 0 && (kindOf(token, style) === "number" || /^(?:v|vid|cf|cp)\.$/u.test(token))
    && clause.slice(0, i).some((before) => kindOf(before, style) === "word"));
  const tokens = cited < 0 ? clause : clause.slice(0, cited);
  if (!tokens.length) return false;
  if (tokens.length === 1) {
    // A lone word's full stop may only end the phrase ("wind."): it is a note when it names a form ("init.", "pass.").
    // An ending or a gender (i, m) is no more a meaning than they are; the pronoun "I" is.
    const [token] = tokens as [string];
    const stopped = token.endsWith(".");
    if (parenthesized && stopped) return false;
    const bare = token.replace(/\.$/u, "");
    const kind = kindOf(token, style, true);
    if (kind === "number") return Boolean(numeral);
    // A prefix or suffix in italics ("-met", "au-") is a form.
    if (kind === "term" || kind === "class" || kind === "abbreviation" || (style.italic && /^-|-$/u.test(bare)) || (stopped && kind === "ambiguous")) return false;
    // Among cited source-language words, "et" and "id" are Latin, not citation marks to translate; only "and"/"or" are English.
    if (style.foreign && kind === "connector" && !/^(?:and|or)$/iu.test(bare)) return false;
    // Its sentence's first word ("<i>A</i> (religious) <i>sect</i>") or a letter, not a gloss; the pronoun "I" and "O!" are.
    if (style.foreign && /^\p{L}$/u.test(bare) && !/^[IO]$/u.test(bare)) return false;
    return !/^\p{Ll}$/u.test(bare) && !(stopped && kind === "letter");
  }
  // The full stop of the last word closes the phrase; it does not abbreviate the word.
  const kinds = tokens.map((token, i) => kindOf(token, style, i === tokens.length - 1));
  // Where the source language's words are italic too, so are the notes: "<i>pron. possess</i>" labels the entry.
  if (style.foreign && kinds[0] === "class") return false;
  // A sense letter or a gender before the words ("a., repeat; redouble", "m. a poet") labels nothing.
  for (let i = 0; i < kinds.length && /^\p{L}\.$/u.test(tokens[i]!); i++) kinds[i] = "letter";
  // "sing" and "first" are notes after a note, or before a term ("voc. sing.", "first pers."), words anywhere else.
  const isNote = kinds.map((kind) => kind === "abbreviation" || kind === "term");
  kinds.forEach((kind, i) => {
    if (kind === "ambiguous" && kinds[i - 1] === "class") isNote[i] = true;
    if ((kind === "ambiguous" || kind === "ordinal") && (isNote[i - 1] || kinds[i + 1] === "term")) isNote[i] = true;
  });
  const isWord = (i: number) => !isNote[i] && ["word", "ambiguous", "ordinal"].includes(kinds[i]!);
  const first = kinds.findIndex((_, i) => isWord(i));
  // "or", "and" and "but" alone are glosses.
  if (first < 0) return kinds.includes("connector") && !isNote.some(Boolean);
  // Notes before the first word label it; the first note after it opens a tail of citations and grammar ("to rejoice,
  // w. abl., gen., or absolute"), which does not matter.
  const leading = isNote.slice(0, first).filter(Boolean).length;
  let words = 0;
  for (let i = first; i < kinds.length && !isNote[i]; i++) if (isWord(i)) words++;
  return words > leading;
}

/** Italic phrases that continue one another: separated by a comma, "or"/"and", or a single plain word and its comma. */
const CONTINUES = /^(?:\s*,\s*|\s+(?:or|and)\s+|\s+\p{L}+,\s+)$/u;
/** Every grammatical term and abbreviation above: a word cited after one is a form it describes. */
const GRAMMAR = new Set([...TERMS, ...CLASSES, ...AMBIGUOUS_TERMS]);
/** A phrase italicized in pieces ("<i>find</i> <i>out</i>", "<i>one</i>'<i>s own</i>") is one phrase; a label ("<i>m.</i> <i>god</i>") is not its start. */
const ITALIC_PIECES = /(?<![.)])<\/i>(\s*|['’])<i>/gu;
/** Where the dictionary italicizes its own words too, an English aside divides a phrase as well ("<i>an</i> (artistic) <i>copy</i>"). */
const ITALIC_PIECES_ASIDE = /(?<![.)])<\/i>(\s*\([^()<]*\)\s*)<i>/gu;
/** Word classes opening an italic phrase before a comma ("<i>num. adj., ninety</i>") label the translation that follows. */
const CLASS_LABELS = new RegExp(`<i>(?:(?:${[...CLASSES].join("|")})\\.?\\s+)*(?:${[...CLASSES].join("|")})\\.?,\\s*(?=[^<\\s])`, "giu");

/** Spellings and endings a dictionary cites in italics ("ap", "af", "au-", "-met"): each word short or an affix. */
const FORMS = /^(?:\p{L}{1,3}|-\p{L}+|\p{L}+-)$/u;
const AFFIX = /^-\p{L}+$|^\p{L}+-$/u;
/** An abbreviation too short to be a word with a full stop ("sc.", "pass.", "al."). */
const SHORT_ABBREVIATION = /^\p{L}{1,5}\.$/u;
/** Between two forms of a list: commas, semicolons, and a parenthesized variant ("ab (av), au-"). */
const isListGap = (gap: string): boolean => !/[\p{L}\p{N}]/u.test(gap.replace(/\([^()]*\)/gu, ""));

/**
 * The first translation in a sense's HTML where translations are italic: its first italic phrase that states a meaning
 * ("<i>to bear</i>, <i>carry</i>" → "to bear, carry"), with the italics that continue it, or `""` when no italic does.
 * `plain` turns HTML into text. Phrases in parentheses are labels ("(transitive)"), not translations, and so is an
 * italic that stops inside a word ("<i>Cho</i>mmoda").
 *
 * Where the dictionary italicizes its source language's words too (`style.foreign`), an italic is no translation when
 * it cites a form of the word:
 * - it belongs to a list of spellings ("<i>ap</i>, <i>af</i>, <i>ab</i> (av), <i>au-</i>"; a sense that opens with such
 *   a list is about the forms, so none of its italics counts);
 * - "=" follows it ("<i>afuolunt</i>=avolant"), or a lowercase word follows its own full stop ("<i>pluperf.</i> avellerat");
 * - it sits inside brackets (a citation: "(Lachm. here reads <i>adficit</i>)"; a sense can open with the end of the
 *   head's parenthesis, which Lewis & Short sometimes closes with "]");
 * - a plain word or grammar term quotes it right before ("reads <i>arcessier</i>", "part. <i>ne</i>"; a translation
 *   follows punctuation, or a label such as "Engl."), or it continues the list of a quoted form ("with <i>ut</i> or <i>ne</i>").
 * A word class before a comma ("<i>adv., worthily</i>") is a label of the translation; one without it ("<i>pron. possess</i>")
 * is a note. A lone short word ("<i>joy</i>") that none of these rules out is a translation.
 */
export function italicGloss(source: string, plain: (html: string) => string, style: GlossStyle = {}): string {
  const { foreign } = style;
  const joined = source.replace(ITALIC_PIECES, "$1");
  const html = foreign
    ? joined.replace(ITALIC_PIECES_ASIDE, "$1").replace(CLASS_LABELS, "<i>")
    : joined;
  const spans = [...html.matchAll(/<i>([^]*?)<\/i>/gu)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
    text: plain(match[1]!).replace(/[\s,;:]+$/u, ""),
  }));
  const between = (i: number): string => html.slice(i ? spans[i - 1]!.end : 0, spans[i]!.start);

  // Lists of cited forms: three or more, or two with an affix.
  const inList = spans.map(() => false);
  if (foreign) {
    const words = spans.map(({ text }) => text.split(/\s*[,;]\s*/u));
    const isForm = words.map((each) => each.every((word) => FORMS.test(word)));
    for (let i = 0; i < spans.length; i++) {
      if (!isForm[i]) continue;
      let j = i;
      while (isForm[j + 1] && isListGap(plain(between(j + 1)))) j++;
      if (j - i >= 2 || (j > i && words.slice(i, j + 1).some((each) => each.some((word) => AFFIX.test(word))))) inList.fill(true, i, j + 1);
      i = j;
    }
    const lead = plain(html.slice(0, spans[0]?.start ?? 0)).replace(/^(?:(?:[IVXLCDM]+|\p{L}|\d+)[.)](?:\s+|$))+/u, "");
    if (inList[0] && !/[\p{L}\p{N}]/u.test(lead)) return "";
  }

  // The italics that state a meaning.
  const ok = spans.map(({ end, text }, i) => {
    if (/^[([]/u.test(text) || /^\p{L}/u.test(html.slice(end)) || !isMeaning(text, { ...style, italic: true })) return false;
    // "<i>pluperf.</i> avellerat" abbreviates.
    return !(foreign && (inList[i] || (/^\p{L}+\.$/u.test(text) && /^\p{Ll}/u.test(plain(html.slice(end, end + 48))))));
  });

  // The italics that cite a form of the word instead of translating it.
  const quoted: boolean[] = [];
  if (foreign) {
    spans.forEach(({ start, end }, i) => {
      // Brackets of either kind: Lewis & Short opens a parenthesis and closes it with "]".
      const bracket = /[()[\]]/u.exec(html.slice(end));
      const depth = [...html.slice(0, start).matchAll(/[()[\]]/gu)].reduce((open, { 0: b }) => Math.max(0, open + ("([".includes(b) ? 1 : -1)), 0);
      const before = plain(between(i));
      const term = /(\p{L}+)\.$/u.exec(before)?.[1]?.toLowerCase();
      quoted[i] = depth > 0 || (bracket !== null && ")]".includes(bracket[0])) || plain(html.slice(end, end + 8)).startsWith("=")
        || (/\p{L}$/u.test(before) && !/(?:^|\s)(?:and|or)$/u.test(before)) || (term !== undefined && GRAMMAR.has(term))
        || (quoted[i - 1] === true && CONTINUES.test(between(i)));
    });
  }

  // A translation opens the gloss; a short word that a plain word continues ("<i>or</i> curri") or an abbreviation does not.
  const opens = ({ end, text }: { end: number; text: string }, i: number): boolean =>
    ok[i] === true && quoted[i] !== true && !(foreign && (SHORT_ABBREVIATION.test(text)
      || (/^\p{L}{1,3}$/u.test(text) && /^(?!(?:and|or)\b)\p{L}/u.test(plain(html.slice(end, end + 24))))));
  const first = spans.findIndex(opens);
  if (first < 0) return "";
  let last = first;
  while (ok[last + 1] && CONTINUES.test(between(last + 1))) last++;
  return plain(html.slice(spans[first]!.start, spans[last]!.end));
}

/** A sense's HTML without the italic abbreviations and grammatical notes that sit among its plain words ("<i>cj.</i> again, but"). */
export const withoutItalicLabels = (html: string, plain: (html: string) => string, style: GlossStyle = {}): string =>
  html.replace(/<i>([^]*?)<\/i>/gu, (fragment, inner: string) => (isMeaning(plain(inner), { ...style, italic: true }) ? fragment : ""));
