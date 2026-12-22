// Pure HTML renderers for the offline-first web shell, built on src/lib/entry-html.ts, src/lib/morph.ts and
// src/lib/paradigm.ts.
import type { Piece, SourceUnit, TextUnit } from "../../scripts/core/types";
import type { LanguagePack, ReadingAid, ReadingAidMode } from "../../src/lang/types";
import type { DictHit } from "../../src/lib/dict";
import { briefGlossFor, dictionaryHtmlFor, isRtlLang } from "../../src/lib/entry-html";
import { readingForms } from "../../src/lib/morph";
import type { PackedSiteMeta, TokenExcerpt } from "../../src/lib/pack-codec";
import type { CitationLevel } from "../../src/sites/types";
import { selectParadigm, type Paradigm } from "../../src/lib/paradigm";
import type { WorkInfo } from "../../src/sites/types";
import { resolvePackId } from "../../src/sites/registry";
import { isBareCite } from "../../src/lib/cite";
import type { TextQuote } from "./anchors";
import { analyzeSpanStructure, type SpanTokenBreakdown } from "./highlights";
import type {
  AnalysisSummary, CardKind, DecodedRow, HighlightRecord, OutlineEntry, SavedCardRecord, SectionVocab, SpanBreakdownData,
  VocabStateRecord,
} from "./protocol";
import {
  grammarDimension,
  packGrammarFeatureLabel,
  grammarFeaturesOf,
  selectFocusGrammarFeatures,
  toCsv,
  isUninflectedLang,
  truncateAtWord,
  VOCAB_KNOWN,
  VOCAB_LABELS,
  VOCAB_LEARNING,
  VOCAB_NEW,
  vocabCycleHint,
  type VocabStatus,
} from "./study";

/** Saves `text` as a UTF-8 file. */
export function downloadText(name: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Triggers a UTF-8 CSV download (with BOM so Excel/spreadsheets read Greek, Arabic, Devanagari cleanly). */
export function downloadCsv(name: string, rows: readonly (readonly string[])[]): void {
  downloadText(name, `\ufeff${toCsv(rows)}`, "text/csv");
}

export const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Escapes HTML while preserving italics and links to reader or collection pages used in corpus intros and ledes. */
export const escInlineHtml = (s: string): string =>
  esc(s)
    .replace(/&lt;a href=&quot;(#\/[a-z0-9-]+(?:\/[a-z0-9-]+)?\/?)&quot;&gt;(.+?)&lt;\/a&gt;/g, '<a href="$1">$2</a>')
    .replace(/&lt;(\/?(?:i|em))&gt;/g, "<$1>");

export function formatBytes(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1e6) return `${(bytes / 1000).toFixed(1)} KB`;
  return `${(bytes / 1e6).toFixed(2)} MB`;
}

// ---------------------------------------------------------------------------------------------------------------
// Reading view row rendering

/** The wide space a pack stores between the halves of a verse line (scripts/core/pack.ts). */
const HEMISTICH_BREAK = /\u2003/g;
// Each hemistich is a .hemi box, so a couplet too long for the column wraps between its halves, not inside one.
const HEMISTICH_GAP = '</span><span class="hem"> </span><span class="hemi">';

const speakerCue = (u: Pick<SourceUnit, "speaker">): string =>
  u.speaker ? `<span class="speaker">${esc(u.speaker)}</span> ` : "";

/** A printed note call in a translation: a superior figure, a bracketed number ("[5]") or asterisks. */
const TR_NOTE_MARK = /[⁰¹²³⁴⁵⁶⁷⁸⁹]+|\[\d+\]|\*{1,3}/g;
// An original prints bracketed calls only (Michelet's French): its superior figures number editions ("Epig. I²").
const SOURCE_NOTE_MARK = /\[\d+\]/g;
const SUPERSCRIPT_DIGITS = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/**
 * Turns each printed call of a note in `pending` into that note's button, labeled with the edition's number (the
 * reader labels the buttons left without one). A note key ends in its printed number.
 */
function anchorNotes(html: string, mark: RegExp, pending: string[]): string {
  if (!pending.length) return html;
  return html.replace(mark, (call) => {
    const printed = call.startsWith("[") ? call.slice(1, -1)
      : call.startsWith("*") ? call
      : [...call].map((c) => SUPERSCRIPT_DIGITS.indexOf(c)).join("");
    const i = pending.findIndex((key) => /(?:\d+|\*+)$/.exec(key)?.[0] === printed);
    if (i < 0) return call;
    const key = pending.splice(i, 1)[0]!;
    return `<button class="note-btn" type="button" data-note="${esc(key)}" data-label="${printed}">${printed}</button>`;
  });
}

/** Sets notes with no printed place after a line, held to its last word so a marker never wraps off alone. */
function closeWithNotes(line: string, notes: string): string {
  const word = /[^\s<>]+$/.exec(line)?.[0];
  return word ? `${line.slice(0, -word.length)}<span class="note-end">${word}${notes}</span>` : line + notes;
}

function tokenVocabStatus(
  analysisIds: readonly number[],
  analyses: Readonly<Record<number, AnalysisSummary>>,
  vocabStatuses: Readonly<Record<number, VocabStatus>>,
): VocabStatus | undefined {
  if (!analysisIds.length) return undefined;
  let worst: VocabStatus | undefined;
  for (const aid of analysisIds) {
    const an = analyses[aid];
    if (!an) continue;
    const st: VocabStatus = vocabStatuses[an.lemmaId] ?? VOCAB_NEW;
    if (worst === undefined || st < worst) worst = st;
  }
  return worst;
}

/** Omit a stanza's inline label when the row gutter already shows the exact same number for a single labeled stanza. */
function isRedundantStanzaLabel(label: string | undefined, rowCite: string, labeledStanzaCount: number): boolean {
  if (!label || labeledStanzaCount !== 1) return false;
  return label === rowCite || rowCite.endsWith(`.${label}`);
}

function renderSourceUnit(
  u: Omit<SourceUnit, "key">,
  listed: boolean,
  rowCite: string,
  labeledStanzaCount: number,
  repeatCitedOnPhone: boolean,
  tokCursor: { idx: number },
  analyses: Readonly<Record<number, AnalysisSummary>>,
  vocabStatuses: Readonly<Record<number, VocabStatus>>,
  indexed = false,
  notes: string[] = [],
): string {
  const renderPieces = (line: Piece[], textFn: (s: string) => string): string =>
    line.map((p) => {
      if (typeof p === "string") return anchorNotes(textFn(p), SOURCE_NOTE_MARK, notes);
      const tIdx = tokCursor.idx++;
      const cls = p[2] ? "w sup" : "w";
      const st = tokenVocabStatus(p[1], analyses, vocabStatuses);
      const sAttr = st !== undefined ? ` data-s="${st}"` : "";
      const lemmaIds = [...new Set(p[1].map((id) => analyses[id]?.lemmaId).filter((id): id is number => id !== undefined))];
      const lAttr = lemmaIds.length ? ` data-l="${lemmaIds.join(" ")}"` : "";
      const gloss = p[3] ? ` data-context-gloss="${esc(p[3])}"` : "";
      return `<span class="${cls}" data-a="${p[1].join(" ")}" data-t="${tIdx}"${lAttr}${sAttr}${gloss}>${esc(p[0])}</span>`;
    }).join("");

  const pieces = (line: Piece[]) => renderPieces(line, esc);

  if (u.kind === "figure") return figureHtml(u);
  if (u.kind === "head") {
    // The gutter already shows a heading number equal to the row's citation.
    const label = u.label && listed && u.label !== rowCite ? `<span class="chap">${esc(u.label)}</span> ` : "";
    const text = u.lines.map(pieces).join(" ");
    return label || text ? `<h3 class="rubric">${label}${text}</h3>` : "";
  }
  if (u.kind === "prose") {
    return `<p class="prose">${proseLabel(u)}${speakerCue(u)}${u.lines.map(pieces).join(" ")}</p>`;
  }
  const label = u.label && !isRedundantStanzaLabel(u.label, rowCite, labeledStanzaCount)
    ? `<span class="slabel">${esc(u.label)}</span>`
    : "";
  const speaker = u.speaker ? `<span class="speaker">${esc(u.speaker)}</span>` : "";
  // Verse of two hemistichs (Arabic, Persian): the halves of a line stand apart, numbered or not.
  const line = (l: Piece[]): string => u.hemistichs ? `<span class="hemi">${renderPieces(l, (s) => esc(s).replace(HEMISTICH_BREAK, HEMISTICH_GAP))}</span>` : pieces(l);
  if (u.firstLine !== undefined) {
    const first = u.firstLine;
    return `<div class="stanza stichic">${label}${speaker}${u.lines.map((l, i) => {
      const n = first + i;
      let number = "";
      if (n % 5 === 0) {
        // On phones the passage citation is above the line, not beside it in the gutter.
        const cited = i === 0 && (rowCite === String(n) || rowCite.endsWith(`.${n}`));
        if (!cited || repeatCitedOnPhone) {
          number = `<span class="lnum${cited ? " mobile-only" : ""}" aria-hidden="true">${n}</span>`;
        }
      }
      return `<div class="l" data-n="${n}">${number}${line(l)}</div>`;
    }).join("")}</div>`;
  }
  if (u.hemistichs) return `<div class="stanza stichic">${label}${speaker}${u.lines.map((l) => `<div class="l">${line(l)}</div>`).join("")}</div>`;
  return `<div class="stanza">${label}${speaker}${u.lines.map((l, i) => `<div class="l"${indexed ? ` style="--pair:${i + 1}"` : ""}>${pieces(l)}</div>`).join("")}</div>`;
}

const proseLabel = (u: Pick<SourceUnit, "label">): string =>
  u.label ? `<span class="prose-label">${esc(u.label)}</span> ` : "";

/** Keep diagrams inline. Labeled plates open on demand, without downloading a scan for every row in view. */
function figureHtml({ figure, label }: Pick<SourceUnit, "figure" | "label">): string {
  if (!figure) return "";
  const src = esc(figure.src);
  const alt = esc(figure.alt);
  if (label) {
    return `<button type="button" class="hist-fig-btn no-print" data-zoom-src="${src}" data-zoom-title="${alt}" data-zoom-kind="color" aria-label="${alt}">${esc(label)}</button>`;
  }
  return `<figure class="fig"><img src="${src}" alt="${alt}"></figure>`;
}

// The caesura keeps a real space, for copies and screen readers.
const plainTrText = (s: string): string =>
  esc(s).replace(/ \| /g, '<span class="cz"> </span>');

const ROMAN: Readonly<Record<string, number>> = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };

/** A heading label's number, Arabic or Roman ("32", "IV"), or NaN for any other label. */
function labelNumber(label: string): number {
  if (/^\d+$/.test(label)) return Number(label);
  if (!/^[ivxlcdm]+$/i.test(label)) return Number.NaN;
  const digits = [...label.toLowerCase()].map((c) => ROMAN[c]!);
  return digits.reduce((n, d, i) => (d < (digits[i + 1] ?? 0) ? n - d : n + d), 0);
}

const sameNumber = (a: string, b: string): boolean => a === b || labelNumber(a) === labelNumber(b);

/**
 * A translation heading's label repeats a number already on screen: the row's citation in the gutter (Gylfaginning's
 * "I" on row 1), or the chapter number the source heading beside it shows (Genesis "3", Rigveda "32").
 */
function isRepeatedHeadLabel(label: string, rowCite: string, sourceHeadLabel: string | undefined): boolean {
  return sameNumber(label, rowCite) || (sourceHeadLabel !== undefined && sameNumber(label, sourceHeadLabel));
}

function renderTextUnit(
  u: Omit<TextUnit, "key">,
  rowCite: string,
  labeledStanzaCount: number,
  sourceHeadLabel?: string,
  stanzaTranslator?: string,
  pairIndex?: number,
): string {
  if (u.kind === "figure") return figureHtml(u);
  const pending = [...(u.notes ?? [])];
  const lines = u.lines.map((l) => anchorNotes(plainTrText(l), TR_NOTE_MARK, pending));
  // Notes the text gives no place close the unit, as superior figures do in print.
  const notes = pending.map((key) => `<button class="note-btn" type="button" data-note="${esc(key)}"></button>`).join("");
  if (notes && lines.length) lines[lines.length - 1] = closeWithNotes(lines.at(-1)!, notes);
  const bare = lines.length ? "" : notes;
  if (u.kind === "head") {
    const label = u.label && !isRepeatedHeadLabel(u.label, rowCite, sourceHeadLabel) ? `<span class="chap">${esc(u.label)}</span>` : "";
    const text = lines.join(" ");
    if (!label && !text && !bare) return "";
    return `<h3 class="rubric">${label}${label && text ? " " : ""}${text}${bare}</h3>`;
  }
  if (u.kind === "prose") {
    return `<p class="prose"${pairIndex ? ` style="--pair:${pairIndex}"` : ""}>${proseLabel(u)}${speakerCue(u)}${lines.join(" ")}${bare}</p>`;
  }
  const credit = stanzaTranslator && u.label !== rowCite ? `${stanzaTranslator} ` : "";
  const label = u.label && !isRedundantStanzaLabel(u.label, rowCite, labeledStanzaCount)
    ? `<span class="slabel">${credit}${esc(u.label)}</span>`
    : "";
  const speaker = u.speaker ? `<span class="speaker">${esc(u.speaker)}</span>` : "";
  return `<div class="${u.stichic ? "stanza stichic" : "stanza"}">${label}${speaker}${lines.map((l) =>
    `<div class="l">${l}</div>`).join("")}${bare}</div>`;
}

/**
 * The heading of a row cited by a slug ("prolog", "h-1") instead of a number, as the reader names it ("Prolog im
 * Himmel"); undefined for numbered rows, the title row and slug rows with no heading of their own.
 */
export function sectionLabel(row: Pick<DecodedRow, "cite" | "sourceUnits" | "translationSides">): string | undefined {
  if (row.cite === "t" || isBareCite(row.cite)) return undefined;
  const source = row.sourceUnits.find((u) => u.kind === "head");
  const lines = source
    ? source.lines.map((line) => line.map((p) => (typeof p === "string" ? p : p[0])).join(""))
    : row.translationSides.flat().find((u) => u.kind === "head")?.lines;
  return lines?.join(" ").replace(/\s+/g, " ").trim() || undefined;
}

export function renderRowHtml(
  row: DecodedRow,
  site: PackedSiteMeta,
  pack: LanguagePack,
  activeSideIds: readonly string[],
  analyses: Readonly<Record<number, AnalysisSummary>>,
  vocabStatuses: Readonly<Record<number, VocabStatus>>,
  bookmarked: boolean,
  work: Pick<WorkInfo, "levels" | "paragraphMarks" | "sources">,
): string {
  const listed = work.levels.some((l) => l.list);
  // A row with nothing on the source side (a translator's heading) is empty in Source mode, which hides it.
  const rowCls = `row${work.paragraphMarks && !row.continues ? " para" : ""}${row.continues ? " continues" : ""}${row.sourceUnits.length ? "" : " no-source"}`;
  const tokCursor = { idx: 0 };
  const trSides = site.sides.filter((s) => s.role === "translation");
  const cols: string[] = [];

  // The chapter number a source heading shows, which the translation's heading need not repeat.
  const sourceSide = site.sides.find((s) => s.role === "source");
  const sourceHead = sourceSide && activeSideIds.includes(sourceSide.id) && listed
    ? row.sourceUnits.find((u) => u.kind === "head" && u.label && u.label !== row.cite)
    : undefined;

  // A source of N plain lines beside N translated paragraphs (Legge's numbered Analects paragraphs) lines up pair by
  // pair: the columns share the row's grid rows (and interleave pair-by-pair when stacked via `--pair`).
  const only = row.sourceUnits.length === 1 ? row.sourceUnits[0] : undefined;
  const activeTr = trSides.filter((s) => activeSideIds.includes(s.id));
  const trUnits = activeTr.length === 1 ? row.translationSides[trSides.indexOf(activeTr[0]!)] ?? [] : [];
  const sourceShown = !!sourceSide && activeSideIds.includes(sourceSide.id);
  // The stanza's own label may be set only when the gutter already shows it (and so it is not rendered).
  const pairs = sourceShown && only?.kind === "stanza" && (!only.label || isRedundantStanzaLabel(only.label, row.cite, 1))
    && !only.speaker && only.firstLine === undefined
    && !only.hemistichs && only.lines.length > 1 && trUnits.length === only.lines.length && trUnits.every((u) => u.kind === "prose")
    ? trUnits.length
    : 0;

  for (const side of site.sides) {
    if (!activeSideIds.includes(side.id)) continue;
    if (side.role === "source") {
      const srcLabeled = row.sourceUnits.filter((u) => u.kind === "stanza" && u.label).length;
      // The row's note calls, which the original may print too.
      const calls = row.translationSides.flatMap((units) => units.flatMap((u) => u.notes ?? []));
      const inner = row.sourceUnits.map((u) =>
        renderSourceUnit(u, listed, row.cite, srcLabeled, site.id === "latin", tokCursor, analyses, vocabStatuses, pairs > 0, calls),
      ).join("");
      const srcDirAttr = pack.dir || isRtlLang(pack.code) ? ' dir="rtl"' : "";
      cols.push(`<div class="col source" data-side="${esc(side.id)}" lang="${esc(pack.code)}"${srcDirAttr}>${inner}</div>`);
    } else {
      const trIdx = trSides.findIndex((s) => s.id === side.id);
      const units = row.translationSides[trIdx] ?? [];
      const trLabeled = units.filter((u) => u.kind === "stanza" && u.label).length;
      const dir = side.dir ?? (side.lang && isRtlLang(side.lang) ? "rtl" : pack.dir ? "ltr" : undefined);
      const dirAttr = dir ? ` dir="${dir}"` : "";
      const langAttr = side.lang ? ` lang="${esc(side.lang)}"` : "";
      // Even within the Poetic Edda, Gróttasöngr is Brodeur's translation rather than Bellows's.
      const stanzaTranslator = site.id === "edda" && trLabeled
        ? work.sources[side.id]?.match(/\b(?:Bellows|Brodeur)\b/)?.[0]
        : undefined;
      const inner = units.map((u, i) => renderTextUnit(u, row.cite, trLabeled, sourceHead?.label, stanzaTranslator, pairs > 0 ? i + 1 : undefined)).join("");
      cols.push(`<div class="col translation" data-side="${esc(side.id)}"${langAttr}${dirAttr}>${inner}</div>`);
    }
  }

  const isTitle = row.cite === "t";
  const cite = esc(row.cite);
  // Bellows can combine, split or reorder stanzas. Only extend the note citation for an explicit consecutive run.
  const noteRange = site.id === "edda" && trUnits.length > 1
    && trUnits.every((u, i) => u.kind === "stanza" && u.label === String(Number(row.cite) + i))
    ? ` data-note-range="${cite}–${esc(trUnits.at(-1)!.label!)}"`
    : "";
  const bmCls = bookmarked ? "bm-btn is-saved" : "bm-btn";
  const bmLabel = isTitle ? "Bookmark title" : bookmarked ? "Remove bookmark" : "Bookmark passage";
  const label = sectionLabel(row);
  const copyLabel = isTitle ? "Copy link to title" : label ? `Copy link to ${esc(label)}` : `Copy link to passage ${cite}`;
  return `<section class="${rowCls}${pairs ? " aligned" : ""}" data-cite="${cite}"${label ? ` data-cite-label="${esc(label)}"` : ""} data-ord="${row.ord}"${noteRange}${pairs ? ` style="--pairs: ${pairs}"` : ""}>
    <div class="row-gutter no-print">
      <a class="${label ? "cite is-label" : "cite"}" href="#" data-cite-copy="${cite}" title="${copyLabel}"${isTitle ? ` aria-label="${copyLabel}"` : ""}>${isTitle ? "Title" : label ? esc(label) : cite}</a>
      <div class="row-actions">
        <button class="${bmCls}" type="button" data-bm="${cite}" title="${bmLabel}" aria-label="${bmLabel}" aria-pressed="${bookmarked}">${bookmarked ? "★" : "☆"}</button>
        ${isTitle ? "" : `<button class="mark-known-btn" type="button" data-mark-known="${cite}" title="Mark new words in this passage known (k)" aria-label="Mark new words in this passage known">✓</button>`}
      </div>
    </div>
    ${cols.join("")}
  </section>`;
}

// ---------------------------------------------------------------------------------------------------------------
// The contents drawer

/** Past this many headings, those under another fold away too, so that the top ones can be seen together. */
const LONG_OUTLINE = 100;

/**
 * A work's contents as list items, indented as its headings nest. Among headings, a run of divisions without one folds
 * into its range, as a long work's lesser headings do. `entryHtml` writes one entry's link and actions.
 */
export function renderOutlineItems(
  outline: readonly OutlineEntry[],
  levels: readonly CitationLevel[],
  entryHtml: (entry: OutlineEntry, index: number) => string,
): string {
  const headings = outline.reduce((n, entry) => n + (entry.plain ? 0 : 1), 0);
  const listed = levels.findIndex((level) => level.list);
  const folds = (entry: OutlineEntry) => entry.plain || (headings > LONG_OUTLINE && Boolean(entry.depth));
  let out = "";
  // How deep a division without a heading stands: under the last heading.
  let under = 0;
  for (let i = 0; i < outline.length;) {
    let end = i;
    while (end < outline.length && folds(outline[end]!)) end++;
    const first = outline[i]!;
    const depth = first.plain ? under : first.depth ?? 0;
    if (end - i > 1) {
      const run = outline.slice(i, end);
      const unit = levels[first.plain ? listed : listed + 1]?.name.toLowerCase() ?? "section";
      out += `<li class="outline-run" style="--depth:${depth}"><details>
        <summary><span class="onum">${esc(first.num)}–${esc(run.at(-1)!.num)}</span> ${run.length} ${esc(unit)}s</summary>
        <ol class="outline-entries">${run.map((entry, k) => `<li>${entryHtml(entry, i + k)}</li>`).join("")}</ol>
      </details></li>`;
      i = end;
    } else {
      if (!first.plain) under = depth + 1;
      out += `<li${first.plain ? ' class="is-plain"' : ""} style="--depth:${depth}">${entryHtml(first, i)}</li>`;
      i++;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Word panel rendering: the apparatus at the foot of the page (head line, dictionaries, forms)

export function renderVocabStatusBar(
  langCode: string,
  lemma: string,
  homograph: string,
  lemmaId: number,
  current: VocabStatus,
  hasCards = false,
): string {
  const levels: VocabStatus[] = [VOCAB_NEW, VOCAB_LEARNING, VOCAB_KNOWN];
  // A word with review cards is not New: the pill returns once its cards are gone.
  return `<div class="vocab-pills" role="group" aria-label="Word status" data-lang="${esc(langCode)}" data-lemma="${esc(lemma)}" data-homograph="${esc(homograph)}" data-lemma-id="${lemmaId}">`
    + levels.map((st) =>
      `<button type="button" class="vpill vpill-${st}" data-set-status="${st}" aria-pressed="${st === current}"${st === VOCAB_NEW && hasCards ? " hidden" : ""}>${VOCAB_LABELS[st]}</button>`,
    ).join("")
    + `</div>`;
}

/** Hover text of the apparatus status dot; `hasCards` when the word has a review card, which keeps it out of New. */
export function statusDotTitle(status: VocabStatus, lookups: number, hasCards = false): string {
  return `${VOCAB_LABELS[status]}${lookups > 0 ? `, looked up ${lookups}×` : ""}. ${vocabCycleHint(status, hasCards)}; k marks it Known.`
    + (hasCards ? " Remove its review cards to take it out of review." : "");
}

const CARD_BUTTON_TEXT: Readonly<Record<CardKind, { save: string; saved: string; title: string }>> = {
  word: {
    save: "Save word",
    saved: "✓ Word saved",
    title: "Review what this word means here. New words become Learning; Known words stay out of review.",
  },
  form: {
    save: "Save form",
    saved: "✓ Form saved",
    title: "Review how to parse this form, in this passage. Trains the grammar you track, not the word.",
  },
};

/** `others` counts this lemma's cards of the same kind at other passages. */
export function cardButtonLabel(kind: CardKind, saved: boolean, others: number): string {
  return saved ? CARD_BUTTON_TEXT[kind].saved : `${CARD_BUTTON_TEXT[kind].save}${others > 0 ? ` (${others})` : ""}`;
}

/**
 * The apparatus head line's status: a dot in the status color with its name. A click moves it on and `k` makes it Known;
 * Learning starts the word's review with a card at this line, which carries `morph`.
 */
export function renderStatusDot(
  langCode: string,
  lemma: string,
  homograph: string,
  lemmaId: number,
  morph: string,
  status: VocabStatus,
  lookups: number,
  cardCount = 0,
): string {
  return `<button type="button" class="an-dot" data-cycle-status="${status}" data-lang="${esc(langCode)}" data-lemma="${esc(lemma)}" `
    + `data-homograph="${esc(homograph)}" data-lemma-id="${lemmaId}" data-morph="${esc(morph)}" data-lookups="${lookups}" data-cards="${cardCount}" `
    + `title="${esc(statusDotTitle(status, lookups, cardCount > 0))}" aria-label="${esc(`${VOCAB_LABELS[status]}. ${vocabCycleHint(status, cardCount > 0)}`)}">${VOCAB_LABELS[status]}</button>`;
}

/** Compact note toggle strip shown beneath saved word-panel cards (empty when no card is saved at this token). */
export function renderWordPanelNoteRow(
  savedCards: readonly { id: number; kind: CardKind; userNote: string | null }[],
): string {
  if (!savedCards.length) return "";
  const multi = savedCards.length > 1;
  return `<div class="wp-note-row">${savedCards.map((c) => {
    const label = multi ? `${c.userNote ? "Edit" : "Add"} ${c.kind} note` : (c.userNote ? "Edit note" : "Add note");
    const preview = c.userNote ? truncateAtWord(c.userNote, 72, 1) : null;
    return `<button type="button" class="text-action muted-action wp-note-toggle" data-wp-note-card="${c.id}" data-wp-note-kind="${c.kind}">${label}</button>`
      + (preview ? `<span class="wp-note-preview muted" dir="auto">${esc(preview.text)}${preview.truncated ? "…" : ""}</span>` : "");
  }).join("")}</div>`;
}

/** Hover text of a grammar chip in each tracking state. */
export function grammarChipTitle(label: string, status: VocabStatus): string {
  if (status === VOCAB_LEARNING) return `Learning the ${label}: marked in every word. Click once you know it.`;
  if (status === VOCAB_KNOWN) return `You know the ${label}. Click to stop tracking it.`;
  return `Learn the ${label}: mark it in every word, not only this one`;
}

/**
 * The word panel's list of a section's words to learn before reading it: the words the learner does not know yet, most
 * frequent in the section first, with new ones checked for the bulk actions.
 */
export function renderSectionVocabBody(
  readerId: string,
  pack: LanguagePack,
  vocab: SectionVocab,
  statusOf: (lemmaId: number) => VocabStatus,
  collectionId?: string,
): string {
  const unknown = vocab.words.filter((w) => statusOf(w.lemmaId) !== VOCAB_KNOWN);
  const knownTokens = vocab.words.reduce((n, w) => n + (statusOf(w.lemmaId) === VOCAB_KNOWN ? w.sectionCount : 0), 0);
  const coverage = vocab.tokens ? Math.min(100, Math.round((knownTokens / vocab.tokens) * 100)) : 0;
  const known = vocab.words.length - unknown.length;
  const summary = `<p class="prep-summary">${vocab.words.length.toLocaleString("en")} words in ${vocab.tokens.toLocaleString("en")} running words. `
    + `You know ${known.toLocaleString("en")} of them, ${coverage}% of the running text.</p>`;
  if (!unknown.length) {
    return `<div class="prep">${summary}<p class="wp-empty">${vocab.words.length ? "You know every word here." : "No annotated words in this section."}</p></div>`;
  }
  const dirAttr = pack.dir || isRtlLang(pack.code) ? ' dir="rtl"' : "";
  const collectionQuery = collectionId ? `?collection=${encodeURIComponent(collectionId)}` : "";
  const rows = unknown.map((w) => {
    const status = statusOf(w.lemmaId);
    const pos = pack.describeMorph(w.morph).pos;
    return `<li><label>
        <input type="checkbox" data-prep-lemma="${w.lemmaId}"${status === VOCAB_NEW ? " checked" : ""} />
        <span class="prep-word"><a href="#/${encodeURIComponent(readerId)}/lemma/${w.lemmaId}${collectionQuery}" lang="${esc(pack.code)}"${dirAttr}>${esc(w.lemma)}</a>`
      + `${w.homograph ? `<sup>${esc(w.homograph)}</sup>` : ""}${pos ? ` <span class="pos">${esc(pos)}</span>` : ""}`
      + `${w.gloss ? ` <span class="prep-gloss">${esc(w.gloss)}</span>` : ""}</span>
        <span class="prep-count" title="${w.sectionCount}× here, ${w.count}× in the reader">${w.sectionCount}×</span>
        ${status === VOCAB_LEARNING ? `<span class="prep-status">${VOCAB_LABELS[status]}</span>` : ""}
      </label></li>`;
  }).join("");
  return `<div class="prep">${summary}
      <div class="prep-actions">
        <span>Checked:</span>
        <button class="text-action" type="button" data-prep-act="${VOCAB_LEARNING}">Learn</button>
        <button class="text-action" type="button" data-prep-act="${VOCAB_KNOWN}">Mark known</button>
        <button class="text-action muted-action" type="button" data-prep-check="none">Uncheck all</button>
      </div>
      <ol class="prep-list">${rows}</ol>
    </div>`;
}

const DIMENSION_LABELS: Readonly<Record<string, string>> = {
  Tense: "Tense",
  Aspect: "Aspect",
  Mood: "Mood",
  Voice: "Voice",
  VerbForm: "Verb form",
  Person: "Person",
  Case: "Case",
  Gender: "Gender",
  Number: "Number",
  Degree: "Degree",
  Definite: "State",
  Strength: "Declension",
  HebBinyan: "Stem",
  HebConj: "Conjugation",
};

/** One grammar dimension (Tense, Case…) and the features of it a reader's texts carry. */
export interface GrammarGroup {
  dimension: string;
  label: string;
  options: { key: string; label: string }[];
}

/** Grammar feature keys grouped by dimension (Tense, Mood, Case…) in reading order, labelled in the pack's terms. */
export function grammarInventoryGroups(keys: readonly string[], pack: LanguagePack): GrammarGroup[] {
  const groups = new Map<string, { key: string; label: string }[]>();
  for (const key of keys) {
    const label = packGrammarFeatureLabel(key, (m) => pack.describeMorph(m));
    if (!label) continue;
    const dimension = grammarDimension(key);
    const list = groups.get(dimension);
    if (!list) groups.set(dimension, [{ key, label }]);
    else if (!list.some((o) => o.label === label)) list.push({ key, label });
  }
  const dimensions = Object.keys(DIMENSION_LABELS).filter((dimension) => groups.has(dimension));
  // A label offered under two dimensions (Latin "perfect" as tense and aspect) is qualified so the menu never repeats itself.
  const seen = new Map<string, number>();
  for (const d of dimensions) for (const o of groups.get(d)!) seen.set(o.label, (seen.get(o.label) ?? 0) + 1);
  return dimensions.map((dimension) => ({
    dimension,
    label: DIMENSION_LABELS[dimension]!,
    options: groups.get(dimension)!
      .map((o) => (seen.get(o.label)! > 1 ? { key: o.key, label: `${o.label} (${DIMENSION_LABELS[dimension]!.toLowerCase()})` } : o))
      .sort((a, b) => a.label.localeCompare(b.label)),
  }));
}

/** Two grammar features this reader's texts carry, for the "Search by grammatical form" hint ("every subjunctive, every dative"). */
export function formSearchExamples(groups: readonly GrammarGroup[]): string[] {
  const rank = (g: GrammarGroup) => {
    const i = ["Mood", "Case", "Tense", "HebBinyan", "VerbForm", "Voice"].indexOf(g.dimension);
    return i < 0 ? 99 : i;
  };
  return [...groups].sort((a, b) => rank(a) - rank(b)).slice(0, 2).map((g) => g.options[0]!.label);
}

export interface GrammarLinkContext {
  readerId: string;
  packId: string;
  workSlug?: string;
  hasTables?: boolean;
}

/**
 * Reactive Find / Drill links for a word's grammar chips, targeting Learning features or the most distinctive feature.
 * A language with no inflection (Classical Chinese) has no forms search and no drills to land on, so it gets none.
 */
export function renderGrammarActionLinks(
  chips: readonly { key: string; label: string }[],
  statuses: Readonly<Record<string, VocabStatus>>,
  ctx: GrammarLinkContext,
): string {
  if (isUninflectedLang(ctx.packId)) return "";
  const focus = selectFocusGrammarFeatures(chips, statuses);
  if (!focus.length) return "";
  const label = focus.map((c) => c.label).join(" + ");
  const findQs = new URLSearchParams();
  for (const c of focus) findQs.append("f", c.key);
  if (ctx.workSlug) findQs.set("work", ctx.workSlug);
  const findHref = `#/${encodeURIComponent(ctx.readerId)}/forms?${findQs}`;
  const drillQs = (tab: "parsing" | "paradigms") => {
    const qs = new URLSearchParams({ tab, ed: ctx.readerId });
    for (const c of focus) qs.append("g", c.key);
    return `#/words/${encodeURIComponent(ctx.packId)}/study?${qs}`;
  };
  return `<span class="gchips-actions">`
    + `<a href="${findHref}" title="Every ${esc(label)} in ${ctx.workSlug ? "this work" : "these texts"}">Find ${esc(label)}</a>`
    + `<a href="${drillQs("parsing")}" title="Parse ${esc(label)} forms in context">Drill parsing</a>`
    + (ctx.hasTables ? `<a href="${drillQs("paradigms")}" title="Inflection cloze for ${esc(label)} forms">Drill forms</a>` : "")
    + `</span>`;
}

/** One toggle per grammar feature the readings carry ("aorist", "optative", "middle"), cycling untracked → learning → known. */
export function renderGrammarChips(
  morphs: readonly string[],
  pack: LanguagePack,
  statuses: Readonly<Record<string, VocabStatus>>,
  linkContext?: GrammarLinkContext,
): string {
  const chips = [...new Set(morphs.flatMap((m) => grammarFeaturesOf(m)))]
    .map((key) => ({ key, label: packGrammarFeatureLabel(key, (m) => pack.describeMorph(m)) }))
    .filter((c): c is { key: string; label: string } => !!c.label);
  if (!chips.length) return "";
  const actionsHtml = linkContext ? renderGrammarActionLinks(chips, statuses, linkContext) : "";
  return `<div class="gchips" role="group" aria-label="Grammar you are learning"><span class="gchips-label">Learn the form</span>`
    + chips.map(({ key, label }) => {
      const st = statuses[key] ?? VOCAB_NEW;
      return `<button type="button" class="gchip" data-gfeat="${esc(key)}" data-glabel="${esc(label)}" data-gstate="${st}" `
        + `aria-pressed="${st !== VOCAB_NEW}" title="${esc(grammarChipTitle(label, st))}">${esc(label)}</button>`;
    }).join("")
    + actionsHtml
    + `</div>`;
}

export interface WordPanelRenderInput {
  readerId: string;
  collectionId?: string;
  workSlug: string;
  cite: string;
  tokIdx: number;
  word: string;
  contextGloss?: string;
  site: PackedSiteMeta;
  pack: LanguagePack;
  analyses: readonly AnalysisSummary[];
  dicts: Readonly<Record<string, DictHit | null>>;
  partDicts: Readonly<Record<string, DictHit | null>>;
  paradigms: Readonly<Record<string, Paradigm[]>>;
  vocab: Readonly<Record<string, VocabStateRecord>>;
  cards: readonly SavedCardRecord[];
  /** Tracked grammar feature statuses; omitted, the panel offers no grammar chips. */
  grammar?: Readonly<Record<string, VocabStatus>>;
  /** Show the stored spelling (e.g. IAST) quietly beside display-script text (e.g. Devanagari). */
  showTranslit?: boolean;
  /** Effective per-analysis source badges (merges collection overrides over site.sourceNotes). */
  sourceNotes?: Readonly<Record<string, string>>;
  /** Saved highlights enclosing this token, rendered as a quiet jump strip at the top of the word panel. */
  enclosingHighlights?: readonly { id: string; preview: string }[];
  /** Offer an "Expand to phrase" button in the learn bar to start a handle-free phrase selection from this token. */
  canExpandPhrase?: boolean;
}

const PARTICLE_CLASSES: Readonly<Record<string, true>> = { ADP: true, AUX: true, CCONJ: true, DET: true, PART: true, PRON: true, SCONJ: true };
const ACUTE = "\u0301";
const RUSSIAN_STRESS = /[\u0300\u0301]/gu;
const RTL_RUN = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]+(?:[.\s]+[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]+)*/gu;

/** Uses Wiktionary's unambiguous stressed headword (e.g. `общежи́тие`) when a Russian lemma lacks `U+0301`. */
function displayLemmaFor(pack: LanguagePack, lemma: string, hit: DictHit | undefined): string {
  if (pack.code !== "ru" || !hit || lemma.includes(ACUTE)) return lemma;
  const norm = lemma.normalize("NFC").replace(RUSSIAN_STRESS, "").toLowerCase();
  const stressed = new Set<string>();
  for (const id of ["wikt", "glossary"]) {
    for (const article of hit.entries[id] ?? []) {
      const nfc = article.head.normalize("NFC");
      if (nfc.includes(ACUTE) && nfc.replace(RUSSIAN_STRESS, "").toLowerCase() === norm) {
        stressed.add(nfc.toLowerCase());
      }
    }
    if (stressed.size) break;
  }
  if (stressed.size !== 1) return lemma;
  const [head] = stressed;
  return /^\p{Lu}/u.test(lemma) ? head!.replace(/^\p{L}/u, (c) => c.toLocaleUpperCase("ru")) : head!;
}

/** Tags RTL runs inside a mixed reading (such as Arabic `root ع.ب.د`) with `lang` and `dir="rtl"`. */
export function formatReadingHtml(reading: string, pack: LanguagePack, rtl: boolean): string {
  const escaped = esc(reading);
  return rtl ? escaped.replace(RTL_RUN, (run) => `<span lang="${esc(pack.code)}" dir="rtl">${run}</span>`) : escaped;
}

function transliterateText(aid: ReadingAid | undefined, text: string): string {
  if (!aid?.transliterate || !text) return "";
  const out = aid.transliterate(text);
  return out && out !== text ? out : "";
}

/** Resolves the base text and optional interlinear transliteration for one token under `mode`. */
export function resolveTokenAid(
  surface: string,
  analyses: readonly AnalysisSummary[],
  pack: LanguagePack,
  mode: ReadingAidMode,
): { base: string; ruby?: string } {
  const aid = pack.readingAid;
  if (!aid || mode === "off") return { base: surface };
  const segs = analyses.map((a) => a.seg).filter((s): s is string => Boolean(s));
  const vocalized = segs.length && aid.vocalize ? aid.vocalize(surface, segs) : surface;
  if (mode === "vowels") return { base: vocalized };
  if (aid.transliterate) {
    const ruby = transliterateText(aid, vocalized);
    return ruby ? { base: vocalized, ruby } : { base: surface };
  }
  const reading = analyses.find((a) => a.reading)?.reading ?? "";
  return reading ? { base: surface, ruby: reading } : { base: surface };
}

/** Fills an interlinear reading, setting apart a sign code in braces (an Egyptian sign Unicode lacks). */
function fillRuby(rt: HTMLElement, text: string): void {
  if (!text.includes("{")) {
    rt.textContent = text;
    return;
  }
  // The split puts the codes at the odd places.
  rt.replaceChildren(...text.split(/\{([^{}]*)\}/u).map((part, i) => {
    if (i % 2 === 0) return part;
    const code = document.createElement("span");
    code.className = "rt-code";
    code.textContent = part;
    return code;
  }));
}

const tokenOriginals = new WeakMap<Element, string>();

/** Returns the original surface text of a `.w` element prior to `applyReadingAid` (excluding `<rt>`). */
export function originalTokenText(el: Element): string | undefined {
  return tokenOriginals.get(el);
}

const isWordEl = (node: Node | null): node is HTMLElement =>
  Boolean(node && node.nodeType === 1 && (node as Element).classList.contains("w"));

function ensureRubyBreakBefore(el: HTMLElement): void {
  const wbr = document.createElement("wbr");
  wbr.className = "ruby-wbr";
  el.before(wbr);
}

function tokenAnalysesFor(el: HTMLElement, analyses: Readonly<Record<number, AnalysisSummary>>): AnalysisSummary[] {
  return (el.dataset.a ?? "").split(" ").flatMap((id) => {
    const an = id ? analyses[Number(id)] : undefined;
    return an ? [an] : [];
  });
}

function hasEnoughVowels(aid: ReadingAid, bases: readonly string[]): boolean {
  if (!aid.hasVowels) return true;
  return bases.length > 0 && bases.filter((b) => aid.hasVowels!(b)).length * 4 >= bases.length;
}

/** True when `group` meets the pack's row-level explicit-vocalization threshold (>= 25% of tokens). */
export function isRowVocalized(
  group: Element,
  pack: LanguagePack,
  analyses: Readonly<Record<number, AnalysisSummary>>,
): boolean {
  const aid = pack.readingAid;
  if (!aid?.hasVowels) return true;
  const bases = [...group.querySelectorAll<HTMLElement>(".col.source .w[data-a]")].map((el) => {
    const surface = tokenOriginals.get(el) ?? el.textContent ?? "";
    return resolveTokenAid(surface, tokenAnalysesFor(el, analyses), pack, "vowels").base;
  });
  return hasEnoughVowels(aid, bases);
}

/**
 * Applies or clears inline vocalization and interlinear `<ruby>` transliteration on `.col.source .w[data-a]` tokens
 * within `scope`, preserving token attributes and restoring exact plain text nodes when `mode === "off"`.
 * When `pack.readingAid.hasVowels` is defined, each `.row` (or `scope` if ungrouped) must have at least 25% explicitly
 * vocalized tokens before emitting inline `<ruby>`, preventing stray romanizations on unvocalized prose.
 * Inserts zero-text `<wbr class="ruby-wbr">` between directly adjacent `.w` tokens in `translit` mode so browsers
 * wrap between whitespace-less CJK ruby boxes without breaking opening/closing punctuation or compounds.
 * Returns the number of `<ruby>` tokens active in `scope`.
 */
export function applyReadingAid(
  scope: Element,
  pack: LanguagePack,
  mode: ReadingAidMode,
  analyses: Readonly<Record<number, AnalysisSummary>>,
): number {
  const aid = pack.readingAid;
  if (!aid) return 0;
  if (mode !== "translit") {
    for (const wbr of scope.querySelectorAll("wbr.ruby-wbr")) wbr.remove();
  }
  const rows = [...scope.querySelectorAll<Element>(".row")];
  const groups: readonly Element[] = rows.length ? rows : [scope];
  let rubyCount = 0;

  for (const group of groups) {
    const words = [...group.querySelectorAll<HTMLElement>(".col.source .w[data-a]")];
    const prepared = words.map((el) => {
      let original = tokenOriginals.get(el);
      if (original === undefined) {
        original = el.textContent ?? "";
        tokenOriginals.set(el, original);
      }
      if (mode === "off") return { el, original, base: original, ruby: undefined as string | undefined };
      const resolved = resolveTokenAid(original, tokenAnalysesFor(el, analyses), pack, mode);
      return { el, original, base: resolved.base, ruby: resolved.ruby };
    });

    const allowRuby = mode === "translit" && hasEnoughVowels(aid, prepared.map((p) => p.base));
    if (mode === "translit" && !allowRuby) {
      for (const wbr of group.querySelectorAll("wbr.ruby-wbr")) wbr.remove();
    }

    for (const { el, base, ruby: rubyText } of prepared) {
      const prev = el.previousSibling;
      if (allowRuby && rubyText) {
        rubyCount++;
        const existing = el.firstElementChild;
        if (
          !(
            existing?.tagName === "RUBY"
            && el.childNodes.length === 1
            && existing.firstElementChild?.textContent === base
            && existing.lastElementChild?.textContent === rubyText.replace(/[{}]/gu, "")
          )
        ) {
          const ruby = document.createElement("ruby");
          const rb = document.createElement("rb");
          rb.textContent = base;
          const rt = document.createElement("rt");
          rt.dir = "ltr";
          rt.setAttribute("aria-hidden", "true");
          fillRuby(rt, rubyText);
          ruby.append(rb, rt);
          el.replaceChildren(ruby);
        }
        if (isWordEl(prev)) ensureRubyBreakBefore(el);
      } else {
        const shown = mode === "off" || (mode === "translit" && !allowRuby) ? tokenOriginals.get(el)! : base;
        if (el.firstElementChild || el.textContent !== shown) el.textContent = shown;
        if (allowRuby && isWordEl(prev) && prev.firstElementChild?.tagName === "RUBY") {
          ensureRubyBreakBefore(el);
        }
      }
    }
  }
  return rubyCount;
}

/** Renders a lemma's reading metadata alongside any lazy-pack transliteration (or stored spelling under `showTranslit`). */
export function renderLemmaReadingHtml(
  pack: LanguagePack,
  lemma: string,
  hit: DictHit | undefined,
  rtl: boolean,
  showTranslit = false,
): string {
  const aid = pack.readingAid;
  const extracted = !showTranslit && !hit?.reading && hit && aid?.extractReading
    ? (aid.extractReading(hit, lemma) ?? "")
    : "";
  const aidTranslit = extracted || (!showTranslit ? transliterateText(aid, lemma) : "");
  const translitDir = rtl ? ' dir="ltr"' : "";
  if (hit?.reading) {
    const readingHtml = formatReadingHtml(hit.reading, pack, rtl);
    return aidTranslit
      ? `<span class="reading"><span class="translit"${translitDir}>${esc(aidTranslit)}</span> · ${readingHtml}</span>`
      : `<span class="reading">${readingHtml}</span>`;
  }
  if (aidTranslit) return `<span class="reading translit"${translitDir}>${esc(aidTranslit)}</span>`;
  if (showTranslit) return `<span class="reading translit">${esc(lemma)}</span>`;
  return "";
}

export function renderWordPanelBody(input: WordPanelRenderInput): string {
  const { readerId, collectionId, workSlug, cite, tokIdx, word, contextGloss, site, pack, analyses, dicts, partDicts, paradigms, vocab, cards, grammar, showTranslit, sourceNotes, enclosingHighlights, canExpandPhrase } = input;
  const collectionQuery = collectionId ? `?collection=${encodeURIComponent(collectionId)}` : "";
  const sourceBadges = sourceNotes ?? site.sourceNotes;
  const rtlLang = pack.dir === "rtl" || isRtlLang(pack.code);
  const enclosingHtml = enclosingHighlights?.length
    ? `<div class="wp-enclosing-hl" role="group" aria-label="Enclosing phrases">${enclosingHighlights.map((h) =>
        `<button type="button" class="wp-hl-jump" data-open-highlight="${esc(h.id)}">In phrase: <span lang="${esc(pack.code)}"${rtlLang ? ' dir="rtl"' : ""}>“${esc(h.preview)}”</span> →</button>`,
      ).join("")}</div>`
    : "";
  const glossHtml = contextGloss ? `<p lang="en"><strong>In context:</strong> ${esc(contextGloss)}</p>` : "";
  if (!analyses.length) {
    const query = `${collectionQuery ? `${collectionQuery}&amp;` : "?"}q=${encodeURIComponent(word)}`;
    return enclosingHtml + glossHtml + `<p class="wp-empty">No analysis is available for this form.</p>`
      + `<p><a href="#/${encodeURIComponent(readerId)}/glossary${query}">Search the glossary</a> · <a href="#/${encodeURIComponent(readerId)}/search${query}">Find other passages</a></p>`;
  }

  const grouped = new Map<string, AnalysisSummary[]>();
  for (const item of analyses) {
    const key = `${item.lemmaId}\t${pack.describeMorph(item.morph).pos}`;
    const list = grouped.get(key);
    if (list) list.push(item);
    else grouped.set(key, [item]);
  }
  const groups = [...grouped.values()];
  const editionLemmas = new Set(analyses.filter((a) => a.src === "e").map((a) => a.lemma));
  const segmented = analyses.filter((a) => a.seg).length;
  const combined = segmented || editionLemmas.size;
  const enclitic = combined > 1;
  const candidates = analyses.some((a) => a.src === "a" || a.src === "w");
  const rtl = pack.dir === "rtl" || isRtlLang(pack.code);
  const dirAttr = rtl ? ' dir="rtl"' : "";
  const translitDir = rtl ? ' dir="ltr"' : "";
  const partsMap = new Map<string, DictHit | undefined>(Object.entries(partDicts).map(([k, v]) => [k, v ?? undefined]));
  // In a written word of several words the particles fold away, so the word one came for is not screens below them.
  const isParticle = (morph: string): boolean => Object.hasOwn(PARTICLE_CLASSES, morph.split(" ", 1)[0]!);
  const foldParticles = enclitic && !candidates && groups.some((readings) => !isParticle(readings[0]!.morph));

  const blocks = groups.map((readings, i) => {
    const first = readings[0]!;
    const words = [...new Set(readings.map((r) => r.seg).filter(Boolean))];
    const morphs = readings.map((r) => pack.describeMorph(r.morph));
    const pos = [...new Set(morphs.map((m) => m.pos))].join(" / ");
    const vKey = `${first.lemma}\0${first.homograph}`;
    const vState = vocab[vKey];
    const status: VocabStatus = vState?.status ?? VOCAB_NEW;
    const lookups = vState?.lookups ?? 0;

    const hit = dicts[first.lemma] ?? undefined;
    const tables = pack.tables;
    const dialect = tables?.dialect?.(collectionId);
    const paradigm = tables && selectParadigm(paradigms[first.lemma] ?? [], first.lemma, tables.kind(first.morph, first.lemma));
    const props = paradigm?.label
      ? [...new Set(readings.flatMap((r) => pack.describeMorph(r.morph, { tableLabel: paradigm.label }).props))]
      : [...new Set(morphs.flatMap((m) => m.props))];

    const writtenForm = enclitic ? undefined : (words.length === 1 ? words[0]! : word);
    // An analysis that leaves a value open (αὐτῆς without a gender) occupies every such cell; only those whose listed
    // form is the written one are the clicked reading.
    const highlightCells = tables
      ? readings.flatMap((r) => {
          const cells = tables.cells(r.morph, r.lemma);
          const disambiguate = tables.attestation?.disambiguate;
          if (!disambiguate || !paradigm || !writtenForm || cells.length < 2) return cells;
          // A table may print the article before a noun (αἱ κάμηλοι), which would leave only the vocative matching.
          const words = Object.entries(paradigm.cells)
            .map(([cell, forms]) => [cell, forms.map((form) => form.slice(form.lastIndexOf(" ") + 1))] as const);
          return disambiguate(cells, writtenForm, { ...paradigm, cells: Object.fromEntries(words) });
        })
      : [];
    const explanation = pack.explainForm?.(first.morph, first.lemma, { paradigm, form: writtenForm, dialect }) ?? null;
    const sliceHtml = tables?.sliceHtml && paradigm
      ? tables.sliceHtml(paradigm, { id: `word-slice-${i}`, highlight: highlightCells, form: writtenForm, dialect })
      : "";
    const hasFormCard = Boolean(explanation || sliceHtml);

    const readingMorphs = readings.map((r) => r.morph);
    const readingFeatKeys = [...new Set(readingMorphs.flatMap((m) => grammarFeaturesOf(m)))];
    const hasLearningGrammar = Boolean(grammar && readingFeatKeys.some((k) => grammar[k] === VOCAB_LEARNING));
    const packId = resolvePackId(pack.code) ?? pack.code;
    const grammarHtml = grammar
      ? renderGrammarChips(readingMorphs, pack, grammar, {
          readerId,
          packId,
          workSlug,
          hasTables: Boolean(tables),
        })
      : "";

    const openParadigm = !hasFormCard && i === 0 && paradigm?.kind !== "verb";
    const paradigmHtml = tables && paradigm
      ? `<details class="paradigm-details"${openParadigm ? " open" : ""}><summary>${hasFormCard ? `Full ${tables.heading(paradigm.kind).toLowerCase()}` : tables.heading(paradigm.kind)}</summary>`
        + tables.html(paradigm, {
          id: `word-paradigm-${i}`,
          highlight: highlightCells,
          form: writtenForm,
          dialect,
        })
        + "</details>"
      : "";

    const formCardHtml = hasFormCard
      ? (() => {
          const summaryMeta = explanation?.wordType ? `<span class="fc-type">${esc(explanation.wordType)}</span>` : "";
          const partsHtml = explanation?.principalParts?.length
            ? `<dl class="fc-parts">${explanation.principalParts.map(([label, form]) =>
                `<div><dt>${esc(label)}</dt><dd lang="${esc(pack.code)}"${dirAttr}>${esc(form)}</dd></div>`,
              ).join("")}</dl>`
            : "";
          const noteHtml = explanation
            ? `<p class="fc-construction">${esc(explanation.construction)}</p>`
              + (explanation.use ? `<p class="fc-use">${esc(explanation.use)}</p>` : "")
            : "";
          return `<details class="form-card"${hasLearningGrammar ? " open" : ""}>`
            + `<summary><span class="fc-summary-label">How it’s formed</span>${summaryMeta}</summary>`
            + `<div class="fc-body">${partsHtml}${noteHtml}${sliceHtml}${grammarHtml}${paradigmHtml}</div>`
            + `</details>`;
        })()
      : "";

    const dictHtml = dictionaryHtmlFor(pack, hit, {
      lemma: first.lemma,
      morph: first.morph,
      work: workSlug,
      collection: collectionId,
      parts: partsMap,
      properNoun: first.src === "n",
      citeHref: (w, c, r = readerId) => `#/${encodeURIComponent(r)}/read/${encodeURIComponent(w)}?cite=${encodeURIComponent(c)}`,
    });
    const dictBlock = i > 0 && candidates && !enclitic
      ? `<details class="candidate-dictionary"><summary>Dictionary</summary><div class="dict">${dictHtml}</div></details>`
      : `<div class="dict">${dictHtml}</div>`;

    const savedAtToken: SavedCardRecord[] = [];
    const cardButton = (kind: CardKind) => {
      let saved: SavedCardRecord | undefined;
      let others = 0;
      for (const card of cards) {
        if (card.kind !== kind || card.lemma !== first.lemma || card.homograph !== first.homograph) continue;
        if (card.placed && card.corpusId === readerId && card.workSlug === workSlug && card.cite === cite && card.tokIdx === tokIdx) saved = card;
        else others++;
      }
      if (saved) savedAtToken.push(saved);
      return `<button type="button" class="card-save-btn${saved ? " is-saved" : ""}" data-save-card="${kind}" `
        + `${saved ? `data-card-id="${saved.id}" ` : ""}data-other-cards="${others}"`
        + `${saved ? ` data-card-note="${esc(saved.userNote ?? "")}"` : ""} aria-pressed="${Boolean(saved)}" title="${esc(CARD_BUTTON_TEXT[kind].title)}">`
        + `${cardButtonLabel(kind, Boolean(saved), others)}</button>`;
    };
    // A form card asks the learner to parse the word, so it is offered only where parsing exists.
    const canSaveForm = grammarFeaturesOf(first.morph).length > 0 && !isUninflectedLang(pack.code);
    const cardBtns = `<span class="card-save-group">${cardButton("word")}${canSaveForm ? cardButton("form") : ""}</span>`;

    const lemmaHref = `#/${encodeURIComponent(readerId)}/lemma/${first.lemmaId}${collectionQuery}`;
    const displayLemma = displayLemmaFor(pack, first.lemma, hit);
    const readingHtml = renderLemmaReadingHtml(pack, first.lemma, hit, rtl, Boolean(showTranslit));
    const readingTag = readingHtml ? ` ${readingHtml}` : "";
    const brief = briefGlossFor(pack, hit, {
      lemma: first.lemma, morph: first.morph, work: workSlug, collection: collectionId, properNoun: first.src === "n",
    });
    const quickGloss = i === 0 && contextGloss ? "" : brief;
    const quickGlossHtml = quickGloss ? `<span class="wp-gloss" lang="en">${esc(quickGloss)}</span>` : "";
    const segTranslit = showTranslit
      ? words.join(" / ")
      : words.map((w) => transliterateText(pack.readingAid, w!)).filter(Boolean).join(" / ");
    const seg = words.length
      ? `<div class="seg"><span lang="${esc(pack.code)}"${dirAttr}>${esc(words.join(" / "))}</span>${segTranslit ? ` <span class="translit"${translitDir}>${esc(segTranslit)}</span>` : ""}</div>`
      : "";
    // Readings of several classes already name theirs ("noun: …"), so the parse leaves the joined classes out.
    const { forms, others } = readingForms(readings.map((r) => r.morph), (m) => pack.describeMorph(m));
    const severalClasses = new Set(morphs.map((m) => m.pos)).size > 1;
    const parse = [severalClasses ? "" : pos, forms[0] ?? "", props.join(", ")].filter(Boolean).join(" · ");
    const otherReadings = forms.length > 1
      ? `<details class="other-readings"><summary>other readings (${others})</summary>`
        + `${forms.slice(1).map((form) => `<p class="form">${esc(form)}</p>`).join("")}</details>`
      : "";
    const count = first.count
      ? `<a class="an-count" href="${lemmaHref}" title="${first.count.toLocaleString("en")} occurrence${first.count === 1 ? "" : "s"} in ${esc(site.shortName)}: the concordance">`
        + `${first.count.toLocaleString("en")}×</a>`
      : "";

    const parseHtml = parse
      ? hasFormCard
        ? `<button type="button" class="an-parse an-parse-btn" data-toggle-form-card title="Show or hide how this form is built">${esc(parse)}</button>`
        : `<span class="an-parse">${esc(parse)}</span>`
      : "";

    const block = `<div class="an" data-i="${i}" data-cite="${esc(cite)}" data-tok="${tokIdx}">
      ${seg}<div class="an-head"><span class="lemma" lang="${esc(pack.code)}"${dirAttr}><a href="${lemmaHref}">${esc(displayLemma)}</a></span>${readingTag}${sourceBadges[first.src] ?? ""}
        ${quickGlossHtml}${parseHtml}${count}
        ${renderStatusDot(pack.code, first.lemma, first.homograph, first.lemmaId, first.morph, status, lookups,
          cards.filter((c) => c.lemma === first.lemma && c.homograph === first.homograph).length)}
      </div>
      ${otherReadings}
      <div class="wp-learn-bar">${cardBtns}${i === 0 && canExpandPhrase ? `<button type="button" class="card-save-btn wp-expand-phrase" data-expand-phrase title="Inspect or save a phrase starting from this word">Expand to phrase</button>` : ""}</div>
      ${renderWordPanelNoteRow(savedAtToken)}
      ${formCardHtml}
      ${dictBlock}
      ${hasFormCard ? "" : grammarHtml}
      ${hasFormCard ? "" : paradigmHtml}
    </div>`;
    if (!foldParticles || !isParticle(first.morph)) return block;
    return `<details class="an-particle"><summary><span lang="${esc(pack.code)}"${dirAttr}>${esc(words.join(" / ") || displayLemma)}</span>`
      + `${brief ? ` <span lang="en">${esc(brief)}</span>` : ""}</summary>${block}</details>`;
  });

  const segParts = enclitic && !candidates
    ? analyses.map((a) => a.seg || a.lemma).filter(Boolean)
    : [];
  const sandhiTranslitParts = !showTranslit && pack.readingAid?.transliterate
    ? segParts.map((p) => transliterateText(pack.readingAid, p))
    : [];
  const sandhiTranslit = showTranslit
    ? segParts.join(" + ")
    : (sandhiTranslitParts.length && sandhiTranslitParts.every(Boolean) ? sandhiTranslitParts.join(" + ") : "");
  // One line for each part under the strip: what it means, before any of the parts' entries.
  const partGlosses = segParts.length > 1
    ? analyses.filter((a) => a.seg || a.lemma).map((a) => {
      const gloss = briefGlossFor(pack, dicts[a.lemma] ?? undefined,
        { lemma: a.lemma, morph: a.morph, work: workSlug, properNoun: a.src === "n" });
      return gloss ? `<li><span lang="${esc(pack.code)}"${dirAttr}>${esc(a.seg || a.lemma)}</span> <span lang="en" dir="ltr">${esc(gloss)}</span></li>` : "";
    }).join("")
    : "";
  const sandhiStrip = segParts.length > 1
    ? `<div class="sandhi-strip" aria-label="Word breakdown"${dirAttr}>
        <span class="sandhi-parts">${segParts.map((p) => `<span lang="${esc(pack.code)}"${dirAttr}>${esc(p)}</span>`).join('<span class="sandhi-plus" aria-hidden="true"> + </span>')}</span>
        ${sandhiTranslit ? `<span class="sandhi-translit"${translitDir}>${esc(sandhiTranslit)}</span>` : ""}
        ${partGlosses ? `<ul class="sandhi-glosses">${partGlosses}</ul>` : ""}
      </div>`
    : "";

  const note = enclitic
    ? `${sandhiStrip}<p class="props">This written form combines ${combined} grammatical words.</p>`
    : candidates
      ? `<p class="props">Possible analyses (the edition does not annotate this word):</p>`
      : "";

  return enclosingHtml + glossHtml + note + blocks.join("");
}

// ---------------------------------------------------------------------------------------------------------------
// Row-level translation (shared by the phrase panel, Notes, Review and the Parsing peek)

/** A row translation this short, on at most this many lines, is read in place; anything longer waits behind a disclosure. */
const ROW_TR_INLINE_CHARS = 140;
const ROW_TR_INLINE_LINES = 2;

/** The lines of a row translation: each unit, verse line and caesura (" | ") on a line of its own. */
export function translationLines(text: string): string[] {
  return text.split(/\s*\n\s*|\s+\|\s+/).filter(Boolean);
}

export interface RowTranslationOptions {
  /** Class of the translation text; its surface sets the type and spacing (`<cls>-box` is the disclosure's class). */
  cls: string;
  /** Extra `lang` / `dir` attributes for the text element, already escaped. */
  attrs?: string;
  /** The passage the text covers ("Il. 1.1–32"), named in the disclosure's label. */
  ref?: string | null;
  /** Keep even a short translation behind its disclosure (Veil and Source modes). */
  collapse?: boolean;
  /** Open the disclosure (a long translation the learner has already opened). */
  open?: boolean;
  /** `id` of the disclosure, for callers that track whether it is open. */
  id?: string;
}

/**
 * A translation the corpus holds for a whole row (a passage of lines, a stanza or a paragraph), not for the phrase or
 * word a learner is looking at. A line or two shows in place as before; a longer one sits behind a labeled disclosure
 * ("Passage translation (Il. 1.1–32)") with its line breaks intact, so a whole block never passes for the translation
 * of a single phrase, card or prompt, and never scrolls the controls beside it out of view.
 */
export function renderRowTranslation(text: string, opts: RowTranslationOptions): string {
  const lines = translationLines(text);
  if (!lines.length) return "";
  const attrs = opts.attrs ?? "";
  const body = lines.map(esc).join("<br>");
  const short = lines.length <= ROW_TR_INLINE_LINES && lines.join(" ").length <= ROW_TR_INLINE_CHARS;
  if (short && !opts.collapse) return `<p class="${opts.cls}"${attrs}>${body}</p>`;
  const label = `Passage translation${opts.ref ? ` (<bdi>${esc(opts.ref)}</bdi>)` : ""}`;
  return `<details class="row-tr ${opts.cls}-box"${opts.id ? ` id="${esc(opts.id)}"` : ""}${opts.open ? " open" : ""}>`
    + `<summary>${label}</summary><p class="${opts.cls} row-tr-text"${attrs}>${body}</p></details>`;
}

/** A piece of a row's cell in another edition of the text: its words, or where they are to be found. */
export interface EditionBlock {
  /** The verse there ("9.1", "6.6–7"), "in 4.40" for words shown above, "ch. 13" where only the chapter is known. */
  number: string;
  href: string;
  /** The citation in full. */
  title: string;
  /** The verses of this text it also holds, when that edition numbers them as one. */
  covers?: string;
  /** The words, with the work and the first and last citation a copy of them names. */
  text?: { lines: readonly string[]; slug: string; from: string; to: string };
}

/** The cell that takes the translation's place; `blocks` is null for a row no other edition numbers, a heading. */
export function renderEditionCell(blocks: readonly EditionBlock[] | null, lang: string, dir: "ltr" | "rtl", edition: string): string {
  const missing = `<p class="ed-none" title="Not in the ${esc(edition)}" aria-label="Not in the ${esc(edition)}">—</p>`;
  const verses = blocks?.map((b) => {
    const data = b.text ? ` data-slug="${esc(b.text.slug)}" data-cite="${esc(b.text.from)}" data-end="${esc(b.text.to)}"` : "";
    const covers = b.covers ? ` <span class="ed-covers" dir="ltr">${esc(b.covers)}</span>` : "";
    const words = b.text ? ` ${b.text.lines.map(esc).join("<br>")}` : "";
    return `<p class="ed-verse"${data}><a class="ed-cite" dir="ltr" href="${esc(b.href)}" title="${esc(b.title)}">${esc(b.number)}</a>${covers}${words}</p>`;
  });
  return `<div class="ed" lang="${esc(lang)}" dir="${dir}">${verses ? verses.join("") || missing : ""}</div>`;
}

/** One edition's part of the panel that sets a passage in every edition. */
export interface EditionSection {
  label: string;
  /** `lines` is absent before download and where only the chapter is known. */
  passages: readonly { cite: string; href?: string; lang?: string; dir?: "ltr" | "rtl"; lines?: readonly string[]; note?: string }[];
  /** Bytes still to download. */
  bytes?: number;
}

export function renderPassageEditions(sections: readonly EditionSection[]): string {
  return sections.map((s) => {
    const passages = s.passages.map((p) => `<p class="pe-cite"><span>${esc(p.cite)}</span>${p.href ? ` <a class="text-action" href="${esc(p.href)}">Open</a>` : ""}</p>
      ${p.lines ? `<p class="pe-text" lang="${esc(p.lang!)}" dir="${p.dir}">${p.lines.map(esc).join("<br>")}</p>` : ""}
      ${p.note ? `<p class="pe-note muted">${esc(p.note)}</p>` : ""}`).join("");
    const download = s.bytes
      ? `<p><button type="button" class="text-action" data-edition-download="${esc(s.label)}">Download · ${formatBytes(s.bytes)}</button></p>`
      : "";
    return `<section class="pe"><h3 class="pe-label">${esc(s.label)}</h3>${passages || `<p class="pe-note muted">Not in this edition</p>`}${download}</section>`;
  }).join("");
}

/** A saved phrase or card in its line; when its text cannot show it, the words kept with it and why. */
export function renderSavedPassage(
  excerpt: Pick<TokenExcerpt, "before" | "match" | "after"> | null, quote: TextQuote | null, placed: boolean, attrs: string, cls = "",
): string {
  const open = `<p class="passage-src${cls ? ` ${cls}` : ""}" ${attrs}>`;
  if (excerpt) return `${open}${esc(excerpt.before)}<mark>${esc(excerpt.match)}</mark>${esc(excerpt.after)}</p>`;
  return (quote ? `${open}${esc(quote.exact)}</p>` : "")
    + `<p class="muted">${placed ? "This text is not on this device." : "The current version of this text no longer has these words."}</p>`;
}

// ---------------------------------------------------------------------------------------------------------------
// Phrase & sentence-structure breakdown renderer (shared by reader Scholia and Review card backs)

export interface SpanBreakdownRenderInput {
  readerId: string;
  pack: LanguagePack;
  collectionId?: string;
  breakdown: SpanBreakdownData;
  /** Saved highlight record when inspecting/editing a saved highlight; null for ephemeral Inspect. */
  highlight: HighlightRecord | null;
  /** All tags previously used in this language, for datalist autocomplete. */
  knownTags?: readonly string[];
  /** Boundary adjustment availability (reader Scholia only). */
  bounds?: { canExpandStart: boolean; canShrink: boolean; canExpandEnd: boolean };
  /** Draft phrase only: whether "Add to review" starts checked (default true). */
  addToReview?: boolean;
  /** Collapse facing translation behind a toggle (Veil / Source modes). */
  veilTranslation?: boolean;
  /** Render only the interactive strip, cues, and word-by-word breakdown (for Review card backs). */
  breakdownOnly?: boolean;
  /** Emit buttons (`data-sp-inspect`) for jumping into full word analysis in Scholia vs lemma links. */
  interactiveWords?: boolean;
}

const DUE_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const DUE_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/** The one learner-facing form of a due or review date, in the local calendar: "Tue 22 Dec", with the year only when it is not this one. */
export function formatDueDate(at: number, now = Date.now()): string {
  const d = new Date(at);
  const year = d.getFullYear() === new Date(now).getFullYear() ? "" : ` ${d.getFullYear()}`;
  return `${DUE_WEEKDAYS[d.getDay()]} ${d.getDate()} ${DUE_MONTHS[d.getMonth()]}${year}`;
}

export function formatHighlightReviewMeta(h: HighlightRecord): { label: string; actionLabel: string; nextState: "active" | "paused" } {
  if (h.reviewState === "paused") {
    return { label: "Review paused", actionLabel: "Resume review", nextState: "active" };
  }
  if (h.reviewState === "mastered") {
    return { label: "Mastered", actionLabel: "Review again", nextState: "active" };
  }
  const now = Date.now();
  const dueText = h.dueAt === null || h.dueAt <= now
    ? "due now"
    : `due ${formatDueDate(h.dueAt, now)}`;
  return { label: `In review · ${dueText}`, actionLabel: "Pause review", nextState: "paused" };
}

export function renderTagChipsHtml(tags: readonly string[], removable = true): string {
  return tags.map((t) => removable
    ? `<span class="hl-tag"><span>${esc(t)}</span><button type="button" data-hl-tag-rm="${esc(t)}" aria-label="Remove tag ${esc(t)}">×</button></span>`
    : `<span class="hl-tag"><span>${esc(t)}</span></span>`,
  ).join("");
}

function renderSpanTokenRow(
  tok: SpanTokenBreakdown,
  readerId: string,
  pack: LanguagePack,
  vocabStatuses: Readonly<Record<number, VocabStatus>>,
  dirAttr: string,
  collectionQuery: string,
  interactiveWords: boolean,
): string {
  const dataAttrs = `data-sp-idx="${tok.index}" data-sp-role="${tok.role}" data-sp-cases="${esc(tok.cases.join(" "))}" data-sp-agree="${tok.agreeWith.join(" ")}"`;
  const surfaceHtml = interactiveWords
    ? `<button type="button" class="sp-row-surface" data-sp-inspect="${tok.index}" lang="${esc(pack.code)}"${dirAttr} title="Inspect word details">${esc(tok.surface)}</button>`
    : `<span class="sp-row-surface" lang="${esc(pack.code)}"${dirAttr}>${esc(tok.surface)}</span>`;

  if (!tok.parts.length) {
    return `<li class="sp-row" ${dataAttrs}>${surfaceHtml}<span class="sp-row-detail muted">unannotated</span></li>`;
  }

  const partsHtml = tok.parts.map((part, pi) => {
    const lemmaHref = `#/${encodeURIComponent(readerId)}/lemma/${part.lemmaId}${collectionQuery}`;
    const lemmaEl = interactiveWords
      ? `<span class="sp-lemma" lang="${esc(pack.code)}"${dirAttr}>${esc(part.lemma)}</span>`
      : `<a class="sp-lemma" href="${lemmaHref}" lang="${esc(pack.code)}"${dirAttr}>${esc(part.lemma)}</a>`;
    const segLabel = tok.parts.length > 1 && part.seg
      ? `<span class="sp-seg" lang="${esc(pack.code)}"${dirAttr}>${esc(part.seg)}</span> `
      : "";
    const morphText = [part.pos, part.form].filter(Boolean).join(" · ");
    const gloss = pi === 0 && tok.contextGloss ? tok.contextGloss : part.gloss;
    const st = vocabStatuses[part.lemmaId] ?? VOCAB_NEW;
    const statusCls = st === VOCAB_KNOWN ? "is-known" : st === VOCAB_LEARNING ? "is-learning" : "is-new";
    return `<span class="sp-part">
      <span class="sp-part-head">${segLabel}${lemmaEl}${morphText ? ` <span class="sp-morph">${esc(morphText)}</span>` : ""}</span>
      ${gloss ? `<span class="sp-gloss" lang="en">${esc(gloss)}</span>` : ""}
      <span class="sp-status-dot ${statusCls}" title="${VOCAB_LABELS[st]}" aria-label="${VOCAB_LABELS[st]}"></span>
    </span>`;
  }).join("");
  const altBadge = tok.altCount > 0 ? `<span class="sp-alt muted" title="${tok.altCount} other reading${tok.altCount === 1 ? "" : "s"}">(+${tok.altCount})</span>` : "";

  return `<li class="sp-row" ${dataAttrs}>${surfaceHtml}<div class="sp-row-detail">${partsHtml}${altBadge}</div></li>`;
}

const SPAN_NUDGES = {
  "start-prev": { sign: "+", title: "Include previous word", label: "Start: include previous word" },
  "start-next": { sign: "−", title: "Trim first word", label: "Start: trim first word" },
  "end-prev": { sign: "−", title: "Trim last word", label: "End: trim last word" },
  "end-next": { sign: "+", title: "Include next word", label: "End: include next word" },
} as const;

/** A saved phrase's review state, note and tags; a phrase on a translation is never reviewed and has no state. */
function renderHighlightControls(highlight: HighlightRecord, knownTags: readonly string[]): string {
  const rev = formatHighlightReviewMeta(highlight);
  const suggestionTags = knownTags.filter((t) => !highlight.tags.includes(t));
  const listId = `hl-tags-${highlight.id.replace(/[^a-z0-9_-]/gi, "")}`;
  const review = highlight.side === null
    ? `<span class="sp-hl-state is-${highlight.reviewState}">${esc(rev.label)}</span>
        <button type="button" class="text-action" data-hl-state="${rev.nextState}">${esc(rev.actionLabel)}</button>`
    : `<span class="sp-hl-state">Note on the translation</span>`;
  return `<div class="sp-hl-controls" data-hl-id="${esc(highlight.id)}">
      <div class="sp-hl-status-bar">
        ${review}
        <button type="button" class="text-action" data-hl-copy>Copy</button>
        <button type="button" class="text-action muted-action" data-hl-delete="${esc(highlight.id)}">Remove</button>
      </div>
      <div class="sp-hl-note-wrap">
        <textarea class="mw-note" rows="2" dir="auto" data-hl-note aria-label="Phrase note" placeholder="Note on phrasing, syntax, or translation…">${esc(highlight.note ?? "")}</textarea>
      </div>
      <div class="sp-hl-tags">
        <div class="hl-tag-list">${renderTagChipsHtml(highlight.tags)}</div>
        <input class="hl-tag-input" type="text" data-hl-tag-input list="${listId}" autocomplete="off" spellcheck="false" placeholder="Add tag (Enter or comma)…" />
        <datalist id="${listId}">${suggestionTags.map((t) => `<option value="${esc(t)}"></option>`).join("")}</datalist>
      </div>
    </div>`;
}

/** The panel for a phrase saved on a translation: its note and tags, over the words. */
export function renderTranslationPhrase(highlight: HighlightRecord, knownTags: readonly string[]): string {
  return `<div class="sp-panel">${renderHighlightControls(highlight, knownTags)}<p class="sp-tr" dir="auto">${esc(highlight.quote?.exact ?? "")}</p></div>`;
}

export function renderSpanBreakdownBody(input: SpanBreakdownRenderInput): string {
  const {
    readerId,
    pack,
    collectionId,
    breakdown,
    highlight,
    knownTags = [],
    bounds,
    veilTranslation = false,
    breakdownOnly = false,
    interactiveWords = false,
    addToReview = true,
  } = input;
  const rtl = pack.dir === "rtl" || isRtlLang(pack.code);
  const dirAttr = rtl ? ' dir="rtl"' : "";
  const collectionQuery = collectionId ? `?collection=${encodeURIComponent(collectionId)}` : "";
  const analysis = analyzeSpanStructure(breakdown.tokens, (m) => pack.describeMorph(m));

  // "+ word" always extends the phrase and sits on the outer side of its group; "− word" trims it.
  const nudgeBtn = (dir: "start-prev" | "start-next" | "end-prev" | "end-next", enabled: boolean): string => {
    const n = SPAN_NUDGES[dir];
    return `<button type="button" class="sp-nudge-btn" data-span-nudge="${dir}"${enabled ? "" : " disabled"} title="${n.title}" aria-label="${n.label}">${n.sign} word</button>`;
  };
  const wordCount = `<span class="sp-adjust-count muted">${analysis.tokens.length} ${analysis.tokens.length === 1 ? "word" : "words"}</span>`;
  const adjustHtml = bounds
    ? rtl
      ? `<div class="sp-adjust" dir="ltr" role="group" aria-label="Adjust phrase boundaries">
          <span class="sp-adjust-group">
            <span class="sp-adjust-label">End</span>
            ${nudgeBtn("end-next", bounds.canExpandEnd)}
            ${nudgeBtn("end-prev", bounds.canShrink)}
          </span>
          ${wordCount}
          <span class="sp-adjust-group">
            ${nudgeBtn("start-next", bounds.canShrink)}
            ${nudgeBtn("start-prev", bounds.canExpandStart)}
            <span class="sp-adjust-label">Start</span>
          </span>
        </div>`
      : `<div class="sp-adjust" role="group" aria-label="Adjust phrase boundaries">
          <span class="sp-adjust-group">
            <span class="sp-adjust-label">Start</span>
            ${nudgeBtn("start-prev", bounds.canExpandStart)}
            ${nudgeBtn("start-next", bounds.canShrink)}
          </span>
          ${wordCount}
          <span class="sp-adjust-group">
            <span class="sp-adjust-label">End</span>
            ${nudgeBtn("end-prev", bounds.canShrink)}
            ${nudgeBtn("end-next", bounds.canExpandEnd)}
          </span>
        </div>`
    : "";

  const stripHtml = `<div class="sp-strip" lang="${esc(pack.code)}"${dirAttr} aria-label="Phrase words">${analysis.tokens.map((t) => {
    const attrs = `data-sp-idx="${t.index}" data-sp-role="${t.role}" data-sp-cases="${esc(t.cases.join(" "))}" data-sp-agree="${t.agreeWith.join(" ")}"`;
    const cls = `sp-tok sp-role-${t.role}${t.agreeWith.length ? " has-agree" : ""}`;
    return `<button type="button" class="${cls}" ${attrs}>${esc(t.surface)}</button>`;
  }).join(" ")}</div>`;

  const hasCues = analysis.roles.length > 0 || analysis.caseGroups.length > 0;
  const cuesHtml = hasCues
    ? `<div class="sp-cues" role="group" aria-label="Structure and agreement cues">
        ${analysis.roles.map((r) =>
          `<button type="button" class="sp-cue sp-cue-role-${r.role}" data-sp-filter-role="${r.role}" aria-pressed="false">${esc(r.label)} <span class="sp-cue-n">${r.tokenIndices.length}</span></button>`,
        ).join("")}
        ${analysis.caseGroups.map((g) =>
          `<button type="button" class="sp-cue sp-cue-case" data-sp-filter-case="${esc(g.code)}" aria-pressed="false">${esc(g.label)} <span class="sp-cue-n">${g.tokenIndices.length}</span></button>`,
        ).join("")}
        ${analysis.tokens.some((t) => t.agreeWith.length > 0)
          ? `<span class="sp-cue-hint muted">Tap or hover a word or case to link agreeing words</span>`
          : ""}
      </div>`
    : "";

  const rowsHtml = `<ol class="sp-rows">${analysis.tokens.map((t) =>
    renderSpanTokenRow(t, readerId, pack, breakdown.vocabStatuses, dirAttr, collectionQuery, interactiveWords),
  ).join("")}</ol>`;

  if (breakdownOnly) {
    return `<div class="sp-panel sp-panel-compact">${stripHtml}${cuesHtml}${rowsHtml}</div>`;
  }

  const trHtml = breakdown.translation
    ? renderRowTranslation(breakdown.translation, { cls: "sp-tr", ref: breakdown.translationRef, collapse: veilTranslation })
    : "";

  let actionsHtml: string;
  if (!highlight) {
    actionsHtml = `<div class="sp-save-bar">
      <button type="button" class="sp-save-btn" data-hl-save>Save phrase</button>
      <label class="sp-review-opt"><input type="checkbox" data-hl-add-review${addToReview ? " checked" : ""}> Add to review</label>
      <button type="button" class="text-action muted-action sp-discard-btn" data-hl-discard>Discard</button>
      <p class="sp-save-hint muted">Unchecked: saved in the text and notebook, but not scheduled for review.</p>
    </div>`;
  } else {
    actionsHtml = renderHighlightControls(highlight, knownTags);
  }

  return `<div class="sp-panel">${adjustHtml}${actionsHtml}${stripHtml}${cuesHtml}${rowsHtml}${trHtml}</div>`;
}

/**
 * Wires interactive role, case, and agreement highlighting inside any rendered `.sp-panel`
 * (shared by reader Scholia and Review card backs).
 */
export function wireSpanStructureInteractions(container: HTMLElement): void {
  const panel = container.querySelector<HTMLElement>(".sp-panel");
  if (!panel) return;
  const stripToks = [...panel.querySelectorAll<HTMLElement>(".sp-tok[data-sp-idx]")];
  const rowItems = [...panel.querySelectorAll<HTMLElement>(".sp-row[data-sp-idx]")];
  const roleBtns = [...panel.querySelectorAll<HTMLButtonElement>("[data-sp-filter-role]")];
  const caseBtns = [...panel.querySelectorAll<HTMLButtonElement>("[data-sp-filter-case]")];

  type FocusCue = { kind: "role"; value: string } | { kind: "case"; value: string } | { kind: "tok"; index: number } | null;
  let pinned: FocusCue = null;
  let hovered: FocusCue = null;

  const applyHighlight = () => {
    const active = hovered ?? pinned;
    roleBtns.forEach((b) => b.setAttribute("aria-pressed", String(pinned?.kind === "role" && pinned.value === b.dataset.spFilterRole)));
    caseBtns.forEach((b) => b.setAttribute("aria-pressed", String(pinned?.kind === "case" && pinned.value === b.dataset.spFilterCase)));

    if (!active) {
      panel.classList.remove("has-focus-cue");
      for (const el of [...stripToks, ...rowItems]) {
        el.classList.remove("is-cue-match", "is-cue-anchor");
      }
      return;
    }

    const matched = new Set<number>();
    let anchor = -1;
    if (active.kind === "role") {
      for (const t of stripToks) {
        if (t.dataset.spRole === active.value) matched.add(Number(t.dataset.spIdx));
      }
    } else if (active.kind === "case") {
      for (const t of stripToks) {
        if ((t.dataset.spCases ?? "").split(" ").includes(active.value)) matched.add(Number(t.dataset.spIdx));
      }
    } else {
      anchor = active.index;
      matched.add(anchor);
      const tok = stripToks[anchor];
      for (const s of (tok?.dataset.spAgree ?? "").split(" ")) {
        if (s) matched.add(Number(s));
      }
    }

    panel.classList.add("has-focus-cue");
    for (const el of [...stripToks, ...rowItems]) {
      const idx = Number(el.dataset.spIdx);
      el.classList.toggle("is-cue-match", matched.has(idx));
      el.classList.toggle("is-cue-anchor", idx === anchor);
    }
  };

  for (const btn of roleBtns) {
    const val = btn.dataset.spFilterRole!;
    btn.addEventListener("click", () => {
      hovered = null;
      pinned = pinned?.kind === "role" && pinned.value === val ? null : { kind: "role", value: val };
      applyHighlight();
    });
    btn.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; hovered = { kind: "role", value: val }; applyHighlight(); });
    btn.addEventListener("pointerleave", (e) => { if (e.pointerType !== "mouse") return; hovered = null; applyHighlight(); });
  }
  for (const btn of caseBtns) {
    const val = btn.dataset.spFilterCase!;
    btn.addEventListener("click", () => {
      hovered = null;
      pinned = pinned?.kind === "case" && pinned.value === val ? null : { kind: "case", value: val };
      applyHighlight();
    });
    btn.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; hovered = { kind: "case", value: val }; applyHighlight(); });
    btn.addEventListener("pointerleave", (e) => { if (e.pointerType !== "mouse") return; hovered = null; applyHighlight(); });
  }
  for (const tok of stripToks) {
    const index = Number(tok.dataset.spIdx);
    tok.addEventListener("click", () => {
      hovered = null;
      pinned = pinned?.kind === "tok" && pinned.index === index ? null : { kind: "tok", index };
      applyHighlight();
    });
    tok.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; hovered = { kind: "tok", index }; applyHighlight(); });
    tok.addEventListener("pointerleave", (e) => { if (e.pointerType !== "mouse") return; hovered = null; applyHighlight(); });
  }
}
