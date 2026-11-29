// Pure HTML renderers for the offline-first web shell, built on src/lib/entry-html.ts, src/lib/morph.ts and
// src/lib/paradigm.ts.
import type { Piece, SourceUnit, TextUnit } from "../../scripts/core/types";
import type { LanguagePack } from "../../src/lang/types";
import type { DictHit } from "../../src/lib/dict";
import { dictionaryHtmlFor } from "../../src/lib/entry-html";
import { renderReadingsHtml as renderSharedReadingsHtml } from "../../src/lib/morph";
import type { PackedSiteMeta } from "../../src/lib/pack-codec";
import { selectParadigm, type Paradigm } from "../../src/lib/paradigm";
import type { WorkInfo } from "../../src/sites/types";
import type { AnalysisSummary, DecodedRow, SavedCardRecord, VocabStateRecord } from "./protocol";
import { VOCAB_FAMILIAR, VOCAB_KNOWN, VOCAB_LABELS, VOCAB_LEARNING, VOCAB_NEW, type VocabStatus } from "./study";

export const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1e6).toFixed(2)} MB`;
}

// ---------------------------------------------------------------------------------------------------------------
// Reading view row rendering

const HEMISTICH_BREAK = /\s*\.\.\.\s*/g;
// Each hemistich is a .hemi box, so a couplet too long for the column wraps between its halves, not inside one.
const HEMISTICH_GAP = '</span><span class="hem"> </span><span class="hemi">';

const speakerCue = (u: Pick<SourceUnit, "speaker">): string =>
  u.speaker ? `<span class="speaker">${esc(u.speaker)}</span> ` : "";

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
  tokCursor: { idx: number },
  analyses: Readonly<Record<number, AnalysisSummary>>,
  vocabStatuses: Readonly<Record<number, VocabStatus>>,
): string {
  const renderPieces = (line: Piece[], textFn: (s: string) => string): string =>
    line.map((p) => {
      if (typeof p === "string") return textFn(p);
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

  if (u.kind === "head") {
    const label = u.label && listed ? `<span class="chap">${esc(u.label)}</span> ` : "";
    return `<h3 class="rubric">${label}${u.lines.map(pieces).join(" ")}</h3>`;
  }
  if (u.kind === "prose") {
    return `<p class="prose">${speakerCue(u)}${u.lines.map(pieces).join(" ")}</p>`;
  }
  const label = u.label && !isRedundantStanzaLabel(u.label, rowCite, labeledStanzaCount)
    ? `<span class="slabel">${esc(u.label)}</span>`
    : "";
  // Verse of two hemistichs (Arabic, Persian): the halves of a line stand apart, numbered or not.
  const line = (l: Piece[]): string => u.hemistichs ? `<span class="hemi">${renderPieces(l, (s) => esc(s).replace(HEMISTICH_BREAK, HEMISTICH_GAP))}</span>` : pieces(l);
  if (u.firstLine !== undefined) {
    const first = u.firstLine;
    return `<div class="stanza stichic">${label}${u.lines.map((l, i) => {
      const n = first + i;
      const dupGutter = i === 0 && (rowCite === String(n) || rowCite.endsWith(`.${n}`));
      return `<div class="l" data-n="${n}">${n % 5 || dupGutter ? "" : `<span class="lnum" aria-hidden="true">${n}</span>`}${line(l)}</div>`;
    }).join("")}</div>`;
  }
  if (u.hemistichs) return `<div class="stanza stichic">${label}${u.lines.map((l) => `<div class="l">${line(l)}</div>`).join("")}</div>`;
  return `<div class="stanza">${label}${u.lines.map((l) => `<div class="l">${pieces(l)}</div>`).join("")}</div>`;
}

const plainTrText = (s: string): string =>
  esc(s).replace(/ \| /g, '<span class="cz" aria-hidden="true"></span>');

function renderTextUnit(u: Omit<TextUnit, "key">, rowCite: string, labeledStanzaCount: number): string {
  const notes = (u.notes ?? [])
    .map((k) => `<button class="note-btn" type="button" data-note="${esc(k)}" title="Translator’s note">n</button>`)
    .join("");
  if (u.kind === "head") {
    const label = u.label ? `<span class="chap">${esc(u.label)}</span>` : "";
    const text = u.lines.map(plainTrText).join(" ");
    return `<h3 class="rubric">${label}${label && text ? " " : ""}${text}${notes}</h3>`;
  }
  if (u.kind === "prose") {
    return `<p class="prose">${speakerCue(u)}${u.lines.map(plainTrText).join(" ")}${notes}</p>`;
  }
  const label = u.label && !isRedundantStanzaLabel(u.label, rowCite, labeledStanzaCount)
    ? `<span class="slabel">${esc(u.label)}</span>`
    : "";
  return `<div class="${u.stichic ? "stanza stichic" : "stanza"}">${label}${u.lines.map((l, i) =>
    `<div class="l">${i ? "" : speakerCue(u)}${plainTrText(l)}</div>`).join("")}${notes}</div>`;
}

export function renderRowHtml(
  row: DecodedRow,
  site: PackedSiteMeta,
  pack: LanguagePack,
  activeSideIds: readonly string[],
  analyses: Readonly<Record<number, AnalysisSummary>>,
  vocabStatuses: Readonly<Record<number, VocabStatus>>,
  bookmarked: boolean,
  work: Pick<WorkInfo, "levels" | "paragraphMarks">,
): string {
  const listed = work.levels.some((l) => l.list);
  const rowCls = work.paragraphMarks && !row.continues ? "row para" : "row";
  const tokCursor = { idx: 0 };
  const trSides = site.sides.filter((s) => s.role === "translation");
  const cols: string[] = [];

  for (const side of site.sides) {
    if (!activeSideIds.includes(side.id)) continue;
    if (side.role === "source") {
      const srcLabeled = row.sourceUnits.filter((u) => u.kind === "stanza" && u.label).length;
      const inner = row.sourceUnits.map((u) => renderSourceUnit(u, listed, row.cite, srcLabeled, tokCursor, analyses, vocabStatuses)).join("");
      cols.push(`<div class="col source" data-side="${esc(side.id)}" lang="${esc(pack.code)}">${inner}</div>`);
    } else {
      const trIdx = trSides.findIndex((s) => s.id === side.id);
      const units = row.translationSides[trIdx] ?? [];
      const trLabeled = units.filter((u) => u.kind === "stanza" && u.label).length;
      const dirAttr = pack.dir ? ' dir="ltr"' : "";
      const langAttr = side.lang ? ` lang="${esc(side.lang)}"` : "";
      const inner = units.map((u) => renderTextUnit(u, row.cite, trLabeled)).join("");
      cols.push(`<div class="col translation" data-side="${esc(side.id)}"${langAttr}${dirAttr}>${inner}</div>`);
    }
  }

  const bmCls = bookmarked ? "bm-btn is-saved" : "bm-btn";
  return `<section class="${rowCls}" data-cite="${esc(row.cite)}" data-ord="${row.ord}">
    <div class="row-gutter no-print">
      <a class="cite" href="#" data-cite-copy="${esc(row.cite)}" title="Copy link to passage ${esc(row.cite)}">${esc(row.cite)}</a>
      <div class="row-actions">
        <button class="${bmCls}" type="button" data-bm="${esc(row.cite)}" title="${bookmarked ? "Remove bookmark" : "Bookmark passage"}" aria-pressed="${bookmarked}">${bookmarked ? "★" : "☆"}</button>
        <button class="mark-known-btn" type="button" data-mark-known="${esc(row.cite)}" title="Mark untouched words in this passage known (k)">✓</button>
      </div>
    </div>
    ${cols.join("")}
  </section>`;
}

// ---------------------------------------------------------------------------------------------------------------
// Word panel rendering (morphology, vocab status bar, review card capture, paradigms, dictionaries)

export function renderReadingsHtml(readings: readonly AnalysisSummary[], pack: LanguagePack): string {
  return renderSharedReadingsHtml(readings.map((r) => r.morph), (morph) => pack.describeMorph(morph));
}

export function renderVocabStatusBar(
  langCode: string,
  lemma: string,
  homograph: string,
  lemmaId: number,
  current: VocabStatus,
): string {
  const levels: VocabStatus[] = [VOCAB_NEW, VOCAB_LEARNING, VOCAB_FAMILIAR, VOCAB_KNOWN];
  return `<div class="vocab-pills" role="group" aria-label="Word familiarity" data-lang="${esc(langCode)}" data-lemma="${esc(lemma)}" data-homograph="${esc(homograph)}" data-lemma-id="${lemmaId}">`
    + levels.map((st) =>
      `<button type="button" class="vpill vpill-${st}" data-set-status="${st}" aria-pressed="${st === current}">${VOCAB_LABELS[st]}</button>`,
    ).join("")
    + `</div>`;
}

export interface WordPanelRenderInput {
  readerId: string;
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
}

export function renderWordPanelBody(input: WordPanelRenderInput): string {
  const { readerId, workSlug, cite, tokIdx, word, contextGloss, site, pack, analyses, dicts, partDicts, paradigms, vocab, cards } = input;
  const glossHtml = contextGloss ? `<p lang="en"><strong>In context:</strong> ${esc(contextGloss)}</p>` : "";
  if (!analyses.length) {
    const q = encodeURIComponent(word);
    return glossHtml + `<p class="wp-empty">No analysis is available for this form.</p>`
      + `<p><a href="#/${esc(readerId)}/lexicon?q=${q}">Search the lexicon</a> · <a href="#/${esc(readerId)}/search?q=${q}">Find other passages</a></p>`;
  }

  const grouped = new Map<string, AnalysisSummary[]>();
  for (const item of analyses) {
    const key = `${item.lemma}\t${pack.describeMorph(item.morph).pos}`;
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
  const partsMap = new Map<string, DictHit | undefined>(Object.entries(partDicts).map(([k, v]) => [k, v ?? undefined]));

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
    const paradigm = tables && selectParadigm(paradigms[first.lemma] ?? [], first.lemma, tables.kind(first.morph, first.lemma));
    const props = paradigm?.label
      ? [...new Set(readings.flatMap((r) => pack.describeMorph(r.morph, { tableLabel: paradigm.label }).props))]
      : [...new Set(morphs.flatMap((m) => m.props))];

    const paradigmHtml = tables && paradigm
      ? `<details class="paradigm-details"${i === 0 ? " open" : ""}><summary>${tables.heading(paradigm.kind)}</summary>`
        + tables.html(paradigm, {
          id: `word-paradigm-${i}`,
          highlight: readings.flatMap((r) => tables.cells(r.morph, r.lemma)),
          form: enclitic ? undefined : (words.length === 1 ? words[0]! : word),
        })
        + "</details>"
      : "";

    const dictHtml = dictionaryHtmlFor(pack, hit, {
      lemma: first.lemma,
      morph: first.morph,
      work: workSlug,
      parts: partsMap,
      properNoun: first.src === "n",
      citeHref: (w, c) => `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(w)}?cite=${encodeURIComponent(c)}`,
    });
    const dictBlock = i > 0 && candidates && !enclitic
      ? `<details class="candidate-dictionary"><summary>Dictionary</summary><div class="dict">${dictHtml}</div></details>`
      : `<div class="dict">${dictHtml}</div>`;

    const savedHere = cards.find((c) => c.lemma === first.lemma && c.homograph === first.homograph && c.corpusId === readerId && c.workSlug === workSlug && c.cite === cite && c.tokIdx === tokIdx);
    const totalCards = cards.filter((c) => c.lemma === first.lemma && c.homograph === first.homograph).length;
    const otherCards = savedHere ? Math.max(0, totalCards - 1) : totalCards;
    const cardBtn = `<button type="button" class="card-save-btn${savedHere ? " is-saved" : ""}" data-save-card="${i}" `
      + `${savedHere ? `data-card-id="${savedHere.id}" ` : ""}`
      + `data-other-cards="${otherCards}" data-lemma-id="${first.lemmaId}" `
      + `data-lemma="${esc(first.lemma)}" data-homograph="${esc(first.homograph)}" data-morph="${esc(first.morph)}" `
      + `data-cite="${esc(cite)}" data-tok="${tokIdx}" aria-pressed="${Boolean(savedHere)}">`
      + `${savedHere ? "✓ Saved" : "Save passage"}${otherCards > 0 && !savedHere ? ` (${otherCards})` : ""}</button>`;

    const lemmaHref = `#/${esc(readerId)}/lemma/${first.lemmaId}`;
    const readingTag = hit?.reading ? ` <span class="reading">${esc(hit.reading)}</span>` : "";
    const seg = words.length ? `<div class="seg" lang="${esc(pack.code)}">${esc(words.join(" / "))}</div>` : "";
    const occurs = first.count
      ? `<div class="meta">${first.count.toLocaleString("en")} occurrence${first.count === 1 ? "" : "s"} · `
        + `<a href="${lemmaHref}">concordance</a>`
        + (lookups > 0 ? ` · looked up ${lookups}×` : "")
        + `</div>`
      : (lookups > 0 ? `<div class="meta">looked up ${lookups}×</div>` : "");

    return `<div class="an" data-i="${i}">
      ${seg}<div><span class="lemma" lang="${esc(pack.code)}"><a href="${lemmaHref}">${esc(first.lemma)}</a></span>${readingTag} <span class="pos">${esc(pos)}</span>${site.sourceNotes[first.src] ?? ""}</div>
      ${renderReadingsHtml(readings, pack)}
      ${props.length ? `<div class="props">${esc(props.join(" · "))}</div>` : ""}
      ${occurs}
      <div class="wp-learn-bar">
        ${renderVocabStatusBar(pack.code, first.lemma, first.homograph, first.lemmaId, status)}
        ${cardBtn}
      </div>
      ${paradigmHtml}
      ${dictBlock}
    </div>`;
  });

  const note = enclitic
    ? `<p class="props">This written form combines ${combined} grammatical words.</p>`
    : candidates
      ? `<p class="props">Possible analyses (the edition does not annotate this word):</p>`
      : "";

  return glossHtml + note + blocks.join("");
}
