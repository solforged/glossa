// A language's Study room (parsing, paradigm cloze and recommended passages), drawing on one of its editions at a time,
// and Contextual FSRS Review by language (#/review/<pack>, with an index at #/review). What is readable now is marked in
// each edition's contents (views/library.ts).
import type { LanguagePack } from "../../../src/lang/types";
import { formatCite } from "../../../src/lib/cite";
import { PACK_CODES, resolvePackId, type PackId } from "../../../src/sites/registry";
import { setReviewInProgress } from "../account";
import { languageLineHtml, matterLineHtml, readerHasForms, renderTopbar, wireTopbar } from "../chrome";
import { db } from "../db.client";
import { formatSpanCite, normalizeTags, type HighlightReviewState } from "../highlights";
import { applyDisplayScript, loadLanguagePack } from "../packs";
import type {
  CardsElsewhere,
  DueHighlightReviewItem,
  DueReviewItem,
  HighlightReviewSnapshot,
  LanguageSummary,
  MorphDrillItem,
  ParadigmDrillItem,
  ReaderHomeData,
  ReviewFacet,
  ReviewQueueItem,
  ReviewQueueResult,
  ReviewSnapshot,
  ReviewTagFacet,
} from "../protocol";
import { esc, formatDueDate, renderLemmaReadingHtml, renderRowTranslation, renderSpanBreakdownBody, renderTagChipsHtml, wireSpanStructureInteractions } from "../render";
import { appState, findCatalogReader, languageCrumbs, languageEditions, libraryCrumbs, toast, wordsJoinReviewCopy } from "../state";
import {
  availableParadigmKinds,
  blankAnswerForms,
  checkParadigmAnswer,
  daysUntil,
  formatInterval,
  formatSessionDuration,
  formatTimeUntil,
  grammarFeatureLabel,
  isRtlLang,
  learningGrammarKeys,
  mergeVocabStatusAfterReview,
  morphFillsTable,
  mulberry32,
  NEW_CARDS_PER_DAY,
  noUpcomingReviews,
  PARADIGM_BLANK,
  pickMorphDistractors,
  requeueReviewCard,
  scheduleReview,
  scriptLangForText,
  shuffleInPlace,
  VOCAB_KNOWN,
  VOCAB_LEARNING,
  wordClassOptions,
  type MorphChoiceCandidate,
  type MorphDrillChoice,
  type ReviewItemKind,
  type ReviewRating,
  type UpcomingReviews,
  type VocabStatus,
} from "../study";
import { partialCoverageHtml, wirePartialCoverage } from "./library";
import type { ViewHost } from "../view-host";

type StudyTab = "parsing" | "paradigms" | "passages";

const REVIEW_BATCH_LIMIT = 30;

function translationAttrsForWork(home: ReaderHomeData | undefined, workSlug: string, text: string, fallbackHint?: string): string {
  let lang = "";
  let rtl = false;
  if (home) {
    const trSides = home.site.sides.filter((s) => s.role === "translation");
    const sources = home.works.find((w) => w.slug === workSlug)?.meta.sources;
    const side = (sources ? trSides.find((s) => Boolean(sources[s.id])) : undefined) ?? trSides[0];
    if (side?.lang) lang = side.lang;
    if (side?.dir === "rtl") rtl = true;
  }
  const detected = scriptLangForText(text, lang || fallbackHint);
  if (!lang || (detected && lang.toLowerCase().split("-")[0] === "en")) lang = detected;
  if (isRtlLang(lang)) rtl = true;
  return `${lang ? ` lang="${esc(lang)}"` : ""}${rtl ? ' dir="rtl" style="font-style:normal"' : ""}`;
}

/** The keys a focused button, link or toggle activates itself with: a shortcut on them would fire the control too. */
const ACTIVATION_KEYS: Record<string, true> = { Enter: true, " ": true };
const NON_TEXT_INPUT_TYPES: Record<string, true> = {
  button: true, checkbox: true, color: true, file: true, image: true, radio: true, range: true, reset: true, submit: true,
};

/**
 * Suppresses study keyboard shortcuts while modals or topbar popovers are open and while text is being typed. A focused
 * button or link (the one just clicked: "New set", a filter) keeps only its own activation keys, so the digit and
 * letter shortcuts keep working after a click.
 */
function studyShortcutBlocked(e: KeyboardEvent): boolean {
  if (e.metaKey || e.ctrlKey || e.altKey) return true;
  if (document.getElementById("cr-palette-modal") || document.getElementById("cr-storage-modal") || document.getElementById("cr-sync-modal") || document.querySelector("dialog[open]")) return true;
  if (document.querySelector(".tb-pop:not([hidden])")) return true;
  const t = e.target;
  if (!(t instanceof HTMLElement)) return false;
  if (t.isContentEditable) return true;
  if ((t instanceof HTMLButtonElement || t instanceof HTMLInputElement) && t.disabled) return false;
  const tag = t.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (t instanceof HTMLInputElement && !Object.hasOwn(NON_TEXT_INPUT_TYPES, t.type)) return true;
  return (tag === "INPUT" || tag === "BUTTON" || tag === "A" || tag === "SUMMARY") && Object.hasOwn(ACTIVATION_KEYS, e.key);
}

export async function renderStudyRoom(
  host: ViewHost,
  packId: string,
  requestedEdition: string | null,
  initialTab: string | null,
  initialGrammar: readonly string[] = [],
): Promise<() => void> {
  const { root } = host;
  const editions = languageEditions(packId);
  const langName = appState.catalog?.languages[packId]?.name ?? packId;
  const crumbs = [...languageCrumbs(packId, langName), { label: "Study" }];
  if (!editions.length) {
    host.commit(`${renderTopbar({ crumbs, lang: packId, activeNav: "study" })}
    <main class="folio">
      <header class="folio-head"><h1>Study · ${esc(langName)}</h1>${languageLineHtml(packId, "study")}</header>
      <p class="muted">No ${esc(langName)} edition is on this device to draw passages and drills from. Open one from the <a href="#/">Library</a>.</p>
    </main>`);
    document.title = `Study · ${langName}`;
    appState.paletteContext = {};
    return wireTopbar({});
  }
  // Drills come from one edition's texts: the one asked for, else the language's first.
  const readerId = requestedEdition && editions.includes(requestedEdition) ? requestedEdition : editions[0]!;
  const [home, inventory, pack] = await Promise.all([
    db.call("getReaderHome", { readerId, packId }),
    db.call("getGrammarInventory", { readerId }),
    loadLanguagePack(packId),
  ]);
  const hasParsing = readerHasForms(pack, inventory);
  const hasParadigms = Boolean(pack.tables);

  const validTabs: StudyTab[] = [
    ...(hasParsing ? (["parsing"] as const) : []),
    ...(hasParadigms ? (["paradigms"] as const) : []),
    ...(home.works.some((w) => w.hasWordHelp) ? (["passages"] as const) : []),
  ];
  let activeTab: StudyTab | undefined = validTabs.includes(initialTab as StudyTab) ? (initialTab as StudyTab) : validTabs[0];
  let tabCleanup: (() => void) | null = null;

  const tabLabel: Record<StudyTab, string> = {
    parsing: "Parsing",
    paradigms: "Paradigms",
    passages: "Passages",
  };
  // A link to a tab this language lacks (?tab=paradigms for Middle High German) lands on the first one, and says so.
  const missingTab = initialTab && Object.hasOwn(tabLabel, initialTab) && !validTabs.includes(initialTab as StudyTab)
    ? initialTab as StudyTab
    : undefined;
  const missingTabNote = missingTab && activeTab
    ? `${tabLabel[missingTab]} is not available for ${langName}; showing ${tabLabel[activeTab]} instead.`
    : "";
  // An edition the link names stays in the address even when the language has only that one.
  const editionAsked = Boolean(requestedEdition && editions.includes(requestedEdition));
  const studyHash = (tab: StudyTab | undefined, edition: string) => {
    const qs = new URLSearchParams(tab ? { tab } : {});
    if (editions.length > 1 || editionAsked) qs.set("ed", edition);
    if (tab === "parsing" || tab === "paradigms") for (const g of initialGrammar) qs.append("g", g);
    return `#/words/${packId}/study?${qs}`;
  };
  const editionLine = (tab: StudyTab | undefined) => matterLineHtml(editions.map((id) => ({
    href: studyHash(tab, id),
    label: findCatalogReader(id)?.shortName ?? id,
    on: id === readerId,
  })), "From");

  host.commit(`${renderTopbar({ crumbs, lang: packId, activeNav: "study", pack, hasForms: hasParsing })}
  <main class="folio wide">
    <header class="folio-head">
      <div class="folio-row">
        <div class="folio-title">
          <h1>Study · ${esc(langName)}</h1>
          <p class="folio-meta">${home.vocab.known} of ${home.vocab.totalLemmas.toLocaleString("en")} lemmas in ${esc(home.site.shortName)} known${home.vocab.learning ? ` · ${home.vocab.learning} learning` : ""}</p>
        </div>
        ${partialCoverageHtml(readerId)}
      </div>
      ${languageLineHtml(packId, "study")}
      ${editions.length > 1 ? `<div id="study-editions">${editionLine(activeTab)}</div>` : ""}
    </header>
    ${activeTab
      ? validTabs.length > 1
        ? `<div class="tab-strip" role="tablist" id="study-tabs">
        ${validTabs.map((t) => `<button class="tab-btn" type="button" role="tab" data-tab="${t}" aria-selected="${t === activeTab}">${tabLabel[t]}</button>`).join("")}
      </div>`
        : ""
      : `<p class="muted">${esc(home.site.shortName)} has no passages or drills available yet.</p>`}
    ${missingTabNote ? `<p class="muted" id="study-tab-note" role="status">${esc(missingTabNote)}</p>` : ""}
    <div id="study-pane"></div>
  </main>`);

  document.title = `Study · ${langName}`;
  appState.paletteContext = {
    readerId,
    works: home.works.map((w) => ({ slug: w.slug, abbr: w.meta.abbr, title: w.meta.title, english: w.meta.english, levels: w.meta.levels })),
  };

  const pane = document.getElementById("study-pane")!;
  const unwireBar = wireTopbar({
    readerId,
    pack,
    onScriptChange: () => applyDisplayScript(pane, readerId, pack),
  });
  wirePartialCoverage(root, readerId);

  let tabSeq = 0;
  let unmounted = false;

  const switchTab = async (tab: StudyTab) => {
    const seq = ++tabSeq;
    const isActive = () => !unmounted && seq === tabSeq;
    tabCleanup?.();
    tabCleanup = null;
    activeTab = tab;
    document.querySelectorAll<HTMLButtonElement>("#study-tabs [data-tab]").forEach((b) => {
      b.setAttribute("aria-selected", String(b.dataset.tab === tab));
    });
    const newHash = studyHash(tab, readerId);
    if (location.hash !== newHash) history.replaceState(null, "", newHash);
    // Switching edition keeps the tab.
    const editionsEl = document.getElementById("study-editions");
    if (editionsEl) editionsEl.innerHTML = editionLine(tab);

    let nextCleanup: (() => void) | null = null;
    if (tab === "passages") {
      await renderPassagesTab(pane, readerId, home, pack, isActive);
    } else if (tab === "parsing") {
      nextCleanup = await renderParsingTab(pane, readerId, home, pack, initialGrammar, isActive);
    } else {
      nextCleanup = await renderParadigmsTab(pane, readerId, packId, home, pack, initialGrammar, isActive);
    }
    if (!isActive()) {
      nextCleanup?.();
      return;
    }
    tabCleanup = nextCleanup;
    applyDisplayScript(pane, readerId, pack);
  };

  document.getElementById("study-tabs")?.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-tab]");
    if (!btn) return;
    document.getElementById("study-tab-note")?.remove();
    void switchTab(btn.dataset.tab as StudyTab);
  });

  if (activeTab) await switchTab(activeTab);

  return () => {
    unmounted = true;
    tabSeq++;
    tabCleanup?.();
    unwireBar();
  };
}

/** Readable passages and coverage for the selected edition, using the language's shared vocabulary. */
async function renderPassagesTab(
  pane: HTMLElement,
  readerId: string,
  home: ReaderHomeData,
  pack: LanguagePack,
  isActive: () => boolean,
): Promise<void> {
  const edition = encodeURIComponent(readerId);
  let opened = 0;
  let latest: ReaderHomeData["works"][number] | undefined;
  for (const work of home.works) {
    if (!work.progress) continue;
    opened++;
    if (!latest?.progress || work.progress.updatedAt > latest.progress.updatedAt) latest = work;
  }
  const resume = latest?.progress
    ? ` · <a href="#/${edition}/read/${encodeURIComponent(latest.slug)}?cite=${encodeURIComponent(latest.progress.lastCite)}">${esc(formatCite(latest.meta, latest.progress.lastCite))}</a>`
    : "";
  pane.innerHTML = `<div class="filter-strip ps-heading">
    <h2 class="lang-heading">Recommended passages</h2>
    ${home.works.length > 1
      ? `<label>Work <select id="ps-work">
          <option value="">All works</option>
          ${home.works.map((w) => `<option value="${esc(w.slug)}">${esc(w.meta.title)}</option>`).join("")}
        </select></label>`
      : ""}
  </div>
  <details class="ps-progress">
    <summary>Reading progress · ${opened} of ${home.works.length} works opened${resume}</summary>
    <div id="ps-coverage"></div>
  </details>
  <div id="ps-list"></div>`;
  const details = pane.querySelector<HTMLDetailsElement>(".ps-progress")!;
  const coverageEl = pane.querySelector<HTMLElement>("#ps-coverage")!;
  details.addEventListener("toggle", async () => {
    coverageEl.innerHTML = `<p class="muted">Measuring coverage…</p>`;
    const coverage = await db.call("getWorkCoverage", { readerId });
    if (!isActive()) return;
    coverageEl.innerHTML = `<ul class="passage-list">${coverage.map((c) => {
      const lang = scriptLangForText(c.workTitle, pack.code);
      return `<li class="passage-item">
        <a href="#/${edition}/read/${encodeURIComponent(c.workSlug)}"><bdi${lang ? ` lang="${esc(lang)}"` : ""}>${esc(c.workTitle)}</bdi></a>
        <div class="passage-stats">${Math.round(c.tokenCoverage * 100)}% of running words known · ${c.knownUnique.toLocaleString("en")}/${c.uniqueLemmas.toLocaleString("en")} lemmas</div>
        <div class="passage-stats">${c.fluentRows.toLocaleString("en")} fluent · ${c.iPlusOneRows.toLocaleString("en")} passages with one to three unfamiliar words</div>
      </li>`;
    }).join("")}</ul>`;
    applyDisplayScript(coverageEl, readerId, pack);
  }, { once: true });

  const work = pane.querySelector<HTMLSelectElement>("#ps-work");
  const list = pane.querySelector<HTMLElement>("#ps-list")!;
  let loadSeq = 0;
  const loadPassages = async () => {
    const seq = ++loadSeq;
    list.innerHTML = `<p class="muted">Ranking passages…</p>`;
    const hits = await db.call("getStudyPassages", { readerId, workSlug: work?.value || undefined, limit: 25 });
    if (!isActive() || seq !== loadSeq) return;
    if (!hits.length) {
      list.innerHTML = `<p class="muted">No passages found.</p>`;
      return;
    }
    list.innerHTML = `<ul class="passage-list">${hits.map((h) => {
      const cite = formatCite({ slug: h.workSlug, abbr: h.workAbbr, levels: h.workLevels }, h.cite);
      const href = `#/${edition}/read/${encodeURIComponent(h.workSlug)}?cite=${encodeURIComponent(h.cite)}`;
      const unfamiliar = h.unknownLemmas.map((u) =>
        `<a href="#/${edition}/lemma/${u.id}?scope=language" lang="${esc(pack.code)}">${esc(u.lemma)}</a>`
        + (u.gloss ? ` <span class="faint">(${esc(u.gloss)})</span>` : ""),
      ).join(" · ");
      return `<li class="passage-item">
        <div class="passage-top">
          <a class="passage-cite" href="${href}">${esc(cite)}</a>
          <span class="passage-stats">${Math.round(h.coverage * 100)}% known (${h.knownLemmas}/${h.totalLemmas} lemmas)</span>
        </div>
        <p class="passage-src" lang="${esc(pack.code)}"${pack.dir ? ` dir="${pack.dir}"` : ""}>${esc(h.srcPreview)}</p>
        ${h.trPreview ? `<p class="passage-tr"${translationAttrsForWork(home, h.workSlug, h.trPreview)}>${esc(h.trPreview)}</p>` : ""}
        ${unfamiliar ? `<p class="passage-unknowns">Unfamiliar: ${unfamiliar}</p>` : ""}
      </li>`;
    }).join("")}</ul>`;
    applyDisplayScript(list, readerId, pack);
  };
  work?.addEventListener("change", () => void loadPassages());
  await loadPassages();
}

/** Shared Grammar <select> filter for Parsing and Paradigms tabs. */
function grammarSelectHtml(
  id: string,
  pack: LanguagePack,
  grammarStatuses: Readonly<Record<string, number>>,
  searchedGrammar: readonly string[],
  learningKeys: readonly string[],
): string {
  const trackedKeys = Object.keys(grammarStatuses)
    .sort((a, b) => Number(grammarStatuses[b] === VOCAB_LEARNING) - Number(grammarStatuses[a] === VOCAB_LEARNING));
  if (!trackedKeys.length && !searchedGrammar.length) return "";
  const label = (key: string) => grammarFeatureLabel(key, (m) => pack.describeMorph(m)) || key;
  return `<label>Grammar
    <select id="${id}">
      <option value="">Any form</option>
      ${searchedGrammar.length ? `<option value="@search" selected>${esc(searchedGrammar.map(label).join(" + "))}</option>` : ""}
      ${learningKeys.length > 1 ? `<option value="@learning">Everything I am learning (${learningKeys.length})</option>` : ""}
      ${trackedKeys.map((k) => `<option value="${esc(k)}">${esc(label(k))}${grammarStatuses[k] === VOCAB_LEARNING ? "" : " (known)"}</option>`).join("")}
    </select>
  </label>`;
}

/**
 * The empty state of a drill whose Vocabulary filter keeps only some words: it names the cohort that came up empty and
 * offers the wider ones, instead of drilling every word behind the learner's back. `unit` finishes "have <unit>".
 */
function vocabEmptyHtml(home: ReaderHomeData, focus: "known" | "learning", unit: string): string {
  const text = focus === "learning"
    ? "Every word that matches this selection is already known."
    : home.vocab.known === 0
      ? "No words are marked Known yet. Mark words Known while reading, or let Review promote them, and they will be drilled here."
      : `None of your known words have ${unit} for this selection.`;
  const options = focus === "learning"
    ? [["all", "Drill all words"], ["known", "Drill known words"]]
    : [["all", "Drill all words"], ["learning", "Drill learning / new words"]];
  return `<div class="wb-empty">
    <p class="muted">${esc(text)}</p>
    <p class="wb-empty-actions">${options.map(([value, label]) => `<button class="text-action" type="button" data-vocab-focus="${value}">${label}</button>`).join("")}</p>
  </div>`;
}

/**
 * Puts a new prompt where the learner can see and answer it without losing the Study header: back at the top when
 * its last control fits on screen, else scrolled just far enough to show that control (a tall paradigm table).
 */
function settleDrillView(lastControl: HTMLElement | null): void {
  if (!lastControl) return;
  const fitsAtTop = window.scrollY + lastControl.getBoundingClientRect().bottom <= window.innerHeight;
  if (fitsAtTop) {
    if (window.scrollY > 0) window.scrollTo(0, 0);
  } else lastControl.scrollIntoView({ block: "nearest" });
}

/** Scrolls just far enough that a checked answer's feedback and its Next button are on screen. */
function revealDrillFeedback(fb: HTMLElement): void {
  fb.scrollIntoView({ block: "nearest" });
}

/** Makes the options of `vocabEmptyHtml` set the Vocabulary filter (and its select) and draw a new set. */
function wireVocabOptions<F extends string>(stage: HTMLElement, select: HTMLSelectElement | null, choose: (focus: F) => void): void {
  stage.querySelectorAll<HTMLButtonElement>("[data-vocab-focus]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const focus = btn.dataset.vocabFocus as F;
      if (select) select.value = focus;
      choose(focus);
    });
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Parsing tab: in-context morphology parsing drills (`getMorphDrills`)

async function renderParsingTab(
  pane: HTMLElement,
  readerId: string,
  home: ReaderHomeData,
  pack: LanguagePack,
  /** Features from a form search (`?g=`), drilled together. */
  searchedGrammar: readonly string[],
  isActive: () => boolean,
): Promise<() => void> {
  let workSlug = "";
  let uposFilter = "";
  let vocabFocus: "all" | "known" | "learning" = "all";
  /** "" any form, "@learning" every feature being learned, "@search" the searched features together, else one key. */
  let grammarFilter = searchedGrammar.length ? "@search" : "";
  const grammarStatuses = await db.call("getGrammarStatuses", { lang: home.langCode });
  if (!isActive()) return () => {};
  const learningKeys = learningGrammarKeys(grammarStatuses);
  let items: (MorphDrillItem & { choices: MorphDrillChoice[] })[] = [];
  let idx = 0;
  let score = 0;
  let answered = false;
  let peekTr = false;

  pane.innerHTML = `<div class="filter-strip">
      ${home.works.length > 1
        ? `<label>Work <select id="md-work"><option value="">All works</option>${home.works.map((w) => `<option value="${esc(w.slug)}">${esc(w.meta.title)}</option>`).join("")}</select></label>`
        : ""}
      <label id="md-pos-label" hidden>Class
        <select id="md-pos">
          <option value="">All inflected</option>
        </select>
      </label>
      <label>Vocabulary
        <select id="md-focus">
          <option value="all">All words</option>
          <option value="known">Known words</option>
          <option value="learning">Learning / new</option>
        </select>
      </label>
      ${grammarSelectHtml("md-grammar", pack, grammarStatuses, searchedGrammar, learningKeys)}
      <button class="text-action" type="button" id="md-new">New set</button>
    </div>
    <div class="workbook" id="md-stage"></div>`;

  const stage = pane.querySelector<HTMLElement>("#md-stage")!;

  const formatMorphChoice = (ud: string): string => {
    const d = pack.describeMorph(ud);
    return d.form || d.pos;
  };

  const renderCurrent = () => {
    if (!items.length) {
      if (vocabFocus === "known" || vocabFocus === "learning") {
        stage.innerHTML = vocabEmptyHtml(home, vocabFocus, "inflected forms to parse");
        wireVocabOptions<typeof vocabFocus>(stage, pane.querySelector<HTMLSelectElement>("#md-focus"), (focus) => {
          vocabFocus = focus;
          void loadSet();
        });
      } else {
        stage.innerHTML = `<p class="muted">No inflected parsing prompts match this selection. Try another work, word class or grammar filter.</p>`;
      }
      return;
    }
    if (idx >= items.length) {
      stage.innerHTML = `<div class="wb-progress"><span>Session complete</span><span>${score} / ${items.length} correct</span></div>
        <p class="wb-prompt">Completed ${items.length} parsing prompts (${score} correct).</p>
        <p><button class="rule-btn primary" type="button" id="md-again">Start another set</button></p>`;
      stage.querySelector("#md-again")?.addEventListener("click", () => void loadSet());
      return;
    }

    const item = items[idx]!;
    const citeLabel = formatCite({ slug: item.workSlug, abbr: item.workAbbr, levels: item.workLevels }, item.excerpt.cite);
    const readHref = `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(item.workSlug)}?cite=${encodeURIComponent(item.rowCite)}&w=${encodeURIComponent(item.excerpt.match)}`;
    const targetDesc = pack.describeMorph(item.morph);
    const dirAttr = pack.dir ? ` dir="${pack.dir}"` : "";
    // A written word of several grammatical words shows them, the one to parse marked, as the word panel's breakdown does.
    const segmentsHtml = item.segments
      ? `<p class="wb-segments" lang="${esc(pack.code)}"${dirAttr} aria-label="Word breakdown">${item.segments
        .map((s) => (s.target ? `<span class="wb-target">${esc(s.text)}</span>` : esc(s.text)))
        .join('<span class="sandhi-plus" aria-hidden="true"> + </span>')}</p>`
      : "";

    stage.innerHTML = `<div class="wb-progress">
        <span>Prompt ${idx + 1} of ${items.length} · ${esc(targetDesc.pos)}</span>
        <span class="wb-progress-score">${score} / ${answered ? idx + 1 : idx} correct</span>
      </div>
      <p class="wb-prompt" lang="${esc(pack.code)}"${dirAttr}>
        ${esc(item.excerpt.before)}<span class="wb-target">${esc(item.excerpt.match)}</span>${esc(item.excerpt.after)}
      </p>
      ${segmentsHtml}
      <div class="wb-meta">
        <bdi>${esc(citeLabel)}</bdi>
        ${item.translation ? `<button class="text-action muted-action" type="button" id="md-peek" aria-controls="md-tr" aria-expanded="${peekTr}">${peekTr ? "Hide translation" : "Peek translation"}</button>` : ""}
      </div>
      ${item.translation
        ? `<div class="wb-tr-slot" id="md-tr"${peekTr ? "" : " hidden"}>${renderRowTranslation(item.translation, {
          cls: "wb-tr-peek",
          attrs: translationAttrsForWork(home, item.workSlug, item.translation),
          ref: item.translationRef,
        })}</div>`
        : ""}
      <ul class="choice-list" id="md-choices">
        ${item.choices.map((ch, i) => `<li>
          <button class="choice-btn" type="button" data-ci="${i}">
            <span class="choice-key">${i + 1}</span>
            <span>${esc(formatMorphChoice(ch.morph))}</span>
          </button>
        </li>`).join("")}
      </ul>
      <div id="md-fb"></div>`;

    // Peek only shows or hides the slot: rebuilding the stage would clear the answer just given and let it be answered again.
    stage.querySelector<HTMLButtonElement>("#md-peek")?.addEventListener("click", (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      peekTr = !peekTr;
      stage.querySelector<HTMLElement>("#md-tr")!.hidden = !peekTr;
      btn.textContent = peekTr ? "Hide translation" : "Peek translation";
      btn.setAttribute("aria-expanded", String(peekTr));
    });

    const choose = (choiceIdx: number) => {
      if (answered) return;
      const choice = item.choices[choiceIdx];
      if (!choice) return;
      answered = true;
      if (choice.correct) score++;
      stage.querySelector(".wb-progress-score")!.textContent = `${score} / ${idx + 1} correct`;
      const right = item.choices.find((c) => c.correct);

      stage.querySelectorAll<HTMLButtonElement>("#md-choices .choice-btn").forEach((btn, i) => {
        btn.disabled = true;
        if (item.choices[i]?.correct) btn.classList.add("is-correct");
        else if (i === choiceIdx) btn.classList.add("is-wrong");
      });

      const fb = stage.querySelector<HTMLElement>("#md-fb")!;
      fb.innerHTML = `<div class="wb-feedback">
        <div class="wb-feedback-text">
          <span class="${choice.correct ? "wb-feedback-ok" : "wb-feedback-err"}">${choice.correct ? "Correct" : `Not quite: ${esc(right ? formatMorphChoice(right.morph) : "")}`}</span>
          <bdi><a href="#/${encodeURIComponent(readerId)}/lemma/${item.lemmaId}?scope=language" lang="${esc(pack.code)}"${dirAttr}>${esc(item.lemma)}${item.homograph ? `<sup>${esc(item.homograph)}</sup>` : ""}</a></bdi>${item.gloss ? ` — <span class="muted">${esc(item.gloss)}</span>` : ""}
          <span class="wb-feedback-link">· <a href="${readHref}">Open passage</a></span>
        </div>
        <button class="rule-btn primary" type="button" id="md-next">${idx + 1 < items.length ? "Next →" : "Finish"}</button>
      </div>`;
      fb.querySelector("#md-next")?.addEventListener("click", next);
      applyDisplayScript(fb, readerId, pack);
      revealDrillFeedback(fb);
    };

    stage.querySelectorAll<HTMLButtonElement>("#md-choices .choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => choose(Number(btn.dataset.ci)));
    });
    applyDisplayScript(stage, readerId, pack);
    settleDrillView(stage.querySelector<HTMLElement>("#md-choices"));
  };

  const next = () => {
    idx++;
    answered = false;
    peekTr = false;
    renderCurrent();
  };

  let loadSeq = 0;
  const loadSet = async () => {
    const mySeq = ++loadSeq;
    stage.innerHTML = `<p class="muted">Preparing parsing set…</p>`;
    const raw = await db.call("getMorphDrills", {
      readerId,
      workSlug: workSlug || undefined,
      upos: uposFilter ? uposFilter.split(",") : undefined,
      vocabFocus,
      grammar: grammarFilter === "@search" ? [...searchedGrammar]
        : grammarFilter === "@learning" ? learningKeys
          : grammarFilter ? [grammarFilter] : undefined,
      grammarAll: grammarFilter === "@search",
      limit: 10,
    });
    if (!isActive() || mySeq !== loadSeq) return;
    // Only the classes with forms to choose between are offered, named as the Class column of Words names them.
    const posSelect = pane.querySelector<HTMLSelectElement>("#md-pos")!;
    if (posSelect.options.length === 1) {
      const options = wordClassOptions(Object.entries(raw.classes).flatMap(([upos, morphs]) =>
        morphs.map((ud) => ({ upos, label: pack.describeMorph(ud).pos }))));
      posSelect.insertAdjacentHTML("beforeend", options.map((c) => `<option value="${c.upos.join(",")}">${c.label}</option>`).join(""));
      // One class leaves nothing to choose.
      pane.querySelector<HTMLElement>("#md-pos-label")!.hidden = options.length < 2;
    }
    const labelOf = (ud: string) => pack.describeMorph(ud).form;
    items = [];
    for (const item of raw.items) {
      if (items.length >= 10) break;
      const sameSet = new Set(item.sameLemmaMorphs);
      const pool: MorphChoiceCandidate[] = [
        ...item.sameLemmaMorphs.map((ud) => ({ ud, sameLemma: true })),
        ...(raw.morphsByUpos[item.upos] ?? []).filter((ud) => !sameSet.has(ud)).map((ud) => ({ ud, sameLemma: false })),
      ];
      const choices = pickMorphDistractors(item.morph, pool, {
        count: 3,
        labelOf,
        accept: (ud) => morphFillsTable(pack.tables, ud, item.lemma),
      });
      if (choices.length < 2) continue;
      items.push({ ...item, choices });
    }
    idx = 0;
    score = 0;
    answered = false;
    peekTr = false;
    renderCurrent();
  };

  pane.querySelector<HTMLSelectElement>("#md-work")?.addEventListener("change", (e) => {
    workSlug = (e.target as HTMLSelectElement).value;
    void loadSet();
  });
  pane.querySelector<HTMLSelectElement>("#md-pos")?.addEventListener("change", (e) => {
    uposFilter = (e.target as HTMLSelectElement).value;
    void loadSet();
  });
  pane.querySelector<HTMLSelectElement>("#md-focus")?.addEventListener("change", (e) => {
    vocabFocus = (e.target as HTMLSelectElement).value as typeof vocabFocus;
    void loadSet();
  });
  pane.querySelector<HTMLSelectElement>("#md-grammar")?.addEventListener("change", (e) => {
    grammarFilter = (e.target as HTMLSelectElement).value;
    void loadSet();
  });
  pane.querySelector("#md-new")?.addEventListener("click", () => void loadSet());

  const onKey = (e: KeyboardEvent) => {
    if (studyShortcutBlocked(e)) return;
    if (!answered && e.key >= "1" && e.key <= "4") {
      const btn = stage.querySelector<HTMLButtonElement>(`#md-choices .choice-btn[data-ci="${Number(e.key) - 1}"]`);
      if (btn && !btn.disabled) {
        e.preventDefault();
        btn.click();
      }
    } else if (answered && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      next();
    }
  };
  document.addEventListener("keydown", onKey);
  await loadSet();
  return () => document.removeEventListener("keydown", onKey);
}

// ---------------------------------------------------------------------------------------------------------------
// Paradigms tab: paradigm-cell cloze drills (`getParadigmDrills`)

/**
 * Hides every copy of a cloze answer in a rendered paradigm table beyond its highlighted cell: the participle summary
 * row above the table, a syncretic cell (λέγων is nominative and vocative), and the tooltips of those cells (`title`,
 * the attestation mark's `aria-label`). Returns the function that puts them back.
 */
function hideAnswerCopies(root: HTMLElement, acceptedForms: readonly string[], fold: (text: string) => string): () => void {
  const undo: (() => void)[] = [];
  for (const cell of root.querySelectorAll<HTMLElement>(".para-cell:not(.is-current)")) {
    let hidden = false;
    const texts = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    for (let node = texts.nextNode(); node; node = texts.nextNode()) {
      const textNode = node;
      const before = textNode.nodeValue ?? "";
      const after = blankAnswerForms(before, acceptedForms, fold);
      if (after === before) continue;
      textNode.nodeValue = after;
      hidden = true;
      undo.push(() => { textNode.nodeValue = before; });
    }
    for (const el of [cell, ...cell.querySelectorAll<HTMLElement>("[title], [aria-label]")]) {
      for (const attr of ["title", "aria-label"]) {
        const before = el.getAttribute(attr);
        if (before === null) continue;
        const after = blankAnswerForms(before, acceptedForms, fold);
        if (after === before) continue;
        el.setAttribute(attr, after);
        undo.push(() => el.setAttribute(attr, before));
      }
    }
    if (hidden) {
      cell.classList.add("is-cloze-masked");
      undo.push(() => cell.classList.remove("is-cloze-masked"));
    }
  }
  return () => undo.forEach((restore) => restore());
}

async function renderParadigmsTab(
  pane: HTMLElement,
  readerId: string,
  packId: string,
  home: ReaderHomeData,
  pack: LanguagePack,
  searchedGrammar: readonly string[],
  isActive: () => boolean,
): Promise<() => void> {
  let vocabFocus: "all" | "learning" | "known" | "frequent" = "all";
  let kindFilter = "";
  let grammarFilter = searchedGrammar.length ? "@search" : "";
  const grammarStatuses = await db.call("getGrammarStatuses", { lang: home.langCode });
  if (!isActive()) return () => {};
  const learningKeys = learningGrammarKeys(grammarStatuses);

  let drills: ParadigmDrillItem[] = [];
  let flatPrompts: { item: ParadigmDrillItem; targetIdx: number }[] = [];
  let idx = 0;
  let score = 0;
  let answered = false;
  let showChoices = false;

  const candidateKinds = availableParadigmKinds(pack.tables);
  const kindLabel = (kind: string, allKinds: readonly string[]) => {
    if (kind === "noun") return "Nouns";
    if (kind === "verb") return "Verbs";
    if (kind === "adj") return "Adjectives";
    if (kind === "personal") return allKinds.includes("pron") ? "Personal pronouns" : "Pronouns";
    if (kind === "pron") return "Pronouns";
    return kind.charAt(0).toUpperCase() + kind.slice(1);
  };
  let unmounted = false;

  pane.innerHTML = `<div class="filter-strip">
      <label>Class
        <select id="pd-kind">
          <option value="">All classes</option>
          ${candidateKinds.map((k) => `<option value="${esc(k)}">${esc(kindLabel(k, candidateKinds))}</option>`).join("")}
        </select>
      </label>
      <label>Vocabulary
        <select id="pd-focus">
          <option value="all">All words</option>
          <option value="learning">Learning / new</option>
          <option value="known">Known</option>
          <option value="frequent">Most frequent</option>
        </select>
      </label>
      ${grammarSelectHtml("pd-grammar", pack, grammarStatuses, searchedGrammar, learningKeys)}
      <button class="text-action" type="button" id="pd-new">New set</button>
    </div>
    <div class="workbook" id="pd-stage"></div>`;

  const stage = pane.querySelector<HTMLElement>("#pd-stage")!;

  const renderCurrent = () => {
    if (!flatPrompts.length) {
      if (vocabFocus === "known" || vocabFocus === "learning") {
        stage.innerHTML = vocabEmptyHtml(home, vocabFocus, "an inflection table to drill");
        wireVocabOptions<typeof vocabFocus>(stage, pane.querySelector<HTMLSelectElement>("#pd-focus"), (focus) => {
          vocabFocus = focus;
          void loadSet();
        });
      } else {
        stage.innerHTML = `<p class="muted">No inflection tables available for this selection. Try another class or grammar filter.</p>`;
      }
      return;
    }
    if (idx >= flatPrompts.length) {
      stage.innerHTML = `<div class="wb-progress"><span>Session complete</span><span>${score} / ${flatPrompts.length} correct</span></div>
        <p class="wb-prompt">Completed ${flatPrompts.length} inflection blanks (${score} correct).</p>
        <p><button class="rule-btn primary" type="button" id="pd-again">Start another set</button></p>`;
      stage.querySelector("#pd-again")?.addEventListener("click", () => void loadSet());
      return;
    }

    const { item, targetIdx } = flatPrompts[idx]!;
    const target = item.targets[targetIdx]!;
    const tableHtml = pack.tables
      ? (pack.tables.sliceHtml?.(item.paradigm, { id: `pd-tbl-${idx}`, highlight: [target.cellKey] })
        || pack.tables.html(item.paradigm, { id: `pd-tbl-${idx}`, highlight: [target.cellKey] }))
      : "";

    const choices = shuffleInPlace(
      [target.forms[0]!, ...target.distractors],
      mulberry32(idx * 31 + item.lemmaId),
    );

    const headerTitle = item.gloss ? `${item.lemma} — ${item.gloss}` : item.lemma;
    stage.innerHTML = `<div class="wb-progress">
        <span class="wb-progress-main" title="${esc(headerTitle)}">Form ${idx + 1} of ${flatPrompts.length} · <a href="#/${encodeURIComponent(readerId)}/lemma/${item.lemmaId}?scope=language" lang="${esc(pack.code)}">${esc(item.lemma)}${item.homograph ? `<sup>${esc(item.homograph)}</sup>` : ""}</a>${item.gloss ? ` <span class="faint">(${esc(item.gloss)})</span>` : ""}</span>
        <span class="wb-progress-score">${score} / ${answered ? idx + 1 : idx} correct</span>
      </div>
      <div class="para-cloze-preview" id="pd-table-wrap">${tableHtml}</div>
      ${!showChoices
        ? `<form class="cloze-form" id="pd-form">
            <input class="cloze-input" id="pd-input" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"
              placeholder="Type the highlighted form…" lang="${esc(pack.code)}" dir="auto" />
            <button class="rule-btn primary" type="submit">Check</button>
            <button class="text-action muted-action" type="button" id="pd-toggle-mc">Show choices</button>
          </form>`
        : `<ul class="choice-list" id="pd-choices">
            ${choices.map((form, i) => `<li>
              <button class="choice-btn" type="button" data-form="${esc(form)}" data-ci="${i}">
                <span class="choice-key">${i + 1}</span>
                <span lang="${esc(pack.code)}">${esc(form)}</span>
              </button>
            </li>`).join("")}
          </ul>`}
      <div id="pd-fb"></div>`;

    // Blank out the target cell in the rendered paradigm table until answered (clearing its hover title spoiler),
    // then every other copy of its forms (a participle's summary row, a syncretic cell, their tooltips).
    const tableWrap = stage.querySelector<HTMLElement>("#pd-table-wrap")!;
    // A cell lists its table's forms; the texts' own spellings after them (italic: elisions, a token filed under the
    // wrong cell) are left out, so the cell revealed by Check and "Expected" print one list.
    tableWrap.querySelectorAll<HTMLElement>(".para-cell > [lang]").forEach((formsEl) => {
      const variants = formsEl.querySelectorAll("i.para-alt");
      if (!variants.length) return;
      variants.forEach((variant) => variant.remove());
      formsEl.textContent = (formsEl.textContent ?? "").split(/\s*\/\s*/u).filter(Boolean).join(" / ");
    });
    // "Expected" prints what the revealed cell prints: the cell shows its own selection of the forms it holds.
    const cellForms = tableWrap.querySelector<HTMLElement>(".para-cell.is-current > [lang]")?.textContent?.trim() ?? "";
    const expectedForms = cellForms && cellForms !== "—" ? cellForms : target.forms.join(" / ");
    const blankedCells: { el: HTMLElement; original: string; title: string }[] = [];
    tableWrap.querySelectorAll<HTMLElement>(".para-cell.is-current").forEach((cellEl) => {
      blankedCells.push({ el: cellEl, original: cellEl.innerHTML, title: cellEl.title });
      cellEl.classList.add("is-cloze-blank");
      cellEl.removeAttribute("title");
      cellEl.innerHTML = PARADIGM_BLANK;
    });
    const restoreCopies = hideAnswerCopies(tableWrap, target.acceptedForms, pack.fold);

    const formEl = stage.querySelector<HTMLFormElement>("#pd-form");
    const inputEl = stage.querySelector<HTMLInputElement>("#pd-input");
    const submitBtn = formEl?.querySelector<HTMLButtonElement>('button[type="submit"]');
    const toggleMcBtn = stage.querySelector<HTMLButtonElement>("#pd-toggle-mc");

    const revealResult = (ok: boolean, given: string) => {
      if (answered) return;
      answered = true;
      if (inputEl) inputEl.disabled = true;
      if (submitBtn) submitBtn.disabled = true;
      if (toggleMcBtn) toggleMcBtn.disabled = true;
      if (ok) score++;
      stage.querySelector(".wb-progress-score")!.textContent = `${score} / ${idx + 1} correct`;
      for (const b of blankedCells) {
        b.el.classList.remove("is-cloze-blank");
        b.el.innerHTML = b.original;
        if (b.title) b.el.title = b.title;
      }
      restoreCopies();
      // Typed with the right letters but not the right accents, breathings or special letters.
      const nearMiss = !ok && Boolean(inputEl && given) && checkParadigmAnswer(given, target.acceptedForms, pack.searchKey);
      const fb = stage.querySelector<HTMLElement>("#pd-fb")!;
      const passage = item.passages?.[target.cellKey];
      const passageLink = passage
        ? (() => {
            const citeLabel = formatCite({ slug: passage.workSlug, abbr: passage.workAbbr, levels: passage.workLevels }, passage.rowCite);
            const href = `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(passage.workSlug)}?cite=${encodeURIComponent(passage.rowCite)}&w=${encodeURIComponent(passage.match)}`;
            return `<span class="wb-feedback-link">· <a href="${href}">In context (${esc(citeLabel)})</a></span>`;
          })()
        : "";
      fb.innerHTML = `<div class="wb-feedback">
        <div class="wb-feedback-text">
          <span class="${ok ? "wb-feedback-ok" : "wb-feedback-err"}">${ok ? "Correct" : `Expected <bdi lang="${esc(pack.code)}"${pack.dir ? ` dir="${pack.dir}"` : ""}>${esc(expectedForms)}</bdi>`}</span>
          ${!ok && given ? `<span class="muted">(you wrote “<bdi>${esc(given)}</bdi>”)</span>` : ""}
          ${nearMiss ? `<span class="muted">Right letters, but accents and special letters must match.</span>` : ""}${passageLink}
        </div>
        <button class="rule-btn primary" type="button" id="pd-next">${idx + 1 < flatPrompts.length ? "Next →" : "Finish"}</button>
      </div>`;
      fb.querySelector("#pd-next")?.addEventListener("click", next);
      applyDisplayScript(fb, readerId, pack);
      revealDrillFeedback(fb);
    };

    formEl?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!inputEl || answered) return;
      const val = inputEl.value;
      if (!val.trim()) return;
      revealResult(checkParadigmAnswer(val, target.acceptedForms, pack.fold), val);
    });
    toggleMcBtn?.addEventListener("click", () => {
      if (answered) return;
      showChoices = true;
      renderCurrent();
    });
    stage.querySelectorAll<HTMLButtonElement>("#pd-choices .choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (answered) return;
        const form = btn.dataset.form!;
        const ok = checkParadigmAnswer(form, target.acceptedForms, pack.fold);
        stage.querySelectorAll<HTMLButtonElement>("#pd-choices .choice-btn").forEach((b) => {
          b.disabled = true;
          if (checkParadigmAnswer(b.dataset.form!, target.acceptedForms, pack.fold)) b.classList.add("is-correct");
          else if (b === btn) b.classList.add("is-wrong");
        });
        revealResult(ok, form);
      });
    });
    applyDisplayScript(stage, readerId, pack);
    // Focus must not scroll: a tall table would carry the Study header and tabs off screen on every prompt.
    if (!showChoices) inputEl?.focus({ preventScroll: true });
    settleDrillView(formEl ?? stage.querySelector<HTMLElement>("#pd-choices"));
  };

  const next = () => {
    idx++;
    answered = false;
    showChoices = false;
    renderCurrent();
  };

  /**
   * A table several lemmas share (Old Norse personal pronouns: every person in one table) is blanked only in the cells
   * of the lemma its header names, so "ek" never heads a blank in the 3rd-person tab. Such an item is drawn again from
   * the cells its own readings occupy; one whose readings occupy none is left out.
   */
  const ownCellDrills = async (items: ParadigmDrillItem[], allowedCells: string[] | undefined): Promise<ParadigmDrillItem[]> => {
    const tables = pack.tables;
    if (!tables) return items;
    const own = await Promise.all(items.map(async (item) => {
      if (!item.morphs) return item;
      const cells = [...new Set(item.morphs.flatMap((ud) => tables.cells(ud, item.lemma)))]
        .filter((cell) => !allowedCells || allowedCells.includes(cell));
      if (!cells.length) return undefined;
      const [again] = await db.call("getParadigmDrills", {
        readerId,
        packId,
        lemmaId: item.lemmaId,
        kind: item.paradigm.kind,
        allowedCells: cells,
        cellsPerParadigm: 2,
        limit: 1,
      });
      return again;
    }));
    return own.filter((item): item is ParadigmDrillItem => Boolean(item));
  };

  let loadSeq = 0;
  const loadSet = async () => {
    const mySeq = ++loadSeq;
    stage.innerHTML = `<p class="muted">Preparing inflection set…</p>`;
    const activeGrammar = grammarFilter === "@search" ? [...searchedGrammar]
      : grammarFilter === "@learning" ? learningKeys
        : grammarFilter ? [grammarFilter] : undefined;
    const grammarAll = grammarFilter === "@search";
    let allowedCells: string[] | undefined;
    if (activeGrammar?.length && pack.tables) {
      const morphs = await db.call("getMatchingMorphs", { readerId, grammar: activeGrammar, grammarAll });
      if (!isActive() || mySeq !== loadSeq) return;
      allowedCells = [...new Set(morphs.flatMap((ud) => pack.tables!.cells(ud, "")))];
    }
    const drawn = await db.call("getParadigmDrills", {
      readerId,
      packId,
      kind: kindFilter || undefined,
      vocabFocus,
      grammar: activeGrammar,
      grammarAll,
      allowedCells,
      sharedKind: pack.tables?.attestation?.sharedKind,
      cellsPerParadigm: 2,
      limit: 6,
    });
    if (!isActive() || mySeq !== loadSeq) return;
    drills = await ownCellDrills(drawn, allowedCells);
    if (!isActive() || mySeq !== loadSeq) return;
    flatPrompts = drills.flatMap((item) => item.targets.map((_, targetIdx) => ({ item, targetIdx })));
    idx = 0;
    score = 0;
    answered = false;
    showChoices = false;
    renderCurrent();
  };

  pane.querySelector<HTMLSelectElement>("#pd-kind")?.addEventListener("change", (e) => {
    kindFilter = (e.target as HTMLSelectElement).value;
    void loadSet();
  });
  pane.querySelector<HTMLSelectElement>("#pd-focus")?.addEventListener("change", (e) => {
    vocabFocus = (e.target as HTMLSelectElement).value as typeof vocabFocus;
    void loadSet();
  });
  pane.querySelector<HTMLSelectElement>("#pd-grammar")?.addEventListener("change", (e) => {
    grammarFilter = (e.target as HTMLSelectElement).value;
    void loadSet();
  });
  pane.querySelector("#pd-new")?.addEventListener("click", () => void loadSet());

  const onKey = (e: KeyboardEvent) => {
    if (studyShortcutBlocked(e)) return;
    if (answered && e.key === "Enter") {
      e.preventDefault();
      next();
    } else if (!answered && showChoices && e.key >= "1" && e.key <= "4") {
      const btn = stage.querySelector<HTMLButtonElement>(`#pd-choices .choice-btn[data-ci="${Number(e.key) - 1}"]`);
      if (btn && !btn.disabled) {
        e.preventDefault();
        btn.click();
      }
    }
  };
  document.addEventListener("keydown", onKey);
  await loadSet();
  // Prune any paradigm class that yields no drills in the currently installed texts.
  if (candidateKinds.length > 1) {
    void Promise.all(candidateKinds.map(async (k) => {
      const probe = await db.call("getParadigmDrills", {
        readerId,
        packId,
        kind: k,
        vocabFocus: "frequent",
        cellsPerParadigm: 1,
        limit: 1,
      });
      return probe.length ? k : null;
    })).then((present) => {
      if (unmounted) return;
      const kept = present.filter((k): k is string => k !== null);
      const select = pane.querySelector<HTMLSelectElement>("#pd-kind");
      if (!select || kept.length === candidateKinds.length) return;
      const prev = select.value;
      select.innerHTML = `<option value="">All classes</option>`
        + kept.map((k) => `<option value="${esc(k)}">${esc(kindLabel(k, kept))}</option>`).join("");
      if (kept.includes(prev)) select.value = prev;
      else if (prev) {
        kindFilter = "";
        select.value = "";
        void loadSet();
      }
    });
  }
  return () => {
    unmounted = true;
    document.removeEventListener("keydown", onKey);
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Review by language: Contextual FSRS Review

/** Cards saved in texts this device has not downloaded (on another device, then synced), with links that download them. */
function elsewhereHtml(works: readonly CardsElsewhere[]): string {
  if (!works.length) return "";
  const total = works.reduce((n, w) => n + w.count, 0);
  const items = works.map((w) => {
    const reader = findCatalogReader(w.corpusId);
    const work = [...(reader?.works ?? []), ...(reader?.collections?.flatMap((c) => c.works) ?? [])].find((x) => x.slug === w.workSlug);
    const title = reader && work ? `${reader.shortName} · ${work.title}` : `${w.corpusId} · ${w.workSlug}`;
    const href = `#/${encodeURIComponent(w.corpusId)}/read/${encodeURIComponent(w.workSlug)}`;
    return `<li><a href="${href}">${esc(title)}</a> <span class="muted">(${w.count})</span></li>`;
  });
  return `<div class="wb-elsewhere">
    <p class="muted">${total} saved ${total === 1 ? "card waits for a text" : "cards wait for texts"} not downloaded on this device. Open one to download it:</p>
    <ul>${items.join("")}</ul>
  </div>`;
}

const RATING_LABELS: readonly (readonly [ReviewRating, string])[] = [
  [1, "Again"],
  [2, "Hard"],
  [3, "Good"],
  [4, "Easy"],
];

type LapsedTarget =
  | { kind: "vocab"; lang: string; lemma: string; homograph: string }
  | { kind: "highlight"; id: string; label: string };

type UndoSnapshot =
  | { kind: "card"; snap: ReviewSnapshot }
  | { kind: "highlight"; snap: HighlightReviewSnapshot };

interface ReviewUndoEntry {
  idx: number;
  item: ReviewQueueItem;
  rating: ReviewRating;
  snapshot: UndoSnapshot | null;
  promoted: boolean;
  /** Other due passages paused when this rating made the word Known, in descending index order. */
  paused?: { idx: number; item: DueReviewItem }[];
  wasReviewedBefore: boolean;
  wasPracticedBefore: boolean;
  prevLapsed: LapsedTarget | null;
}

const reviewKeyOf = (item: ReviewQueueItem): number | string =>
  item.itemKind === "card" ? item.card.id : item.highlight.id;

/** Languages other than `except` that have something due, the most due first. */
async function otherLanguagesDue(except?: string): Promise<{ id: PackId; name: string; due: number }[]> {
  const rows = await db.call("getLanguageSummary").catch(() => [] as LanguageSummary[]);
  return rows.flatMap((s) => {
    const id = resolvePackId(s.lang);
    return id && s.due > 0 && s.lang !== except ? [{ id, name: appState.catalog?.languages[id]?.name ?? s.lang, due: s.due }] : [];
  }).sort((a, b) => b.due - a.due || a.name.localeCompare(b.name, "en"));
}

/** When held-back items start: "later today", "tomorrow" or "on Tue 22 Dec". */
function startsWhen(at: number, now: number): string {
  const days = daysUntil(at, now);
  return days <= 0 ? "later today" : days === 1 ? "tomorrow" : `on ${formatDueDate(at, now)}`;
}

/** What the daily cap holds back: "6 new cards start tomorrow — 20 new cards a day, shared by all languages."; empty when nothing is held. */
function heldNewCopy(held: Pick<UpcomingReviews, "heldNew" | "heldNewAt">, now = Date.now()): string {
  if (!held.heldNew || held.heldNewAt === null) return "";
  const when = startsWhen(held.heldNewAt, now);
  const n = held.heldNew;
  const starts = n > NEW_CARDS_PER_DAY
    ? `${n.toLocaleString("en")} new cards start over the coming days, the first ${when}`
    : `${n} new ${n === 1 ? "card starts" : "cards start"} ${when}`;
  return `${starts} — ${NEW_CARDS_PER_DAY} new cards a day, shared by all languages.`;
}

/** "Next card due in 3 h." for the first scheduled item still ahead; empty when none is. */
function nextDueCopy(nextDueAt: number | null, noun: string, now = Date.now()): string {
  if (nextDueAt === null) return "";
  const date = daysUntil(nextDueAt, now) >= 2 ? ` (${formatDueDate(nextDueAt, now)})` : "";
  return `Next ${noun} due ${formatTimeUntil(nextDueAt, now)}${date}.`;
}

async function renderReviewPane(
  pane: HTMLElement,
  options: {
    lang?: string;
    /** The language's pack id, for the links to its other pages. */
    packId?: string;
    initialKind?: ReviewItemKind | "";
    initialTag?: string;
    isActive: () => boolean;
    onVocabChange: () => void;
  },
): Promise<() => void> {
  const { isActive } = options;
  pane.innerHTML = `<div id="rv-filters"></div><div id="rv-stage"></div>`;
  const filtersEl = pane.querySelector<HTMLElement>("#rv-filters")!;
  const stageEl = pane.querySelector<HTMLElement>("#rv-stage")!;

  let queue: ReviewQueueItem[] = [];
  let elsewhere: CardsElsewhere[] = [];
  let facets: ReviewFacet[] = [];
  let availableKinds: ReviewItemKind[] = [];
  let availableTags: ReviewTagFacet[] = [];
  let totalSaved = 0;
  let practiceAll = false;
  let practiceRemaining = 0;
  let corpusFilter = "";
  let kindFilter: ReviewItemKind | "" = options.initialKind ?? "";
  let tagFilter = options.initialTag ? (normalizeTags([options.initialTag])[0] ?? "") : "";
  // Tags belong to phrases, so a tag in the address always means Phrases.
  if (tagFilter) kindFilter = "highlight";
  let upcoming: UpcomingReviews = noUpcomingReviews();
  /** Due items in scope that did not fit this batch; they still count as left. */
  let moreQueued = 0;
  let scopeSeq = 0;
  let idx = 0;
  let revealed = false;
  let trExpanded = false;
  let editingNote = false;
  let busy = false;
  let reviewedIds = new Set<number | string>();
  const practicedIds = new Set<number | string>();
  let ratingCounts: Record<ReviewRating, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let promotedCount = 0;
  let sessionStartedAt: number | null = null;
  let sessionEndedAt: number | null = null;
  let undoStack: ReviewUndoEntry[] = [];
  let lastLapsed: LapsedTarget | null = null;
  let renderSeq = 0;
  let queueGen = 0;
  let queueMutSeq = 0;
  let unmounted = false;
  /** True once the pane is torn down, its tab was switched away, or a newer render superseded `seq`. */
  const stale = (seq: number) => unmounted || !isActive() || seq !== renderSeq;
  const sameLemma = (
    a: { lang: string; lemma: string; homograph: string },
    b: { lang: string; lemma: string; homograph: string },
  ) => a.lang === b.lang && a.lemma === b.lemma && a.homograph === b.homograph;

  const notifyReviewUpdated = (dueReviewCount: number) => {
    appState.bootInfo.dueReviewCount = dueReviewCount;
    window.dispatchEvent(new Event("glossa:review-updated"));
  };

  const syncReviewGuard = () => {
    setReviewInProgress(
      !unmounted && isActive() && (idx < queue.length || undoStack.length > 0),
    );
  };

  const resetSession = () => {
    reviewedIds = new Set();
    ratingCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };
    promotedCount = 0;
    sessionStartedAt = null;
    sessionEndedAt = null;
    undoStack = [];
    lastLapsed = null;
  };

  const KIND_LABELS: Readonly<Record<ReviewItemKind, string>> = {
    word: "Words",
    form: "Forms",
    highlight: "Phrases",
  };

  /** The strip keeps all three controls whatever is saved, so nothing moves when a tag or a second edition appears; a control with nothing to choose is disabled, not dropped. */
  const renderFilters = () => {
    if (!facets.length && !corpusFilter && !kindFilter && !tagFilter) {
      filtersEl.innerHTML = "";
      return;
    }
    const allDue = facets.reduce((n, f) => n + f.due, 0);
    const kindChoices = [...new Set([...availableKinds, ...(kindFilter ? [kindFilter] : [])])];
    const tagsApply = kindFilter === "" || kindFilter === "highlight";
    const tagsExist = availableTags.length > 0 || Boolean(tagFilter);
    const tagOff = tagsApply && tagsExist ? "" : ` disabled title="${tagsApply ? "No phrase has a tag yet" : "Tags apply to phrases"}"`;
    filtersEl.innerHTML = `<div class="filter-strip rv-filters">
      <label>Edition
        <select id="rv-corpus"${facets.length > 1 || corpusFilter ? "" : " disabled"}>
          <option value="">All editions${allDue > 0 ? ` (${allDue} due)` : ""}</option>
          ${facets.map((f) => {
            const name = findCatalogReader(f.corpusId)?.shortName ?? f.corpusId;
            const count = f.due > 0 ? `${f.due} due` : String(f.total);
            return `<option value="${esc(f.corpusId)}"${f.corpusId === corpusFilter ? " selected" : ""}>${esc(name)} (${count})</option>`;
          }).join("")}
        </select>
      </label>
      <label>Cards
        <select id="rv-kind"${kindChoices.length > 1 || kindFilter ? "" : " disabled"}>
          <option value=""${kindFilter === "" ? " selected" : ""}>All</option>
          ${kindChoices.map((k) => `<option value="${k}"${kindFilter === k ? " selected" : ""}>${KIND_LABELS[k]}</option>`).join("")}
        </select>
      </label>
      <label>Tag
        <select id="rv-tag"${tagOff}>
          <option value=""${tagFilter === "" ? " selected" : ""}>Any tag</option>
          ${availableTags.map((t) => {
            const count = t.due > 0 ? `${t.due} due` : String(t.total);
            return `<option value="${esc(t.tag)}"${t.tag === tagFilter ? " selected" : ""}>${esc(t.tag)} (${count})</option>`;
          }).join("")}
        </select>
      </label>
    </div>`;
  };

  /** Takes in what a queue request reports about the whole scope: the facets behind the filters, and what is saved and ahead. */
  const applyScope = (res: ReviewQueueResult) => {
    facets = res.facets;
    availableKinds = res.availableKinds;
    availableTags = res.availableTags;
    totalSaved = res.totalSaved;
    elsewhere = res.elsewhere;
    upcoming = { nextDueAt: res.nextDueAt, heldNew: res.heldNew, heldNewAt: res.heldNewAt };
  };

  /** After a rating or an undo, re-counts what is due so the Edition and Tag counts follow the top bar's badge. */
  const refreshScope = async () => {
    if (practiceAll) return;
    const gen = queueGen;
    const mine = ++scopeSeq;
    const res = await db.call("getDueReviews", {
      lang: options.lang,
      corpusId: corpusFilter || undefined,
      kind: kindFilter || undefined,
      tag: tagFilter || undefined,
      limit: 0,
      includeAll: false,
    }).catch(() => null);
    if (!res || unmounted || !isActive() || gen !== queueGen || mine !== scopeSeq) return;
    applyScope(res);
    // Redrawing the strip would close a select the learner has open.
    if (!filtersEl.contains(document.activeElement)) renderFilters();
  };

  /** Cards and phrases rated Hard, Good or Easy and no longer in the queue; one rated Again is not done until it comes back and passes. */
  const doneCount = () => {
    const waiting = new Set<number | string>();
    for (let i = idx; i < queue.length; i++) waiting.add(reviewKeyOf(queue[i]!));
    const done = new Set<number | string>();
    for (let i = 0; i < Math.min(idx, queue.length); i++) {
      const key = reviewKeyOf(queue[i]!);
      if (!waiting.has(key)) done.add(key);
    }
    return done.size;
  };

  filtersEl.addEventListener("change", (e) => {
    const target = e.target as HTMLSelectElement;
    if (busy) {
      renderFilters();
      return;
    }
    if (target.id === "rv-corpus") {
      corpusFilter = target.value;
      kindFilter = "";
      tagFilter = "";
      practicedIds.clear();
      void loadQueue(false);
    } else if (target.id === "rv-kind") {
      kindFilter = target.value as ReviewItemKind | "";
      if (kindFilter !== "highlight") tagFilter = "";
      practicedIds.clear();
      void loadQueue(false);
    } else if (target.id === "rv-tag") {
      tagFilter = target.value;
      if (tagFilter) kindFilter = "highlight";
      practicedIds.clear();
      void loadQueue(false);
    }
  });

  const loadQueue = async (includeAll: boolean, opts?: { continuePractice?: boolean; _retried?: boolean }) => {
    if (!includeAll || !opts?.continuePractice) practicedIds.clear();
    const seq = ++renderSeq;
    queueGen++;
    busy = true;
    // A filter change must retire the previous card's controls before its request can be superseded.
    stageEl.innerHTML = `<p class="muted">Preparing cards…</p>`;
    const res = await db.call("getDueReviews", {
      lang: options.lang,
      corpusId: corpusFilter || undefined,
      kind: kindFilter || undefined,
      tag: tagFilter || undefined,
      excludeIds: includeAll && practicedIds.size ? [...practicedIds] : undefined,
      limit: REVIEW_BATCH_LIMIT,
      includeAll,
    }).catch((err) => {
      if (stale(seq)) return;
      busy = false;
      stageEl.innerHTML = `<p class="muted">Could not load review: ${esc(err instanceof Error ? err.message : String(err))}</p>
        <button class="text-action" type="button">Try again</button>`;
      stageEl.querySelector("button")!.addEventListener("click", () => void loadQueue(includeAll, opts));
    });
    if (!res || stale(seq)) return;
    if (!opts?._retried) {
      if (corpusFilter && !res.facets.some((f) => f.corpusId === corpusFilter)) {
        corpusFilter = "";
        kindFilter = "";
        tagFilter = "";
        await loadQueue(includeAll, { ...opts, _retried: true });
        return;
      }
      if (kindFilter && !res.availableKinds.includes(kindFilter)) {
        kindFilter = "";
        tagFilter = "";
        await loadQueue(includeAll, { ...opts, _retried: true });
        return;
      }
      if (tagFilter && !res.availableTags.some((t) => t.tag === tagFilter)) {
        tagFilter = "";
        await loadQueue(includeAll, { ...opts, _retried: true });
        return;
      }
    }
    practiceAll = includeAll;
    queue = res.items;
    applyScope(res);
    moreQueued = res.remaining;
    practiceRemaining = includeAll ? res.remaining : 0;
    idx = 0;
    revealed = false;
    trExpanded = false;
    editingNote = false;
    busy = false;
    resetSession();
    renderFilters();
    await renderCard();
  };

  const setQueuedVocabStatus = (
    target: { lang: string; lemma: string; homograph: string },
    status: typeof VOCAB_LEARNING | typeof VOCAB_KNOWN,
  ) => {
    for (const q of queue) {
      if (q.itemKind === "card" && sameLemma(q.vocab, target)) q.vocab = { ...q.vocab, status };
    }
  };

  const demoteToLearning = async (target: Extract<LapsedTarget, { kind: "vocab" }>) => {
    if (busy) return;
    busy = true;
    try {
      const res = await db.call("setVocabStatus", { lang: target.lang, lemma: target.lemma, homograph: target.homograph, status: VOCAB_LEARNING });
      notifyReviewUpdated(res.dueReviewCount);
      setQueuedVocabStatus(target, VOCAB_LEARNING);
      if (lastLapsed?.kind === "vocab" && sameLemma(lastLapsed, target)) lastLapsed = null;
      options.onVocabChange();
      if (!unmounted && isActive()) await renderCard();
      toast("Moved back to Learning", {
        actionLabel: "Undo",
        onAction: () => {
          void db.call("setVocabStatus", { lang: target.lang, lemma: target.lemma, homograph: target.homograph, status: VOCAB_KNOWN })
            .then((undo) => {
              notifyReviewUpdated(undo.dueReviewCount);
              setQueuedVocabStatus(target, VOCAB_KNOWN);
              options.onVocabChange();
              if (!unmounted && isActive()) void renderCard();
              toast("Restored to Known");
            })
            .catch((err) => toast(`Could not update status: ${err instanceof Error ? err.message : String(err)}`));
        },
      });
    } catch (err) {
      toast(`Could not update status: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      busy = false;
    }
  };

  const setHighlightStateInQueue = (id: string, reviewState: HighlightReviewState) => {
    for (const q of queue) {
      if (q.itemKind === "highlight" && q.highlight.id === id) {
        q.highlight = { ...q.highlight, reviewState };
      }
    }
  };

  const adjustTagFacets = (tags: readonly string[], deltaTotal: number, deltaDue: number) => {
    if (!tags.length) return;
    for (const tag of tags) {
      const tf = availableTags.find((t) => t.tag === tag);
      if (tf) {
        tf.total = Math.max(0, tf.total + deltaTotal);
        tf.due = Math.max(0, tf.due + deltaDue);
      } else if (deltaTotal > 0) {
        availableTags.push({ tag, total: deltaTotal, due: Math.max(0, deltaDue) });
      }
    }
    availableTags = availableTags
      .filter((t) => t.total > 0)
      .sort((a, b) => b.due - a.due || b.total - a.total || a.tag.localeCompare(b.tag, "en"));
  };

  const updateHighlightState = async (
    id: string,
    nextState: HighlightReviewState,
    prevState: HighlightReviewState,
    opts?: { corpusId?: string; tags?: readonly string[]; wasDue?: boolean; removeFromActiveQueue?: boolean },
  ) => {
    if (busy) return;
    busy = true;
    const removeFromQueue = Boolean(opts?.removeFromActiveQueue && !practiceAll && nextState === "paused");
    const snapshotIdx = idx;
    const wasRevealed = revealed;
    const sessionGen = queueGen;
    const removedEntries = removeFromQueue
      ? queue.map((q, i) => ({ q, i })).filter(({ q, i }) => i >= idx && q.itemKind === "highlight" && q.highlight.id === id)
      : [];
    const facet = opts?.corpusId ? facets.find((f) => f.corpusId === opts.corpusId) : undefined;
    try {
      const res = await db.call("updateHighlight", { id, reviewState: nextState });
      notifyReviewUpdated(res.dueReviewCount);
      let mutSeqAfter = queueMutSeq;
      if (removeFromQueue) {
        queue = queue.filter((q, i) => i < idx || !(q.itemKind === "highlight" && q.highlight.id === id));
        mutSeqAfter = ++queueMutSeq;
        if (facet && opts?.wasDue) facet.due = Math.max(0, facet.due - 1);
        if (opts?.tags && opts.wasDue) adjustTagFacets(opts.tags, 0, -1);
        renderFilters();
        revealed = false;
        trExpanded = false;
        editingNote = false;
      } else {
        setHighlightStateInQueue(id, nextState);
      }
      if (lastLapsed?.kind === "highlight" && lastLapsed.id === id) lastLapsed = null;
      if (!unmounted && isActive()) await renderCard();
      const label = nextState === "paused" ? "Review paused (phrase kept in text)" : "Moved back to active review";
      let restored = false;
      toast(label, {
        actionLabel: "Undo",
        onAction: () => {
          if (restored || busy) return;
          restored = true;
          busy = true;
          void (async () => {
            try {
              const undo = await db.call("updateHighlight", { id, reviewState: prevState });
              notifyReviewUpdated(undo.dueReviewCount);
              if (!unmounted && isActive()) {
                if (removeFromQueue) {
                  if (sessionGen === queueGen && queueMutSeq === mutSeqAfter) {
                    for (const { q, i } of removedEntries) {
                      if (q.itemKind === "highlight") queue.splice(Math.min(i, queue.length), 0, { ...q, highlight: undo.highlight });
                    }
                    queueMutSeq++;
                    if (facet && opts?.wasDue) facet.due++;
                    if (opts?.tags && opts.wasDue) adjustTagFacets(opts.tags, 0, 1);
                    renderFilters();
                    idx = Math.min(snapshotIdx, Math.max(0, queue.length - 1));
                    revealed = wasRevealed;
                    sessionEndedAt = null;
                    await renderCard();
                  } else {
                    await loadQueue(practiceAll);
                  }
                } else {
                  setHighlightStateInQueue(id, prevState);
                  await renderCard();
                }
              }
              toast("Restored review status");
            } catch (err) {
              restored = false;
              toast(`Could not update status: ${err instanceof Error ? err.message : String(err)}`);
            } finally {
              busy = false;
            }
          })();
        },
      });
    } catch (err) {
      toast(`Could not update status: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      busy = false;
    }
  };

  const undoLastRating = async (expectedEntry?: ReviewUndoEntry) => {
    if (busy || !undoStack.length) return;
    if (expectedEntry && undoStack.at(-1) !== expectedEntry) return;
    const entry = undoStack.pop()!;
    busy = true;
    document.querySelectorAll(".toast").forEach((n) => n.remove());
    try {
      let restoredItem = entry.item;
      if (entry.snapshot) {
        if (entry.snapshot.kind === "card" && entry.item.itemKind === "card") {
          const res = await db.call("restoreReview", { snapshot: entry.snapshot.snap });
          notifyReviewUpdated(res.dueReviewCount);
          if (unmounted || !isActive()) return;
          if (!res.card) {
            await renderCard();
            toast("Card was removed — cannot undo rating");
            return;
          }
          const nextStatus = res.vocabStatus ?? entry.item.vocab.status;
          restoredItem = { ...entry.item, card: res.card, vocab: { ...entry.item.vocab, status: nextStatus } };
          if (entry.snapshot.snap.vocabStatus !== undefined && res.vocabStatus !== null) {
            if (entry.paused) {
              for (let i = entry.paused.length - 1; i >= 0; i--) {
                const saved = entry.paused[i]!;
                queue.splice(saved.idx, 0, saved.item);
              }
            }
            for (const q of queue) {
              if (q.itemKind === "card" && sameLemma(q.vocab, entry.item.vocab)) q.vocab = { ...q.vocab, status: res.vocabStatus };
            }
            options.onVocabChange();
          }
        } else if (entry.snapshot.kind === "highlight" && entry.item.itemKind === "highlight") {
          const res = await db.call("restoreHighlightReview", { snapshot: entry.snapshot.snap });
          notifyReviewUpdated(res.dueReviewCount);
          if (unmounted || !isActive()) return;
          if (!res.highlight) {
            await renderCard();
            toast("Phrase was removed — cannot undo rating");
            return;
          }
          restoredItem = { ...entry.item, highlight: res.highlight };
        }
      }
      const key = reviewKeyOf(restoredItem);
      if (entry.rating === 1) {
        // An intervening undo may have replaced the lapsed item with a fresh copy of the same card.
        const rIdx = queue.findIndex((q, i) => i > entry.idx && reviewKeyOf(q) === key);
        if (rIdx !== -1) queue.splice(rIdx, 1);
      }
      queue[entry.idx] = restoredItem;
      queueMutSeq++;
      if (!entry.wasReviewedBefore) reviewedIds.delete(key);
      if (!entry.wasPracticedBefore) practicedIds.delete(key);
      ratingCounts[entry.rating] = Math.max(0, ratingCounts[entry.rating] - 1);
      if (entry.promoted) promotedCount = Math.max(0, promotedCount - 1);
      lastLapsed = entry.prevLapsed;
      sessionEndedAt = null;
      idx = entry.idx;
      revealed = true;
      trExpanded = false;
      editingNote = false;
      await renderCard();
      toast("Undid rating");
      void refreshScope();
    } catch (err) {
      undoStack.push(entry);
      toast(`Could not undo rating: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      busy = false;
    }
  };

  const renderLapseCue = () => {
    if (!lastLapsed) return "";
    if (lastLapsed.kind === "highlight") {
      return `<p class="wb-lapse-cue muted">Phrase (${esc(lastLapsed.label)}) is still marked Mastered. <button class="text-action" type="button" id="rv-demote-lapsed">Move back to active review</button></p>`;
    }
    const rtl = isRtlLang(lastLapsed.lang);
    return `<p class="wb-lapse-cue muted"><bdi lang="${esc(lastLapsed.lang)}"${rtl ? ' dir="rtl"' : ""}>${esc(lastLapsed.lemma)}</bdi> is still marked Known. <button class="text-action" type="button" id="rv-demote-lapsed">Move back to Learning</button></p>`;
  };

  const wireLapseCue = () => {
    stageEl.querySelector("#rv-demote-lapsed")?.addEventListener("click", () => {
      if (!lastLapsed) return;
      if (lastLapsed.kind === "vocab") void demoteToLearning(lastLapsed);
      else void updateHighlightState(lastLapsed.id, "active", "mastered");
    });
  };

  const renderTranslationPeek = (langCode: string, workSlug: string, translation: string | null, ref: string | undefined): string => {
    if (!translation) return "";
    const hint = langCode === "ar" ? "fa" : langCode === "fa" ? "ar" : undefined;
    return renderRowTranslation(translation, {
      cls: "wb-tr-peek",
      attrs: translationAttrsForWork(undefined, workSlug, translation, hint),
      ref,
      id: "rv-tr",
      open: trExpanded,
    });
  };

  const renderNoteBlock = (note: string | null, placeholder: string, noteCls = "wb-note"): string =>
    editingNote
      ? `<div class="wb-note-edit">
          <textarea class="mw-note" id="rv-note-input" rows="2" dir="auto" placeholder="${esc(placeholder)}">${esc(note ?? "")}</textarea>
          <div class="wb-note-actions">
            <button class="text-action" type="button" id="rv-note-save">Save</button>
            <button class="text-action muted-action" type="button" id="rv-note-cancel">Cancel</button>
          </div>
        </div>`
      : note
        ? `<p class="${noteCls}">${esc(note)}</p>`
        : "";

  const wireNoteEditor = (
    currentNote: string | null,
    item: ReviewQueueItem,
    persist: (raw: string, trimmed: string | null) => Promise<void>,
  ): HTMLTextAreaElement | null => {
    const noteInput = stageEl.querySelector<HTMLTextAreaElement>("#rv-note-input");
    if (!noteInput) return null;
    let noteDone = false;
    const cancelNote = () => {
      if (noteDone) return;
      noteDone = true;
      editingNote = false;
      void renderCard();
    };
    const saveNote = async () => {
      if (noteDone) return;
      noteDone = true;
      const nextNote = noteInput.value.trim() || null;
      if (nextNote === (currentNote ?? null)) {
        editingNote = false;
        void renderCard();
        return;
      }
      const generation = queueGen;
      try {
        await persist(noteInput.value, nextNote);
        if (unmounted || !isActive() || generation !== queueGen) return;
        if (queue[idx] !== item) return;
        editingNote = false;
        toast("Saved");
        void renderCard();
      } catch (err) {
        noteDone = false;
        toast(`Could not save note: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
    stageEl.querySelector("#rv-note-save")?.addEventListener("pointerdown", (e) => e.preventDefault());
    stageEl.querySelector("#rv-note-cancel")?.addEventListener("pointerdown", (e) => e.preventDefault());
    stageEl.querySelector("#rv-note-save")?.addEventListener("click", () => void saveNote());
    stageEl.querySelector("#rv-note-cancel")?.addEventListener("click", cancelNote);
    noteInput.addEventListener("blur", () => void saveNote());
    noteInput.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        void saveNote();
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        cancelNote();
      }
    });
    return noteInput;
  };

  const renderCardFrame = (cfg: {
    kindLabel: string;
    langCode: string;
    langName: string;
    dirAttr: string;
    citeLabel: string;
    promptCls?: string;
    excerpt: { before: string; match: string; after: string };
    askHtml: string;
    answerHtml: string;
    ratings: { r: ReviewRating; label: string; ivl: string }[];
  }) => {
    const allSameIvl = !practiceAll && cfg.ratings.every((x) => x.ivl === cfg.ratings[0]!.ivl);
    // Left counts a card again each time Again brings it back; done counts a card once it has passed. Both stay in
    // fixed slots (Undo is always drawn, disabled until a first rating), so grading never moves the card.
    const left = Math.max(0, queue.length - idx) + moreQueued;
    const done = doneCount();
    const donePct = left + done > 0 ? Math.round((done / (left + done)) * 100) : 0;
    stageEl.innerHTML = `<div class="workbook">
      <div class="wb-progress rv-progress" style="--rv-done:${donePct}%">
        <span class="wb-progress-main">${left} left · ${done} done${practiceAll ? " · Practice" : ""} · ${cfg.kindLabel} · ${esc(cfg.langName)}</span>
        <span class="wb-progress-right"><button class="text-action muted-action" type="button" id="rv-undo" title="Undo last rating (z)"${undoStack.length ? "" : " disabled"}>Undo</button><span class="rv-cite">${esc(cfg.citeLabel)}</span></span>
      </div>
      <div class="wb-notice">${renderLapseCue()}</div>
      <p class="wb-prompt${cfg.promptCls ? ` ${cfg.promptCls}` : ""}" lang="${esc(cfg.langCode)}"${cfg.dirAttr}>${esc(cfg.excerpt.before)}<span class="wb-target">${esc(cfg.excerpt.match)}</span>${esc(cfg.excerpt.after)}</p>
      <p class="wb-ask">${cfg.askHtml}</p>
      ${!revealed
        ? `<p><button class="rule-btn primary" type="button" id="rv-reveal">Show answer <span class="kbd-hint" aria-hidden="true" style="margin-left:0.35rem;border-color:currentColor;color:inherit">Space</span></button></p>`
        : `<div style="border-top:1px solid var(--border);padding-top:0.9rem">
            ${cfg.answerHtml}
            <div class="rate-strip${trExpanded ? " docked" : ""}">
              ${cfg.ratings.map((x) => `<button class="rate-btn" type="button" data-rate="${x.r}">${x.label}${
                practiceAll ? `<small class="rate-key">${x.r}</small>` : `<small><span class="rate-key">${x.r} · </span>${x.ivl}</small>`
              }</button>`).join("")}
            </div>
            ${allSameIvl ? `<p class="wb-ivl-note faint">Reviewed recently — intervals stay at ${cfg.ratings[0]!.ivl} until more time passes.</p>` : ""}
          </div>`}
    </div>`;
    stageEl.querySelector("#rv-undo")?.addEventListener("click", () => void undoLastRating());
    wireLapseCue();
    stageEl.querySelector("#rv-reveal")?.addEventListener("click", () => {
      sessionStartedAt ??= Date.now();
      revealed = true;
      void renderCard();
    });
    // An opened passage translation docks the rating bar; opening or closing it redraws nothing else.
    stageEl.querySelector<HTMLDetailsElement>("#rv-tr")?.addEventListener("toggle", (e) => {
      trExpanded = (e.currentTarget as HTMLDetailsElement).open;
      stageEl.querySelector(".rate-strip")?.classList.toggle("docked", trExpanded);
    });
    stageEl.querySelector("#rv-note-edit")?.addEventListener("click", () => {
      editingNote = true;
      void renderCard();
    });
  };

  const wireDeleteItem = (cfg: {
    noun: string;
    corpusId: string;
    wasDue: boolean;
    tags?: readonly string[];
    matchesQueueItem: (q: ReviewQueueItem) => boolean;
    doDelete: () => Promise<{ dueReviewCount: number; restore?: () => Promise<{ dueReviewCount: number; splice: (q: ReviewQueueItem) => ReviewQueueItem }> }>;
  }) => {
    stageEl.querySelector("#rv-delete")?.addEventListener("click", async () => {
      if (busy) return;
      busy = true;
      const snapshotIdx = idx;
      const wasRevealed = revealed;
      const sessionGen = queueGen;
      const removedEntries = queue.map((q, i) => ({ q, i })).filter(({ q, i }) => i >= idx && cfg.matchesQueueItem(q));
      try {
        const res = await cfg.doDelete();
        notifyReviewUpdated(res.dueReviewCount);
        if (unmounted) return;
        queue = queue.filter((q, i) => i < idx || !cfg.matchesQueueItem(q));
        const mutSeqAfter = ++queueMutSeq;
        totalSaved = Math.max(0, totalSaved - 1);
        const facet = facets.find((f) => f.corpusId === cfg.corpusId);
        if (facet) {
          facet.total = Math.max(0, facet.total - 1);
          if (cfg.wasDue) facet.due = Math.max(0, facet.due - 1);
        }
        if (cfg.tags?.length) adjustTagFacets(cfg.tags, -1, cfg.wasDue ? -1 : 0);
        renderFilters();
        revealed = false;
        trExpanded = false;
        editingNote = false;
        const capNoun = cfg.noun[0]!.toUpperCase() + cfg.noun.slice(1);
        if (res.restore) {
          const doRestore = res.restore;
          let restored = false;
          toast(`${capNoun} removed`, {
            actionLabel: "Undo",
            onAction: () => {
              if (restored || busy) return;
              restored = true;
              busy = true;
              void (async () => {
                try {
                  const r = await doRestore();
                  notifyReviewUpdated(r.dueReviewCount);
                  if (!unmounted && isActive()) {
                    if (sessionGen === queueGen && queueMutSeq === mutSeqAfter) {
                      for (const { q, i } of removedEntries) {
                        queue.splice(Math.min(i, queue.length), 0, r.splice(q));
                      }
                      queueMutSeq++;
                      totalSaved++;
                      if (facet) {
                        facet.total++;
                        if (cfg.wasDue) facet.due++;
                      }
                      if (cfg.tags?.length) adjustTagFacets(cfg.tags, 1, cfg.wasDue ? 1 : 0);
                      renderFilters();
                      idx = Math.min(snapshotIdx, Math.max(0, queue.length - 1));
                      revealed = wasRevealed;
                      sessionEndedAt = null;
                      await renderCard();
                    } else {
                      await loadQueue(practiceAll);
                    }
                  }
                  toast(`${capNoun} restored`);
                } catch (err) {
                  restored = false;
                  toast(`Could not restore ${cfg.noun}: ${err instanceof Error ? err.message : String(err)}`);
                } finally {
                  busy = false;
                }
              })();
            },
          });
        } else {
          toast(`${capNoun} removed`);
        }
        await renderCard();
      } catch (err) {
        toast(`Could not remove ${cfg.noun}: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        busy = false;
      }
    });
  };

  const wireRateItem = (cfg: {
    item: ReviewQueueItem;
    key: number | string;
    onSubmit: (rating: ReviewRating) => Promise<{
      snapshot: UndoSnapshot | null;
      promoted: boolean;
      requeuedItem?: ReviewQueueItem;
      paused?: ReviewUndoEntry["paused"];
      lapsedTarget: LapsedTarget | null;
    } | null>;
  }) => {
    const rateButtons = [...stageEl.querySelectorAll<HTMLButtonElement>("[data-rate]")];
    rateButtons.forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (busy) return;
        busy = true;
        sessionStartedAt ??= Date.now();
        rateButtons.forEach((b) => { b.disabled = true; });
        try {
          const rating = Number(btn.dataset.rate) as ReviewRating;
          const label = RATING_LABELS.find(([r]) => r === rating)![1];
          const outcome = await cfg.onSubmit(rating);
          if (!outcome) return;
          const wasReviewedBefore = reviewedIds.has(cfg.key);
          const wasPracticedBefore = practicedIds.has(cfg.key);
          const entry: ReviewUndoEntry = {
            idx,
            item: cfg.item,
            rating,
            snapshot: outcome.snapshot,
            promoted: outcome.promoted,
            paused: outcome.paused,
            wasReviewedBefore,
            wasPracticedBefore,
            prevLapsed: lastLapsed,
          };
          undoStack.push(entry);
          reviewedIds.add(cfg.key);
          if (practiceAll) practicedIds.add(cfg.key);
          ratingCounts[rating]++;
          if (outcome.promoted) promotedCount++;
          lastLapsed = outcome.lapsedTarget;
          if (outcome.requeuedItem) queue = requeueReviewCard(queue, idx, 3, outcome.requeuedItem);
          queueMutSeq++;
          idx++;
          revealed = false;
          trExpanded = false;
          editingNote = false;
          await renderCard();
          toast(`Rated ${label}`, { actionLabel: "Undo", onAction: () => void undoLastRating(entry) });
          void refreshScope();
        } catch (err) {
          rateButtons.forEach((b) => { b.disabled = false; });
          toast(`Could not save review: ${err instanceof Error ? err.message : String(err)}`);
        } finally {
          busy = false;
        }
      });
    });
  };

  const renderHighlightCard = async (item: DueHighlightReviewItem, pack: LanguagePack, seq: number) => {
    const h = item.highlight;
    const readHref = `#/${encodeURIComponent(h.corpusId)}/read/${encodeURIComponent(h.workSlug)}?cite=${encodeURIComponent(h.startCite)}&hl=${encodeURIComponent(h.id)}`;
    const rtl = pack.dir === "rtl" || isRtlLang(item.langCode);
    const dirAttr = rtl ? ' dir="rtl"' : "";
    const citeLabel = formatSpanCite(
      { slug: h.workSlug, abbr: item.workAbbr, levels: item.workLevels },
      item.excerpt.cite,
      item.excerpt.endCite ?? (h.endCite !== h.startCite ? h.endCite : undefined),
    );
    const cardState = {
      stability: h.stability,
      difficulty: h.difficulty,
      dueAt: h.dueAt,
      updatedAt: h.reviewedAt,
      status: (h.reviewState === "mastered" ? VOCAB_KNOWN : VOCAB_LEARNING) as VocabStatus,
    };
    const ratings = RATING_LABELS.map(([r, label]) => ({ r, label, ivl: formatInterval(scheduleReview(cardState, r).intervalDays) }));
    const isShortPhrase = !item.excerpt.match.includes("\n") && item.excerpt.match.length <= 48;
    const trHtml = renderTranslationPeek(item.langCode, h.workSlug, item.translation, item.translationRef);
    const noteHtml = renderNoteBlock(h.note, "Add a note on phrasing, syntax, or translation…", "wb-note wb-hl-note");
    const tagsHtml = h.tags.length
      ? `<div class="hl-tag-list rv-tags">${renderTagChipsHtml(h.tags, false)}</div>`
      : "";
    const pauseAction = h.reviewState === "active"
      ? `<button class="text-action muted-action" type="button" id="rv-hl-pause">Pause review</button>`
      : `<button class="text-action muted-action" type="button" id="rv-hl-resume">${h.reviewState === "mastered" ? "Move back to active review" : "Resume review"}</button>`;

    renderCardFrame({
      kindLabel: "Phrase",
      langCode: item.langCode,
      langName: item.langName,
      dirAttr,
      citeLabel,
      promptCls: "is-span",
      excerpt: item.excerpt,
      askHtml: isShortPhrase ? "Read and construe this phrase" : "Read and construe this passage",
      answerHtml: `${noteHtml}${tagsHtml}${trHtml}
        <details class="rv-breakdown" id="rv-breakdown">
          <summary>Word &amp; structure breakdown</summary>
          <div id="rv-breakdown-body"><p class="muted">Loading breakdown…</p></div>
        </details>
        <div class="wb-meta">
          <a href="${readHref}">Open passage</a>
          ${!editingNote ? `<button class="text-action muted-action" type="button" id="rv-note-edit">${h.note ? "Edit note" : "Add note"}</button>` : ""}
          ${pauseAction}
          <button class="text-action muted-action" type="button" id="rv-delete">Remove phrase</button>
        </div>`,
      ratings,
    });

    const wasDue = h.reviewState === "active" && (h.dueAt === null || h.dueAt <= Date.now());
    stageEl.querySelector("#rv-hl-pause")?.addEventListener("click", () =>
      void updateHighlightState(h.id, "paused", h.reviewState, {
        corpusId: h.corpusId,
        tags: h.tags,
        wasDue,
        removeFromActiveQueue: true,
      }),
    );
    stageEl.querySelector("#rv-hl-resume")?.addEventListener("click", () => void updateHighlightState(h.id, "active", h.reviewState));

    const bdDetails = stageEl.querySelector<HTMLDetailsElement>("#rv-breakdown");
    const bdBody = stageEl.querySelector<HTMLElement>("#rv-breakdown-body");
    bdDetails?.addEventListener("toggle", async () => {
      if (!bdDetails.open || !bdBody || bdDetails.dataset.loaded) return;
      bdDetails.dataset.loaded = "1";
      try {
        const bd = await db.call("getSpanBreakdown", {
          readerId: h.corpusId,
          workSlug: h.workSlug,
          startCite: h.startCite,
          startTok: h.startTok,
          endCite: h.endCite,
          endTok: h.endTok,
        });
        if (stale(seq)) return;
        bdBody.innerHTML = renderSpanBreakdownBody({
          readerId: h.corpusId,
          pack,
          breakdown: bd,
          highlight: h,
          breakdownOnly: true,
          interactiveWords: false,
        });
        applyDisplayScript(bdBody, h.corpusId, pack);
        wireSpanStructureInteractions(bdBody);
      } catch (err) {
        delete bdDetails.dataset.loaded;
        if (!stale(seq)) bdBody.innerHTML = `<p class="muted">Could not load breakdown: ${esc(err instanceof Error ? err.message : String(err))}</p>`;
      }
    });

    const noteInput = wireNoteEditor(h.note, item, async (raw) => {
      const res = await db.call("updateHighlight", { id: h.id, note: raw });
      for (const q of queue) {
        if (q.itemKind === "highlight" && q.highlight.id === h.id) q.highlight = res.highlight;
      }
    });

    wireDeleteItem({
      noun: "phrase",
      corpusId: h.corpusId,
      wasDue,
      tags: h.tags,
      matchesQueueItem: (q) => q.itemKind === "highlight" && q.highlight.id === h.id,
      doDelete: async () => {
        const res = await db.call("deleteHighlight", { id: h.id });
        return {
          dueReviewCount: res.dueReviewCount,
          restore: res.highlight
            ? async () => {
              const r = await db.call("restoreHighlight", { highlight: res.highlight!, deletedAt: res.deletedAt });
              return {
                dueReviewCount: r.dueReviewCount,
                splice: (q) => (q.itemKind === "highlight" ? { ...q, highlight: r.highlight } : q),
              };
            }
            : undefined,
        };
      },
    });

    wireRateItem({
      item,
      key: h.id,
      onSubmit: async (rating) => {
        let snapshot: UndoSnapshot | null = null;
        let promoted = false;
        let requeuedItem: DueHighlightReviewItem | undefined;
        if (!practiceAll) {
          const res = await db.call("submitHighlightReview", { highlightId: h.id, rating });
          notifyReviewUpdated(res.dueReviewCount);
          if (unmounted) return null;
          snapshot = { kind: "highlight", snap: res.snapshot };
          promoted = res.promoted;
          if (rating === 1) {
            requeuedItem = {
              ...item,
              highlight: {
                ...h,
                reviewState: res.reviewState,
                stability: res.stability,
                difficulty: res.difficulty,
                dueAt: res.dueAt,
                reviewedAt: res.snapshot.changedAt,
              },
            };
          }
        } else if (rating === 1) {
          requeuedItem = { ...item };
        }
        return {
          snapshot,
          promoted,
          requeuedItem,
          lapsedTarget: rating === 1 && h.reviewState === "mastered"
            ? { kind: "highlight", id: h.id, label: citeLabel }
            : null,
        };
      },
    });

    applyDisplayScript(stageEl, h.corpusId, pack);
    if (noteInput) {
      noteInput.focus();
      noteInput.setSelectionRange(noteInput.value.length, noteInput.value.length);
    }
  };

  const countOf = (n: number, one: string, many: string) => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

  /** The filters in force, as a heading: "Phrases · poetry". */
  const filterLabel = () => [
    corpusFilter ? (findCatalogReader(corpusFilter)?.shortName ?? corpusFilter) : "",
    kindFilter ? KIND_LABELS[kindFilter] : "",
    tagFilter,
  ].filter(Boolean).join(" · ");

  /** When the next item falls due and what the daily cap holds back: the lines that say when to come back. */
  const aheadHtml = () => [
    nextDueCopy(upcoming.nextDueAt, kindFilter === "highlight" ? "phrase" : "card"),
    heldNewCopy(upcoming),
  ].filter(Boolean).map((line) => `<p class="muted rv-ahead">${esc(line)}</p>`).join("");

  const practiceHtml = () => totalSaved > 0
    ? `<p class="rv-practice"><button class="rule-btn" type="button" id="rv-practice">Practice without scheduling · ${totalSaved.toLocaleString("en")}</button></p>
       <p class="muted rv-note">Grades are not recorded; schedules and Known/Learning statuses stay as they are.</p>`
    : "";

  /** The language with the most due, as the way on from a screen with nothing left here. */
  const nextLanguageHtml = (otherDue: readonly { id: PackId; name: string; due: number }[]) => {
    const [top] = otherDue;
    if (!top) return "";
    const more = otherDue.length - 1;
    return `<p class="rv-next"><a class="rule-btn primary" href="#/review/${top.id}">Review ${esc(top.name)} · ${top.due.toLocaleString("en")} due →</a>${
      more > 0 ? ` <a class="text-action" href="#/review">+${more} more ${more === 1 ? "language" : "languages"}</a>` : ""}</p>`;
  };

  /** Links out to the language's other pages; every end state carries them. */
  const onwardLinksHtml = () => {
    const pack = options.packId;
    return `<div class="wb-meta rv-onward">${
      pack ? `<a href="#/words/${esc(pack)}">Words</a><a href="#/words/${esc(pack)}/study">Study</a><a href="#/words/${esc(pack)}/phrases">Phrases</a>` : ""
    }<a href="#/">Library</a></div>`;
  };

  const clearFilters = () => {
    corpusFilter = "";
    kindFilter = "";
    tagFilter = "";
    practicedIds.clear();
    void loadQueue(false);
  };

  const renderCard = async () => {
    const seq = ++renderSeq;
    syncReviewGuard();
    const hasFilter = Boolean(corpusFilter || kindFilter || tagFilter);
    if (!queue.length) {
      const otherDue = await otherLanguagesDue(options.lang);
      if (stale(seq)) return;
      const allDue = facets.reduce((n, f) => n + f.due, 0);
      const nothingSaved = !hasFilter && totalSaved === 0 && !elsewhere.length;
      const heading = nothingSaved ? "Nothing to review yet." : hasFilter ? `Nothing due for ${esc(filterLabel())}.` : "Nothing due now.";
      stageEl.innerHTML = `<div class="workbook rv-end">
        <p class="wb-prompt">${heading}</p>
        ${hasFilter && totalSaved > 0 ? `<p class="muted">${countOf(totalSaved, kindFilter === "highlight" ? "saved phrase matches" : "saved card matches", kindFilter === "highlight" ? "saved phrases match" : "saved cards match")} this filter.</p>` : ""}
        ${!hasFilter && !nothingSaved && !otherDue.length ? `<p class="muted">You are caught up in every language.</p>` : ""}
        ${aheadHtml()}
        ${hasFilter
          ? allDue > 0
            ? `<p><button class="rule-btn primary" type="button" id="rv-clear-filters">Review all ${allDue.toLocaleString("en")} due →</button></p>`
            : `<p><button class="text-action" type="button" id="rv-clear-filters">Clear filters</button></p>`
          : ""}
        ${nextLanguageHtml(otherDue)}
        ${practiceHtml()}
        ${nothingSaved
          ? `<p class="muted">${wordsJoinReviewCopy()} with the line where you met it; Save form and Save phrase add forms and phrases. At most ${NEW_CARDS_PER_DAY} new cards a day enter review, shared by all languages.</p>`
          : ""}
        ${onwardLinksHtml()}
        ${elsewhereHtml(elsewhere)}
      </div>`;
      stageEl.querySelector("#rv-practice")?.addEventListener("click", () => void loadQueue(true));
      stageEl.querySelector("#rv-clear-filters")?.addEventListener("click", clearFilters);
      return;
    }
    if (idx >= queue.length) {
      sessionEndedAt ??= Date.now();
      const [check, otherDue] = await Promise.all([
        practiceAll
          ? null
          : db.call("getDueReviews", {
            lang: options.lang,
            corpusId: corpusFilter || undefined,
            kind: kindFilter || undefined,
            tag: tagFilter || undefined,
            limit: 0,
            includeAll: false,
          }),
        otherLanguagesDue(options.lang),
      ]);
      if (stale(seq)) return;
      let remainingDue = 0;
      if (check) {
        remainingDue = check.dueCount;
        applyScope(check);
        renderFilters();
      }
      // Cards and ratings are counted apart: an Again brings its card back, so a card can take several ratings. Undo
      // takes a rating out of the stack, so the stack is exactly the ratings that stand.
      const ratedCards = new Set<number | string>();
      const ratedPhrases = new Set<number | string>();
      for (const e of undoStack) (e.item.itemKind === "highlight" ? ratedPhrases : ratedCards).add(reviewKeyOf(e.item));
      const ratings = ratingCounts[1] + ratingCounts[2] + ratingCounts[3] + ratingCounts[4];
      const ratedWhat = [
        ratedCards.size ? countOf(ratedCards.size, "card", "cards") : "",
        ratedPhrases.size ? countOf(ratedPhrases.size, "phrase", "phrases") : "",
      ].filter(Boolean).join(" and ");
      const heading = practiceAll
        ? (practiceRemaining > 0 ? "Practice batch complete." : "Practice session complete.")
        : remainingDue > 0
          ? "Batch complete."
          : "Review session complete.";
      const detail = !ratedWhat
        ? "Nothing was rated."
        : practiceAll
          ? `Practiced ${ratedWhat}${practiceRemaining > 0 ? ` · ${practiceRemaining.toLocaleString("en")} more remaining` : ""}. Schedules and statuses are unchanged.`
          : `Reviewed ${ratedWhat}.${remainingDue > 0 ? ` ${remainingDue.toLocaleString("en")} more due for review.` : ""}`;
      const statParts: string[] = ratings > 0 ? [countOf(ratings, "rating", "ratings")] : [];
      for (const [r, label] of RATING_LABELS) {
        if (ratingCounts[r] > 0) statParts.push(`${ratingCounts[r]} ${label}`);
      }
      if (!practiceAll && promotedCount > 0) {
        statParts.push(`${promotedCount} graduated`);
      }
      if (sessionStartedAt !== null) {
        statParts.push(formatSessionDuration(Math.max(0, sessionEndedAt - sessionStartedAt)));
      }
      const caughtUp = !practiceAll && !remainingDue;
      // A filter can hide what is still due in this language's other editions or kinds.
      const allDue = facets.reduce((n, f) => n + f.due, 0);
      const filteredAway = caughtUp && hasFilter && allDue > 0;
      const actions = [
        filteredAway ? `<button class="rule-btn primary" type="button" id="rv-clear-filters">Review all ${allDue.toLocaleString("en")} due →</button>` : "",
        !practiceAll && remainingDue > 0 ? `<button class="rule-btn primary" type="button" id="rv-continue">Review next batch (${Math.min(REVIEW_BATCH_LIMIT, remainingDue)})</button>` : "",
        practiceAll && practiceRemaining > 0 ? `<button class="rule-btn primary" type="button" id="rv-practice-next">Practice next ${Math.min(REVIEW_BATCH_LIMIT, practiceRemaining)}</button>` : "",
        practiceAll && totalSaved > 0 ? `<button class="text-action" type="button" id="rv-practice-reset">Start over</button>` : "",
        undoStack.length ? `<button class="text-action muted-action" type="button" id="rv-undo" title="Undo last rating (z)">Undo last rating</button>` : "",
      ].join("");
      stageEl.innerHTML = `<div class="workbook rv-end">
        <p class="wb-prompt">${heading}</p>
        <p class="muted">${detail}</p>
        ${statParts.length ? `<p class="wb-stats muted">${esc(statParts.join(" · "))}</p>` : ""}
        ${renderLapseCue()}
        ${caughtUp && !filteredAway && !otherDue.length ? `<p class="muted">You are caught up in every language.</p>` : ""}
        ${caughtUp ? aheadHtml() : ""}
        ${actions ? `<div class="wb-meta">${actions}</div>` : ""}
        ${nextLanguageHtml(otherDue)}
        ${caughtUp ? practiceHtml() : ""}
        ${onwardLinksHtml()}
        ${elsewhereHtml(elsewhere)}
      </div>`;
      stageEl.querySelector("#rv-continue")?.addEventListener("click", () => void loadQueue(false));
      stageEl.querySelector("#rv-clear-filters")?.addEventListener("click", clearFilters);
      stageEl.querySelector("#rv-practice")?.addEventListener("click", () => void loadQueue(true));
      stageEl.querySelector("#rv-practice-next")?.addEventListener("click", () => void loadQueue(true, { continuePractice: true }));
      stageEl.querySelector("#rv-practice-reset")?.addEventListener("click", () => void loadQueue(true));
      stageEl.querySelector("#rv-undo")?.addEventListener("click", () => void undoLastRating());
      wireLapseCue();
      return;
    }

    const item = queue[idx]!;
    const pack = await loadLanguagePack(item.packId || item.langCode);
    if (stale(seq)) return;
    if (item.itemKind === "highlight") {
      await renderHighlightCard(item, pack, seq);
      return;
    }
    const morphLabel = item.card.morphUd ? pack.describeMorph(item.card.morphUd) : null;
    const readHref = `#/${encodeURIComponent(item.card.corpusId)}/read/${encodeURIComponent(item.card.workSlug)}?cite=${encodeURIComponent(item.card.cite)}&w=${encodeURIComponent(item.excerpt.match)}`;
    const rtl = pack.dir === "rtl" || isRtlLang(item.langCode);
    const dirAttr = rtl ? ' dir="rtl"' : "";
    const lemmaHtml = item.lemmaId !== null
      ? `<a href="#/${encodeURIComponent(item.card.corpusId)}/lemma/${item.lemmaId}?scope=language" lang="${esc(item.langCode)}"${dirAttr}><strong>${esc(item.card.lemma)}</strong></a>`
      : `<strong lang="${esc(item.langCode)}"${dirAttr}>${esc(item.card.lemma)}</strong>`;

    const cardState = {
      stability: item.card.stability,
      difficulty: item.card.difficulty,
      dueAt: item.card.dueAt,
      updatedAt: item.card.reviewedAt,
      status: item.vocab.status,
    };
    const ratings: { r: ReviewRating; label: string; ivl: string }[] = RATING_LABELS.map(([r, label]) => {
      const next = scheduleReview(cardState, r);
      return { r, label, ivl: formatInterval(next.intervalDays) };
    });

    const citeLabel = formatCite(
      { slug: item.card.workSlug, abbr: item.workAbbr, levels: item.workLevels },
      item.excerpt.cite,
    );

    const isForm = item.card.kind === "form";
    const cueTarget = item.seg || item.card.lemma;
    const showCompoundCue = !isForm && Boolean(item.isCompound) && Boolean(cueTarget)
      && pack.searchKey(cueTarget) !== pack.searchKey(item.excerpt.match);
    const askHtml = isForm
      ? `Parse this form of ${lemmaHtml}${item.gloss ? ` <span class="muted">(${esc(item.gloss)})</span>` : ""}`
      : showCompoundCue
        ? `What does <bdi class="wb-cue" lang="${esc(item.langCode)}"${dirAttr}>${esc(cueTarget)}</bdi> <span class="muted">(in <bdi lang="${esc(item.langCode)}"${dirAttr}>${esc(item.excerpt.match)}</bdi>)</span> mean here?`
        : "What does the highlighted word mean here?";

    const parseHtml = morphLabel
      ? `${esc(morphLabel.form || morphLabel.pos)}${morphLabel.form ? ` <span class="muted" style="font-style:italic">${esc(morphLabel.pos)}</span>` : ""}`
      : "";

    let answerReadingHtml = "";
    if (revealed) {
      const lemmaTranslit = pack.readingAid?.transliterate?.(item.card.lemma) || "";
      const segText = item.seg && item.seg !== item.card.lemma && (item.isCompound || pack.readingAid?.hasVowels?.(item.seg))
        ? item.seg
        : "";
      const rawSegTranslit = segText && pack.readingAid?.transliterate ? pack.readingAid.transliterate(segText) : "";
      const segTranslit = rawSegTranslit && rawSegTranslit !== segText && rawSegTranslit !== lemmaTranslit ? rawSegTranslit : "";
      const readingHtml = renderLemmaReadingHtml(
        pack,
        item.card.lemma,
        item.reading ? { entries: {}, reading: item.reading } : undefined,
        rtl,
      );
      const rawSurfaceTranslit = !readingHtml && !segTranslit && !item.isCompound && pack.readingAid?.transliterate
        ? pack.readingAid.transliterate(item.excerpt.match)
        : "";
      const surfaceTranslit = rawSurfaceTranslit && rawSurfaceTranslit !== item.excerpt.match ? rawSurfaceTranslit : "";
      const translitDir = rtl ? ' dir="ltr"' : "";
      const parts: string[] = [];
      if (segText && segText !== item.excerpt.match) {
        parts.push(`<bdi lang="${esc(item.langCode)}"${dirAttr}>${esc(segText)}</bdi>${segTranslit ? ` <span class="translit"${translitDir}>${esc(segTranslit)}</span>` : ""}`);
      } else if (segTranslit) {
        parts.push(`<span class="translit"${translitDir}>${esc(segTranslit)}</span>`);
      }
      if (readingHtml) parts.push(readingHtml);
      else if (surfaceTranslit) parts.push(`<span class="reading translit"${translitDir}>${esc(surfaceTranslit)}</span>`);
      if (parts.length) answerReadingHtml = `<p class="wb-reading">${parts.join(" · ")}</p>`;
    }

    const trHtml = renderTranslationPeek(item.langCode, item.card.workSlug, item.translation, item.translationRef);
    const noteHtml = renderNoteBlock(item.card.userNote, "Add a note for future reviews…");

    renderCardFrame({
      kindLabel: isForm ? "Form" : "Word",
      langCode: item.langCode,
      langName: item.langName,
      dirAttr,
      citeLabel,
      excerpt: item.excerpt,
      askHtml,
      answerHtml: `<p style="margin:0 0 0.25rem;font-size:1.22rem">
          ${isForm
            ? parseHtml
            : `${lemmaHtml}${morphLabel ? ` <span class="muted" style="font-style:italic">${esc(morphLabel.pos)}${morphLabel.form ? ` · ${esc(morphLabel.form)}` : ""}</span>` : ""}`}
        </p>
        ${answerReadingHtml}
        ${item.gloss && !isForm ? `<p style="margin:0.2rem 0 0.55rem">${esc(item.gloss)}</p>` : ""}
        ${noteHtml}${trHtml}
        <div class="wb-meta">
          <a href="${readHref}">Open passage</a>
          ${!editingNote ? `<button class="text-action muted-action" type="button" id="rv-note-edit">${item.card.userNote ? "Edit note" : "Add note"}</button>` : ""}
          ${!isForm && item.vocab.status === VOCAB_KNOWN ? `<button class="text-action muted-action" type="button" id="rv-demote">Move back to Learning</button>` : ""}
          <button class="text-action muted-action" type="button" id="rv-delete">Remove card</button>
        </div>`,
      ratings,
    });

    stageEl.querySelector("#rv-demote")?.addEventListener("click", () => {
      void demoteToLearning({ kind: "vocab", lang: item.card.lang, lemma: item.card.lemma, homograph: item.card.homograph });
    });

    const noteInput = wireNoteEditor(item.card.userNote, item, async (raw, nextNote) => {
      await db.call("setCardNote", { cardId: item.card.id, note: raw });
      for (const q of queue) {
        if (q.itemKind === "card" && q.card.id === item.card.id) q.card = { ...q.card, userNote: nextNote };
      }
    });

    wireDeleteItem({
      noun: "card",
      corpusId: item.card.corpusId,
      wasDue: (isForm || item.vocab.status !== VOCAB_KNOWN) && (item.card.dueAt === null || item.card.dueAt <= Date.now()),
      matchesQueueItem: (q) => q.itemKind === "card" && q.card.id === item.card.id,
      doDelete: async () => {
        const res = await db.call("deleteCard", { cardId: item.card.id });
        return {
          dueReviewCount: res.dueReviewCount,
          restore: res.card
            ? async () => {
              const deletedCard = res.card!;
              const r = await db.call("restoreCard", { card: deletedCard, deletedAt: res.deletedAt });
              if (r.card.id !== deletedCard.id) {
                for (const u of undoStack) {
                  if (u.item.itemKind === "card" && u.item.card.id === deletedCard.id) {
                    u.item = { ...u.item, card: { ...u.item.card, id: r.card.id } };
                  }
                  if (u.snapshot?.kind === "card" && u.snapshot.snap.cardId === deletedCard.id) {
                    u.snapshot = { kind: "card", snap: { ...u.snapshot.snap, cardId: r.card.id } };
                  }
                }
                if (reviewedIds.delete(deletedCard.id)) reviewedIds.add(r.card.id);
                if (practicedIds.delete(deletedCard.id)) practicedIds.add(r.card.id);
              }
              return {
                dueReviewCount: r.dueReviewCount,
                splice: (q) => (q.itemKind === "card" ? { ...q, card: r.card } : q),
              };
            }
            : undefined,
        };
      },
    });

    wireRateItem({
      item,
      key: item.card.id,
      onSubmit: async (rating) => {
        let snapshot: UndoSnapshot | null = null;
        let promoted = false;
        let requeuedItem: DueReviewItem | undefined;
        let paused: ReviewUndoEntry["paused"];
        if (!practiceAll) {
          const res = await db.call("submitReview", { cardId: item.card.id, rating });
          notifyReviewUpdated(res.dueReviewCount);
          if (unmounted) return null;
          snapshot = { kind: "card", snap: res.snapshot };
          promoted = res.promoted;
          const nextStatus = isForm ? item.vocab.status : mergeVocabStatusAfterReview(item.vocab.status, res.status);
          if (res.snapshot.vocabStatus !== undefined) {
            for (let i = queue.length - 1; i >= 0; i--) {
              const q = queue[i]!;
              if (q.itemKind !== "card" || !sameLemma(q.vocab, item.vocab)) continue;
              q.vocab = { ...q.vocab, status: nextStatus };
              if (i > idx && nextStatus === VOCAB_KNOWN && q.card.kind === "word") {
                (paused ??= []).push({ idx: i, item: q });
                queue.splice(i, 1);
              }
            }
            options.onVocabChange();
          }
          if (rating === 1) {
            requeuedItem = {
              ...item,
              card: {
                ...item.card,
                stability: res.stability,
                difficulty: res.difficulty,
                dueAt: res.dueAt,
                reviewedAt: res.snapshot.changedAt,
              },
              vocab: { ...item.vocab, status: nextStatus },
            };
          }
        } else if (rating === 1) {
          requeuedItem = { ...item };
        }
        return {
          snapshot,
          promoted,
          requeuedItem,
          paused,
          lapsedTarget: rating === 1 && !isForm && item.vocab.status === VOCAB_KNOWN
            ? { kind: "vocab", lang: item.card.lang, lemma: item.card.lemma, homograph: item.card.homograph }
            : null,
        };
      },
    });

    applyDisplayScript(stageEl, item.card.corpusId, pack);
    if (noteInput) {
      noteInput.focus();
      noteInput.setSelectionRange(noteInput.value.length, noteInput.value.length);
    }
  };

  const onKey = (e: KeyboardEvent) => {
    if (studyShortcutBlocked(e) || busy || editingNote) return;
    if ((e.key === "z" || e.key === "Z") && !e.shiftKey && undoStack.length > 0) {
      e.preventDefault();
      void undoLastRating();
    } else if (!revealed && (e.key === " " || e.key === "Enter")) {
      const btn = stageEl.querySelector<HTMLButtonElement>("#rv-reveal");
      if (btn) {
        e.preventDefault();
        btn.click();
      }
    } else if (revealed && e.key >= "1" && e.key <= "4") {
      const btn = stageEl.querySelector<HTMLButtonElement>(`[data-rate="${e.key}"]`);
      if (btn && !btn.disabled) {
        e.preventDefault();
        btn.click();
      }
    }
  };
  document.addEventListener("keydown", onKey);
  await loadQueue(false);
  return () => {
    unmounted = true;
    renderSeq++;
    setReviewInProgress(false);
    document.removeEventListener("keydown", onKey);
  };
}

/** The languages you have cards in, the most due first. */
function renderReviewIndex(host: ViewHost, languages: readonly { summary: LanguageSummary; id: PackId }[]): () => void {
  const now = Date.now();
  const entries = languages.map(({ summary, id }) => ({ ...summary, id, name: appState.catalog?.languages[id]?.name ?? summary.lang }))
    .sort((a, b) => b.due - a.due || (a.nextDueAt ?? Infinity) - (b.nextDueAt ?? Infinity) || a.name.localeCompare(b.name, "en"));
  const due = entries.reduce((n, e) => n + e.due, 0);
  // Only languages with something due count; a language with cards but none due is not "due".
  const dueLanguages = entries.filter((e) => e.due > 0).length;
  const nextDueAt = entries.reduce<number | null>((at, e) => e.nextDueAt !== null && (at === null || e.nextDueAt < at) ? e.nextDueAt : at, null);
  const heldNew = entries.reduce((n, e) => n + e.heldNew, 0);
  const heldNewAt = entries.reduce<number | null>((at, e) => e.heldNewAt !== null && (at === null || e.heldNewAt < at) ? e.heldNewAt : at, null);
  const headline = due
    ? `${due.toLocaleString("en")} due now in ${dueLanguages} ${dueLanguages === 1 ? "language" : "languages"}.`
    : `Nothing due now in any language. ${nextDueCopy(nextDueAt, "card", now)}`.trim();
  const capNote = heldNewCopy({ heldNew, heldNewAt }, now);
  host.commit(`${renderTopbar({ crumbs: [...libraryCrumbs(), { label: "Review" }], activeNav: "review" })}
  <main class="folio">
    <header class="folio-head">
      <h1>Review</h1>
      <p class="folio-meta">${esc(headline)} Each language's cards are reviewed on their own.</p>
    </header>
    <ul class="index-list">${entries.map((e) => `<li><a class="directory-link" href="#/review/${e.id}">${esc(e.name)}<small>${
      esc([
        e.due ? `${e.due.toLocaleString("en")} due` : "",
        // Nothing due: say why, or when to come back.
        !e.due && e.nextDueAt !== null ? `next ${formatTimeUntil(e.nextDueAt, now)}` : "",
        !e.due && e.heldNew && e.heldNewAt !== null ? `${e.heldNew.toLocaleString("en")} new start ${startsWhen(e.heldNewAt, now)}` : "",
        e.cards ? `${e.cards.toLocaleString("en")} ${e.cards === 1 ? "card" : "cards"}` : "",
        e.highlights ? `${e.highlights.toLocaleString("en")} ${e.highlights === 1 ? "phrase" : "phrases"}` : "",
      ].filter(Boolean).join(" · "))
    }</small></a></li>`).join("")}</ul>
    ${capNote ? `<p class="muted rv-cap-note">${esc(capNote)}</p>` : ""}
  </main>`);
  document.title = "Review · Glossa";
  appState.paletteContext = {};
  return wireTopbar({});
}

/** One language's cards, #/review/<pack>. Without a language: the index, or the queue itself when only one language has cards. */
export async function renderReview(
  host: ViewHost,
  packId?: string,
  initialKind?: string,
  initialTag?: string,
): Promise<() => void> {
  let lang = packId;
  const summaries = await db.call("getLanguageSummary");
  if (!lang) {
    const withCards = summaries.flatMap((summary) => {
      const id = resolvePackId(summary.lang);
      return (summary.cards > 0 || summary.highlights > 0) && id ? [{ summary, id }] : [];
    });
    if (withCards.length > 1) return renderReviewIndex(host, withCards);
    if (withCards.length) {
      lang = withCards[0]!.id;
      history.replaceState(null, "", `#/review/${lang}`);
    }
  }
  const langName = lang ? (appState.catalog?.languages[lang]?.name ?? lang) : "";
  const code = lang ? PACK_CODES[lang as PackId] : undefined;
  const primary = lang ? languageEditions(lang)[0] : undefined;
  const pack = lang ? await loadLanguagePack(lang) : undefined;
  const vocabMeta = (rows: LanguageSummary[]) => {
    const summary = rows.find((s) => s.lang === code);
    return summary ? `${summary.learning.toLocaleString("en")} learning · ${summary.known.toLocaleString("en")} known` : "";
  };
  const parsedKind: ReviewItemKind | "" =
    initialKind === "word" || initialKind === "form" || initialKind === "highlight" ? initialKind : "";
  host.commit(`${renderTopbar({
    crumbs: [...(lang ? languageCrumbs(lang, langName) : libraryCrumbs()), { label: "Review" }],
    lang,
    pack,
    activeNav: "review",
  })}
  <main class="folio">
    <header class="folio-head">
      <h1>Review${lang ? ` · ${esc(langName)}` : ""}</h1>
      ${lang ? `<p class="folio-meta" id="review-vocab-meta">${vocabMeta(summaries)}</p>${languageLineHtml(lang, "review")}` : `<p class="folio-meta">Cards from the passages where you met each word or saved a phrase</p>`}
    </header>
    <div id="global-review-pane"></div>
  </main>`);

  document.title = lang ? `Review · ${langName}` : "Review · Glossa";
  appState.paletteContext = { readerId: primary };
  let unmounted = false;
  const pane = document.getElementById("global-review-pane")!;
  const meta = document.getElementById("review-vocab-meta");
  const unwireBar = wireTopbar({
    readerId: primary,
    pack,
    onScriptChange: () => { if (pack && primary) applyDisplayScript(pane, primary, pack); },
  });
  const unwirePane = await renderReviewPane(pane, {
    lang: code,
    packId: lang,
    initialKind: parsedKind,
    initialTag,
    isActive: () => !unmounted,
    onVocabChange: () => {
      if (!meta || unmounted) return;
      void db.call("getLanguageSummary").then((rows) => {
        if (!unmounted) meta.textContent = vocabMeta(rows);
      });
    },
  });
  return () => {
    unmounted = true;
    unwirePane();
    unwireBar();
  };
}
