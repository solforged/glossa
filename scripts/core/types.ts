// Data shapes shared by the build scripts and the site.

/** A displayed source-language piece: plain text (spaces, punctuation) or a clickable word. */
export type Piece = string | WordPiece;
/** Analysis ids index Work.analyses. Flags: 1 = editorially supplied text. The gloss is for this occurrence only. */
export type WordPiece = [surface: string, analyses: number[], flags?: number, contextGloss?: string];

export type UnitKind = "stanza" | "prose" | "head" | "figure";

/** The image a unit of kind "figure" shows in place of lines (which it has none of), and its text alternative. */
export interface Figure {
  /** A data: URI for inline figures, or a shell asset path for on-demand facsimiles. */
  src: string;
  alt: string;
}

/** A unit of a source side: lines of pieces, whose words open the word panel. */
export interface SourceUnit {
  key: string;
  kind: UnitKind;
  /** Edition label shown in the margin (stanza number, chapter number). */
  label?: string;
  /**
   * Citation number of the first line, when each line is a numbered verse of continuous (stichic) verse, as in an
   * epic: the reader numbers every fifth line and does not indent alternate lines.
   */
  firstLine?: number;
  /**
   * Verse of lines of two hemistichs (Arabic and Persian poetry). The pieces divide the halves with " ... ", which the
   * pack stores as a wide space and the page draws as a gap; no line is indented more than another, as in a stichic
   * TextUnit. With `firstLine` the lines are numbered too (the couplets of the Shahnameh).
   */
  hemistichs?: true;
  /**
   * A dialogue or drama speaker whose turn this unit opens ("Fabrizio", "Faust"). The page prints it before the text
   * as a small-caps cue (inline on prose, above the first line on verse), outside the words: it has no analysis, and
   * the search text and the concordance read only `lines`.
   */
  speaker?: string;
  lines: Piece[][];
  figure?: Figure;
}

/** A unit of a translation side. */
export interface TextUnit {
  key: string;
  kind: UnitKind;
  label?: string;
  /** Plain text lines (stanza) or paragraphs (prose). */
  lines: string[];
  /** Continuous (stichic) verse, as a verse translation of an epic: alternate lines are not indented. */
  stichic?: true;
  /**
   * The speaker whose turn this unit opens, as for a source unit (SourceUnit.speaker); a stanza prints the cue before
   * its first line (Conington's Horace and Lydia, Odes 3.9).
   */
  speaker?: string;
  /** Translator's note keys attached to this unit. */
  notes?: string[];
  figure?: Figure;
}

/** A row's units on one side; the side's role (src/sites/types.ts SideSpec) says which kind. */
export type SideUnits = SourceUnit[] | TextUnit[];

/** Source of a word analysis. e = the edition's own annotation for this occurrence;
 * a = matching form attested elsewhere; w = dictionary candidate (Wiktionary inflected form or a headword match);
 * n = proper-name match from a names index (Bellows's for the Edda); its morph carries case and number only when
 * the written form matches a cell of the name's table. */
export type AnalysisSource = "e" | "a" | "w" | "n";
/**
 * [lemma, UD morphology (src/lib/morph.ts) or "", source, word]. `word` is the word as the edition segments it, when
 * one written form joins several words (Norse enclitics, Sanskrit sandhi and compounds): the token's edition
 * analyses are then its words in order. A single Sanskrit word also carries it when sandhi changes its written form
 * (mano for manaḥ). An empty word marks an independent surface the edition does not supply.
 */
export type Analysis = [lemma: string, morph: string, source: AnalysisSource, word?: string];


export interface Row {
  id: string; // citation anchor, e.g. "12", "1.23" or "p-before-1"
  /** Units per side id (ReaderSite.sides); a side with nothing in this row has an empty list. */
  sides: Record<string, SideUnits>;
  /**
   * A row cut from a longer paragraph of the edition, which carries on the paragraph of the row before it
   * (WorkInfo.paragraphMarks). Absent on a row that begins a paragraph.
   */
  continues?: true;
  /** Other citations the row answers to: the sections of an edition it holds with its own (Polybius 4.1.2 in 4.1.1). */
  holds?: string[];
}

/** A row's units on a source side. */
export const sourceUnits = (row: Row, side: string): SourceUnit[] => (row.sides[side] ?? []) as SourceUnit[];
/** A row's units on a translation side. */
export const textUnits = (row: Row, side: string): TextUnit[] => (row.sides[side] ?? []) as TextUnit[];

export interface Work {
  slug: string;
  rows: Row[];
  analyses: Analysis[];
  notes: Record<string, string>;
  intro?: string[];
  /**
   * The work's contents where its citation levels do not name its divisions (Beowulf's fitts, in a poem cited by line):
   * the row each opens at, its number, its title and how many headings stand over it. Listed in place of the outline
   * the rows would give.
   */
  outline?: readonly { cite: string; num: string; text: string; depth?: number }[];
}

/** A lexicon entry (data/lexicon.json). */
export interface LemmaStat {
  lemma: string;
  /** A representative analysis (UD morphology); lexicon pages show its word class. */
  morph: string;
  /** UPOS classes belonging to this entry, when the lemma has separate homograph pages. */
  classes?: string[];
  /** Class discriminator for additional homograph page slugs; the first entry retains the old slug. */
  homograph?: string;
  count: number;
  works: Record<string, number>;
  /** Short gloss for the lexicon list. */
  gloss: string;
}
