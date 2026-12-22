// Critical-edition Reading Desk: facing text (Parallel / Veil / Source) above the Scholia apparatus.
// The work's contents open as a drawer from the running line.
import { formatCite, formatSectionCite, isBareCite } from "../../../src/lib/cite";
import { CITED_BY, type CitedBy } from "../../../src/lib/citelinks";
import { readerHasForms, renderTopbar, setRunningCite, syncReadingBar, wireTopbar } from "../chrome";
import { db } from "../db.client";
import {
  choiceBytes,
  editionChoices,
  editionLabel,
  installChoice,
  isComparable,
  ownBook,
  progressText,
  refsInEdition,
  type Edition,
  type EditionChoice,
  type EditionRef,
} from "../editions";
import { linkCitations, markCited } from "../citations";
import { mountGuideStrip } from "../guides";
import {
  decorateManuscriptText,
  ensureManuscriptCss,
  hasManuscript,
  manuscriptHeading,
  renderExplicitTailpiece,
  renderManuscriptDivider,
  renderOpeningWitness,
  wireManuscriptInteractions,
  type PageScan,
} from "../manuscript";
import type { ViewHost } from "../view-host";
import { activeDisplayScript, applyDisplayScript, loadLanguagePack, readOriginalText } from "../packs";
import {
  citedCopy,
  formatSpanCite,
  MAX_HIGHLIGHT_ROWS,
  MAX_HIGHLIGHT_TOKENS,
  normalizeTags,
  tokenInSpan,
  type HighlightReviewState,
} from "../highlights";
import { selectedTranslation, translationRanges } from "./reader-translation";
import type {
  AnalysisSummary,
  CardKind,
  EditionPassage,
  HighlightRecord,
  SavedCardRecord,
  SectionVocab,
  SpanBreakdownData,
  WordLookupResult,
  WordPlace,
  WorkHighlightRecord,
} from "../protocol";
import {
  applyReadingAid,
  cardButtonLabel,
  esc,
  escInlineHtml,
  formatBytes,
  formatDueDate,
  formatHighlightReviewMeta,
  grammarChipTitle,
  grammarInventoryGroups,
  isRowVocalized,
  originalTokenText,
  renderEditionCell,
  renderGrammarActionLinks,
  renderPassageEditions,
  renderRowHtml,
  renderOutlineItems,
  renderSectionVocabBody,
  renderSpanBreakdownBody,
  renderTagChipsHtml,
  renderTranslationPhrase,
  renderWordPanelBody,
  renderWordPanelNoteRow,
  resolveTokenAid,
  statusDotTitle,
  wireSpanStructureInteractions,
  type EditionBlock,
  type EditionSection,
} from "../render";
import {
  appState,
  findCatalogReader,
  getHighlightsVisible,
  getLearnOnRepeatLookup,
  getMarksEnabled,
  getReadingAid,
  getReadingMode,
  packIdForReader,
  readStorage,
  readerCrumbs,
  setHighlightsVisible,
  setMarksEnabled,
  setReadingMode,
  toast,
  watchWorkEnd,
  wireReadingScroll,
  writeStorage,
  type ReadingAidMode,
  type ReadingMode,
} from "../state";
import {
  createGrammarMatcher,
  isRtlLang,
  learningGrammarKeys,
  nextVocabStatus,
  scriptLangForText,
  truncateAtWord,
  VOCAB_KNOWN,
  VOCAB_LABELS,
  VOCAB_LEARNING,
  VOCAB_NEW,
  vocabCycleHint,
  type VocabStatus,
} from "../study";

const CHUNK_SIZE = 45;
const PASSAGE_JUMP_CHARS = 360;
/** Reading behind the saved place this long, and a screen onward, moves it back. */
const SETTLE_MS = 60_000;
const UNANNOTATED_SKIP = ".w, .speaker, .slabel, .lnum, .chap, .prose-label, .note-btn, .hl-btn, .source-notes, .hist-fig-btn";

/** Punctuation that closes on the word before it ("," "·" "׃" "。" "”"), not dashes or opening marks. */
const CLOSING_PUNCTUATION = /^[\p{Po}\p{Pe}\p{Pf}]+/u;

/** Puts `el` after `word` and the closing punctuation that follows it, so the two are never parted. */
function insertAfterClosingPunctuation(word: HTMLElement, el: HTMLElement): void {
  const next = word.nextSibling;
  const run = next instanceof Text ? CLOSING_PUNCTUATION.exec(next.data)?.[0] : undefined;
  if (!(next instanceof Text) || !run) {
    word.after(el);
    return;
  }
  if (run.length < next.length) next.splitText(run.length);
  next.after(el);
}

/**
 * What is on the reading line: its citation, down to the line in numbered verse, and how far the top of that row or
 * line is from it. `line` is 0 where the row itself is cited.
 */
interface ReadingPlace {
  row: HTMLElement;
  cite: string;
  ord: number;
  line: number;
  offset: number;
}

/** A line's own citation ("1.245"); the row's for its first line, which its citation names, or for no line. */
function lineCiteOf(row: HTMLElement, line: HTMLElement | null): string {
  const cite = row.dataset.cite!;
  if (!line || line === row.querySelector(".l[data-n]")) return cite;
  return cite.replace(/[^.]*$/, line.dataset.n!);
}

/** The citation of a row's last numbered line, to which its translation runs. */
function lastLineCite(row: HTMLElement): string {
  return lineCiteOf(row, [...row.querySelectorAll<HTMLElement>(".col.source .l[data-n]")].at(-1) ?? null);
}

/** The last numbered line of `row` that starts at or above `y`. */
function lineAt(row: HTMLElement, y: number): HTMLElement | null {
  const lines = row.querySelectorAll<HTMLElement>(".col.source .l[data-n]");
  let lo = 0;
  let hi = lines.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid]!.getBoundingClientRect().top <= y) lo = mid + 1;
    else hi = mid;
  }
  return lines[lo - 1] ?? null;
}

/** Page furniture a quotation leaves out: line and stanza numbers, note calls, phrase markers and reading aids. */
const QUOTE_SKIP = ".lnum, .slabel, .note-btn, .source-notes, .hl-end, .col-head, .hist-fig-btn, .ed-cite, .ed-covers, .ed-none, rt";

/**
 * The text `range` selects within `cols`, line by line as printed and without the page furniture, with the first and
 * last text nodes it took.
 */
function quoteRange(range: Range, cols: Iterable<Element>): { text: string; first?: Node; last?: Node } {
  let text = "";
  let first: Node | undefined;
  let last: Node | undefined;
  const endLine = () => {
    if (text && !text.endsWith("\n")) text += "\n";
  };
  const visit = (node: Node) => {
    if (!range.intersectsNode(node)) return;
    if (node instanceof Text) {
      const from = node === range.startContainer ? range.startOffset : 0;
      const part = node.data.slice(from, node === range.endContainer ? range.endOffset : node.length);
      if (part.trim()) {
        first ??= node;
        last = node;
      }
      text += part;
    } else if (node instanceof Element && !node.matches(QUOTE_SKIP)) {
      const block = node.matches(".col, .stanza, .l, .prose, .rubric, .ed-verse, br");
      if (block) endLine();
      node.childNodes.forEach(visit);
      if (block) endLine();
    }
  };
  for (const col of cols) visit(col);
  return { text: text.replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").trim(), first, last };
}

/** Wraps the first whole-word occurrence of `word` in the row's translation in a `<mark>`. */
function markInTranslation(row: HTMLElement, word: string): HTMLElement | null {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const whole = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${escaped}(?![\\p{L}\\p{M}\\p{N}])`, "u");
  for (const col of row.querySelectorAll(".col.translation")) {
    const walker = document.createTreeWalker(col, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      const hit = whole.exec(node.data);
      if (!hit || node.parentElement!.closest(".note-btn, .col-head, .slabel")) continue;
      const range = document.createRange();
      range.setStart(node, hit.index);
      range.setEnd(node, hit.index + word.length);
      const mark = document.createElement("mark");
      range.surroundContents(mark);
      return mark;
    }
  }
  return null;
}

/** A note printed in its own language and in English: side by side, or one at a time on a narrow screen. */
function setUpNotePanel(body: HTMLElement, fromOriginal: boolean): void {
  const note = body.querySelector<HTMLElement>(".wp-note");
  if (!note) return;
  const [original, english, ...more] = note.children as HTMLCollectionOf<HTMLElement>;
  const lang = original?.lang;
  let tools = "";
  if (lang && english && !more.length && english.lang !== lang) {
    note.classList.add("is-pair");
    note.dataset.show = fromOriginal ? "original" : "translation";
    const name = new Intl.DisplayNames("en", { type: "language" }).of(lang)!;
    tools += `<span class="note-langs" role="group" aria-label="Note language">
      <button type="button" class="text-action" data-note-show="original" aria-pressed="${fromOriginal}">${esc(name)}</button>
      <button type="button" class="text-action" data-note-show="translation" aria-pressed="${!fromOriginal}">English</button>
    </span>`;
  }
  if (tools || body.scrollHeight > body.clientHeight) {
    note.insertAdjacentHTML("beforebegin",
      `<div class="note-tools">${tools}<button type="button" class="text-action" data-note-full aria-pressed="false">Full height</button></div>`);
  }
}

/** Names a saved phrase's end marker for hover and screen readers: its note, else a plain label. */
function labelPhraseMarker(btn: HTMLElement, note: string | null | undefined): void {
  const preview = note ? truncateAtWord(note, 64, 1).text : "Saved phrase";
  btn.title = preview;
  btn.setAttribute("aria-label", `Open phrase: ${preview}`);
}

interface CssHighlightRegistry {
  set(name: string, highlight: unknown): void;
  delete(name: string): boolean;
}

function getCssHighlights(): { registry: CssHighlightRegistry; HighlightCtor: new (...ranges: Range[]) => unknown } | null {
  const g = globalThis as { CSS?: { highlights?: CssHighlightRegistry }; Highlight?: new (...ranges: Range[]) => unknown };
  return g.CSS?.highlights && typeof g.Highlight === "function"
    ? { registry: g.CSS.highlights, HighlightCtor: g.Highlight }
    : null;
}

/** Finds a natural local clause/line span around a tapped word token inside its row (for handle-free mobile expansion). */
function expandClauseAroundToken(rowEl: HTMLElement, tokIdx: number): { startTok: number; endTok: number } {
  const srcCol = rowEl.querySelector<HTMLElement>(".col.source");
  if (!srcCol) return { startTok: tokIdx, endTok: tokIdx };
  const target = srcCol.querySelector<HTMLElement>(`.w[data-t="${tokIdx}"]`);
  if (!target) return { startTok: tokIdx, endTok: tokIdx };
  const block = target.closest<HTMLElement>(".l, .prose, .rubric") ?? srcCol;
  const words = [...block.querySelectorAll<HTMLElement>(".w[data-t]")];
  const pos = words.indexOf(target);
  if (pos < 0) return { startTok: tokIdx, endTok: tokIdx };

  const SENT_END = /[.!?;:·؟؛。！？]/;
  const textBetween = (a: HTMLElement, b: HTMLElement): string => {
    const r = document.createRange();
    r.setStartAfter(a);
    r.setEndBefore(b);
    return r.toString();
  };

  let lo = pos;
  while (lo > 0 && pos - lo < 6) {
    if (SENT_END.test(textBetween(words[lo - 1]!, words[lo]!))) break;
    lo--;
  }
  let hi = pos;
  while (hi < words.length - 1 && hi - lo + 1 < 12) {
    if (SENT_END.test(textBetween(words[hi]!, words[hi + 1]!))) break;
    hi++;
  }
  return {
    startTok: Number(words[lo]!.dataset.t ?? tokIdx),
    endTok: Number(words[hi]!.dataset.t ?? tokIdx),
  };
}

/** True when a click target inside `.col.source` sits on plain, unannotated letter text. */
function clickedUnannotatedWord(target: HTMLElement, srcCol: HTMLElement, x: number, y: number): boolean {
  const block = target.closest<HTMLElement>(".prose, .l, .rubric");
  if (!block || !srcCol.contains(block)) return false;
  const doc = document as Document & {
    caretPositionFromPoint?: (px: number, py: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (px: number, py: number) => Range | null;
  };
  let node: Node | null = null;
  let offset = 0;
  const pos = doc.caretPositionFromPoint?.(x, y);
  if (pos) {
    node = pos.offsetNode;
    offset = pos.offset;
  } else {
    const range = doc.caretRangeFromPoint?.(x, y);
    if (range) {
      node = range.startContainer;
      offset = range.startOffset;
    }
  }
  if (node) {
    if (node.nodeType !== Node.TEXT_NODE) return false;
    if (node.parentElement?.closest(UNANNOTATED_SKIP)) return false;
    const text = node.textContent ?? "";
    const ch = text[offset] ?? "";
    const prev = text[offset - 1] ?? "";
    return /\p{L}/u.test(ch) || /\p{L}/u.test(prev);
  }
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const t = walker.currentNode as Text;
    if (t.parentElement?.closest(UNANNOTATED_SKIP)) continue;
    if (/\p{L}{2,}/u.test(t.data)) return true;
  }
  return false;
}

export async function renderWorkView(
  host: ViewHost,
  readerId: string,
  slug: string,
  targetCite?: string,
  targetWord?: string,
  targetHighlightId?: string,
  targetNote?: string,
): Promise<() => void> {
  const { root } = host;
  const packId = packIdForReader(readerId);
  const [meta, inventory] = await Promise.all([
    db.call("getWorkMeta", { readerId, packId, slug }),
    db.call("getGrammarInventory", { readerId }),
  ]);
  const pack = await loadLanguagePack(packId || meta.langCode);

  // The work's own collection may wear an edition of its own that the route did not know of (no catalogue).
  await ensureManuscriptCss(readerId, meta.work.collection);
  const isManuscriptReader = hasManuscript(readerId, meta.work.collection);

  const activeSideIds = meta.activeSideIds;
  const hasTranslation = activeSideIds.length > 1;
  const collection = meta.site.collections.find((c) => c.id === meta.work.collection);
  const siblings = meta.works.filter((w) => w.collection === meta.work.collection);
  const workIndex = meta.works.findIndex((w) => w.slug === slug);
  const prevWork = meta.works[workIndex - 1];
  const nextWork = meta.works[workIndex + 1];
  const hasOutline = meta.outline.length > 0 || siblings.length > 1;

  let readingMode: ReadingMode = hasTranslation ? getReadingMode() : "source";
  let readingAid: ReadingAidMode = !meta.work.unvocalized && pack.readingAid?.modes.length
    ? getReadingAid(pack.code, pack.readingAid)
    : "off";
  let marksOn = getMarksEnabled();
  let highlightsOn = getHighlightsVisible();
  let scholiaOpen = false;
  /** What the open scholia panel shows, so a script toggle re-inspects the active word or phrase. */
  let scholiaMode: "closed" | "word" | "span" | "note" | "prep" | "editions" = "closed";

  /** Body classes of the page: set with the markup on commit, then toggled as the reader changes layout or Marks. */
  const bodyFlags = (): Record<string, boolean> => ({
    "mode-veil": hasTranslation && readingMode === "veil",
    "mode-source": !hasTranslation || readingMode === "source",
    "marks-on": marksOn,
  });
  const syncBodyClasses = () => {
    for (const [name, on] of Object.entries(bodyFlags())) document.body.classList.toggle(name, on);
  };

  // A phrase whose words are no longer in the text has no position to paint or open.
  let workHighlights: WorkHighlightRecord[] = meta.highlights.filter((h) => h.placed);
  const initialHighlight = targetHighlightId ? workHighlights.find((h) => h.id === targetHighlightId) : undefined;
  const effectiveTargetCite = targetCite ?? initialHighlight?.startCite;
  // Set by this view on the history entry it left: Back and reload return to where the page was.
  // `saved` is the work's saved place as it stood then.
  const kept = (history.state as { place?: { cite: string; offset?: number; held: boolean; saved?: string | null } } | null)?.place;
  const restore = kept && kept.cite === targetCite ? kept : undefined;
  const savedCite = meta.progress?.lastCite;

  // Keep the requested citation distinct from the row that contains it.
  const [initialTarget, savedAt, citedNote] = await Promise.all([
    effectiveTargetCite ? db.call("findRowOrd", { readerId, slug, cite: effectiveTargetCite }) : null,
    savedCite ? db.call("findRowOrd", { readerId, slug, cite: savedCite }) : null,
    db.call("getNote", { readerId, workSlug: slug, key: CITED_BY }),
  ]);
  /** What other texts' notes cite in this work, by row. */
  const citedBy: Record<string, CitedBy[]> = citedNote ? JSON.parse(citedNote) : {};
  const openAt = effectiveTargetCite ? initialTarget : savedAt;
  const startOrd = openAt ? Math.max(0, openAt.ord - 6) : 0;
  const initialChunk = await db.call("getWorkRows", { readerId, slug, startOrd, limit: CHUNK_SIZE });
  const catalogReader = findCatalogReader(readerId);
  const catalogCol = catalogReader?.collections?.find((c) => c.id === meta.work.collection);
  let workHasLemmas = Object.keys(initialChunk.analyses).length > 0;
  if (!workHasLemmas && catalogCol?.lemmas !== 0 && catalogReader?.lemmas !== 0) {
    const cov = await db.call("getWorkCoverage", { readerId, workSlug: slug, includePassages: false });
    workHasLemmas = (cov[0]?.uniqueLemmas ?? 0) > 0;
  }

  // Another edition of the text: beside the original in the translation's place, and verse by verse in the panel.
  const editions = editionChoices(readerId, slug);
  // Only an English column gives way: the Tafhīm's facing column already holds its other edition.
  const showChoice = editions.length > 0
    && meta.site.sides.some((s) => s.role === "translation" && s.lang === "en" && activeSideIds.includes(s.id));
  const besideKey = `${readerId}-beside`;
  let beside = showChoice ? editions.find((c) => c.label === readStorage(besideKey) && !choiceBytes(c)) ?? null : null;
  const joinedInto = new Map<string, string[]>();
  for (const [verse, row] of Object.entries(meta.work.joined ?? {})) joinedInto.set(row, [...(joinedInto.get(row) ?? []), verse]);
  const versesOf = (cite: string) => [cite, ...(joinedInto.get(cite) ?? [])];
  /** The script, language and direction another reader's text is set in. */
  const typeOf = async (otherId: string) => {
    const other = await loadLanguagePack(packIdForReader(otherId));
    const script = activeDisplayScript(otherId, other);
    return {
      lang: script?.tag ?? other.code,
      dir: other.dir === "rtl" || isRtlLang(other.code) ? "rtl" as const : "ltr" as const,
      show: (line: string) => script ? script.convert(line) : line,
    };
  };
  /** Each ref's row in its edition, or null where the edition has none; one call per work. */
  const readRefs = async (refs: readonly EditionRef[]) => {
    const wanted = new Map<Edition, Set<string>>();
    for (const { edition, cite } of refs) {
      const cites = wanted.get(edition);
      if (cites) cites.add(cite);
      else wanted.set(edition, new Set([cite]));
    }
    const texts = new Map<string, EditionPassage | null>();
    await Promise.all([...wanted].map(async ([{ readerId: otherId, slug: otherSlug }, set]) => {
      const cites = [...set];
      const passages = await db.call("getPassages", { readerId: otherId, slug: otherSlug, cites });
      cites.forEach((cite, i) => texts.set(`${otherSlug}\0${cite}`, passages[i]!));
    }));
    return (ref: EditionRef) => texts.get(`${ref.edition.slug}\0${ref.cite}`)!;
  };
  /** What the edition beside holds for each loaded row, by citation; null for a row it does not number. */
  const besideRows = new Map<string, { ref: EditionRef; passage: EditionPassage | null }[] | null>();
  let besideType: Awaited<ReturnType<typeof typeOf>>;
  /** Reads these rows in the edition beside, again if the choice changes meanwhile. */
  const readBeside = async (cites: readonly string[]) => {
    let choice: EditionChoice | null;
    do {
      choice = beside;
      if (!choice) return;
      const rows = cites.map((cite) => ({
        cite,
        refs: isComparable(readerId, cite) ? refsInEdition(readerId, slug, versesOf(cite), choice!) : null,
      }));
      const [type, read] = await Promise.all([typeOf(choice.editions[0]!.readerId), readRefs(rows.flatMap((r) => r.refs ?? []))]);
      if (choice !== beside) continue;
      besideType = type;
      for (const { cite, refs } of rows) besideRows.set(cite, refs && refs.map((ref) => ({ ref, passage: read(ref) })));
    } while (choice !== beside);
  };

  let loadedStart = startOrd;
  let loadedEnd = startOrd + initialChunk.rows.length;
  // Read before the page is set, so that a place is aimed at rows of their final height.
  await readBeside(initialChunk.rows.map((r) => r.cite));
  const analysesCache: Record<number, AnalysisSummary> = { ...initialChunk.analyses };
  const vocabStatuses: Record<number, VocabStatus> = { ...meta.vocabStatuses };
  const bookmarks = new Set(meta.bookmarkedCites);
  const grammarStatuses: Record<string, VocabStatus> = { ...meta.grammar };
  let grammarMatch = createGrammarMatcher(learningGrammarKeys(grammarStatuses));
  /** The Highlight lens: one grammar feature marked strongly on the page, independent of Marks. */
  let lensMatch: ((ud: string) => boolean) | null = null;

  /**
   * Flags tokens with a reading in grammar being learned (`data-g`), whatever the word's own status, and tokens
   * the Highlight lens picks out (`data-lens`).
   */
  const markGrammar = (scope: ParentNode) => {
    scope.querySelectorAll<HTMLElement>(".w[data-a]").forEach((el) => {
      const morphs = (el.dataset.a ?? "").split(" ").flatMap((id) => {
        const an = id ? analysesCache[Number(id)] : undefined;
        return an ? [an.morph] : [];
      });
      el.toggleAttribute("data-g", morphs.some(grammarMatch));
      el.toggleAttribute("data-lens", Boolean(lensMatch && morphs.some(lensMatch)));
    });
  };

  const titleAttrsFor = (text: string): string => {
    const lang = scriptLangForText(text, pack.code);
    return lang ? ` lang="${esc(lang)}"${isRtlLang(lang) ? ' dir="auto"' : ""}` : "";
  };
  // Contents headings may be English; where the pack's script tells them apart, only text in it carries its language.
  const englishEntry = (text: string): boolean => (pack.dir === "rtl" || isRtlLang(pack.code) || pack.code === "grc") && !scriptLangForText(text, pack.code);
  const heading = manuscriptHeading(readerId, meta.work);
  const runningTitle = heading?.running ?? meta.work.title;
  const displayTitle = heading?.title ?? meta.work.title;
  const kicker = heading?.kicker ?? (collection ? `${collection.title} · ${meta.work.abbr}` : meta.work.abbr);

  const workList = (works: typeof siblings): string => `<ol class="outline-works">
    ${works.map((w) => {
      const wLang = scriptLangForText(w.title, pack.code);
      return `<li><a href="#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(w.slug)}"${wLang ? ` lang="${esc(wLang)}"` : ""} dir="auto"${w.slug === slug ? ' aria-current="page"' : ""}>${esc(w.title)}</a></li>`;
    }).join("")}
  </ol>`;
  // Works under several headings (Michelet's tomes) fold to them, open at the one being read.
  const siblingGroups = Map.groupBy(siblings, (w) => w.group);
  const siblingsHtml = siblingGroups.size > 1
    ? [...siblingGroups].map(([group, works]) => `<details class="outline-group"${group === meta.work.group ? " open" : ""}><summary>${esc(group)}</summary>${workList(works)}</details>`).join("")
    : workList(siblings);

  // The work's contents, set in the running line's contents drawer.
  const contentsHtml = hasOutline
    ? `${meta.outline.length
          ? `<p class="outline-label"${titleAttrsFor(runningTitle)}>${esc(runningTitle)}</p>
             <ol class="outline-entries">
               ${renderOutlineItems(meta.outline, meta.work.levels, (entry, i) => {
                 const entryLang = englishEntry(entry.text) ? "" : ` lang="${esc(pack.code)}"`;
                 const prepBtn = workHasLemmas
                   ? `<button type="button" class="outline-prep" data-prep="${i}" title="Words to learn before reading this section" aria-label="Words in ${esc(entry.num)}">Words</button>`
                   : "";
                 return `<a href="#" data-jump-cite="${esc(entry.cite)}" data-jump-ord="${entry.ord}">
                   <span class="onum">${esc(entry.num)}</span>
                   <span class="otext"${entryLang} dir="auto">${esc(entry.text)}</span>
                 </a>${prepBtn}`;
               })}
             </ol>`
          : ""}
        ${siblings.length > 1
          ? `<p class="outline-label">${esc(collection?.title ?? meta.site.shortName)}</p>${siblingsHtml}`
          : ""}`
    : "";

  const notes = collection?.notes ?? meta.site.notes;
  const introHtml = meta.work.intro?.length
    ? `<details class="work-intro"><summary>${esc(notes?.introLabel ?? "Introduction")}</summary>${meta.work.intro.map((p) => `<p>${p}</p>`).join("")}</details>`
    : "";

  const crumbs = [...readerCrumbs(readerId, packId, meta.site, pack, meta.work.collection), { label: runningTitle }];

  const activeSides = meta.site.sides.filter((s) => activeSideIds.includes(s.id));
  const activeTrSides = activeSides.filter((s) => s.role === "translation");
  const isRtlFacing = hasTranslation && activeTrSides.some((s) => s.dir === "rtl" || isRtlLang(s.lang));
  const isNonEnglishParallel = hasTranslation && activeTrSides.some((s) => {
    const base = s.lang?.toLowerCase().split("-")[0];
    return Boolean(base && base !== "en");
  });
  const useSourceRoles = activeTrSides.length === 1 && !isNonEnglishParallel && meta.langDir !== "rtl";
  let sourcesHtml = "";
  for (const side of activeSides) {
    const src = meta.work.sources[side.id];
    if (!src) continue;
    const label = useSourceRoles ? (side.role === "source" ? "Edition" : "Translation") : side.label;
    sourcesHtml += `<dt>${esc(label)}</dt><dd dir="auto">${esc(src)}</dd>`;
  }
  const headerAttrs = `id="col-headers" style="--cols:${activeSideIds.length}"${meta.langDir ? ` dir="${meta.langDir}"` : ""}${readingMode === "source" ? " hidden" : ""}`;
  const colHeadersHtml = showChoice
    ? `<div class="col-headers has-choice" ${headerAttrs}><span class="col-head" lang="en">${esc(activeSides[0]!.label)}</span><span class="col-head col-choice" lang="en"><select id="beside-choice" aria-label="Text beside the original"></select> <span id="beside-progress" role="status"></span></span></div>`
    : isNonEnglishParallel
      ? `<div class="col-headers" ${headerAttrs}>${activeSides.map((s) => `<span class="col-head" lang="en">${esc(s.label)}</span>`).join("")}</div>`
      : "";
  const footLinkTitle = (title: string) => {
    const lang = scriptLangForText(title, pack.code);
    return `<bdi${lang ? ` lang="${esc(lang)}"` : ""}>${esc(title)}</bdi>`;
  };
  const packRtl = pack.dir === "rtl" || isRtlLang(pack.code);
  const deskCls = `desk${packRtl ? " is-rtl" : ""}${isRtlFacing ? " is-rtl-facing" : ""}`;

  host.commit(`${renderTopbar({
    crumbs,
    readerId,
    collectionId: collection?.id,
    hasForms: readerHasForms(pack, inventory),
    pack,
    contents: contentsHtml,
    reading: { hasTranslation, mode: readingMode, marksOn, unvocalized: meta.work.unvocalized, highlightsOn, hasLearned: Object.values(vocabStatuses).some((st) => st !== VOCAB_NEW), lens: grammarInventoryGroups(inventory, pack) },
  })}
  <div class="${deskCls}" id="reading-desk">
    <main class="desk-main">
      <div class="desk-width"></div>
      <div class="desk-inner">
        <header class="work-colophon">
          <div class="work-colophon-text">
            <div class="work-colophon-head">
              <p class="work-colophon-kicker">${esc(kicker)}</p>
              <h1${titleAttrsFor(displayTitle)}>${esc(displayTitle)}</h1>
              ${meta.work.english && meta.work.english !== meta.work.title ? `<p class="english">${esc(meta.work.english)}</p>` : ""}
            </div>
            ${meta.work.summary ? `<p class="summary">${escInlineHtml(meta.work.summary)}</p>` : ""}
            ${!workHasLemmas ? `<p class="ui-text muted" style="margin-top:0.5rem">Word lookup is not annotated for this text.</p>` : ""}
            <div class="work-sources">
              ${sourcesHtml ? `<details><summary>Text sources</summary><dl>${sourcesHtml}</dl></details>` : ""}
              <a href="#/${encodeURIComponent(readerId)}?about=1" title="Reader sources and counting">Reader sources and counting →</a>
            </div>
            ${introHtml}
          </div>
          ${isManuscriptReader ? renderOpeningWitness(readerId, meta.work.collection, slug) : ""}
        </header>
        ${isManuscriptReader ? renderManuscriptDivider(readerId, meta.work.collection, slug) : ""}

        <div class="chunk-bar" id="load-prev-bar"${loadedStart === 0 ? " hidden" : ""}>
          <button class="text-action" type="button" id="load-prev-btn">Load earlier passages</button>
        </div>

        ${colHeadersHtml}
        <div class="text${hasTranslation ? "" : " single"}" id="text-container" style="--cols:${activeSideIds.length}"${meta.langDir ? ` dir="${meta.langDir}"` : ""}>
          ${initialChunk.rows.map((r) =>
            renderRowHtml(r, meta.site, pack, activeSideIds, analysesCache, vocabStatuses, bookmarks.has(r.cite), meta.work),
          ).join("")}
        </div>

        <div class="chunk-bar" id="load-next-bar"${loadedEnd >= meta.rowCount ? " hidden" : ""}>
          <button class="text-action" type="button" id="load-next-btn">Load more passages</button>
        </div>
        ${isManuscriptReader ? renderExplicitTailpiece(readerId, meta.work.collection, meta.work.title, slug) : ""}

        ${workHasLemmas ? `<div class="work-complete-bar no-print">
          <button class="rule-btn" type="button" id="mark-work-known">Mark remaining new words known</button>
          <span class="ui-text muted">Learning words stay as they are</span>
        </div>` : ""}

        <nav class="work-foot no-print" aria-label="Adjacent works">
          <span>${prevWork ? `<a href="#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(prevWork.slug)}">← ${footLinkTitle(prevWork.title)}</a>` : ""}</span>
          <span>${nextWork ? `<a href="#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(nextWork.slug)}">${footLinkTitle(nextWork.title)} →</a>` : ""}</span>
        </nav>
      </div>
    </main>

    <div class="sel-bar no-print" id="sel-bar" hidden role="toolbar" aria-label="Mark selected words"></div>
    <div class="sel-bar is-below no-print" id="return-bar" style="left:50%;top:calc(var(--topbar-h) + var(--guide-h, 0px) + 3rem)" hidden>
      <button type="button" class="sel-btn is-primary" id="return-btn"></button>
    </div>

    <aside class="scholia no-print" id="scholia" aria-live="polite" aria-label="Word analysis">
      <div class="scholia-head">
        <button class="scholia-back" type="button" id="sc-back" hidden>${packRtl ? "<span></span> ›" : "‹ <span></span>"}</button>
        <h2 id="sc-title" lang="en"></h2>
        <button class="scholia-close" type="button" id="sc-close" aria-label="Close word panel">×</button>
      </div>
      <div class="scholia-body" id="sc-body" tabindex="-1"></div>
    </aside>
  </div>`, {
    manuscript: { readerId, collectionId: meta.work.collection, workSlug: slug },
    bodyClass: Object.entries(bodyFlags()).filter(([, on]) => on).map(([name]) => name).join(" "),
  });
  document.title = `${meta.work.title} · ${meta.site.shortName}`;
  // The strip is part of the top bar, so it is there before any passage is aimed below the bar.
  const unwireGuide = mountGuideStrip(root, readerId, slug);

  const deskEl = document.getElementById("reading-desk")!;
  const textEl = document.getElementById("text-container")!;
  const selBarEl = document.getElementById("sel-bar")!;
  const scholiaEl = document.getElementById("scholia")!;
  const scholiaTitle = document.getElementById("sc-title")!;
  const scholiaBody = document.getElementById("sc-body")!;
  const scholiaBack = document.getElementById("sc-back") as HTMLButtonElement;
  const unwireEnd = watchWorkEnd(textEl, readerId, slug, meta.rowCount);
  const loadPrevBar = document.getElementById("load-prev-bar")!;
  const loadNextBar = document.getElementById("load-next-bar")!;
  const loadPrevBtn = document.getElementById("load-prev-btn") as HTMLButtonElement;
  const loadNextBtn = document.getElementById("load-next-btn") as HTMLButtonElement;
  const tailpieceEl = deskEl.querySelector<HTMLElement>(".ms-tailpiece");
  const syncChunkBars = () => {
    const atEnd = loadedEnd >= meta.rowCount;
    loadPrevBar.hidden = loadedStart === 0;
    loadNextBar.hidden = atEnd;
    if (tailpieceEl) tailpieceEl.hidden = !atEnd;
  };
  syncChunkBars();

  // Stacks translation under source in a squeezed column (.desk-main.is-narrow in app.css). RTL and Classical Chinese
  // stack slightly earlier (760px content width) so 768px portrait tablets stay comfortably single-column instead of
  // pinching Arabic/Persian/Han lines to ~297px, while Greek/Latin/English remain two-column until 640px.
  const isRtlOrCjk = packRtl || isRtlFacing || pack.code === "lzh" || pack.code.startsWith("lzh-");
  const narrowThreshold = isRtlOrCjk ? 760 : 640;
  const deskMain = deskEl.querySelector<HTMLElement>(".desk-main")!;
  // Observed on an empty strip as wide as the column: stacking changes the column's height, and an observer that
  // resizes what it watches makes the browser report "ResizeObserver loop completed with undelivered notifications".
  const narrowObs = new ResizeObserver((entries) => deskMain.classList.toggle("is-narrow", entries[0]!.contentRect.width <= narrowThreshold));
  narrowObs.observe(deskMain.querySelector(".desk-width")!);

  const colHeadersEl = document.getElementById("col-headers");
  const sideById = new Map(meta.site.sides.map((s) => [s.id, s]));
  const credit = notes?.credit?.trim() ?? "";
  const noteBtnTitle = credit || "Note";
  const isRostam = meta.work.collection === "rostam-and-sohrab";
  const originalPositions = hasTranslation
    ? new WeakMap<HTMLElement, { anchor: HTMLElement; top: number }>()
    : null;

  const syncRowVeilAndNotes = (scope: ParentNode) => {
    const veil = hasTranslation && readingMode === "veil";
    const sourceOnly = hasTranslation && readingMode === "source";
    scope.querySelectorAll<HTMLElement>(".col.translation").forEach((col) => {
      const side = col.dataset.side ? sideById.get(col.dataset.side) : undefined;
      if (side?.lang && !col.getAttribute("lang")) col.setAttribute("lang", side.lang);
      if (side && (side.dir === "rtl" || isRtlLang(side.lang)) && col.dir !== "rtl") col.dir = "rtl";
      const row = col.closest<HTMLElement>(".row");
      if (veil) {
        col.tabIndex = 0;
        col.setAttribute("role", "button");
        col.setAttribute("aria-label", "Toggle translation");
        col.setAttribute("aria-expanded", String(Boolean(row?.classList.contains("is-peeked"))));
      } else {
        col.removeAttribute("tabindex");
        col.removeAttribute("role");
        col.removeAttribute("aria-label");
        col.removeAttribute("aria-expanded");
      }
    });
    scope.querySelectorAll<HTMLElement>(".source-notes").forEach((tray) => {
      tray.hidden = !sourceOnly;
    });
  };

  /** Restores the labels a change of display script converted along with the source column. */
  const relabelSourceNotes = (scope: ParentNode) => {
    scope.querySelectorAll<HTMLButtonElement>(".col.source .note-btn").forEach((btn) => {
      btn.textContent = btn.dataset.label!;
    });
  };

  /** Decorate newly loaded rows, including passages inserted before the current one. */
  const decorateRows = (scope: ParentNode) => {
    scope.querySelectorAll<HTMLElement>(".row").forEach((row) => {
      if (colHeadersEl && !showChoice) {
        row.querySelectorAll<HTMLElement>(".col").forEach((col, i) => {
          if (col.hasChildNodes()) col.prepend(colHeadersEl.children[i]!.cloneNode(true));
        });
      }
      if (originalPositions && !row.classList.contains("aligned") && !row.querySelector(".passage-jump")) {
        const srcCol = row.querySelector<HTMLElement>(".col.source:not(:empty)");
        const trCol = row.querySelector<HTMLElement>(".col.translation:not(:empty)");
        const needsJump = srcCol && trCol && (
          (isRostam && Boolean(srcCol.querySelector(".hemi")))
          || (srcCol.textContent?.trim().length ?? 0) > PASSAGE_JUMP_CHARS
          || (trCol.textContent?.trim().length ?? 0) > PASSAGE_JUMP_CHARS
        );
        if (needsJump) {
          row.querySelector(".row-actions")!.insertAdjacentHTML("beforebegin",
            `<div class="passage-jump" dir="ltr" role="group" aria-label="Jump within passage ${esc(row.dataset.cite!)}">
              <button type="button" data-jump-side="source">Original</button>
              <span aria-hidden="true">↔</span>
              <button type="button" data-jump-side="translation">Translation</button>
            </div>`);
        }
      }
      if (editions.length && isComparable(readerId, row.dataset.cite!)) {
        row.querySelector(".row-actions")!.insertAdjacentHTML("beforeend",
          `<button class="editions-btn" type="button" data-editions title="This passage in other editions (e)" aria-label="This passage in other editions" aria-keyshortcuts="e">‖</button>`);
      }
      // A note the text gives a printed number keeps it; the others are counted through the passage, unless that
      // count could be taken for a printed number.
      const noteBtns = [...row.querySelectorAll<HTMLButtonElement>(".note-btn")];
      const printed = noteBtns.some((btn) => btn.dataset.label !== undefined);
      let count = 0;
      for (const btn of noteBtns) {
        btn.dataset.label ??= printed ? "†" : String(++count);
        btn.textContent = btn.dataset.label;
        btn.title = noteBtnTitle;
        btn.setAttribute("aria-label", `Note ${btn.dataset.label}`);
      }
      // Original only hides the translation: a tray under the original holds the notes it has no marker for.
      const inSource = new Set(noteBtns.filter((btn) => btn.closest(".col.source")).map((btn) => btn.dataset.note));
      const trayNotes = noteBtns.filter((btn) => !inSource.has(btn.dataset.note));
      if (trayNotes.length && !row.querySelector(".source-notes")) {
        const srcCol = row.querySelector<HTMLElement>(".col.source");
        if (srcCol) {
          const tray = document.createElement("div");
          tray.className = "source-notes no-print";
          tray.hidden = !hasTranslation || readingMode !== "source";
          tray.append(...trayNotes.map((btn) => btn.cloneNode(true)));
          srcCol.append(tray);
        }
      }
    });
    markCited(scope, citedBy, meta.work);
    syncRowVeilAndNotes(scope);
  };

  const togglePeek = (rowEl: HTMLElement, force?: boolean) => {
    const peeked = force === undefined ? rowEl.classList.toggle("is-peeked") : (rowEl.classList.toggle("is-peeked", force), force);
    rowEl.querySelectorAll<HTMLElement>(".col.translation").forEach((col) => {
      if (col.hasAttribute("aria-expanded")) col.setAttribute("aria-expanded", String(peeked));
    });
    return peeked;
  };

  const wordSurface = (el: HTMLElement): string => originalTokenText(el) ?? readOriginalText(el);
  const syncReadingAid = (scope: Element, merge = false) => {
    if (!pack.readingAid) return;
    const rubies = applyReadingAid(scope, pack, readingAid, analysesCache);
    if (readingAid === "off") {
      delete textEl.dataset.readingAid;
    } else if (readingAid === "translit" || readingAid === "signs") {
      if (rubies > 0) textEl.dataset.readingAid = readingAid;
      else if (!merge) delete textEl.dataset.readingAid;
    } else {
      textEl.dataset.readingAid = readingAid;
    }
  };

  /** "9.1", "6.6–7": the verses from the first to the last. */
  const verseRange = (cites: readonly string[]) => {
    const first = cites[0]!;
    const last = cites.at(-1)!;
    if (first === last) return first;
    const chapter = first.slice(0, first.lastIndexOf(".") + 1);
    return `${first}–${chapter && last.startsWith(chapter) ? last.slice(chapter.length) : last}`;
  };
  const cellHtml = new WeakMap<Element, string>();
  /** Sets the edition beside in the translation's place, or gives the place back. */
  const paintBeside = () => {
    const rowEls = [...textEl.querySelectorAll<HTMLElement>(".row")];
    const keyOf = (ref: EditionRef, passage: EditionPassage) => `${ref.edition.slug}\0${passage.cite}`;
    // A passage that several rows share is printed once, at the first, and names them all.
    const shared = new Map<string, { asked: string[]; rows: string[] }>();
    for (const row of beside ? rowEls : []) {
      const cite = row.dataset.cite!;
      for (const { ref, passage } of besideRows.get(cite) ?? []) {
        if (!passage) continue;
        const key = keyOf(ref, passage);
        const entry = shared.get(key) ?? { asked: [], rows: [] };
        if (!entry.asked.includes(ref.cite)) entry.asked.push(ref.cite);
        if (!entry.rows.includes(cite)) entry.rows.push(cite);
        shared.set(key, entry);
      }
    }
    const printed = new Set<string>();
    for (const row of rowEls) {
      const jump = row.querySelector('[data-jump-side="translation"]');
      if (jump) jump.textContent = beside?.label ?? "Translation";
      const col = row.querySelector<HTMLElement>(".col.translation");
      if (!col) continue;
      const items = beside ? besideRows.get(row.dataset.cite!) : undefined;
      if (items === undefined) {
        col.querySelector(":scope > .ed")?.remove();
        cellHtml.delete(col);
        continue;
      }
      const blocks = items && items.flatMap(({ ref, passage }): EditionBlock[] => {
        const { work, readerId: otherId, slug: otherSlug } = ref.edition;
        const href = (cite: string) => `#/${otherId}/read/${otherSlug}?cite=${encodeURIComponent(cite)}`;
        // A verse number alone would read as this book's where it is another's, Susanna's in the Latin Daniel.
        const otherBook = ownBook(otherId, otherSlug) !== ownBook(readerId, slug);
        if (!passage) {
          if (!ref.chapter) return [];
          const title = formatCite(work, ref.cite);
          return [{ number: otherBook ? title : `ch. ${ref.cite}`, href: href(ref.cite), title }];
        }
        const key = keyOf(ref, passage);
        const { asked, rows } = shared.get(key)!;
        if (printed.has(key)) {
          return [{ number: `in ${passage.cite}`, href: href(passage.cite), title: formatCite(work, passage.cite) }];
        }
        printed.add(key);
        const numbers = asked[0] === passage.cite ? asked : [passage.cite, ...asked];
        const from = numbers[0]!;
        const to = numbers.at(-1)!;
        const title = formatSpanCite(work, from, to);
        return [{
          number: otherBook ? title : verseRange(numbers),
          href: href(passage.cite),
          title,
          covers: rows.length > 1 && from === to ? `for ${verseRange(rows)}` : undefined,
          text: { lines: passage.lines.map(besideType.show), slug: otherSlug, from, to },
        }];
      });
      const html = renderEditionCell(blocks, besideType.lang, besideType.dir, beside!.label);
      if (cellHtml.get(col) === html) continue;
      col.querySelector(":scope > .ed")?.remove();
      col.insertAdjacentHTML("beforeend", html);
      cellHtml.set(col, html);
    }
  };

  const choiceEl = document.getElementById("beside-choice") as HTMLSelectElement | null;
  const progressEl = document.getElementById("beside-progress");
  const fillChoices = () => {
    if (!choiceEl) return;
    choiceEl.innerHTML = `<option value="">${esc(activeTrSides[0]!.label)}</option>` + editions.map((c) => {
      const bytes = choiceBytes(c);
      return `<option value="${esc(c.label)}">${esc(c.label)}${bytes ? ` · ${formatBytes(bytes)}` : ""}</option>`;
    }).join("");
    choiceEl.value = beside?.label ?? "";
  };
  fillChoices();
  /** Changes the column beside the original; a choice not on this device is downloaded first. */
  const chooseBeside = async (label: string, remember = true) => {
    const choice = editions.find((c) => c.label === label) ?? null;
    if (choice && choiceBytes(choice)) {
      choiceEl!.disabled = true;
      const installed = await installChoice(choice, (p) => { progressEl!.textContent = progressText(p); });
      if (unmounted) return;
      choiceEl!.disabled = false;
      progressEl!.textContent = "";
      fillChoices();
      if (!installed) return;
    }
    beside = choice;
    if (remember) writeStorage(besideKey, label);
    if (choiceEl) choiceEl.value = label;
    besideRows.clear();
    if (choice) await readBeside([...textEl.querySelectorAll<HTMLElement>(".row")].map((r) => r.dataset.cite!));
    if (unmounted || choice !== beside) return;
    // The row being read stays where it is while the rows above it change height.
    const row = window.scrollY > 8 ? rowAtReadingLine() : null;
    const top = row?.getBoundingClientRect().top ?? 0;
    paintBeside();
    if (row) window.scrollBy(0, row.getBoundingClientRect().top - top);
  };
  choiceEl?.addEventListener("change", () => void chooseBeside(choiceEl.value));

  applyDisplayScript(root, readerId, pack);
  markGrammar(textEl);
  decorateRows(textEl);
  paintBeside();
  if (readingAid !== "off") syncReadingAid(textEl);
  if (isManuscriptReader) decorateManuscriptText(readerId, meta.work.collection, textEl, slug);

  let lookupSeq = 0;
  let unmounted = false;
  let activeSpanHighlight: { startOrd: number; startTok: number; endOrd: number; endTok: number } | null = null;
  /** UI-only state of the draft phrase's "Add to review" checkbox; a fresh inspection starts checked. */
  let draftAddToReview = true;
  /** Saves in progress: while one runs, closing the panel is not "an unsaved draft". */
  let spanSavesInFlight = 0;
  let knownTags: string[] = [...meta.highlightTags];

  const clearCssHighlights = () => {
    const cssHl = getCssHighlights();
    if (!cssHl) return;
    cssHl.registry.delete("glossa-hl");
    cssHl.registry.delete("glossa-hl-overlap");
    cssHl.registry.delete("glossa-hl-draft");
  };

  const hasChromeBetween = (a: HTMLElement, b: HTMLElement): boolean => {
    if (a.parentElement !== b.parentElement) return true;
    for (let n = a.nextSibling; n && n !== b; n = n.nextSibling) {
      if (
        n.nodeType === Node.ELEMENT_NODE
        && (n as Element).matches(".hl-end, .note-btn, .lnum, .speaker, .slabel, .chap, .prose-label")
      ) {
        return true;
      }
    }
    return false;
  };

  /**
   * Paints only the span the panel is inspecting, without touching saved highlights. A span that is a saved phrase keeps
   * the wash (`data-hl-active="saved"`); an unsaved draft has no wash and gets a dashed underline (`glossa-hl-draft`,
   * or `data-hl-active="draft"` without the CSS Highlight API), so it can never be mistaken for a saved one.
   */
  const paintActiveSpan = () => {
    const cssHl = getCssHighlights();
    cssHl?.registry.delete("glossa-hl-draft");
    textEl.querySelectorAll<HTMLElement>(".w[data-hl-active]").forEach((w) => {
      delete w.dataset.hlActive;
    });
    const span = activeSpanHighlight;
    if (!span) return;
    const isDraft = !workHighlights.some((h) =>
      !h.side && h.startOrd === span.startOrd && h.startTok === span.startTok && h.endOrd === span.endOrd && h.endTok === span.endTok,
    );
    const draftRanges: Range[] = [];
    for (const rowEl of textEl.querySelectorAll<HTMLElement>(".row[data-ord]")) {
      const rowOrd = Number(rowEl.dataset.ord);
      if (rowOrd < span.startOrd || rowOrd > span.endOrd) continue;
      let runStart: HTMLElement | null = null;
      let runEnd: HTMLElement | null = null;
      const flushRun = () => {
        if (!runStart || !runEnd) return;
        const r = document.createRange();
        r.setStartBefore(runStart);
        r.setEndAfter(runEnd);
        draftRanges.push(r);
        runStart = null;
        runEnd = null;
      };
      for (const w of rowEl.querySelectorAll<HTMLElement>(".col.source .w[data-t]")) {
        if (!tokenInSpan(rowOrd, Number(w.dataset.t), span)) continue;
        w.dataset.hlActive = isDraft ? "draft" : "saved";
        if (!isDraft) continue;
        if (runEnd && !hasChromeBetween(runEnd, w)) {
          runEnd = w;
        } else {
          flushRun();
          runStart = w;
          runEnd = w;
        }
      }
      flushRun();
    }
    if (draftRanges.length && cssHl) cssHl.registry.set("glossa-hl-draft", new cssHl.HighlightCtor(...draftRanges));
  };

  /** Paints saved highlights (disjoint per-block CSS Custom Highlight washes + token fallback + end markers). */
  /** The tabs after a phrase's last word that open it, numbered when several phrases end there. */
  const phraseEndMarker = (hs: readonly WorkHighlightRecord[]): HTMLElement => {
    const end = document.createElement("span");
    end.className = "hl-end no-print";
    end.append("\u2060");
    const tabs = document.createElement("span");
    tabs.className = "hl-tabs";
    hs.forEach((h, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hl-btn";
      btn.dataset.hlOpen = h.id;
      if (hs.length > 1) btn.textContent = String(i + 1);
      labelPhraseMarker(btn, h.note);
      tabs.append(btn);
    });
    end.append(tabs);
    return end;
  };

  const paintHighlights = () => {
    textEl.querySelectorAll(".hl-end").forEach((b) => {
      const parent = b.parentNode;
      b.remove();
      // Rejoins the punctuation a marker was set after with the text it was split from.
      parent?.normalize();
    });
    textEl.querySelectorAll<HTMLElement>(".w[data-hl]").forEach((w) => {
      delete w.dataset.hl;
    });
    clearCssHighlights();
    paintActiveSpan();
    if (!highlightsOn || !workHighlights.length) return;

    const loadedRows = [...textEl.querySelectorAll<HTMLElement>(".row[data-ord]")];
    const baseRanges: Range[] = [];
    const overlapRanges: Range[] = [];
    const endMap = new Map<HTMLElement, WorkHighlightRecord[]>();
    const paintedRows: HTMLElement[][] = [];

    for (const rowEl of loadedRows) {
      const rowOrd = Number(rowEl.dataset.ord);
      const rowHls = workHighlights.filter((h) => !h.side && h.startOrd <= rowOrd && h.endOrd >= rowOrd);
      if (!rowHls.length) continue;

      const words = [...rowEl.querySelectorAll<HTMLElement>(".col.source .w[data-t]")];
      const byTok = new Map<number, HTMLElement>();
      for (const w of words) {
        const t = Number(w.dataset.t);
        byTok.set(t, w);
        let count = 0;
        for (const h of rowHls) {
          if (tokenInSpan(rowOrd, t, h)) count++;
        }
        if (count > 0) w.dataset.hl = count > 1 ? "2" : "1";
      }
      for (const h of rowHls) {
        if (h.endOrd !== rowOrd) continue;
        const lastEl = byTok.get(h.endTok) ?? [...words].reverse().find((w) => Number(w.dataset.t) <= h.endTok);
        if (!lastEl) continue;
        const list = endMap.get(lastEl);
        if (list) list.push(h);
        else endMap.set(lastEl, [h]);
      }
      paintedRows.push(words);
    }

    // The end markers go in first so live CSS Highlight ranges split around them. Each follows its last word and that
    // word's closing punctuation (see `.hl-end`), after a word joiner that keeps it on the word's line.
    for (const [endEl, hs] of endMap) insertAfterClosingPunctuation(endEl, phraseEndMarker(hs));

    // Phrases on a translation are found by word number in their side's column.
    for (const h of workHighlights.filter((x) => x.side)) {
      const last = translationRanges(textEl, h).find((r) => r.end)?.range;
      if (!last) continue;
      const node = last.endContainer as Text;
      const at = last.endOffset + (CLOSING_PUNCTUATION.exec(node.data.slice(last.endOffset))?.[0].length ?? 0);
      if (at < node.length) node.splitText(at);
      node.after(phraseEndMarker([h]));
    }
    // Read again now that the markers have split the text.
    for (const h of workHighlights.filter((x) => x.side)) baseRanges.push(...translationRanges(textEl, h).map((r) => r.range));

    const cssHl = getCssHighlights();
    if (!cssHl) return;

    for (const words of paintedRows) {
      let runLevel: "1" | "2" | null = null;
      let runStart: HTMLElement | null = null;
      let runEnd: HTMLElement | null = null;
      const flushRun = () => {
        if (!runLevel || !runStart || !runEnd) return;
        const r = document.createRange();
        r.setStartBefore(runStart);
        r.setEndAfter(runEnd);
        (runLevel === "2" ? overlapRanges : baseRanges).push(r);
        runLevel = null;
        runStart = null;
        runEnd = null;
      };
      for (const w of words) {
        // An edition's opening-word panel (`.ms-init-word`) washes its whole box in CSS; a range would tint only its text.
        const lvl = w.classList.contains("ms-init-word") ? null : w.dataset.hl === "2" ? "2" : w.dataset.hl === "1" ? "1" : null;
        if (!lvl) {
          flushRun();
          continue;
        }
        if (runLevel === lvl && runEnd && !hasChromeBetween(runEnd, w)) {
          runEnd = w;
        } else {
          flushRun();
          runLevel = lvl;
          runStart = w;
          runEnd = w;
        }
      }
      flushRun();
    }

    if (baseRanges.length) cssHl.registry.set("glossa-hl", new cssHl.HighlightCtor(...baseRanges));
    if (overlapRanges.length) cssHl.registry.set("glossa-hl-overlap", new cssHl.HighlightCtor(...overlapRanges));
  };

  paintHighlights();

  const setScholiaOpen = (open: boolean) => {
    if (scholiaOpen === open) return;
    scholiaOpen = open;
    if (!open) {
      scholiaMode = "closed";
      currentEntry = null;
      currentSpanBreakdown = null;
      if (activeSpanHighlight) {
        activeSpanHighlight = null;
        paintActiveSpan();
      }
    }
    deskEl.classList.toggle("has-scholia", open);
  };

  /** Closes the panel. An unsaved phrase draft is never dropped silently: the toast reopens it. */
  const closeScholia = () => {
    const draft = scholiaOpen && scholiaMode === "span" && currentSpanBreakdown && spanSavesInFlight === 0
      && currentEntry?.kind === "span" && !currentEntry.highlightId
      ? { startCite: currentEntry.startCite, startTok: currentEntry.startTok, endCite: currentEntry.endCite, endTok: currentEntry.endTok }
      : null;
    lookupSeq++;
    setScholiaOpen(false);
    textEl.querySelector(".w.is-active")?.classList.remove("is-active");
    if (draft) {
      toast("Phrase not saved", {
        actionLabel: "Reopen",
        onAction: () => void inspectSpan({ ...draft, highlightId: null }, false),
        durationMs: 8000,
      });
    }
  };

  const toggleHighlights = () => {
    highlightsOn = !highlightsOn;
    setHighlightsVisible(highlightsOn);
    syncBodyClasses();
    syncReadingBar({ highlightsOn });
    paintHighlights();
  };

  const setDeskMode = (mode: ReadingMode, remember = true) => {
    if (!hasTranslation) return;
    readingMode = mode;
    if (remember) setReadingMode(mode);
    syncBodyClasses();
    syncReadingBar({ mode });
    if (colHeadersEl) colHeadersEl.hidden = mode === "source";
    syncRowVeilAndNotes(textEl);
    if (mode === "veil") toast("Translation set to Peek — hover, focus, or tap a passage to reveal it");
    else if (mode === "source") toast("Translation hidden — choose Shown in Aa to bring it back");
  };

  const toggleMarks = () => {
    marksOn = !marksOn;
    setMarksEnabled(marksOn);
    syncBodyClasses();
    syncReadingBar({ marksOn });
  };

  /** A word with a review card (of either kind, at any passage) cannot be New: its dot cycles Learning and Known. */
  const dotHasCards = (dot: HTMLElement) => Number(dot.dataset.cards ?? 0) > 0;
  /** Shows a dot's status, and what clicking it does next. */
  const paintStatusDot = (dot: HTMLElement, st: VocabStatus) => {
    const hasCards = dotHasCards(dot);
    dot.dataset.cycleStatus = String(st);
    dot.textContent = VOCAB_LABELS[st];
    dot.title = statusDotTitle(st, Number(dot.dataset.lookups ?? 0), hasCards);
    dot.setAttribute("aria-label", `${VOCAB_LABELS[st]}. ${vocabCycleHint(st, hasCards)}`);
  };

  // Refresh token marks and apparatus dots whenever vocabulary statuses change.
  const refreshTokenMarks = (changedLemmaIds: readonly number[]) => {
    const idSet = new Set(changedLemmaIds);
    textEl.querySelectorAll<HTMLElement>(".w[data-l]").forEach((el) => {
      const lids = (el.dataset.l ?? "").split(" ").map(Number).filter((n) => !Number.isNaN(n));
      if (!lids.some((id) => idSet.has(id))) return;
      let worst: VocabStatus = VOCAB_KNOWN;
      for (const id of lids) {
        const st: VocabStatus = vocabStatuses[id] ?? VOCAB_NEW;
        if (st < worst) worst = st;
      }
      el.dataset.s = String(worst);
    });
    scholiaBody.querySelectorAll<HTMLButtonElement>(".an-dot[data-lemma-id]").forEach((dot) => {
      const lid = Number(dot.dataset.lemmaId);
      if (!idSet.has(lid)) return;
      paintStatusDot(dot, vocabStatuses[lid] ?? VOCAB_NEW);
    });
    if (prepView && scholiaMode === "prep" && scholiaBody.querySelector(".prep")) renderPrep(prepView);
    syncReadingBar({ hasLearned: Object.values(vocabStatuses).some((st) => st !== VOCAB_NEW) });
  };

  // Pre-reading list: the words of one outline section, shown in the apparatus.
  let prepView: SectionVocab | null = null;
  const renderPrep = (vocab: SectionVocab) => {
    scholiaBody.innerHTML = renderSectionVocabBody(readerId, pack, vocab, (id) => vocabStatuses[id] ?? VOCAB_NEW, meta.work.collection);
    applyDisplayScript(scholiaEl, readerId, pack);
  };
  const showPrep = async (index: number) => {
    const entry = meta.outline[index]!;
    // A heading's section runs to the next heading no deeper than it; a division without one, to the next entry.
    const next = entry.plain
      ? meta.outline[index + 1]
      : meta.outline.slice(index + 1).find((e) => !e.plain && (e.depth ?? 0) <= (entry.depth ?? 0));
    const seq = ++lookupSeq;
    textEl.querySelector(".w.is-active")?.classList.remove("is-active");
    const label = entry.text || entry.num;
    const labelAttrs = englishEntry(label)
      ? ""
      : ` lang="${esc(pack.code)}"${packRtl ? ' dir="rtl"' : ""}`;
    scholiaTitle.setAttribute("lang", "en");
    scholiaTitle.removeAttribute("dir");
    scholiaTitle.title = "";
    scholiaTitle.innerHTML = `Words in <span${labelAttrs}>${esc(label)}</span>`;
    scholiaBack.hidden = true;
    scholiaBody.innerHTML = `<p class="wp-empty">Counting words…</p>`;
    currentEntry = null;
    currentSpanBreakdown = null;
    if (activeSpanHighlight) {
      activeSpanHighlight = null;
      paintActiveSpan();
    }
    setScholiaOpen(true);
    scholiaMode = "prep";
    const vocab = await db.call("getSectionVocab", {
      readerId,
      slug,
      fromOrd: entry.ord,
      toOrd: next ? next.ord : Number.MAX_SAFE_INTEGER,
    }).catch((err: unknown) => (err instanceof Error ? err : new Error(String(err))));
    if (unmounted || seq !== lookupSeq || scholiaMode !== "prep") return;
    if (vocab instanceof Error) {
      scholiaBody.innerHTML = `<p class="wp-empty">Unable to load section words: ${esc(vocab.message)}</p>`;
      return;
    }
    prepView = vocab;
    renderPrep(vocab);
  };

  const setDueReviewCount = (count: number) => {
    if (appState.bootInfo.dueReviewCount === count) return;
    appState.bootInfo.dueReviewCount = count;
    window.dispatchEvent(new Event("glossa:review-updated"));
  };
  /** " · in review from Mon 21 Dec" for a card the daily cap of new cards holds back; nothing for one due now. */
  const reviewFrom = (dueAt: number) => dueAt > Date.now()
    ? ` · in review from ${formatDueDate(dueAt)}`
    : "";

  /**
   * A passage's citation as the reader prints it ("Aen. 1.2"). A section cited by a slug is named by its heading
   * ("Faust I · Prolog im Himmel"); so is a numbered part of one ("trueber-tag.3" is part 3 of "Trüber Tag. Feld.").
   */
  const citeText = (cite: string): string => {
    const dot = cite.lastIndexOf(".");
    const part = dot > 0 && !isBareCite(cite) ? cite.slice(0, dot) : undefined;
    const row = textEl.querySelector<HTMLElement>(`.row[data-cite="${CSS.escape(cite)}"]`);
    const partOf = part && textEl.querySelector<HTMLElement>(`.row[data-cite="${CSS.escape(part)}"]`);
    if (row?.dataset.citeLabel) return formatSectionCite(meta.work, row.dataset.citeLabel);
    if (partOf && partOf.dataset.citeLabel) return formatSectionCite(meta.work, `${partOf.dataset.citeLabel} ${cite.slice(dot + 1)}`);
    return formatCite(meta.work, cite);
  };

  /** A passage as the reader prints it, for messages that name the passage a button acted on. */
  const passageLabel = (cite: string): string => cite === "t" ? meta.work.title
    : readerId === "edda" ? `${meta.work.title} ${cite}` : citeText(cite);

  const applyBulkVocab = async (
    args: Parameters<typeof db.call<"bulkSetVocabStatus">>[1],
    emptyMsg: string,
    describeDone: (count: number) => string,
  ) => {
    try {
      const { changes, skipped, dueReviewCount } = await db.call("bulkSetVocabStatus", args);
      if (unmounted) return;
      setDueReviewCount(dueReviewCount);
      // Resetting skips words with review cards: they leave review only by removing the card.
      const kept = skipped ? `${skipped} ${skipped === 1 ? "word has" : "words have"} review cards and stay in review` : "";
      if (!changes.length) {
        toast(kept || emptyMsg);
        return;
      }
      for (const c of changes) vocabStatuses[c.lemmaId] = c.status;
      refreshTokenMarks(changes.map((c) => c.lemmaId));
      toast(kept ? `${describeDone(changes.length)} · ${kept}` : describeDone(changes.length), {
        actionLabel: "Undo",
        onAction: () => {
          void (async () => {
            try {
              const undone = await db.call("bulkSetVocabStatus", {
                readerId,
                restore: changes.map((c) => ({ lemmaId: c.lemmaId, status: c.prevStatus })),
              });
              if (unmounted) return;
              setDueReviewCount(undone.dueReviewCount);
              for (const c of undone.changes) vocabStatuses[c.lemmaId] = c.status;
              refreshTokenMarks(undone.changes.map((c) => c.lemmaId));
              toast("Undid vocabulary change");
            } catch (err) {
              toast(`Undo failed: ${err instanceof Error ? err.message : String(err)}`);
            }
          })();
        },
      });
    } catch (err) {
      toast(`Could not update vocabulary: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  // Unified Scholia inspection history (individual words and phrase/passage spans)
  interface WordEntry {
    kind: "word";
    word: string;
    cite: string;
    tokIdx: number;
    analysisIds: number[];
    el?: HTMLElement;
  }
  interface SpanEntry {
    kind: "span";
    startCite: string;
    startTok: number;
    endCite: string;
    endTok: number;
    highlightId: string | null;
  }
  type ScholiaEntry = WordEntry | SpanEntry;
  let currentEntry: ScholiaEntry | null = null;
  let currentSpanBreakdown: SpanBreakdownData | null = null;
  const scholiaHistory: ScholiaEntry[] = [];

  const sameEntry = (a: ScholiaEntry, b: ScholiaEntry): boolean => {
    if (a.kind !== b.kind) return false;
    if (a.kind === "word" && b.kind === "word") {
      return a.word === b.word && a.cite === b.cite && a.tokIdx === b.tokIdx;
    }
    if (a.kind === "span" && b.kind === "span") {
      return a.startCite === b.startCite && a.startTok === b.startTok && a.endCite === b.endCite && a.endTok === b.endTok;
    }
    return false;
  };

  const updateBackButton = () => {
    const prev = scholiaHistory.at(-1);
    scholiaBack.hidden = !prev;
    if (prev) {
      const span = scholiaBack.querySelector("span")!;
      if (prev.kind === "word") {
        span.textContent = prev.word;
        span.setAttribute("lang", pack.code);
        if (packRtl) span.setAttribute("dir", "rtl");
        else span.removeAttribute("dir");
      } else {
        span.textContent = formatSpanCite(meta.work, prev.startCite, prev.endCite);
        span.setAttribute("lang", "en");
        span.removeAttribute("dir");
      }
    }
  };

  /** Builds a short surface preview for a saved highlight from currently loaded DOM tokens (falling back to citation). */
  const previewHighlight = (h: WorkHighlightRecord): string => {
    const words: string[] = [];
    for (let ord = h.startOrd; ord <= h.endOrd && words.length < 7; ord++) {
      const rowEl = textEl.querySelector<HTMLElement>(`.row[data-ord="${ord}"]`);
      if (!rowEl) continue;
      for (const w of rowEl.querySelectorAll<HTMLElement>(".col.source .w[data-t]")) {
        const t = Number(w.dataset.t);
        if (!tokenInSpan(ord, t, h)) continue;
        words.push(wordSurface(w));
        if (words.length >= 7) break;
      }
    }
    if (!words.length) return formatSpanCite(meta.work, h.startCite, h.endCite);
    const joined = words.join(" ");
    const cut = truncateAtWord(joined, 38, 1);
    return cut.truncated || words.length >= 7 ? `${cut.text}…` : cut.text;
  };

  /** Finds a `.w` element by row citation and token index within currently loaded rows. */
  const findTokenEl = (cite: string, tokIdx: number): HTMLElement | null =>
    textEl.querySelector<HTMLElement>(`.row[data-cite="${CSS.escape(cite)}"] .col.source .w[data-t="${tokIdx}"]`);

  /** Computes the adjacent loaded token in reading order (`delta = -1 | +1`) for ±1 boundary nudging. */
  const stepToken = (cite: string, tokIdx: number, delta: -1 | 1): { cite: string; ord: number; tokIdx: number } | null => {
    const rowEl = textEl.querySelector<HTMLElement>(`.row[data-cite="${CSS.escape(cite)}"]`);
    if (!rowEl) return null;
    const rows = [...textEl.querySelectorAll<HTMLElement>(".row[data-ord]")];
    const rIdx = rows.indexOf(rowEl);
    if (rIdx < 0) return null;
    const words = [...rowEl.querySelectorAll<HTMLElement>(".col.source .w[data-t]")];
    const wIdx = words.findIndex((w) => Number(w.dataset.t) === tokIdx);
    if (wIdx < 0) return null;
    if (delta === -1) {
      if (wIdx > 0) return { cite, ord: Number(rowEl.dataset.ord), tokIdx: Number(words[wIdx - 1]!.dataset.t) };
      for (let i = rIdx - 1; i >= 0; i--) {
        const prevWords = [...rows[i]!.querySelectorAll<HTMLElement>(".col.source .w[data-t]")];
        if (prevWords.length) {
          return { cite: rows[i]!.dataset.cite!, ord: Number(rows[i]!.dataset.ord), tokIdx: Number(prevWords[prevWords.length - 1]!.dataset.t) };
        }
      }
      return null;
    }
    if (wIdx < words.length - 1) return { cite, ord: Number(rowEl.dataset.ord), tokIdx: Number(words[wIdx + 1]!.dataset.t) };
    for (let i = rIdx + 1; i < rows.length; i++) {
      const nextWords = [...rows[i]!.querySelectorAll<HTMLElement>(".col.source .w[data-t]")];
      if (nextWords.length) {
        return { cite: rows[i]!.dataset.cite!, ord: Number(rows[i]!.dataset.ord), tokIdx: Number(nextWords[0]!.dataset.t) };
      }
    }
    return null;
  };

  /** The word panel is an apparatus at the foot of the page: a word it would cover scrolls into the text left above it. */
  const keepAboveApparatus = (el: HTMLElement) => {
    const bandTop = scholiaEl.getBoundingClientRect().top;
    const topbar = document.querySelector<HTMLElement>(".topbar")?.getBoundingClientRect().bottom ?? 0;
    const word = el.getBoundingClientRect();
    if (word.top >= topbar && word.bottom <= bandTop - 8) return;
    window.scrollBy({ top: word.top - (topbar + bandTop) / 2 + word.height / 2, behavior: "smooth" });
  };

  const inspectWord = async (entry: Omit<WordEntry, "kind">, pushHistory: boolean, recordLookup: boolean) => {
    const fullEntry: WordEntry = { kind: "word", ...entry };
    const seq = ++lookupSeq;
    if (pushHistory && currentEntry && !sameEntry(currentEntry, fullEntry)) {
      scholiaHistory.push(currentEntry);
    }
    currentEntry = fullEntry;
    currentSpanBreakdown = null;
    if (activeSpanHighlight) {
      activeSpanHighlight = null;
      paintActiveSpan();
    }
    updateBackButton();

    textEl.querySelector(".w.is-active")?.classList.remove("is-active");
    entry.el?.classList.add("is-active");
    if (entry.el) setTabStop(entry.el);

    const showTranslit = Boolean(activeDisplayScript(readerId, pack));
    const renderWordTitle = (analyses: readonly AnalysisSummary[]) => {
      if (showTranslit) {
        scholiaTitle.title = "";
        scholiaTitle.setAttribute("lang", "en");
        scholiaTitle.removeAttribute("dir");
        scholiaTitle.innerHTML = `<span lang="${esc(pack.code)}"${packRtl ? ' dir="rtl"' : ""}>${esc(entry.word)}</span> <span class="title-translit">${esc(entry.word)}</span>`;
        return;
      }
      const aid = pack.readingAid;
      const resolved = aid?.transliterate ? resolveTokenAid(entry.word, analyses, pack, "translit") : undefined;
      const row = entry.el?.closest(".row");
      const allowTranslit = !aid?.hasVowels
        || Boolean(resolved && aid.hasVowels(resolved.base))
        || Boolean(row && isRowVocalized(row, pack, analysesCache));
      const translit = allowTranslit ? (resolved?.ruby ?? "") : "";
      scholiaTitle.title = translit ? `${entry.word} — ${translit}` : "";
      scholiaTitle.setAttribute("lang", pack.code);
      if (packRtl) scholiaTitle.setAttribute("dir", "rtl");
      else scholiaTitle.removeAttribute("dir");
      if (translit) {
        scholiaTitle.innerHTML = `<span lang="${esc(pack.code)}"${packRtl ? ' dir="rtl"' : ""}>${esc(entry.word)}</span> <span class="title-translit" lang="en" dir="ltr">${esc(translit)}</span>`;
      } else {
        scholiaTitle.textContent = entry.word;
      }
    };
    const cachedAnalyses = entry.analysisIds
      .map((id) => analysesCache[id])
      .filter((a): a is AnalysisSummary => Boolean(a));
    renderWordTitle(cachedAnalyses);
    scholiaBody.innerHTML = `<p class="wp-empty">Looking up…</p>`;
    applyDisplayScript(scholiaEl, readerId, pack);
    setScholiaOpen(true);
    scholiaMode = "word";
    if (entry.el) keepAboveApparatus(entry.el);

    const result = await db.call("lookupWord", {
      readerId,
      packId,
      workSlug: slug,
      cite: entry.cite,
      tokIdx: entry.tokIdx,
      analysisIds: entry.analysisIds,
      recordLookup,
      learnOnRepeat: getLearnOnRepeatLookup(),
    }).catch((err: unknown) => (err instanceof Error ? err : new Error(String(err))));
    if (unmounted) return;
    // The lookup may have made the word Learning: the text's marks follow even if the reader has clicked on since.
    if (!(result instanceof Error)) noteLookupLearning(result);
    if (seq !== lookupSeq || !scholiaOpen || scholiaMode !== "word") return;
    if (result instanceof Error) {
      scholiaBody.innerHTML = `<p class="wp-empty">Lookup failed: ${esc(result.message)}</p>`;
      return;
    }

    if (result.analyses.length !== cachedAnalyses.length) renderWordTitle(result.analyses);

    const rowOrd = Number(entry.el?.closest<HTMLElement>(".row")?.dataset.ord ?? Number.NaN);
    const enclosing = Number.isFinite(rowOrd)
      ? workHighlights
        .filter((h) => !h.side && tokenInSpan(rowOrd, entry.tokIdx, h))
        .map((h) => ({ id: h.id, preview: previewHighlight(h) }))
      : [];

    scholiaBody.innerHTML = renderWordPanelBody({
      readerId,
      collectionId: meta.work.collection,
      workSlug: slug,
      cite: entry.cite,
      tokIdx: entry.tokIdx,
      word: entry.word,
      contextGloss: entry.el?.dataset.contextGloss,
      site: meta.site,
      pack,
      analyses: result.analyses,
      dicts: result.dicts,
      partDicts: result.partDicts,
      paradigms: result.paradigms,
      vocab: result.vocab,
      cards: result.cards,
      grammar: grammarStatuses,
      showTranslit,
      sourceNotes: collection?.sourceNotes ? { ...meta.site.sourceNotes, ...collection.sourceNotes } : meta.site.sourceNotes,
      enclosingHighlights: enclosing,
      canExpandPhrase: workHasLemmas,
    });
    applyDisplayScript(scholiaEl, readerId, pack);
    linkCitations(scholiaBody, readerId, pack.code);
  };

  /** Panel heading for a phrase; an unsaved draft carries a marker so it is never mistaken for a saved phrase. */
  const spanTitleHtml = (cite: string, draft: boolean): string =>
    `<span class="sp-title-text">${esc(cite)} · Phrase</span>${draft ? `<span class="sp-draft-pill">Draft · not saved</span>` : ""}`;

  const inspectSpan = async (
    spec: { startCite: string; startTok: number; endCite: string; endTok: number; highlightId?: string | null },
    pushHistory: boolean,
  ) => {
    // A new inspection starts with "Add to review" checked; nudges, Back and Reopen keep the learner's choice.
    if (pushHistory) draftAddToReview = true;
    const matched = spec.highlightId
      ? workHighlights.find((h) => h.id === spec.highlightId) ?? null
      : workHighlights.find((h) =>
        !h.side && h.startCite === spec.startCite && h.startTok === spec.startTok
        && h.endCite === spec.endCite && h.endTok === spec.endTok,
      ) ?? null;
    const fullEntry: SpanEntry = {
      kind: "span",
      startCite: matched?.startCite ?? spec.startCite,
      startTok: matched?.startTok ?? spec.startTok,
      endCite: matched?.endCite ?? spec.endCite,
      endTok: matched?.endTok ?? spec.endTok,
      highlightId: matched?.id ?? null,
    };
    const seq = ++lookupSeq;
    if (pushHistory && currentEntry && !sameEntry(currentEntry, fullEntry)) {
      scholiaHistory.push(currentEntry);
    }
    currentEntry = fullEntry;
    updateBackButton();

    textEl.querySelector(".w.is-active")?.classList.remove("is-active");
    const citeHeading = formatSpanCite(meta.work, fullEntry.startCite, fullEntry.endCite);
    scholiaTitle.title = "";
    scholiaTitle.setAttribute("lang", "en");
    scholiaTitle.removeAttribute("dir");
    scholiaTitle.innerHTML = spanTitleHtml(citeHeading, !matched);
    scholiaBody.innerHTML = `<p class="wp-empty">Analyzing phrase…</p>`;
    setScholiaOpen(true);
    scholiaMode = "span";
    if (matched?.side) {
      currentSpanBreakdown = null;
      activeSpanHighlight = null;
      paintActiveSpan();
      scholiaBody.innerHTML = renderTranslationPhrase(matched, knownTags);
      return;
    }

    const anchorEl = findTokenEl(fullEntry.startCite, fullEntry.startTok);
    if (anchorEl) keepAboveApparatus(anchorEl);

    const breakdown = await db.call("getSpanBreakdown", {
      readerId,
      workSlug: slug,
      startCite: fullEntry.startCite,
      startTok: fullEntry.startTok,
      endCite: fullEntry.endCite,
      endTok: fullEntry.endTok,
    }).catch((err: unknown) => (err instanceof Error ? err : new Error(String(err))));
    if (unmounted || seq !== lookupSeq || !scholiaOpen || scholiaMode !== "span") return;
    if (breakdown instanceof Error) {
      scholiaBody.innerHTML = `<p class="wp-empty">Unable to analyze span: ${esc(breakdown.message)}</p>`;
      return;
    }

    currentSpanBreakdown = breakdown;
    activeSpanHighlight = {
      startOrd: breakdown.startOrd,
      startTok: fullEntry.startTok,
      endOrd: breakdown.endOrd,
      endTok: fullEntry.endTok,
    };
    paintActiveSpan();

    const liveHighlight = fullEntry.highlightId
      ? workHighlights.find((h) => h.id === fullEntry.highlightId) ?? null
      : null;
    scholiaTitle.innerHTML = spanTitleHtml(formatSpanCite(meta.work, breakdown.excerpt.cite, breakdown.excerpt.endCite), !liveHighlight);

    const prevTok = stepToken(fullEntry.startCite, fullEntry.startTok, -1);
    const nextTok = stepToken(fullEntry.endCite, fullEntry.endTok, 1);
    const tokLen = breakdown.tokens.length;
    const canExpandStart = Boolean(
      prevTok
      && tokLen < MAX_HIGHLIGHT_TOKENS
      && breakdown.endOrd - prevTok.ord < MAX_HIGHLIGHT_ROWS,
    );
    const canExpandEnd = Boolean(
      nextTok
      && tokLen < MAX_HIGHLIGHT_TOKENS
      && nextTok.ord - breakdown.startOrd < MAX_HIGHLIGHT_ROWS,
    );

    scholiaBody.innerHTML = renderSpanBreakdownBody({
      readerId,
      pack,
      collectionId: meta.work.collection,
      breakdown,
      highlight: liveHighlight,
      knownTags,
      bounds: { canExpandStart, canShrink: tokLen > 1, canExpandEnd },
      addToReview: draftAddToReview,
      veilTranslation: hasTranslation && readingMode !== "parallel",
      interactiveWords: true,
    });
    applyDisplayScript(scholiaEl, readerId, pack);
    wireSpanStructureInteractions(scholiaBody);
  };

  scholiaBack.addEventListener("click", () => {
    const prev = scholiaHistory.pop();
    if (!prev) return;
    if (prev.kind === "word") void inspectWord(prev, false, false);
    else void inspectSpan(prev, false);
  });
  document.getElementById("sc-close")?.addEventListener("click", () => closeScholiaToWord());

  /** Takes in what a lookup changed: with "Learn words I look up twice" on, a second lookup makes an untouched word Learning and starts its review here. */
  function noteLookupLearning(result: WordLookupResult): void {
    const changed = new Set<number>();
    const learned = new Map<string, { lemmaId: number; lemma: string; homograph: string }>();
    for (const a of result.analyses) {
      const status = result.vocab[`${a.lemma}\0${a.homograph}`]?.status;
      if (status === undefined || (vocabStatuses[a.lemmaId] ?? VOCAB_NEW) === status) continue;
      vocabStatuses[a.lemmaId] = status;
      changed.add(a.lemmaId);
      if (status === VOCAB_LEARNING) learned.set(a.lemma, { lemmaId: a.lemmaId, lemma: a.lemma, homograph: a.homograph });
    }
    if (changed.size) refreshTokenMarks([...changed]);
    if (result.review) setDueReviewCount(result.review.dueReviewCount);
    if (!learned.size) return;
    // Lemmas are stored in the pack's base script; show them in the one the page is set to.
    const script = activeDisplayScript(readerId, pack);
    const names = [...learned.keys()].map((l) => script ? script.convert(l) : l).join(", ");
    const undo = async () => {
      try {
        // Cards first: a word with review cards no longer offers New.
        const created = result.review ? result.cards.filter((c) => result.review!.cardIds.includes(c.id)) : [];
        let dueReviewCount: number | undefined;
        for (const c of created) dueReviewCount = (await db.call("deleteCard", { cardId: c.id })).dueReviewCount;
        for (const w of learned.values()) {
          const res = await db.call("setVocabStatus", { lang: meta.langCode, lemma: w.lemma, homograph: w.homograph, status: VOCAB_NEW });
          dueReviewCount = res.dueReviewCount;
          if (!unmounted) vocabStatuses[w.lemmaId] = VOCAB_NEW;
        }
        if (unmounted) return;
        if (dueReviewCount !== undefined) setDueReviewCount(dueReviewCount);
        refreshTokenMarks([...learned.values()].map((w) => w.lemmaId));
        for (const c of created) syncCard({ ...c, id: undefined });
        toast(`${names} is New again`);
      } catch (err) {
        toast(`Undo failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
    toast(`Learning ${names}: looked up twice${result.review ? reviewFrom(result.review.dueAt) : ""}`, {
      actionLabel: "Undo",
      onAction: () => void undo(),
    });
  }

  // Use the clicked analysis's location even when Undo is invoked after opening a different word.
  const wordPlace = (dot: HTMLElement): WordPlace => {
    const an = dot.closest<HTMLElement>(".an")!;
    return { corpusId: readerId, workSlug: slug, cite: an.dataset.cite!, tokIdx: Number(an.dataset.tok), morphUd: dot.dataset.morph || null };
  };

  const syncNoteRow = (an: Element) => {
    const saved = [...an.querySelectorAll<HTMLButtonElement>("[data-save-card][data-card-id]")].map((b) => ({
      id: Number(b.dataset.cardId),
      kind: b.dataset.saveCard as CardKind,
      userNote: b.dataset.cardNote || null,
    }));
    an.querySelector(".wp-note-row")?.remove();
    if (saved.length) an.querySelector(".wp-learn-bar")!.insertAdjacentHTML("afterend", renderWordPanelNoteRow(saved));
  };

  // Automatic Learning, explicit saves and Undo all update the same controls. Another passage of this lemma
  // might be open by the time the change arrives; there only the "saved elsewhere" count changes.
  type CardChange = Pick<SavedCardRecord, "lemma" | "homograph" | "cite" | "tokIdx" | "kind">
    & Partial<Pick<SavedCardRecord, "id" | "userNote" | "placed">>;
  const syncCard = (card: CardChange) => {
    const saved = card.id !== undefined;
    scholiaBody.querySelectorAll<HTMLElement>(".an-dot").forEach((dot) => {
      if (dot.dataset.lemma !== card.lemma || dot.dataset.homograph !== card.homograph) return;
      dot.dataset.cards = String(Math.max(0, Number(dot.dataset.cards ?? 0) + (saved ? 1 : -1)));
      paintStatusDot(dot, Number(dot.dataset.cycleStatus) as VocabStatus);
    });
    scholiaBody.querySelectorAll<HTMLButtonElement>(`[data-save-card="${card.kind}"]`).forEach((btn) => {
      const an = btn.closest<HTMLElement>(".an")!;
      const dot = an.querySelector<HTMLElement>(".an-dot")!;
      if (dot.dataset.lemma !== card.lemma || dot.dataset.homograph !== card.homograph) return;
      if (card.placed !== false && an.dataset.cite === card.cite && Number(an.dataset.tok) === card.tokIdx) {
        if (saved) {
          btn.dataset.cardId = String(card.id);
          btn.dataset.cardNote = card.userNote ?? "";
        } else {
          delete btn.dataset.cardId;
          delete btn.dataset.cardNote;
        }
        btn.classList.toggle("is-saved", saved);
        btn.setAttribute("aria-pressed", String(saved));
        syncNoteRow(an);
      } else {
        btn.dataset.otherCards = String(Number(btn.dataset.otherCards) + (saved ? 1 : -1));
      }
      btn.textContent = cardButtonLabel(card.kind, Boolean(btn.dataset.cardId), Number(btn.dataset.otherCards));
    });
  };

  const editCardNote = (toggle: HTMLButtonElement) => {
    const an = toggle.closest(".an")!;
    const row = toggle.closest<HTMLElement>(".wp-note-row")!;
    const cardId = Number(toggle.dataset.wpNoteCard);
    const owner = `[data-save-card][data-card-id="${cardId}"]`;
    const initial = an.querySelector<HTMLButtonElement>(owner)!.dataset.cardNote ?? "";
    row.innerHTML = `<div class="wb-note-edit" style="width:100%;margin:0.2rem 0 0">
      <textarea class="mw-note" rows="2" dir="auto" aria-label="Review note" placeholder="Add a note for review…"></textarea>
      <div class="wb-note-actions">
        <button class="text-action" type="button" data-wp-note-save>Save</button>
        <button class="text-action muted-action" type="button" data-wp-note-cancel>Cancel</button>
      </div>
    </div>`;
    const area = row.querySelector("textarea")!;
    area.value = initial;
    let done = false;
    const close = () => {
      if (done) return;
      done = true;
      syncNoteRow(an);
    };
    const save = async () => {
      if (done) return;
      const note = area.value.trim();
      if (note === initial) return close();
      done = true;
      try {
        await db.call("setCardNote", { cardId, note });
        if (unmounted) return;
        scholiaBody.querySelectorAll<HTMLButtonElement>(owner).forEach((btn) => {
          btn.dataset.cardNote = note;
          syncNoteRow(btn.closest(".an")!);
        });
        toast("Saved");
      } catch (err) {
        done = false;
        toast(`Could not save note: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
    row.querySelectorAll("button").forEach((btn) => btn.addEventListener("pointerdown", (e) => e.preventDefault()));
    row.querySelector("[data-wp-note-save]")!.addEventListener("click", () => void save());
    row.querySelector("[data-wp-note-cancel]")!.addEventListener("click", close);
    row.addEventListener("focusout", (e) => {
      if (!row.contains(e.relatedTarget as Node | null)) void save();
    });
    row.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        void save();
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    });
    area.focus();
    area.setSelectionRange(initial.length, initial.length);
  };

  const restoreCard = async (card: SavedCardRecord, deletedAt: number) => {
    try {
      const res = await db.call("restoreCard", { card, deletedAt });
      if (unmounted) return;
      syncCard(res.card);
      setDueReviewCount(res.dueReviewCount);
      toast("Restored to review");
    } catch (err) {
      toast(`Could not restore card: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const toggleCard = async (btn: HTMLButtonElement) => {
    const dot = btn.closest(".an")!.querySelector<HTMLElement>(".an-dot")!;
    const kind = btn.dataset.saveCard as CardKind;
    const identity = { lang: pack.code, lemma: dot.dataset.lemma!, homograph: dot.dataset.homograph!, kind, ...wordPlace(dot) };
    btn.disabled = true;
    try {
      if (btn.dataset.cardId) {
        const { card, deletedAt, dueReviewCount } = await db.call("deleteCard", { cardId: Number(btn.dataset.cardId) });
        if (unmounted) return;
        syncCard(identity);
        setDueReviewCount(dueReviewCount);
        toast("Removed from review", card ? { actionLabel: "Undo", onAction: () => void restoreCard(card, deletedAt) } : undefined);
        return;
      }
      const res = await db.call("saveCard", identity);
      if (unmounted) return;
      syncCard(res.card);
      setDueReviewCount(res.dueReviewCount);
      const lemmaId = Number(dot.dataset.lemmaId);
      const promoted = kind === "word" && (vocabStatuses[lemmaId] ?? VOCAB_NEW) === VOCAB_NEW;
      if (promoted) {
        vocabStatuses[lemmaId] = VOCAB_LEARNING;
        refreshTokenMarks([lemmaId]);
      }
      toast(kind === "form" ? "Form saved to review: you will parse it"
        : promoted ? "Saved to review · marked Learning"
        : vocabStatuses[lemmaId] === VOCAB_KNOWN ? "Saved · review paused while Known" : "Saved to review");
    } catch (err) {
      toast(`Could not update review card: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      btn.disabled = false;
    }
  };

  /** Sets a looked-up word's status from its apparatus dot; Learning starts its review at this line. */
  const setWordStatus = async (dot: HTMLElement, status: VocabStatus): Promise<boolean> => {
    const lemmaId = Number(dot.dataset.lemmaId);
    if (status === VOCAB_NEW && dotHasCards(dot)) {
      toast(`${dot.dataset.lemma} has review cards: remove them to take it out of review`);
      return false;
    }
    try {
      const res = await db.call("setVocabStatus", {
        lang: dot.dataset.lang!,
        lemma: dot.dataset.lemma!,
        homograph: dot.dataset.homograph!,
        status,
        place: wordPlace(dot),
      });
      if (unmounted) return false;
      vocabStatuses[lemmaId] = status;
      refreshTokenMarks([lemmaId]);
      setDueReviewCount(res.dueReviewCount);
      if (res.reviewCard) syncCard(res.reviewCard);
      if (res.reviewDueAt !== null && res.reviewDueAt > Date.now()) toast(`${dot.dataset.lemma}${reviewFrom(res.reviewDueAt)}`);
      return true;
    } catch (err) {
      toast(`Could not update status: ${err instanceof Error ? err.message : String(err)}`);
      return false;
    }
  };

  const hlMutations = new Map<string, Promise<unknown>>();
  const queueHighlightMutation = (id: string, fn: () => Promise<void>) => {
    const prev = hlMutations.get(id) ?? Promise.resolve();
    const next = prev.then(fn, fn);
    hlMutations.set(id, next);
    void next.finally(() => {
      if (hlMutations.get(id) === next) hlMutations.delete(id);
    });
    return next;
  };

  /** Patches Scholia's saved-highlight controls in place so tag/state updates never drop focus or clobber an edited note. */
  const patchScholiaHighlightControls = (hl: WorkHighlightRecord, opts?: { focusTagInput?: boolean }) => {
    if (!scholiaOpen || scholiaMode !== "span") return;
    const ctrl = scholiaBody.querySelector<HTMLElement>(".sp-hl-controls");
    if (!ctrl || ctrl.dataset.hlId !== hl.id) return;
    const rev = formatHighlightReviewMeta(hl);
    const stateSpan = ctrl.querySelector<HTMLElement>(".sp-hl-state");
    if (stateSpan) {
      stateSpan.className = `sp-hl-state is-${hl.reviewState}`;
      stateSpan.textContent = rev.label;
    }
    const stateBtn = ctrl.querySelector<HTMLButtonElement>("[data-hl-state]");
    if (stateBtn) {
      stateBtn.dataset.hlState = rev.nextState;
      stateBtn.textContent = rev.actionLabel;
      stateBtn.disabled = false;
    }
    const tagList = ctrl.querySelector<HTMLElement>(".hl-tag-list");
    if (tagList) tagList.innerHTML = renderTagChipsHtml(hl.tags);
    const dl = ctrl.querySelector<HTMLDataListElement>("datalist");
    if (dl) {
      const suggestions = knownTags.filter((t) => !hl.tags.includes(t));
      dl.innerHTML = suggestions.map((t) => `<option value="${esc(t)}"></option>`).join("");
    }
    if (opts?.focusTagInput) ctrl.querySelector<HTMLInputElement>("[data-hl-tag-input]")?.focus();
  };

  const saveCurrentSpan = async (
    span: { startCite: string; startTok: number; endCite: string; endTok: number; side?: string },
    reviewState: HighlightReviewState,
    openInScholia: boolean,
  ) => {
    const seq = openInScholia ? ++lookupSeq : lookupSeq;
    spanSavesInFlight++;
    try {
      const res = await db.call("saveHighlight", {
        lang: meta.langCode,
        corpusId: readerId,
        workSlug: slug,
        startCite: span.startCite,
        startTok: span.startTok,
        endCite: span.endCite,
        endTok: span.endTok,
        side: span.side,
        reviewState,
      });
      setDueReviewCount(res.dueReviewCount);
      if (unmounted) return;
      const idx = workHighlights.findIndex((h) => h.id === res.highlight.id);
      if (idx >= 0) workHighlights[idx] = res.highlight;
      else workHighlights.push(res.highlight);
      paintHighlights();
      if (seq === lookupSeq && (openInScholia || (scholiaOpen && scholiaMode === "span"))) {
        void inspectSpan({ ...span, highlightId: res.highlight.id }, false);
      }
      if (res.created) {
        const createdId = res.highlight.id;
        let undone = false;
        const msg = span.side ? "Phrase saved"
          : reviewState === "active" ? `Phrase saved & added to review${res.highlight.dueAt ? reviewFrom(res.highlight.dueAt) : ""}`
          : "Phrase saved (not in review)";
        toast(msg, {
          actionLabel: "Undo",
          onAction: () => {
            if (undone) return;
            undone = true;
            void (async () => {
              try {
                const del = await db.call("deleteHighlight", { id: createdId });
                setDueReviewCount(del.dueReviewCount);
                if (unmounted) return;
                workHighlights = workHighlights.filter((h) => h.id !== createdId);
                paintHighlights();
                if (scholiaOpen && scholiaMode === "span" && currentEntry?.kind === "span" && currentEntry.highlightId === createdId) {
                  if (span.side) closeScholia();
                  else void inspectSpan({ ...span, highlightId: null }, false);
                }
                toast("Undid phrase save");
              } catch (err) {
                undone = false;
                toast(`Undo failed: ${err instanceof Error ? err.message : String(err)}`);
              }
            })();
          },
        });
      } else {
        toast("Opened existing phrase");
      }
    } catch (err) {
      toast(`Could not save phrase: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      spanSavesInFlight--;
    }
  };

  const restoreDeletedHighlight = async (hl: HighlightRecord, deletedAt: number) => {
    const res = await db.call("restoreHighlight", { highlight: hl, deletedAt });
    setDueReviewCount(res.dueReviewCount);
    if (unmounted) return;
    if (!workHighlights.some((h) => h.id === res.highlight.id)) workHighlights.push(res.highlight);
    paintHighlights();
    toast("Phrase restored");
  };

  const commitHighlightNote = (area: HTMLTextAreaElement) => {
    const id = area.closest<HTMLElement>("[data-hl-id]")?.dataset.hlId;
    if (!id) return;
    const raw = area.value;
    const next = raw.trim() || null;
    void queueHighlightMutation(id, async () => {
      const hl = workHighlights.find((h) => h.id === id);
      if (!hl || (hl.note ?? null) === next) return;
      try {
        const res = await db.call("updateHighlight", { id, note: raw });
        if (unmounted) return;
        const idx = workHighlights.findIndex((h) => h.id === id);
        if (idx >= 0) workHighlights[idx] = res.highlight;
        const btn = textEl.querySelector<HTMLButtonElement>(`.hl-btn[data-hl-open="${CSS.escape(id)}"]`);
        if (btn) labelPhraseMarker(btn, res.highlight.note);
        toast("Saved");
      } catch (err) {
        toast(`Could not save note: ${err instanceof Error ? err.message : String(err)}`);
      }
    });
  };

  const commitHighlightTags = (
    id: string,
    transform: (prev: readonly string[]) => string[],
    opts?: { focusTagInput?: boolean },
  ) =>
    queueHighlightMutation(id, async () => {
      const hl = workHighlights.find((h) => h.id === id);
      if (!hl) return;
      const normalized = normalizeTags(transform(hl.tags));
      if (normalized.join("\0") === hl.tags.join("\0")) return;
      try {
        const res = await db.call("updateHighlight", { id, tags: normalized });
        if (unmounted) return;
        const idx = workHighlights.findIndex((h) => h.id === id);
        if (idx >= 0) workHighlights[idx] = res.highlight;
        knownTags = [...new Set([...knownTags, ...res.highlight.tags])].sort((a, b) => a.localeCompare(b, "en"));
        patchScholiaHighlightControls(res.highlight, opts);
      } catch (err) {
        toast(`Could not update tags: ${err instanceof Error ? err.message : String(err)}`);
      }
    });

  scholiaBody.addEventListener("focusout", (e) => {
    const target = e.target as HTMLElement | null;
    const nextFocus = e.relatedTarget as HTMLElement | null;
    if (nextFocus?.closest("[data-hl-delete]")) return;
    if (target instanceof HTMLTextAreaElement && target.matches("[data-hl-note]")) {
      commitHighlightNote(target);
    } else if (target instanceof HTMLInputElement && target.matches("[data-hl-tag-input]") && target.value.trim()) {
      if (nextFocus?.closest("[data-hl-tag-rm]")) return;
      const id = target.closest<HTMLElement>("[data-hl-id]")?.dataset.hlId;
      if (id) {
        const added = normalizeTags(target.value);
        target.value = "";
        void commitHighlightTags(id, (prev) => [...prev, ...added]);
      }
    }
  });

  scholiaBody.addEventListener("change", (e) => {
    const box = e.target instanceof HTMLInputElement && e.target.matches("[data-hl-add-review]") ? e.target : null;
    if (box) draftAddToReview = box.checked;
  });

  scholiaBody.addEventListener("keydown", (e) => {
    const target = e.target as HTMLElement | null;
    // The desk's Esc shortcut ignores form fields; the checkbox is not a text field, so Esc still closes the draft.
    if (e.key === "Escape" && target instanceof HTMLInputElement && target.matches("[data-hl-add-review]")) {
      e.preventDefault();
      closeScholia();
      return;
    }
    if (target instanceof HTMLTextAreaElement && target.matches("[data-hl-note]") && (e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      commitHighlightNote(target);
      return;
    }
    if (target instanceof HTMLInputElement && target.matches("[data-hl-tag-input]") && (e.key === "Enter" || e.key === ",")) {
      e.preventDefault();
      const id = target.closest<HTMLElement>("[data-hl-id]")?.dataset.hlId;
      if (id && target.value.trim()) {
        const added = normalizeTags(target.value);
        target.value = "";
        void commitHighlightTags(id, (prev) => [...prev, ...added], { focusTagInput: true });
      }
    }
  });

  // Delegate familiarity, save-card, span/highlight and pre-reading actions inside the apparatus.
  /** The row whose passage the panel shows in every edition. */
  let passageRow: HTMLElement | null = null;
  /** A passage as this edition and every other has it, this one first. */
  const passageSections = async (cite: string): Promise<EditionSection[]> => {
    const own: Edition = { readerId, slug, label: editionLabel(findCatalogReader(readerId)!, slug), work: meta.work };
    const verses = versesOf(cite);
    return Promise.all([{ label: own.label, editions: [own] }, ...editions].map(async (choice, i) => {
      const refs = i ? refsInEdition(readerId, slug, verses, choice) : [{ edition: own, cite, chapter: false }];
      const link = ({ work, readerId: otherId, slug: otherSlug }: Edition, at: string) => ({
        cite: formatCite(work, at),
        href: i ? `#/${otherId}/read/${otherSlug}?cite=${encodeURIComponent(at)}` : undefined,
      });
      const bytes = refs.length ? choiceBytes(choice) : 0;
      if (!refs.length || bytes) return { label: choice.label, bytes, passages: refs.map((r) => link(r.edition, r.cite)) };
      const [type, read] = await Promise.all([typeOf(choice.editions[0]!.readerId), readRefs(refs)]);
      const passages = new Map<string, EditionSection["passages"][number]>();
      for (const ref of refs) {
        const passage = read(ref);
        if (passage) {
          passages.set(`${ref.edition.slug}\0${passage.cite}`, {
            ...link(ref.edition, passage.cite),
            lang: type.lang,
            dir: type.dir,
            lines: passage.lines.map(type.show),
          });
        } else if (ref.chapter) {
          passages.set(`${ref.edition.slug}\0${ref.cite}`, { ...link(ref.edition, ref.cite), note: "Only the chapter is matched" });
        }
      }
      return { label: choice.label, passages: [...passages.values()] };
    }));
  };
  const openPassage = async (row: HTMLElement) => {
    const seq = ++lookupSeq;
    passageRow = row;
    const cite = row.dataset.cite!;
    currentEntry = null;
    currentSpanBreakdown = null;
    if (activeSpanHighlight) {
      activeSpanHighlight = null;
      paintActiveSpan();
    }
    textEl.querySelector(".w.is-active")?.classList.remove("is-active");
    scholiaTitle.innerHTML = `${esc(passageLabel(cite))} · Editions`;
    scholiaTitle.title = "";
    scholiaTitle.setAttribute("lang", "en");
    scholiaTitle.removeAttribute("dir");
    scholiaBack.hidden = true;
    scholiaBody.innerHTML = `<p class="wp-empty">Loading…</p>`;
    setScholiaOpen(true);
    scholiaMode = "editions";
    keepAboveApparatus(row);
    const sections = await passageSections(cite).catch((err: unknown) => (err instanceof Error ? err : new Error(String(err))));
    if (unmounted || seq !== lookupSeq || scholiaMode !== "editions") return;
    scholiaBody.innerHTML = sections instanceof Error
      ? `<p class="wp-empty">Unable to load the other editions: ${esc(sections.message)}</p>`
      : renderPassageEditions(sections);
    scholiaBody.scrollTop = 0;
  };

  scholiaBody.addEventListener("click", async (e) => {
    const target = e.target as HTMLElement;
    const download = target.closest<HTMLButtonElement>("[data-edition-download]");
    if (download) {
      const choice = editions.find((c) => c.label === download.dataset.editionDownload)!;
      download.disabled = true;
      await installChoice(choice, (p) => { download.textContent = progressText(p); });
      if (unmounted) return;
      fillChoices();
      if (scholiaMode === "editions") void openPassage(passageRow!);
      return;
    }
    const noteShow = target.closest<HTMLButtonElement>("[data-note-show]");
    if (noteShow) {
      scholiaBody.querySelector<HTMLElement>(".wp-note")!.dataset.show = noteShow.dataset.noteShow!;
      scholiaBody.querySelectorAll("[data-note-show]").forEach((b) => b.setAttribute("aria-pressed", String(b === noteShow)));
      return;
    }
    const noteFull = target.closest<HTMLButtonElement>("[data-note-full]");
    if (noteFull) {
      noteFull.setAttribute("aria-pressed", String(scholiaBody.querySelector(".wp-note")!.classList.toggle("is-full")));
      return;
    }
    const openHlBtn = target.closest<HTMLButtonElement>("[data-open-highlight]");
    if (openHlBtn) {
      const hl = workHighlights.find((h) => h.id === openHlBtn.dataset.openHighlight);
      if (hl) {
        void inspectSpan({ startCite: hl.startCite, startTok: hl.startTok, endCite: hl.endCite, endTok: hl.endTok, highlightId: hl.id }, true);
      }
      return;
    }
    const expandBtn = target.closest<HTMLButtonElement>("[data-expand-phrase]");
    if (expandBtn && currentEntry?.kind === "word") {
      const rowEl = currentEntry.el?.closest<HTMLElement>(".row")
        ?? textEl.querySelector<HTMLElement>(`.row[data-cite="${CSS.escape(currentEntry.cite)}"]`);
      const range = rowEl ? expandClauseAroundToken(rowEl, currentEntry.tokIdx) : { startTok: currentEntry.tokIdx, endTok: currentEntry.tokIdx };
      void inspectSpan({
        startCite: currentEntry.cite,
        startTok: range.startTok,
        endCite: currentEntry.cite,
        endTok: range.endTok,
      }, true);
      return;
    }
    const nudgeBtn = target.closest<HTMLButtonElement>("[data-span-nudge]");
    if (nudgeBtn && !nudgeBtn.disabled && currentEntry?.kind === "span") {
      const dir = nudgeBtn.dataset.spanNudge!;
      let { startCite, startTok, endCite, endTok } = currentEntry;
      let startOrd = currentSpanBreakdown?.startOrd ?? 0;
      let endOrd = currentSpanBreakdown?.endOrd ?? startOrd;
      if (dir === "start-prev") {
        const prev = stepToken(startCite, startTok, -1);
        if (!prev) return;
        startCite = prev.cite;
        startTok = prev.tokIdx;
        startOrd = prev.ord;
      } else if (dir === "start-next") {
        const next = stepToken(startCite, startTok, 1);
        if (!next) return;
        startCite = next.cite;
        startTok = next.tokIdx;
        startOrd = next.ord;
      } else if (dir === "end-prev") {
        const prev = stepToken(endCite, endTok, -1);
        if (!prev) return;
        endCite = prev.cite;
        endTok = prev.tokIdx;
        endOrd = prev.ord;
      } else if (dir === "end-next") {
        const next = stepToken(endCite, endTok, 1);
        if (!next) return;
        endCite = next.cite;
        endTok = next.tokIdx;
        endOrd = next.ord;
      }
      if (startOrd > endOrd || (startOrd === endOrd && startTok > endTok)) return;
      if (endOrd - startOrd >= MAX_HIGHLIGHT_ROWS) return;
      if (currentEntry.highlightId) {
        const hlId = currentEntry.highlightId;
        const seq = lookupSeq;
        const nudgeBtns = [...scholiaBody.querySelectorAll<HTMLButtonElement>("[data-span-nudge]")];
        const prevDisabled = nudgeBtns.map((b) => b.disabled);
        nudgeBtns.forEach((b) => { b.disabled = true; });
        await queueHighlightMutation(hlId, async () => {
          try {
            const res = await db.call("updateHighlight", {
              id: hlId,
              startCite,
              startTok,
              endCite,
              endTok,
            });
            if (unmounted) return;
            const idx = workHighlights.findIndex((h) => h.id === res.highlight.id);
            if (idx >= 0) workHighlights[idx] = res.highlight;
            if (seq === lookupSeq && currentEntry?.kind === "span" && currentEntry.highlightId === hlId) {
              // The painted span follows the nudged phrase at once; until the panel re-reads it, it would look like a draft.
              activeSpanHighlight = { startOrd: res.highlight.startOrd, startTok, endOrd: res.highlight.endOrd, endTok };
            }
            paintHighlights();
            if (scholiaOpen && scholiaMode === "span" && seq === lookupSeq && currentEntry?.kind === "span" && currentEntry.highlightId === hlId) {
              void inspectSpan({ startCite, startTok, endCite, endTok, highlightId: res.highlight.id }, false);
            }
          } catch (err) {
            if (!unmounted && seq === lookupSeq) {
              nudgeBtns.forEach((b, i) => { b.disabled = prevDisabled[i] ?? false; });
            }
            toast(err instanceof Error ? err.message : String(err));
          }
        });
      } else {
        void inspectSpan({ startCite, startTok, endCite, endTok, highlightId: null }, false);
      }
      return;
    }
    const spInspectBtn = target.closest<HTMLButtonElement>("[data-sp-inspect]");
    if (spInspectBtn && currentSpanBreakdown) {
      const tok = currentSpanBreakdown.tokens[Number(spInspectBtn.dataset.spInspect)];
      if (tok) {
        const el = findTokenEl(tok.cite, tok.tokIdx) ?? undefined;
        const aIds = el
          ? (el.dataset.a ?? "").split(" ").filter(Boolean).map(Number)
          : [...(tok.analysisIds ?? [])];
        void inspectWord({ word: tok.surface, cite: tok.cite, tokIdx: tok.tokIdx, analysisIds: aIds, el }, true, true);
      }
      return;
    }
    const saveHlBtn = target.closest<HTMLButtonElement>("[data-hl-save]");
    if (saveHlBtn && currentEntry?.kind === "span") {
      saveHlBtn.disabled = true;
      const addToReview = scholiaBody.querySelector<HTMLInputElement>("[data-hl-add-review]")?.checked ?? true;
      await saveCurrentSpan(currentEntry, addToReview ? "active" : "paused", false);
      // A saved phrase re-renders the panel (the button is gone); a failed save leaves the draft to try again.
      if (saveHlBtn.isConnected) saveHlBtn.disabled = false;
      return;
    }
    if (target.closest("[data-hl-discard]") && currentEntry?.kind === "span") {
      closeScholia();
      return;
    }
    const hlCopyBtn = target.closest<HTMLButtonElement>("[data-hl-copy]");
    if (hlCopyBtn) {
      const controls = hlCopyBtn.closest<HTMLElement>("[data-hl-id]")!;
      const hl = workHighlights.find((h) => h.id === controls.dataset.hlId)!;
      let text: string;
      let cite: string;
      if (hl.side) {
        const end = textEl.querySelector<HTMLElement>(`.row[data-cite="${CSS.escape(hl.endCite)}"]`)!;
        text = hl.quote!.exact;
        cite = formatSpanCite(meta.work, hl.startCite, lastLineCite(end));
      } else {
        const from = findTokenEl(hl.startCite, hl.startTok)!;
        const range = document.createRange();
        range.setStartBefore(from);
        range.setEndAfter(findTokenEl(hl.endCite, hl.endTok)!);
        const side = from.closest<HTMLElement>(".col")!.dataset.side!;
        text = quoteRange(range, textEl.querySelectorAll(`.col[data-side="${CSS.escape(side)}"]`)).text;
        const { excerpt } = currentSpanBreakdown!;
        cite = formatSpanCite(meta.work, excerpt.cite, excerpt.endCite);
      }
      const note = controls.querySelector<HTMLTextAreaElement>("[data-hl-note]")!.value;
      const url = `${location.origin}${location.pathname}${workPath}?cite=${encodeURIComponent(hl.startCite)}&hl=${encodeURIComponent(hl.id)}`;
      navigator.clipboard?.writeText(citedCopy(text, cite, note, url)).catch(() => {});
      toast("Copied phrase");
      return;
    }
    const hlStateBtn = target.closest<HTMLButtonElement>("[data-hl-state]");
    if (hlStateBtn && !hlStateBtn.disabled) {
      const id = hlStateBtn.closest<HTMLElement>("[data-hl-id]")?.dataset.hlId;
      if (!id) return;
      const nextState = hlStateBtn.dataset.hlState as HighlightReviewState;
      hlStateBtn.disabled = true;
      await queueHighlightMutation(id, async () => {
        try {
          const res = await db.call("updateHighlight", { id, reviewState: nextState });
          setDueReviewCount(res.dueReviewCount);
          if (unmounted) return;
          const idx = workHighlights.findIndex((h) => h.id === id);
          if (idx >= 0) workHighlights[idx] = res.highlight;
          patchScholiaHighlightControls(res.highlight);
          toast(nextState === "paused" ? "Review paused (phrase kept in text)" : "Resumed in review");
        } catch (err) {
          hlStateBtn.disabled = false;
          toast(`Could not update review state: ${err instanceof Error ? err.message : String(err)}`);
        }
      });
      return;
    }
    const hlDelBtn = target.closest<HTMLButtonElement>("[data-hl-delete]");
    if (hlDelBtn && !hlDelBtn.disabled) {
      const id = hlDelBtn.dataset.hlDelete!;
      hlDelBtn.disabled = true;
      try {
        const res = await db.call("deleteHighlight", { id });
        setDueReviewCount(res.dueReviewCount);
        if (unmounted) return;
        workHighlights = workHighlights.filter((h) => h.id !== id);
        closeScholia();
        paintHighlights();
        if (res.highlight) {
          const deletedHl = res.highlight;
          const deletedAt = res.deletedAt;
          let restored = false;
          toast("Phrase removed", {
            actionLabel: "Undo",
            onAction: () => {
              if (restored) return;
              restored = true;
              void restoreDeletedHighlight(deletedHl, deletedAt).catch((err) => {
                restored = false;
                toast(`Could not restore phrase: ${err instanceof Error ? err.message : String(err)}`);
              });
            },
          });
        } else {
          toast("Phrase removed");
        }
      } catch (err) {
        hlDelBtn.disabled = false;
        toast(`Could not remove phrase: ${err instanceof Error ? err.message : String(err)}`);
      }
      return;
    }
    const tagRmBtn = target.closest<HTMLButtonElement>("[data-hl-tag-rm]");
    if (tagRmBtn) {
      const id = tagRmBtn.closest<HTMLElement>("[data-hl-id]")?.dataset.hlId;
      const toRemove = tagRmBtn.dataset.hlTagRm;
      if (id && toRemove) {
        await commitHighlightTags(id, (prev) => prev.filter((t) => t !== toRemove));
      }
      return;
    }
    const prepAct = target.closest<HTMLButtonElement>("[data-prep-act], [data-prep-check]");
    if (prepAct) {
      const boxes = [...scholiaBody.querySelectorAll<HTMLInputElement>("[data-prep-lemma]")];
      if (prepAct.dataset.prepCheck) {
        boxes.forEach((b) => { b.checked = false; });
        return;
      }
      const ids = boxes.filter((b) => b.checked).map((b) => Number(b.dataset.prepLemma));
      if (!ids.length) {
        toast("Check the words first");
        return;
      }
      const status = Number(prepAct.dataset.prepAct) as VocabStatus;
      const label = status === VOCAB_KNOWN ? "known" : "learning";
      await applyBulkVocab(
        { readerId, lemmaIds: ids, status },
        `Checked words already ${label}`,
        (n) => `Marked ${n} ${n === 1 ? "word" : "words"} ${label}`,
      );
      return;
    }
    const toggleForm = target.closest<HTMLButtonElement>("[data-toggle-form-card]");
    if (toggleForm) {
      const details = toggleForm.closest(".an")?.querySelector<HTMLDetailsElement>(".form-card");
      if (details) details.open = !details.open;
      return;
    }
    const chip = target.closest<HTMLButtonElement>("[data-gfeat]");
    if (chip) {
      const feat = chip.dataset.gfeat!;
      const label = chip.dataset.glabel!;
      const status = nextVocabStatus(grammarStatuses[feat] ?? VOCAB_NEW);
      try {
        await db.call("setGrammarStatus", { lang: meta.langCode, feat, status });
        if (unmounted) return;
        if (status === VOCAB_NEW) delete grammarStatuses[feat];
        else grammarStatuses[feat] = status;
        scholiaBody.querySelectorAll<HTMLButtonElement>(`[data-gfeat="${CSS.escape(feat)}"]`).forEach((b) => {
          b.dataset.gstate = String(status);
          b.setAttribute("aria-pressed", String(status !== VOCAB_NEW));
          b.title = grammarChipTitle(label, status);
        });
        scholiaBody.querySelectorAll<HTMLElement>(".gchips").forEach((group) => {
          const groupChips = [...group.querySelectorAll<HTMLButtonElement>("[data-gfeat]")].map((b) => ({
            key: b.dataset.gfeat!,
            label: b.dataset.glabel!,
          }));
          const nextHtml = renderGrammarActionLinks(groupChips, grammarStatuses, {
            readerId,
            packId: packId || pack.code,
            workSlug: slug,
            hasTables: Boolean(pack.tables),
          });
          const existing = group.querySelector(".gchips-actions");
          if (existing) existing.outerHTML = nextHtml;
          else if (nextHtml) group.insertAdjacentHTML("beforeend", nextHtml);
        });
        grammarMatch = createGrammarMatcher(learningGrammarKeys(grammarStatuses));
        markGrammar(textEl);
        toast(
          status === VOCAB_LEARNING
            ? `Learning the ${label}${marksOn ? "" : ": turn on Marks (m) to see it in the text"}`
            : status === VOCAB_KNOWN ? `Marked the ${label} known` : `Stopped tracking the ${label}`,
        );
      } catch (err) {
        toast(`Could not update grammar: ${err instanceof Error ? err.message : String(err)}`);
      }
      return;
    }
    const dot = target.closest<HTMLButtonElement>(".an-dot");
    if (dot) {
      await setWordStatus(dot, nextVocabStatus(Number(dot.dataset.cycleStatus) as VocabStatus, dotHasCards(dot)));
      return;
    }
    const noteToggle = target.closest<HTMLButtonElement>("[data-wp-note-card]");
    if (noteToggle) {
      editCardNote(noteToggle);
      return;
    }
    const saveBtn = target.closest<HTMLButtonElement>("[data-save-card]");
    if (saveBtn) await toggleCard(saveBtn);
  });

  // Chunk loaders (prev / next)
  let loadingChunk = false;
  /** Bumped when jumpToCite re-windows the text, so a chunk load already in flight is dropped instead of spliced in. */
  let windowEpoch = 0;
  const loadMore = async (direction: "prev" | "next") => {
    if (loadingChunk || unmounted) return;
    loadingChunk = true;
    const epoch = windowEpoch;
    try {
      if (direction === "next" && loadedEnd < meta.rowCount) {
        const chunk = await db.call("getWorkRows", { readerId, slug, startOrd: loadedEnd, limit: CHUNK_SIZE });
        if (unmounted || epoch !== windowEpoch) return;
        await readBeside(chunk.rows.map((r) => r.cite));
        if (unmounted || epoch !== windowEpoch) return;
        Object.assign(analysesCache, chunk.analyses);
        const frag = document.createElement("div");
        frag.innerHTML = chunk.rows.map((r) =>
          renderRowHtml(r, meta.site, pack, activeSideIds, analysesCache, vocabStatuses, bookmarks.has(r.cite), meta.work),
        ).join("");
        applyDisplayScript(frag, readerId, pack);
        markGrammar(frag);
        decorateRows(frag);
        if (readingAid !== "off") syncReadingAid(frag, true);
        textEl.append(...frag.childNodes);
        paintBeside();
        if (isManuscriptReader) decorateManuscriptText(readerId, meta.work.collection, textEl, slug);
        loadedEnd += chunk.rows.length;
        syncChunkBars();
        paintHighlights();
      } else if (direction === "prev" && loadedStart > 0) {
        const prevStart = Math.max(0, loadedStart - CHUNK_SIZE);
        const count = loadedStart - prevStart;
        const prevHeight = document.documentElement.scrollHeight;
        const chunk = await db.call("getWorkRows", { readerId, slug, startOrd: prevStart, limit: count });
        if (unmounted || epoch !== windowEpoch) return;
        await readBeside(chunk.rows.map((r) => r.cite));
        if (unmounted || epoch !== windowEpoch) return;
        Object.assign(analysesCache, chunk.analyses);
        const frag = document.createElement("div");
        frag.innerHTML = chunk.rows.map((r) =>
          renderRowHtml(r, meta.site, pack, activeSideIds, analysesCache, vocabStatuses, bookmarks.has(r.cite), meta.work),
        ).join("");
        applyDisplayScript(frag, readerId, pack);
        markGrammar(frag);
        decorateRows(frag);
        if (readingAid !== "off") syncReadingAid(frag, true);
        textEl.prepend(...frag.childNodes);
        paintBeside();
        if (isManuscriptReader) decorateManuscriptText(readerId, meta.work.collection, textEl, slug);
        loadedStart = prevStart;
        syncChunkBars();
        paintHighlights();
        window.scrollBy(0, document.documentElement.scrollHeight - prevHeight);
      }
    } catch (err) {
      if (!unmounted && epoch === windowEpoch) {
        toast(`Could not load passages: ${err instanceof Error ? err.message : String(err)}`);
      }
    } finally {
      loadingChunk = false;
    }
  };

  loadNextBtn.addEventListener("click", () => void loadMore("next"));
  loadPrevBtn.addEventListener("click", () => void loadMore("prev"));

  // The row under the reading line, two fifths down, is the one being read: the running head, the address bar, the
  // saved place, the outline and `k` follow it.
  const readingLineY = () => Math.max(140, window.innerHeight * 0.4);
  const topbarBottom = () => document.querySelector<HTMLElement>(".topbar")?.getBoundingClientRect().bottom ?? 0;
  const rows = textEl.getElementsByClassName("row") as HTMLCollectionOf<HTMLElement>;
  const atTop = () => window.scrollY <= 8 && loadedStart === 0;
  const rowAtReadingLine = () => {
    let current = rows[0];
    if (atTop()) return current;
    const line = readingLineY();
    const hit = document.elementFromPoint(window.innerWidth / 2, line)?.closest<HTMLElement>(".row");
    if (hit && textEl.contains(hit)) return hit;
    // Between passages (e.g. a plate) or behind a panel, use the last visible row above the line.
    for (const row of rows) {
      const rect = row.getBoundingClientRect();
      if (rect.top > line) break;
      if (rect.height) current = row;
    }
    return current;
  };
  const here = (): ReadingPlace | undefined => {
    const row = rowAtReadingLine();
    if (!row) return undefined;
    const y = readingLineY();
    const line = atTop() ? null : lineAt(row, y);
    const own = line && line !== row.querySelector(".l[data-n]") ? line : null;
    return {
      row,
      cite: lineCiteOf(row, own),
      ord: Number(row.dataset.ord),
      line: Number(own?.dataset.n ?? 0),
      offset: Math.round((own ?? row).getBoundingClientRect().top - y),
    };
  };

  // The saved place moves as the reader reads on: not on opening or jumping somewhere, and not on a look back until
  // they have settled there.
  let mark = savedAt ? { ord: savedAt.ord, line: savedAt.line ?? 0 } : undefined;
  let lastSavedCite = savedCite;
  let furthestOrd = meta.progress?.furthestOrd ?? 0;
  /** Arrived by citation and not yet read on from there. */
  let held = restore?.held ?? false;
  /** Pixels scrolled forward by hand since arriving or turning back. */
  let readOn = 0;
  /** When the reader was first seen behind the saved place, while they stay there. */
  let behindSince: number | undefined;
  const isBehindMark = (at: { ord: number; line: number }) =>
    mark !== undefined && (at.ord - mark.ord || at.line - mark.line) < 0;

  const returnBar = document.getElementById("return-bar")!;
  const returnBtn = document.getElementById("return-btn")!;
  let returnTo: { cite: string; offset?: number } | undefined;
  const offerReturn = (cite: string, offset?: number, lead = "Back to") => {
    returnTo = { cite, offset };
    returnBtn.textContent = `${lead} ${cite === "t" ? "the start" : citeText(cite)}`;
    returnBar.hidden = false;
  };

  const workPath = `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(slug)}`;
  let ownCite = targetCite ?? null;
  /** The address names the passage being read; the history entry remembers where the page was. */
  const writeUrl = (cite: string, offset?: number) => {
    const [path, query] = location.hash.split("?");
    const params = new URLSearchParams(query);
    // A pause flushed after leaving must not rename the next page's entry.
    if (unmounted || path !== workPath || params.get("cite") !== ownCite) return;
    ownCite = cite;
    params.set("cite", cite);
    // The word and phrase a link named belong to the passage it arrived at.
    params.delete("w");
    params.delete("hl");
    params.delete("note");
    history.replaceState({ place: { cite, offset, held, saved: lastSavedCite ?? null } }, "", `${workPath}?${params}`);
  };

  /** Names the passage in the running head and the contents drawer, and aims `k` at its row. */
  const showPlace = (row: HTMLElement, cite: string) => {
    focusedRowEl = row;
    setRunningCite(cite === "t" ? "" : citeText(cite));
    const ord = Number(row.dataset.ord);
    const outlineLinks = document.querySelectorAll<HTMLAnchorElement>("#contents-drawer [data-jump-ord]");
    let activeLink: HTMLAnchorElement | null = null;
    outlineLinks.forEach((a) => {
      a.classList.remove("is-here");
      if (Number(a.dataset.jumpOrd) <= ord) activeLink = a;
    });
    (activeLink as HTMLAnchorElement | null)?.classList.add("is-here");
  };

  /** The reader has scrolled to `at`: the saved place follows only if they are reading on from there. */
  const keepPlace = (at: ReadingPlace) => {
    if (held) {
      if (readOn < window.innerHeight / 2) return;
      held = false;
      returnBar.hidden = true;
    }
    if (isBehindMark(at)) {
      if (behindSince === undefined) {
        behindSince = Date.now();
        readOn = 0;
      }
      if (readOn < window.innerHeight || Date.now() - behindSince < SETTLE_MS) return;
    }
    behindSince = undefined;
    mark = { ord: at.ord, line: at.line };
    if (at.cite === lastSavedCite) return;
    lastSavedCite = at.cite;
    void db.call("saveProgress", { corpusId: readerId, workSlug: slug, cite: at.cite, ord: at.ord }).catch(() => {});
    furthestOrd = Math.max(furthestOrd, at.ord);
    const rec = { corpusId: readerId, workSlug: slug, lastCite: at.cite, furthestOrd, updatedAt: Date.now() };
    appState.bootInfo.latestProgress = rec;
    appState.bootInfo.recentProgress = [
      rec,
      ...(appState.bootInfo.recentProgress ?? []).filter((p) => !(p.corpusId === readerId && p.workSlug === slug)),
    ].slice(0, 5);
  };

  let progressTimer: number | undefined;
  let pending: ReadingPlace | undefined;
  const dropPending = () => {
    window.clearTimeout(progressTimer);
    progressTimer = undefined;
    pending = undefined;
  };
  const flushProgress = () => {
    const at = pending;
    dropPending();
    if (!at) return;
    showPlace(at.row, at.cite);
    keepPlace(at);
    writeUrl(at.cite, at.offset);
  };

  let reaimToken = 0;
  /** Scrolls to where `aim` says, until it holds still. */
  const scrollAiming = (aim: () => number, instant: boolean) => {
    const behavior = instant ? "auto" : "smooth";
    let aimed = aim();
    window.scrollTo({ top: aimed, behavior });
    // Rows skipped by content-visibility are laid out at an estimated height until they are first drawn; when the rows
    // between here and the passage get their real heights it moves, so keep re-aiming until it holds still. A newer
    // jump or the reader scrolling by hand ends it, so it never pulls the page back from under them.
    const token = ++reaimToken;
    let frames = 0;
    let still = 0;
    const reaim = () => {
      if (unmounted || token !== reaimToken || ++frames > 90) return;
      const now = aim();
      if (Math.abs(now - aimed) > 1) {
        aimed = now;
        still = 0;
        window.scrollTo({ top: aimed, behavior });
      } else if (++still >= 15) return;
      requestAnimationFrame(reaim);
    };
    requestAnimationFrame(reaim);
  };
  /** Center a short line on the reading line; keep the start of a longer passage just above it. */
  const scrollToReadingLine = (el: HTMLElement, instant: boolean) => scrollAiming(() => {
    const rect = el.getBoundingClientRect();
    const offset = Math.max(topbarBottom() + 16, readingLineY() - Math.min(48, rect.height / 2));
    return rect.top + window.scrollY - offset;
  }, instant);
  /** Centers `el` in what the top bar and the word panel leave of the window. */
  const centerInView = (el: HTMLElement) => scrollAiming(() => {
    const rect = el.getBoundingClientRect();
    const floor = scholiaOpen ? scholiaEl.getBoundingClientRect().top : window.innerHeight;
    return rect.top + window.scrollY - (topbarBottom() + floor - rect.height) / 2;
  }, true);

  /**
   * How a citation is reached: by a link (a search hit, a saved phrase), by opening the work at its saved place, by Back
   * or reload, by a jump within the open work, or by the way back from one.
   */
  type Arrival = "link" | "resume" | "restore" | "jump" | "return";

  // Show any citation of the current work (re-windowing if outside loaded range).
  const goToCite = (cite: string, how: Arrival, offset?: number): Promise<void> => {
    const moving = moveToCite(cite, how, offset);
    const token = reaimToken;
    return moving.catch((err: unknown) => {
      if (!unmounted && token === reaimToken) {
        toast(`Could not jump to passage: ${err instanceof Error ? err.message : String(err)}`);
      }
    });
  };

  const moveToCite = async (cite: string, how: Arrival, offset?: number) => {
    const token = ++reaimToken;
    const from = how === "jump" ? here() : undefined;
    const found = how === "resume" ? savedAt
      : how === "link" || how === "restore" ? initialTarget
      : await db.call("findRowOrd", { readerId, slug, cite });
    if (unmounted || token !== reaimToken) return;
    if (!found) {
      toast(`Passage “${cite}” not found`);
      return;
    }
    if (found.ord < loadedStart || found.ord >= loadedEnd) {
      const epoch = ++windowEpoch;
      const winStart = Math.max(0, found.ord - 6);
      const chunk = await db.call("getWorkRows", { readerId, slug, startOrd: winStart, limit: CHUNK_SIZE });
      if (unmounted || token !== reaimToken || epoch !== windowEpoch) return;
      await readBeside(chunk.rows.map((r) => r.cite));
      if (unmounted || token !== reaimToken || epoch !== windowEpoch) return;
      Object.assign(analysesCache, chunk.analyses);
      loadedStart = winStart;
      loadedEnd = winStart + chunk.rows.length;
      textEl.innerHTML = chunk.rows.map((r) =>
        renderRowHtml(r, meta.site, pack, activeSideIds, analysesCache, vocabStatuses, bookmarks.has(r.cite), meta.work),
      ).join("");
      applyDisplayScript(textEl, readerId, pack);
      markGrammar(textEl);
      decorateRows(textEl);
      paintBeside();
      if (readingAid !== "off") syncReadingAid(textEl);
      if (isManuscriptReader) decorateManuscriptText(readerId, meta.work.collection, textEl, slug);
      syncChunkBars();
      paintHighlights();
      scheduleTabStop();
    }

    const rowEl = textEl.querySelector<HTMLElement>(`.row[data-cite="${CSS.escape(found.cite)}"]`);
    if (!rowEl) return;
    textEl.querySelector(".row.is-focus")?.classList.remove("is-focus");
    textEl.querySelector(".l.is-focus")?.classList.remove("is-focus");
    const lineEl = found.line !== undefined
      ? rowEl.querySelector<HTMLElement>(`.l[data-n="${CSS.escape(String(found.line))}"]`)
      : null;
    const target = lineEl ?? rowEl;
    pageScroll.reset();
    dropPending();
    showPlace(rowEl, cite);

    // Back where the page was, when the offset from the reading line is known.
    const aimAtPlace = (instant: boolean) => offset === undefined
      ? scrollToReadingLine(target, instant)
      : scrollAiming(() => target.getBoundingClientRect().top + window.scrollY - readingLineY() - offset, instant);
    if (how === "resume") {
      // A place at the very start leaves the opening of the work in view.
      if (found.ord > 0 || lineEl) aimAtPlace(true);
      return;
    }
    if (how === "restore") {
      aimAtPlace(true);
      // Read on since, on another device or another visit: offer that place, and keep it unless they read on from here.
      if (savedCite && restore?.saved !== undefined && restore.saved !== savedCite && mark && mark.ord !== found.ord) {
        held = true;
        offerReturn(savedCite, undefined, "Continue at");
      }
      return;
    }

    const place = { ord: found.ord, line: found.line ?? 0 };
    held = true;
    readOn = 0;
    behindSince = isBehindMark(place) ? Date.now() : undefined;
    returnBar.hidden = true;
    if (how === "return") {
      aimAtPlace(false);
      writeUrl(cite, offset);
      return;
    }
    target.classList.add("is-focus");
    if (how === "jump") {
      aimAtPlace(false);
      writeUrl(cite);
      if (from && from.ord !== found.ord) offerReturn(from.cite, from.offset);
      return;
    }

    if (savedCite && mark && mark.ord !== found.ord) offerReturn(savedCite);
    aimAtPlace(true);
    if (initialHighlight) {
      void inspectSpan({
        startCite: initialHighlight.startCite,
        startTok: initialHighlight.startTok,
        endCite: initialHighlight.endCite,
        endTok: initialHighlight.endTok,
        highlightId: initialHighlight.id,
      }, false);
    } else if (targetWord) {
      // The word a search or concordance hit names: in the original, else in the translation.
      const key = pack.searchKey(targetWord);
      const sameWord = (w: HTMLElement) => pack.searchKey(wordSurface(w)) === key;
      const wordEl = (lineEl && [...lineEl.querySelectorAll<HTMLElement>(".w")].find(sameWord))
        ?? [...rowEl.querySelectorAll<HTMLElement>(".w")].find(sameWord);
      if (wordEl) {
        wordEl.classList.add("is-active");
        const aIds = (wordEl.dataset.a ?? "").split(" ").filter(Boolean).map(Number);
        void inspectWord({ word: wordSurface(wordEl), cite: found.cite, tokIdx: Number(wordEl.dataset.t ?? 0), analysisIds: aIds, el: wordEl }, false, false);
        centerInView(wordEl);
        return;
      }
      if (beside) void chooseBeside("", false);
      const hit = markInTranslation(rowEl, targetWord);
      if (!hit) return;
      if (readingMode === "source") setDeskMode("parallel", false);
      else if (readingMode === "veil") togglePeek(rowEl, true);
      centerInView(hit);
    } else if (targetNote) {
      // A footnote a search hit names: open it where it is called.
      const calls = [...rowEl.querySelectorAll<HTMLButtonElement>(`.note-btn[data-note="${CSS.escape(targetNote)}"]`)];
      const call = calls.find((b) => b.checkVisibility()) ?? calls[0];
      if (!call) return;
      call.click();
      centerInView(call);
    }
  };

  returnBtn.addEventListener("click", () => {
    returnBar.hidden = true;
    void goToCite(returnTo!.cite, "return", returnTo!.offset);
  });

  // Drag-selection floating bar for inspecting/highlighting phrases and marking spans of words.
  let selectedLemmaIds: number[] = [];
  let selectedSpan: { startCite: string; startTok: number; startOrd: number; endCite: string; endTok: number; endOrd: number; tokCount: number; side?: string } | null = null;
  const hideSelBar = () => {
    selBarEl.hidden = true;
    selectedLemmaIds = [];
    selectedSpan = null;
  };
  /** The column a selection began in, when it began in the text. */
  const selectionColumn = (sel: Selection): HTMLElement | null => {
    const node = sel.anchorNode;
    const col = (node instanceof Element ? node : node?.parentElement)?.closest<HTMLElement>(".col");
    return col && textEl.contains(col) ? col : null;
  };
  /** A mouse drag in the text: the bar waits for its end, or the drag would run into it and select the page. */
  let dragging = false;

  const strictlyIntersects = (range: Range, el: HTMLElement): boolean => {
    if (!range.intersectsNode(el)) return false;
    if (el.contains(range.startContainer)) {
      const maxOff = range.startContainer.nodeType === Node.TEXT_NODE
        ? (range.startContainer.textContent?.length ?? 0)
        : range.startContainer.childNodes.length;
      if (range.startOffset >= maxOff) return false;
    }
    if (el.contains(range.endContainer) && range.endOffset === 0) return false;
    return true;
  };

  const PHRASE_LIMIT = `a phrase holds up to ${MAX_HIGHLIGHT_TOKENS} words in ${MAX_HIGHLIGHT_ROWS} blocks`;

  /** Fills the selection bar and sets it by the selection, which `box` bounds. */
  const showSelBar = (label: string, buttons: string, box: { left: number; right: number; top: number; bottom: number }) => {
    selBarEl.innerHTML = `<span class="sel-count">${label}</span>`
      + (buttons ? `<span class="sel-sep" aria-hidden="true"></span>${buttons}` : "");
    selBarEl.hidden = false;

    const dockBottom = window.innerWidth <= 760 || window.matchMedia("(pointer: coarse)").matches;
    selBarEl.classList.toggle("is-docked", dockBottom);
    if (dockBottom) {
      selBarEl.style.left = "";
      selBarEl.style.top = "";
      selBarEl.classList.remove("is-below");
    } else {
      // Below the selection by default: the line above is usually the passage being compared with, and a drop cap sits
      // there. Above it only when the window has no room below; a selection taller than the window leaves no free
      // side, and the bar then sits at the foot of the window.
      const gap = 8;
      const barW = selBarEl.offsetWidth || 260;
      const barH = selBarEl.offsetHeight || 32;
      const topLimit = (document.querySelector(".topbar")?.getBoundingClientRect().bottom ?? 0) + gap;
      // An open word panel covers the foot of the window; the bar stays above it.
      const floor = (scholiaOpen ? scholiaEl.getBoundingClientRect().top : window.innerHeight) - gap;
      const fitsBelow = box.bottom + gap + barH <= floor;
      const fitsAbove = box.top - gap - barH >= topLimit;
      // Centered on the selection and kept inside the text column, so it never starts left of the gutter text.
      const col = textEl.getBoundingClientRect();
      const lo = Math.max(gap, col.left);
      const hi = Math.min(window.innerWidth - gap, col.right);
      const cx = hi - lo < barW ? (lo + hi) / 2 : Math.min(hi - barW / 2, Math.max(lo + barW / 2, (box.left + box.right) / 2));
      selBarEl.style.left = `${cx}px`;
      selBarEl.style.top = fitsBelow ? `${box.bottom + gap}px`
        : fitsAbove ? `${box.top - gap}px`
        : `${floor - barH}px`;
      selBarEl.classList.toggle("is-below", fitsBelow || !fitsAbove);
    }
  };

  const updateSelBar = () => {
    const sel = window.getSelection();
    if (dragging || !sel || sel.isCollapsed || sel.rangeCount === 0) {
      hideSelBar();
      return;
    }
    const range = sel.getRangeAt(0);
    if (!range.intersectsNode(textEl)) {
      hideSelBar();
      return;
    }
    // A selection of the translation is a phrase of that side, with no words to mark, whatever else it spans.
    const column = selectionColumn(sel);
    if (column?.classList.contains("translation")) {
      const words = selectedTranslation(textEl, range, column.dataset.side!);
      if (!words) {
        hideSelBar();
        return;
      }
      selectedLemmaIds = [];
      selectedSpan = words.fits ? words : null;
      const count = `${words.tokCount} ${words.tokCount === 1 ? "word" : "words"}`;
      showSelBar(
        words.fits ? count : `${count} · ${PHRASE_LIMIT}`,
        words.fits ? `<button type="button" class="sel-btn is-primary" data-sel-act="highlight">Save phrase</button>` : "",
        range.getBoundingClientRect(),
      );
      return;
    }
    const idSet = new Set<number>();
    let firstTok: { cite: string; ord: number; tokIdx: number } | null = null;
    let lastTok: { cite: string; ord: number; tokIdx: number } | null = null;
    let tokCount = 0;
    let minL = Infinity;
    let maxR = -Infinity;
    let minT = Infinity;
    let maxB = -Infinity;
    const rows = textEl.querySelectorAll<HTMLElement>(".row");
    for (const row of rows) {
      if (!range.intersectsNode(row)) continue;
      const rowCite = row.dataset.cite!;
      const rowOrd = Number(row.dataset.ord);
      for (const w of row.querySelectorAll<HTMLElement>(".col.source .w[data-t]")) {
        if (!strictlyIntersects(range, w)) continue;
        const tIdx = Number(w.dataset.t);
        if (!firstTok) firstTok = { cite: rowCite, ord: rowOrd, tokIdx: tIdx };
        lastTok = { cite: rowCite, ord: rowOrd, tokIdx: tIdx };
        tokCount++;
        for (const s of (w.dataset.l ?? "").split(" ")) {
          const n = Number(s);
          if (!Number.isNaN(n) && s) idSet.add(n);
        }
        const wr = w.getBoundingClientRect();
        if (wr.width > 0 || wr.height > 0) {
          if (wr.left < minL) minL = wr.left;
          if (wr.right > maxR) maxR = wr.right;
          if (wr.top < minT) minT = wr.top;
          if (wr.bottom > maxB) maxB = wr.bottom;
        }
      }
    }
    if (!tokCount || !firstTok || !lastTok || !Number.isFinite(minL)) {
      hideSelBar();
      return;
    }

    selectedLemmaIds = [...idSet];
    const spanOk = tokCount <= MAX_HIGHLIGHT_TOKENS && (lastTok.ord - firstTok.ord) < MAX_HIGHLIGHT_ROWS;
    selectedSpan = spanOk
      ? {
          startCite: firstTok.cite,
          startTok: firstTok.tokIdx,
          startOrd: firstTok.ord,
          endCite: lastTok.cite,
          endTok: lastTok.tokIdx,
          endOrd: lastTok.ord,
          tokCount,
        }
      : null;

    const total = selectedLemmaIds.length;
    const newCount = selectedLemmaIds.filter((id) => (vocabStatuses[id] ?? VOCAB_NEW) === VOCAB_NEW).length;
    const spanBtns = selectedSpan
      ? `<button type="button" class="sel-btn is-primary" data-sel-act="highlight">Save phrase</button>
         <button type="button" class="sel-btn" data-sel-act="inspect">Inspect</button>`
      : "";
    const vocabBtns = total > 0
      ? `${selectedSpan ? '<span class="sel-sep" aria-hidden="true"></span>' : ""}`
        + (newCount > 0 && newCount < total
          ? `<button type="button" class="sel-btn${selectedSpan ? "" : " is-primary"}" data-sel-act="new-known">Mark ${newCount} new known</button>
             <button type="button" class="sel-btn" data-sel-act="all-known">All known</button>`
          : `<button type="button" class="sel-btn${selectedSpan ? "" : " is-primary"}" data-sel-act="all-known">Mark known</button>`)
        + `<button type="button" class="sel-btn" data-sel-act="learning">Learning</button>`
        + (newCount < total ? `<button type="button" class="sel-btn" data-sel-act="new">Reset</button>` : "")
      : "";

    if (!spanBtns && !vocabBtns) {
      hideSelBar();
      return;
    }

    const countLabel = !selectedSpan ? `${tokCount} words · ${PHRASE_LIMIT}`
      : `${tokCount} ${tokCount === 1 ? "word" : "words"}`;
    showSelBar(countLabel, `${spanBtns}${vocabBtns}`, { left: minL, right: maxR, top: minT, bottom: maxB });
  };

  let selRaf = 0;
  const scheduleSelUpdate = () => {
    if (selRaf) cancelAnimationFrame(selRaf);
    selRaf = requestAnimationFrame(() => {
      selRaf = 0;
      updateSelBar();
    });
  };
  // A drag keeps to the column it starts in.
  const onPointerStart = (e: Event) => {
    const col = (e.target as HTMLElement | null)?.closest?.(".col");
    textEl.classList.toggle("is-selecting-source", Boolean(col?.classList.contains("source")));
    textEl.classList.toggle("is-selecting-translation", Boolean(col?.classList.contains("translation")));
    if (e instanceof MouseEvent) dragging = e.button === 0;
  };
  const onDragEnd = () => {
    if (!dragging) return;
    dragging = false;
    scheduleSelUpdate();
  };
  /** Another edition's words are cited as that edition numbers them. */
  const copyBeside = (e: ClipboardEvent, range: Range) => {
    const { text, first, last } = quoteRange(range, textEl.querySelectorAll(".ed"));
    if (!first || !last) return;
    const verse = (node: Node) => node.parentElement!.closest<HTMLElement>(".ed-verse")!;
    const workOf = (el: HTMLElement) => beside!.editions.find((ed) => ed.slug === el.dataset.slug)!.work;
    const from = verse(first);
    const to = verse(last);
    const cite = from.dataset.slug === to.dataset.slug
      ? formatSpanCite(workOf(from), from.dataset.cite!, to.dataset.end)
      : `${formatCite(workOf(from), from.dataset.cite!)} – ${formatCite(workOf(to), to.dataset.end!)}`;
    e.clipboardData!.setData("text/plain", `${text}\n${cite}`);
    e.preventDefault();
  };
  /** A copy of the text is the column it began in, as printed, with its citation on a line of its own. */
  const onCopy = (e: ClipboardEvent) => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !e.clipboardData) return;
    const origin = selectionColumn(sel);
    if (!origin) return;
    if (origin.querySelector(":scope > .ed")) {
      copyBeside(e, sel.getRangeAt(0));
      return;
    }
    const cols = textEl.querySelectorAll(`.col[data-side="${CSS.escape(origin.dataset.side!)}"]`);
    const { text, first, last } = quoteRange(sel.getRangeAt(0), cols);
    if (!first || !last) return;
    const citeOf = (node: Node) =>
      lineCiteOf(node.parentElement!.closest<HTMLElement>(".row")!, node.parentElement!.closest<HTMLElement>(".l[data-n]"));
    let end = citeOf(last);
    // A passage's translation covers its whole passage, to the last line of the original.
    if (origin.classList.contains("translation")) {
      const row = last.parentElement!.closest<HTMLElement>(".row")!;
      end = lastLineCite(row);
    }
    let start = citeOf(first);
    if (start === "t") start = end;
    const cite = start === end ? passageLabel(start) : formatSpanCite(meta.work, start, end);
    e.clipboardData.setData("text/plain", citedCopy(text, cite));
    e.preventDefault();
  };
  document.addEventListener("selectionchange", scheduleSelUpdate);
  document.addEventListener("copy", onCopy);
  textEl.addEventListener("mousedown", onPointerStart);
  textEl.addEventListener("touchstart", onPointerStart, { passive: true });
  document.addEventListener("mouseup", onDragEnd);
  textEl.addEventListener("mouseup", scheduleSelUpdate);
  textEl.addEventListener("touchend", scheduleSelUpdate, { passive: true });
  selBarEl.addEventListener("mousedown", (e) => e.preventDefault());
  selBarEl.addEventListener("click", async (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-sel-act]");
    if (!btn) return;
    const act = btn.dataset.selAct!;
    const span = selectedSpan ? { ...selectedSpan } : null;
    const ids = [...selectedLemmaIds];
    window.getSelection()?.removeAllRanges();
    hideSelBar();
    if (act === "inspect" && span) {
      void inspectSpan(span, true);
      return;
    }
    if (act === "highlight" && span) {
      await saveCurrentSpan(span, span.side ? "paused" : "active", true);
      return;
    }
    if (!ids.length) return;
    if (act === "new-known") {
      await applyBulkVocab(
        { readerId, lemmaIds: ids, status: VOCAB_KNOWN, onlyNew: true },
        "No new words in selection",
        (n) => `Marked ${n} new ${n === 1 ? "word" : "words"} known`,
      );
    } else if (act === "all-known") {
      await applyBulkVocab(
        { readerId, lemmaIds: ids, status: VOCAB_KNOWN },
        "Selected words already known",
        (n) => `Marked ${n} ${n === 1 ? "word" : "words"} known`,
      );
    } else if (act === "learning") {
      await applyBulkVocab(
        { readerId, lemmaIds: ids, status: VOCAB_LEARNING },
        "Selected words already learning",
        (n) => `Marked ${n} ${n === 1 ? "word" : "words"} learning`,
      );
    } else if (act === "new") {
      await applyBulkVocab(
        { readerId, lemmaIds: ids, status: VOCAB_NEW },
        "Selected words already new",
        (n) => `Reset ${n} ${n === 1 ? "word" : "words"} to new`,
      );
    }
  });

  document.getElementById("mark-work-known")?.addEventListener("click", () => {
    void applyBulkVocab(
      { readerId, workSlug: slug, status: VOCAB_KNOWN, onlyNew: true },
      `No new words left in ${meta.work.title}`,
      (n) => `Marked ${n} ${n === 1 ? "word" : "words"} in ${meta.work.title} known`,
    );
  });

  // Delegate clicks inside the reading text (words, notes, veil peek, bookmarks, mark-known, copy cite).
  let focusedRowEl: HTMLElement | null = null;
  let lastNoEntryToast = 0;
  /** Opens a source word in the panel: what a click on it does, and what Enter or Space do on the focused word. */
  const openWord = (wordEl: HTMLElement) => {
    const rowEl = wordEl.closest<HTMLElement>(".row")!;
    focusedRowEl = rowEl;
    const aIds = (wordEl.dataset.a ?? "").split(" ").filter(Boolean).map(Number);
    void inspectWord(
      {
        word: wordSurface(wordEl),
        cite: rowEl.dataset.cite!,
        tokIdx: Number(wordEl.dataset.t ?? 0),
        analysisIds: aIds,
        el: wordEl,
      },
      true,
      true,
    );
  };
  textEl.addEventListener("click", async (e) => {
    const target = e.target as HTMLElement;

    const hlBtn = target.closest<HTMLButtonElement>(".hl-btn[data-hl-open]");
    if (hlBtn) {
      const hl = workHighlights.find((h) => h.id === hlBtn.dataset.hlOpen);
      if (hl) {
        void inspectSpan({ startCite: hl.startCite, startTok: hl.startTok, endCite: hl.endCite, endTok: hl.endTok, highlightId: hl.id }, true);
      }
      return;
    }

    const wordEl = target.closest<HTMLElement>(".w");
    if (wordEl) {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) return;
      openWord(wordEl);
      return;
    }

    const editionsBtn = target.closest<HTMLButtonElement>("[data-editions]");
    if (editionsBtn) {
      focusedRowEl = editionsBtn.closest<HTMLElement>(".row")!;
      void openPassage(focusedRowEl);
      return;
    }

    const noteBtn = target.closest<HTMLButtonElement>(".note-btn");
    if (noteBtn) {
      const seq = ++lookupSeq;
      const key = noteBtn.dataset.note!;
      currentEntry = null;
      currentSpanBreakdown = null;
      if (activeSpanHighlight) {
        activeSpanHighlight = null;
        paintActiveSpan();
      }
      scholiaMode = "note";
      const html = await db.call("getNote", { readerId, workSlug: slug, key })
        .catch((err: unknown) => (err instanceof Error ? err : new Error(String(err))));
      if (unmounted || seq !== lookupSeq) return;
      textEl.querySelector(".w.is-active")?.classList.remove("is-active");
      if (html instanceof Error) {
        scholiaTitle.textContent = "Translator’s note";
        scholiaTitle.setAttribute("lang", "en");
        scholiaTitle.removeAttribute("dir");
        scholiaBack.hidden = true;
        scholiaBody.innerHTML = `<p class="wp-empty">Unable to load note: ${esc(html.message)}</p>`;
        setScholiaOpen(true);
        return;
      }
      const row = noteBtn.closest<HTMLElement>(".row")!;
      const cite = row.dataset.noteRange ?? row.dataset.cite!;
      const passage = passageLabel(cite);
      // An author, book and date fit on one line as “Bellows (1923)”. Retain the full citation below.
      const attribution = credit.replace(/\.$/, "");
      const byline = attribution.replace(/^(?:[^ ,;]+ )*([^ ,;]+), [^,;]+ (\(\d{4}\))$/, "$1 $2");
      scholiaTitle.innerHTML = `<span class="note-heading">${esc(passage)} · Note ${esc(noteBtn.textContent!)}</span>`
        // A credit too long to shorten prints once, in full, below the note.
        + (byline && (byline !== attribution || credit.length <= 32) ? `<span class="note-byline">${esc(byline)}</span>` : "");
      scholiaTitle.title = credit;
      scholiaTitle.setAttribute("lang", "en");
      scholiaTitle.removeAttribute("dir");
      scholiaBack.hidden = true;
      const creditLine = credit.length > 32 || byline !== attribution
        ? `<p class="ui-text muted" style="margin-top:0.75rem;font-size:0.76rem">${esc(credit)}</p>`
        : "";
      scholiaBody.innerHTML = html
        ? `<div class="wp-note">${html}</div>${creditLine}`
        : `<p class="wp-empty">Note unavailable.</p>${creditLine}`;
      scholiaBody.scrollTop = 0;
      applyDisplayScript(scholiaEl, readerId, pack);
      setScholiaOpen(true);
      setUpNotePanel(scholiaBody, Boolean(noteBtn.closest(".col.source")));
      linkCitations(scholiaBody, readerId, pack.code, slug);
      return;
    }

    const jump = originalPositions && target.closest<HTMLButtonElement>("[data-jump-side]");
    if (jump) {
      const row = jump.closest<HTMLElement>(".row")!;
      const source = row.querySelector<HTMLElement>(".source")!;
      const translation = row.querySelector<HTMLElement>(".translation:not(:empty)")!;
      const toTranslation = jump.dataset.jumpSide === "translation";
      const saved = originalPositions.get(row);
      const gutter = row.querySelector<HTMLElement>(".row-gutter")!;
      const start = document.querySelector(".topbar")!.getBoundingClientRect().bottom + gutter.offsetHeight + 8;
      // Remember the reader's verse line (or prose word/paragraph) and screen position when leaving a long stacked
      // original, and always enter the translation at the top of its block. A second tap on Original jumps to the top.
      if (toTranslation && source.getBoundingClientRect().bottom > start) {
        const hit = document.elementFromPoint(window.innerWidth / 2, readingLineY());
        const unit = hit?.closest<HTMLElement>(".l") ?? hit?.closest<HTMLElement>(".w, .prose");
        const anchor = unit && source.contains(unit) ? unit : source;
        originalPositions.set(row, { anchor, top: anchor.getBoundingClientRect().top });
      } else if (!toTranslation) {
        originalPositions.delete(row);
      }
      const dest = toTranslation ? translation : saved?.anchor ?? source;
      const top = toTranslation ? start : saved?.top ?? start;
      reaimToken++;
      pageScroll.reset();
      flushProgress();
      if (focusedRowEl !== row) {
        showPlace(row, row.dataset.cite!);
        writeUrl(row.dataset.cite!);
      }
      if (readingMode === "veil") togglePeek(row, toTranslation);
      window.scrollBy({ top: dest.getBoundingClientRect().top - top, behavior: "instant" });
      return;
    }

    const bmBtn = target.closest<HTMLButtonElement>("[data-bm]");
    if (bmBtn) {
      const cite = bmBtn.dataset.bm!;
      try {
        const saved = await db.call("toggleBookmark", { corpusId: readerId, workSlug: slug, cite });
        if (unmounted) return;
        if (saved) bookmarks.add(cite);
        else bookmarks.delete(cite);
        bmBtn.classList.toggle("is-saved", saved);
        bmBtn.setAttribute("aria-pressed", String(saved));
        bmBtn.textContent = saved ? "★" : "☆";
        const label = cite === "t" ? "title" : cite;
        toast(saved ? `Bookmarked ${label}` : `Removed bookmark ${label}`);
      } catch (err) {
        toast(`Could not update bookmark: ${err instanceof Error ? err.message : String(err)}`);
      }
      return;
    }

    const markBtn = target.closest<HTMLButtonElement>("[data-mark-known]");
    if (markBtn) {
      const cite = markBtn.dataset.markKnown!;
      await applyBulkVocab(
        { readerId, workSlug: slug, cite, status: VOCAB_KNOWN, onlyNew: true },
        `No new words left in ${passageLabel(cite)}`,
        (n) => `Marked ${n} ${n === 1 ? "word" : "words"} in ${passageLabel(cite)} known`,
      );
      return;
    }

    const citeLink = target.closest<HTMLAnchorElement>("[data-cite-copy]");
    const lineNumber = target.closest<HTMLElement>(".lnum");
    if (citeLink || lineNumber) {
      e.preventDefault();
      const cite = citeLink
        ? citeLink.dataset.citeCopy!
        : lineCiteOf(lineNumber!.closest<HTMLElement>(".row")!, lineNumber!.closest<HTMLElement>(".l"));
      const url = `${location.origin}${location.pathname}#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(slug)}?cite=${encodeURIComponent(cite)}`;
      navigator.clipboard?.writeText(url).catch(() => {});
      toast(`Copied link to ${cite === "t" ? "title" : citeText(cite)}`);
      return;
    }

    // In Veil mode, clicking a veiled translation toggles peek lock on that passage.
    const trCol = target.closest<HTMLElement>(".col.translation");
    if (trCol && readingMode === "veil") {
      const rowEl = trCol.closest<HTMLElement>(".row");
      if (rowEl) {
        focusedRowEl = rowEl;
        delete trCol.dataset.focusPeek;
        togglePeek(rowEl);
      }
      return;
    }

    // Quiet feedback when clicking an unannotated word in a partially annotated or unannotated text.
    const srcCol = target.closest<HTMLElement>(".col.source");
    if (srcCol && !target.closest("button, a")) {
      const sel = window.getSelection();
      if ((!sel || sel.isCollapsed) && clickedUnannotatedWord(target, srcCol, e.clientX, e.clientY)) {
        const now = Date.now();
        if (now - lastNoEntryToast > 4000) {
          lastNoEntryToast = now;
          toast(srcCol.closest(".row")?.querySelector(".w") ? "No word entry for this word" : "No word entry for this passage");
        }
      }
    }
  });

  // Keyboard accessibility for veiled translation columns (Tab focus peek, Enter/Space toggle).
  textEl.addEventListener("focusin", (e) => {
    if (readingMode !== "veil") return;
    const trCol = (e.target as HTMLElement | null)?.closest<HTMLElement>(".col.translation");
    if (!trCol || !trCol.matches(":focus-visible")) return;
    const rowEl = trCol.closest<HTMLElement>(".row");
    if (rowEl) {
      focusedRowEl = rowEl;
      if (!rowEl.classList.contains("is-peeked")) {
        trCol.dataset.focusPeek = "1";
        togglePeek(rowEl, true);
      }
    }
  });
  textEl.addEventListener("focusout", (e) => {
    const trCol = (e.target as HTMLElement | null)?.closest<HTMLElement>(".col.translation");
    if (!trCol || !trCol.dataset.focusPeek || trCol.contains(e.relatedTarget as Node | null)) return;
    delete trCol.dataset.focusPeek;
    const rowEl = trCol.closest<HTMLElement>(".row");
    if (rowEl) togglePeek(rowEl, false);
  });
  textEl.addEventListener("keydown", (e) => {
    if (readingMode !== "veil" || (e.key !== "Enter" && e.key !== " ")) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, a")) return;
    const trCol = target?.closest<HTMLElement>(".col.translation");
    if (!trCol) return;
    e.preventDefault();
    e.stopPropagation();
    const rowEl = trCol.closest<HTMLElement>(".row");
    if (rowEl) {
      focusedRowEl = rowEl;
      delete trCol.dataset.focusPeek;
      togglePeek(rowEl);
    }
  });

  // Contents drawer: jumps within the work and pre-reading lists. The drawer closes itself after either.
  document.getElementById("contents-drawer")?.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    const prep = target.closest<HTMLButtonElement>("[data-prep]");
    if (prep) {
      void showPrep(Number(prep.dataset.prep));
      return;
    }
    const link = target.closest<HTMLAnchorElement>("[data-jump-cite]");
    if (!link) return;
    e.preventDefault();
    void goToCite(link.dataset.jumpCite!, "jump");
  });

  // Automatic chunk loading & reading progress tracking
  const nextObs = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) void loadMore("next");
    },
    { rootMargin: "600px 0px" },
  );
  nextObs.observe(loadNextBar);

  let lastScrollY = window.scrollY;
  const onScroll = (byHand: boolean) => {
    const moved = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    if (!selBarEl.hidden) scheduleSelUpdate();
    scheduleTabStop();
    if (!byHand) return;
    reaimToken++;
    readOn = Math.max(0, readOn + moved);
    // Capture the place now. A later layout shift or programmatic scroll must not change what a pause saves.
    pending = here();
    if (pending) progressTimer ??= window.setTimeout(flushProgress, 350);
  };
  const unsubPause = db.onBeforePause(flushProgress);
  const pageScroll = wireReadingScroll(onScroll);
  // Leaving by a link or the palette takes the address of the page as it is now with it.
  const flushOnEnter = (e: KeyboardEvent) => {
    if (e.key === "Enter") flushProgress();
  };
  window.addEventListener("click", flushProgress, { capture: true });
  window.addEventListener("keydown", flushOnEnter, { capture: true });

  // Words are keyboard-reachable through ONE roving tab stop: one per word would bury the page's own controls under
  // thousands of stops. Tab lands on the word last opened or focused while it is on screen, else the first word on
  // screen; Left and Right then walk the text in reading order, Enter or Space open the panel (and move focus into it),
  // and Escape closes it and comes back to the word.
  let tabStopEl: HTMLElement | null = null;
  const setTabStop = (el: HTMLElement | null) => {
    if (el === tabStopEl || (el && !el.isConnected)) return;
    tabStopEl?.removeAttribute("tabindex");
    tabStopEl?.removeAttribute("role");
    tabStopEl = el;
    el?.setAttribute("tabindex", "0");
    el?.setAttribute("role", "button");
  };
  /** Whether any part of `el` is in the window below the top bar. */
  const onScreen = (el: Element): boolean => {
    const rect = el.getBoundingClientRect();
    const top = document.querySelector<HTMLElement>(".topbar")?.getBoundingClientRect().bottom ?? 0;
    return rect.bottom > top && rect.top < window.innerHeight;
  };
  const firstWordOnScreen = (): HTMLElement | null => {
    let row: Element | null | undefined = rowAtReadingLine();
    while (row?.previousElementSibling && onScreen(row.previousElementSibling)) row = row.previousElementSibling;
    for (; row; row = row.nextElementSibling) {
      if (row.getBoundingClientRect().top >= window.innerHeight) return null;
      for (const w of row.querySelectorAll<HTMLElement>(".col.source .w")) {
        if (onScreen(w)) return w;
      }
    }
    return null;
  };
  const refreshTabStop = () => {
    if (tabStopEl?.isConnected && (tabStopEl === document.activeElement || onScreen(tabStopEl))) return;
    setTabStop(firstWordOnScreen());
  };
  let tabStopTimer: number | undefined;
  const scheduleTabStop = () => {
    window.clearTimeout(tabStopTimer);
    tabStopTimer = window.setTimeout(refreshTabStop, 150);
  };
  /** The source word after (`delta` 1) or before (-1) `el` in reading order, across passages. */
  const adjacentWord = (el: HTMLElement, delta: 1 | -1): HTMLElement | null => {
    const row = el.closest<HTMLElement>(".row");
    if (!row) return null;
    const inRow = [...row.querySelectorAll<HTMLElement>(".col.source .w")];
    const next = inRow[inRow.indexOf(el) + delta];
    if (next) return next;
    for (
      let r = delta > 0 ? row.nextElementSibling : row.previousElementSibling;
      r;
      r = delta > 0 ? r.nextElementSibling : r.previousElementSibling
    ) {
      const words = r.querySelectorAll<HTMLElement>(".col.source .w");
      if (words.length) return delta > 0 ? words[0]! : words[words.length - 1]!;
    }
    return null;
  };
  /** Left and Right follow the text's own direction on screen (Right is "previous" in Hebrew); Enter and Space open the word. */
  const onWordKey = (e: KeyboardEvent, wordEl: HTMLElement): boolean => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return false;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openWord(wordEl);
      scholiaBody.focus({ preventScroll: true });
      return true;
    }
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return false;
    e.preventDefault();
    const forward = (e.key === "ArrowRight") !== (getComputedStyle(wordEl).direction === "rtl");
    const next = adjacentWord(wordEl, forward ? 1 : -1);
    if (next) {
      setTabStop(next);
      next.focus();
    }
    return true;
  };
  /**
   * Closes the panel and, when the reader was working in it from the keyboard, puts focus back on the word that opened
   * it. A mouse user who closes the panel keeps no focus on a word, where Space would open it again instead of scrolling.
   */
  const closeScholiaToWord = () => {
    const entry = currentEntry;
    let opener: HTMLElement | null | undefined = scholiaMode === "editions"
      ? passageRow?.querySelector<HTMLElement>("[data-editions]")
      : tabStopEl;
    if (entry?.kind === "word") opener = entry.el;
    else if (entry?.kind === "span") opener = findTokenEl(entry.startCite, entry.startTok);
    const held = document.activeElement;
    const keyboardInPanel = Boolean(held && scholiaEl.contains(held) && held.matches(":focus-visible"));
    closeScholia();
    if (keyboardInPanel && opener?.isConnected) {
      if (opener.matches(".w")) setTabStop(opener);
      opener.focus({ preventScroll: !onScreen(opener) });
    }
  };

  // Keyboard ergonomics on the reading desk
  const onDeskKey = (e: KeyboardEvent) => {
    if (
      document.getElementById("cr-palette-modal")
      || document.getElementById("cr-storage-modal")
      || document.getElementById("cr-sync-modal")
      || document.querySelector("dialog[open]")
    ) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) {
      return;
    }
    const wordEl = target?.closest<HTMLElement>(".w");
    if (wordEl && textEl.contains(wordEl) && onWordKey(e, wordEl)) return;
    if (e.key === "Escape") {
      if (document.querySelector(".tb-pop:not([hidden])")) return;
      if (!selBarEl.hidden) {
        window.getSelection()?.removeAllRanges();
        hideSelBar();
      } else if (scholiaOpen) closeScholiaToWord();
    } else if (e.key === "k" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // With a word in the apparatus, k marks that word Known; otherwise every new word in the line read.
      const dot = scholiaOpen && scholiaMode === "word" ? scholiaBody.querySelector<HTMLButtonElement>(".an-dot") : null;
      if (dot) {
        const prev = Number(dot.dataset.cycleStatus) as VocabStatus;
        const lemma = dot.dataset.lemma!;
        if (prev === VOCAB_KNOWN) {
          toast(`${lemma} is already known`);
          return;
        }
        void setWordStatus(dot, VOCAB_KNOWN).then((stored) => {
          if (!stored) return;
          toast(`Marked ${lemma} known`, { actionLabel: "Undo", onAction: () => void setWordStatus(dot, prev) });
        });
        return;
      }
      const rowEl = focusedRowEl ?? textEl.querySelector<HTMLElement>(".row");
      const cite = rowEl?.dataset.cite;
      if (cite && cite !== "t") {
        void applyBulkVocab(
          { readerId, workSlug: slug, cite, status: VOCAB_KNOWN, onlyNew: true },
          `No new words left in ${passageLabel(cite)}`,
          (n) => `Marked ${n} ${n === 1 ? "word" : "words"} in ${passageLabel(cite)} known`,
        );
      }
    } else if (e.key === "e" && !e.metaKey && !e.ctrlKey && !e.altKey && editions.length) {
      const rowEl = focusedRowEl ?? textEl.querySelector<HTMLElement>(".row");
      if (rowEl && isComparable(readerId, rowEl.dataset.cite!)) {
        e.preventDefault();
        void openPassage(rowEl);
        scholiaBody.focus({ preventScroll: true });
      }
    } else if (e.key === "m" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      toggleMarks();
    } else if (e.key === "v" && !e.metaKey && !e.ctrlKey && !e.altKey && hasTranslation) {
      setDeskMode(readingMode === "veil" ? "parallel" : "veil");
    } else if (
      e.key === " "
      && !e.metaKey && !e.ctrlKey && !e.altKey
      && readingMode === "veil"
      && focusedRowEl
      && !scholiaEl.contains(target)
      && !target?.closest("button, a[href], summary, [role='button'], [role='switch'], .tb-pop, .passage-jump")
    ) {
      e.preventDefault();
      togglePeek(focusedRowEl);
    }
  };
  document.addEventListener("keydown", onDeskKey);

  // Wire top bar & command palette context
  appState.paletteContext = {
    readerId,
    workSlug: slug,
    works: meta.works,
    onJumpWorkCite: (cite) => void goToCite(cite, "jump"),
    onToggleMode: hasTranslation ? setDeskMode : undefined,
    onToggleMarks: toggleMarks,
  };

  const unwireTopbar = wireTopbar({
    readerId,
    pack,
    onModeChange: setDeskMode,
    onMarksToggle: toggleMarks,
    onHighlightsToggle: toggleHighlights,
    onContentsOpen: () => {
      if (scholiaOpen) closeScholia();
    },
    onLensChange: (key) => {
      lensMatch = key ? createGrammarMatcher([key]) : null;
      markGrammar(textEl);
      if (key) syncReadingBar({ lensCount: textEl.querySelectorAll(".w[data-lens]").length });
    },
    onReadingAidChange: (mode) => {
      readingAid = mode;
      syncReadingAid(textEl);
      paintHighlights();
    },
    onScriptChange: () => {
      applyDisplayScript(root, readerId, pack);
      relabelSourceNotes(textEl);
      paintHighlights();
      if (scholiaMode === "word" && currentEntry?.kind === "word") {
        void inspectWord(currentEntry, false, false);
      } else if (scholiaMode === "span" && currentEntry?.kind === "span") {
        void inspectSpan(currentEntry, false);
      }
    },
  });

  // Page scans of this work and, as they are turned past either end, of the works beside it in its collection.
  const scanLists: Promise<{ src: string; title: string; cite: string }[]>[] = [];
  const scansIn = (at: number) => scanLists[at] ??= db.call("getWorkRows", {
    readerId, slug: siblings[at]!.slug, startOrd: 0, limit: Number.MAX_SAFE_INTEGER,
  }).then(({ rows }) => rows.flatMap((row) => row.sourceUnits.flatMap(({ figure, label }) => {
    if (!figure || !label) return [];
    // A scan stands at the end of its page, whose text begins at the first row numbered like its own.
    const page = row.cite.slice(0, row.cite.lastIndexOf(".") + 1);
    return [{ src: figure.src, title: figure.alt, cite: rows.find((r) => r.cite.startsWith(page))!.cite }];
  })));
  const pageScan = async (at: number, i: number): Promise<PageScan> => {
    const { src, title, cite } = (await scansIn(at))[i]!;
    return {
      src,
      title,
      async turn(step) {
        let w = at;
        let n = i + step;
        let scans = await scansIn(w);
        while (n < 0 || n >= scans.length) {
          w += step;
          if (!siblings[w]) return undefined;
          scans = await scansIn(w);
          n = step > 0 ? 0 : scans.length - 1;
        }
        return pageScan(w, n);
      },
      read() {
        const other = siblings[at]!.slug;
        if (other === slug) void goToCite(cite, "jump");
        else location.hash = `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(other)}?cite=${encodeURIComponent(cite)}`;
      },
    };
  };
  // Ordinary readers can also have facsimiles, including in later chunks.
  const unwireManuscript = wireManuscriptInteractions(root, async (src) => {
    const at = siblings.findIndex((w) => w.slug === slug);
    const i = (await scansIn(at)).findIndex((scan) => scan.src === src);
    return i < 0 ? undefined : pageScan(at, i);
  });

  if (effectiveTargetCite) {
    void goToCite(effectiveTargetCite, restore ? "restore" : "link", restore?.offset);
  } else if (savedCite && savedAt) {
    void goToCite(savedCite, "resume");
  } else {
    const openingRow = rowAtReadingLine();
    if (openingRow) showPlace(openingRow, openingRow.dataset.cite!);
  }
  refreshTabStop();

  return () => {
    // Already leaving: the pause is saved, the address is the next page's.
    unmounted = true;
    flushProgress();
    unwireGuide();
    unwireEnd();
    lookupSeq++;
    clearCssHighlights();
    unsubPause();
    unwireTopbar();
    unwireManuscript();
    nextObs.disconnect();
    narrowObs.disconnect();
    pageScroll.dispose();
    window.clearTimeout(tabStopTimer);
    window.removeEventListener("click", flushProgress, { capture: true });
    window.removeEventListener("keydown", flushOnEnter, { capture: true });
    document.removeEventListener("keydown", onDeskKey);
    document.removeEventListener("selectionchange", scheduleSelUpdate);
    document.removeEventListener("copy", onCopy);
    document.removeEventListener("mouseup", onDragEnd);
    if (selRaf) cancelAnimationFrame(selRaf);
  };
}
