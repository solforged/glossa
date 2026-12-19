// Unified quiet Study room (Passages & Coverage · Parsing drills · Paradigm cloze · Contextual FSRS Review)
// and global Review view (#/review).
import type { LanguagePack } from "../../../src/lang/types";
import { formatCite } from "../../../src/lib/cite";
import { renderTopbar, wireTopbar } from "../chrome";
import { db } from "../db.client";
import { applyDisplayScript, loadLanguagePack } from "../packs";
import type { CardsElsewhere, DueReviewItem, MorphDrillItem, ParadigmDrillItem, ReaderHomeData } from "../protocol";
import { esc } from "../render";
import { appState, findCatalogReader, libraryCrumbs, packIdForReader, toast } from "../state";
import {
  availableParadigmKinds,
  checkParadigmAnswer,
  formatInterval,
  grammarFeatureLabel,
  isRtlLang,
  learningGrammarKeys,
  mergeVocabStatusAfterReview,
  mulberry32,
  pickMorphDistractors,
  requeueReviewCard,
  scheduleReview,
  scriptLangForText,
  shuffleInPlace,
  snapPreviewEllipsis,
  truncateAtWord,
  VOCAB_LEARNING,
  type MorphChoiceCandidate,
  type MorphDrillChoice,
  type ReviewRating,
} from "../study";
import { partialCoverageHtml, wirePartialCoverage } from "./library";
import type { ViewHost } from "../view-host";

type StudyTab = "passages" | "parsing" | "paradigms" | "review";

const REVIEW_BATCH_LIMIT = 30;
const REVIEW_TR_MAX_CHARS = 280;
const REVIEW_TR_MAX_LINES = 3;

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

/** Suppresses study keyboard shortcuts while modals, topbar popovers, or active interactive controls hold focus. */
function studyShortcutBlocked(e: KeyboardEvent): boolean {
  if (e.metaKey || e.ctrlKey || e.altKey) return true;
  if (document.getElementById("cr-palette-modal") || document.getElementById("cr-storage-modal")) return true;
  if (document.querySelector(".tb-pop:not([hidden])")) return true;
  const t = e.target;
  if (!(t instanceof HTMLElement)) return false;
  if (t.isContentEditable) return true;
  if ((t instanceof HTMLButtonElement || t instanceof HTMLInputElement) && t.disabled) return false;
  const tag = t.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON" || tag === "A" || tag === "SUMMARY";
}

export async function renderStudyRoom(
  host: ViewHost,
  readerId: string,
  initialTab?: string,
  initialGrammar: readonly string[] = [],
): Promise<() => void> {
  const { root } = host;
  const packId = packIdForReader(readerId);
  const [home, inventory] = await Promise.all([
    db.call("getReaderHome", { readerId, packId }),
    db.call("getGrammarInventory", { readerId }),
  ]);
  const pack = await loadLanguagePack(packId || home.langCode);
  const hasParsing = inventory.length > 0;
  const hasParadigms = Boolean(pack.tables);

  const validTabs: StudyTab[] = [
    "passages",
    ...(hasParsing ? (["parsing"] as const) : []),
    ...(hasParadigms ? (["paradigms"] as const) : []),
    "review",
  ];
  let activeTab: StudyTab = validTabs.includes(initialTab as StudyTab) ? (initialTab as StudyTab) : "passages";
  let tabCleanup: (() => void) | null = null;

  const tabLabel: Record<StudyTab, string> = {
    passages: "Passages",
    parsing: "Parsing",
    paradigms: "Paradigms",
    review: "Review",
  };

  host.commit(`${renderTopbar({
    crumbs: [
      ...libraryCrumbs(),
      { label: home.site.shortName, href: home.works.length > 1 ? `#/${encodeURIComponent(readerId)}` : `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(home.works[0]!.slug)}` },
      { label: "Study" },
    ],
    readerId,
    activeNav: "study",
    pack,
  })}
  <main class="folio wide">
    <header class="folio-head">
      <div class="folio-row">
        <div class="folio-title">
          <h1>Study · ${esc(home.site.shortName)}</h1>
          <p class="folio-meta">${esc(home.langName)} · ${home.vocab.known} of ${home.vocab.totalLemmas.toLocaleString("en")} lemmas known${home.vocab.learning ? ` · ${home.vocab.learning} learning` : ""}</p>
        </div>
        ${partialCoverageHtml(readerId)}
      </div>
    </header>
    <div class="tab-strip" role="tablist" id="study-tabs">
      ${validTabs.map((t) => `<button class="tab-btn" type="button" role="tab" data-tab="${t}" aria-selected="${t === activeTab}">${tabLabel[t]}</button>`).join("")}
    </div>
    <div id="study-pane"></div>
  </main>`);

  document.title = `Study · ${home.site.shortName}`;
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
    const qs = new URLSearchParams({ tab });
    if (tab === "parsing") for (const g of initialGrammar) qs.append("g", g);
    const newHash = `#/${encodeURIComponent(readerId)}/study?${qs}`;
    if (location.hash !== newHash) history.replaceState(null, "", newHash);

    let nextCleanup: (() => void) | null = null;
    if (tab === "passages") {
      await renderPassagesTab(pane, readerId, packId, home, pack, isActive);
    } else if (tab === "parsing") {
      nextCleanup = await renderParsingTab(pane, readerId, home, pack, initialGrammar, isActive);
    } else if (tab === "paradigms") {
      nextCleanup = await renderParadigmsTab(pane, readerId, packId, pack, isActive);
    } else {
      nextCleanup = await renderReviewPane(pane, { lang: home.langCode, home, isActive });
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
    if (btn) void switchTab(btn.dataset.tab as StudyTab);
  });

  await switchTab(activeTab);

  return () => {
    unmounted = true;
    tabSeq++;
    tabCleanup?.();
    unwireBar();
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Tab 1: Per-work coverage + i+1 Comprehensible Passages

async function renderPassagesTab(
  pane: HTMLElement,
  readerId: string,
  packId: string,
  home: ReaderHomeData,
  pack: LanguagePack,
  isActive: () => boolean,
): Promise<void> {
  const coverage = await db.call("getWorkCoverage", { readerId });
  if (!isActive()) return;
  let selectedWork = "";

  const workCoverage = (c: (typeof coverage)[number], cite?: string) => {
    const lang = scriptLangForText(c.workTitle, pack.code);
    const href = `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(c.workSlug)}${cite ? `?cite=${encodeURIComponent(cite)}` : ""}`;
    return `<a href="${href}"><bdi${lang ? ` lang="${esc(lang)}"` : ""}>${esc(c.workTitle)}</bdi>${cite ? ` · ${esc(cite)}` : ""}</a>
      <div class="passage-stats">${Math.round(c.tokenCoverage * 100)}% known · ${c.knownUnique.toLocaleString("en")}/${c.uniqueLemmas.toLocaleString("en")} lemmas</div>
      <div class="passage-stats">${c.iPlusOneRows.toLocaleString("en")} i+1 ${c.iPlusOneRows === 1 ? "passage" : "passages"}</div>`;
  };

  let opened = 0;
  let latest: ReaderHomeData["works"][number] | undefined;
  for (const work of home.works) {
    if (!work.progress) continue;
    opened++;
    if (!latest?.progress || work.progress.updatedAt > latest.progress.updatedAt) latest = work;
  }
  const current = latest && coverage.find((c) => c.workId === latest.id);
  const count = coverage.length.toLocaleString("en");
  const progress = coverage.length > 1
    ? `<aside class="ps-progress">
        <h2>Reading progress</h2>
        <div class="passage-stats ps-count">
          <span>${opened.toLocaleString("en")} of ${count} works opened</span>
          <span>${opened.toLocaleString("en")} ${opened === 1 ? "work" : "works"} opened${latest?.progress
            ? ` · <a href="#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(latest.slug)}?cite=${encodeURIComponent(latest.progress.lastCite)}">${esc(formatCite(latest.meta, latest.progress.lastCite))}</a>`
            : ""}</span>
        </div>
        ${current && latest?.progress ? `<div class="ps-current">${workCoverage(current, latest.progress.lastCite)}</div>` : ""}
        <details>
          <summary>All ${count} works</summary>
          <ul class="passage-list"></ul>
        </details>
      </aside>`
    : coverage[0]
      ? `<p class="ui-sans muted">
          ${Math.round(coverage[0].tokenCoverage * 100)}% of running words known ·
          ${coverage[0].fluentRows.toLocaleString("en")} fluent passages · ${coverage[0].iPlusOneRows.toLocaleString("en")} i+1 passages
        </p>`
      : "";

  const workFilterHtml = home.works.length > 1
    ? `<label><span>Work</span>
        <select id="ps-work" aria-label="Work">
          <option value="">All works</option>
          ${home.works.map((w) => `<option value="${esc(w.slug)}">${esc(w.meta.title)}</option>`).join("")}
        </select>
      </label>`
    : "";

  pane.innerHTML = `<div class="ps-layout">
    <div class="filter-strip ps-heading">
      <h2>Recommended passages</h2>
      ${workFilterHtml}
    </div>
    ${progress}
    <div id="ps-list"></div>
  </div>`;

  const allWorks = pane.querySelector<HTMLDetailsElement>(".ps-progress details");
  allWorks?.addEventListener("toggle", () => {
    const list = allWorks.querySelector("ul")!;
    list.innerHTML = coverage.map((c) => `<li class="passage-item">${workCoverage(c)}</li>`).join("");
    applyDisplayScript(list, readerId, pack);
  }, { once: true });

  const listEl = pane.querySelector<HTMLElement>("#ps-list")!;
  let loadSeq = 0;
  const loadPassages = async () => {
    const mySeq = ++loadSeq;
    listEl.innerHTML = `<p class="muted">Ranking passages…</p>`;
    const hits = await db.call("getStudyPassages", {
      readerId,
      packId,
      workSlug: selectedWork || undefined,
      limit: 25,
    });
    if (!isActive() || mySeq !== loadSeq) return;
    if (!hits.length) {
      listEl.innerHTML = `<p class="muted">No passages found.</p>`;
      return;
    }
    listEl.innerHTML = `<ul class="passage-list">
      ${hits.map((h) => {
        const citeLabel = formatCite({ slug: h.workSlug, abbr: h.workAbbr, levels: h.workLevels }, h.cite);
        const href = `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(h.workSlug)}?cite=${encodeURIComponent(h.cite)}`;
        const unkHtml = h.unknownLemmas.length
          ? `<p class="passage-unknowns">Unfamiliar: ${h.unknownLemmas.map((u) =>
              `<a href="#/${encodeURIComponent(readerId)}/lemma/${u.id}" lang="${esc(pack.code)}">${esc(u.lemma)}</a>`
              + (u.gloss ? ` <span class="faint">(${esc(u.gloss)})</span>` : ""),
            ).join(" · ")}</p>`
          : "";
        const srcPreview = snapPreviewEllipsis(h.srcPreview);
        const trPreview = h.trPreview ? snapPreviewEllipsis(h.trPreview) : null;
        return `<li class="passage-item">
          <div class="passage-top">
            <a class="passage-cite" href="${href}">${esc(citeLabel)}</a>
            <span class="passage-stats">${Math.round(h.coverage * 100)}% known (${h.knownLemmas.toLocaleString("en")}/${h.totalLemmas.toLocaleString("en")} lemmas)</span>
          </div>
          <p class="passage-src" lang="${esc(pack.code)}"${pack.dir ? ` dir="${pack.dir}"` : ""}>${esc(srcPreview)}</p>
          ${trPreview ? `<p class="passage-tr"${translationAttrsForWork(home, h.workSlug, trPreview)}>${esc(trPreview)}</p>` : ""}
          ${unkHtml}
        </li>`;
      }).join("")}
    </ul>`;
    applyDisplayScript(listEl, readerId, pack);
  };

  pane.querySelector<HTMLSelectElement>("#ps-work")?.addEventListener("change", (e) => {
    selectedWork = (e.target as HTMLSelectElement).value;
    void loadPassages();
  });
  await loadPassages();
}

// ---------------------------------------------------------------------------------------------------------------
// Tab 2: In-context Morphology Parsing Drills (`getMorphDrills`)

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
  const trackedKeys = Object.keys(grammarStatuses)
    .sort((a, b) => Number(grammarStatuses[b] === VOCAB_LEARNING) - Number(grammarStatuses[a] === VOCAB_LEARNING));
  const featureLabel = (key: string) => grammarFeatureLabel(key, (m) => pack.describeMorph(m)) || key;
  let items: (MorphDrillItem & { choices: MorphDrillChoice[] })[] = [];
  let idx = 0;
  let score = 0;
  let answered = false;
  let peekTr = false;

  pane.innerHTML = `<div class="filter-strip">
      ${home.works.length > 1
        ? `<label>Work <select id="md-work"><option value="">All works</option>${home.works.map((w) => `<option value="${esc(w.slug)}">${esc(w.meta.title)}</option>`).join("")}</select></label>`
        : ""}
      <label>Class
        <select id="md-pos">
          <option value="">All inflected</option>
          <option value="VERB,AUX">Verbs</option>
          <option value="NOUN,PROPN">Nouns</option>
          <option value="ADJ">Adjectives</option>
          <option value="PRON,DET">Pronouns</option>
        </select>
      </label>
      <label>Vocabulary
        <select id="md-focus">
          <option value="all">All words</option>
          <option value="known">Known words</option>
          <option value="learning">Learning / new</option>
        </select>
      </label>
      ${trackedKeys.length || searchedGrammar.length
        ? `<label>Grammar
          <select id="md-grammar">
            <option value="">Any form</option>
            ${searchedGrammar.length ? `<option value="@search" selected>${esc(searchedGrammar.map(featureLabel).join(" + "))}</option>` : ""}
            ${learningKeys.length > 1 ? `<option value="@learning">Everything I am learning (${learningKeys.length})</option>` : ""}
            ${trackedKeys.map((k) => `<option value="${esc(k)}">${esc(featureLabel(k))}${grammarStatuses[k] === VOCAB_LEARNING ? "" : " (known)"}</option>`).join("")}
          </select>
        </label>`
        : ""}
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
      const isClassicalChinese = home.langCode === "lzh" || home.langCode.startsWith("lzh-");
      stage.innerHTML = `<p class="muted">No inflected parsing prompts match this filter${isClassicalChinese ? " (Classical Chinese is uninflected)" : ""}${grammarFilter ? ". Try another work or word class, or All words" : ""}.</p>`;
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

    stage.innerHTML = `<div class="wb-progress">
        <span>Prompt ${idx + 1} of ${items.length} · ${esc(targetDesc.pos)}</span>
        <span class="wb-progress-score">${score} / ${answered ? idx + 1 : idx} correct</span>
      </div>
      <p class="wb-prompt" lang="${esc(pack.code)}"${pack.dir ? ` dir="${pack.dir}"` : ""}>
        ${esc(item.excerpt.before)}<span class="wb-target">${esc(item.excerpt.match)}</span>${esc(item.excerpt.after)}
      </p>
      <div class="wb-meta">
        <span>${esc(citeLabel)}</span>
        ${item.translation ? `<button class="text-action muted-action" type="button" id="md-peek">${peekTr ? "Hide translation" : "Peek translation"}</button>` : ""}
      </div>
      ${peekTr && item.translation ? `<p class="wb-tr-peek"${translationAttrsForWork(home, item.workSlug, item.translation)}>${esc(item.translation)}</p>` : ""}
      <ul class="choice-list" id="md-choices">
        ${item.choices.map((ch, i) => `<li>
          <button class="choice-btn" type="button" data-ci="${i}">
            <span class="choice-key">${i + 1}</span>
            <span>${esc(formatMorphChoice(ch.morph))}</span>
          </button>
        </li>`).join("")}
      </ul>
      <div id="md-fb"></div>`;

    stage.querySelector("#md-peek")?.addEventListener("click", () => {
      peekTr = !peekTr;
      renderCurrent();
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
          <a href="#/${encodeURIComponent(readerId)}/lemma/${item.lemmaId}" lang="${esc(pack.code)}">${esc(item.lemma)}</a>
          ${item.gloss ? ` — <span class="muted">${esc(item.gloss)}</span>` : ""}
          · <a href="${readHref}">Open passage</a>
        </div>
        <button class="rule-btn primary" type="button" id="md-next">${idx + 1 < items.length ? "Next →" : "Finish"}</button>
      </div>`;
      fb.querySelector("#md-next")?.addEventListener("click", next);
      applyDisplayScript(fb, readerId, pack);
    };

    stage.querySelectorAll<HTMLButtonElement>("#md-choices .choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => choose(Number(btn.dataset.ci)));
    });
    applyDisplayScript(stage, readerId, pack);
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
    const labelOf = (ud: string) => pack.describeMorph(ud).form;
    items = [];
    for (const item of raw.items) {
      if (items.length >= 10) break;
      const sameSet = new Set(item.sameLemmaMorphs);
      const pool: MorphChoiceCandidate[] = [
        ...item.sameLemmaMorphs.map((ud) => ({ ud, sameLemma: true })),
        ...(raw.morphsByUpos[item.upos] ?? []).filter((ud) => !sameSet.has(ud)).map((ud) => ({ ud, sameLemma: false })),
      ];
      const choices = pickMorphDistractors(item.morph, pool, { count: 3, labelOf });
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
// Tab 3: Paradigm-cell Cloze Drills (`getParadigmDrills`)

async function renderParadigmsTab(
  pane: HTMLElement,
  readerId: string,
  packId: string,
  pack: LanguagePack,
  isActive: () => boolean,
): Promise<() => void> {
  let vocabFocus: "all" | "learning" | "known" | "frequent" = "all";
  let kindFilter = "";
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
          <option value="learning">Learning</option>
          <option value="known">Known</option>
          <option value="frequent">Most frequent</option>
        </select>
      </label>
      <button class="text-action" type="button" id="pd-new">New set</button>
    </div>
    <div class="workbook" id="pd-stage"></div>`;

  const stage = pane.querySelector<HTMLElement>("#pd-stage")!;

  const renderCurrent = () => {
    if (!flatPrompts.length) {
      stage.innerHTML = `<p class="muted">No inflection tables available for this selection.</p>`;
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
      ? pack.tables.html(item.paradigm, { id: `pd-tbl-${idx}`, highlight: [target.cellKey] })
      : "";

    const choices = shuffleInPlace(
      [target.forms[0]!, ...target.distractors],
      mulberry32(idx * 31 + item.lemmaId),
    );

    const headerTitle = item.gloss ? `${item.lemma} — ${item.gloss}` : item.lemma;
    stage.innerHTML = `<div class="wb-progress">
        <span class="wb-progress-main" title="${esc(headerTitle)}">Form ${idx + 1} of ${flatPrompts.length} · <a href="#/${encodeURIComponent(readerId)}/lemma/${item.lemmaId}" lang="${esc(pack.code)}">${esc(item.lemma)}</a>${item.gloss ? ` <span class="faint">(${esc(item.gloss)})</span>` : ""}</span>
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

    // Blank out the target cell in the rendered paradigm table until answered (clearing its hover title spoiler).
    const tableWrap = stage.querySelector<HTMLElement>("#pd-table-wrap")!;
    const blankedCells: { el: HTMLElement; original: string; title: string }[] = [];
    tableWrap.querySelectorAll<HTMLElement>(".para-cell.is-current").forEach((cellEl) => {
      blankedCells.push({ el: cellEl, original: cellEl.innerHTML, title: cellEl.title });
      cellEl.classList.add("is-cloze-blank");
      cellEl.removeAttribute("title");
      cellEl.innerHTML = "_____";
    });

    const revealResult = (ok: boolean, given: string) => {
      if (answered) return;
      answered = true;
      if (ok) score++;
      stage.querySelector(".wb-progress-score")!.textContent = `${score} / ${idx + 1} correct`;
      for (const b of blankedCells) {
        b.el.classList.remove("is-cloze-blank");
        b.el.innerHTML = b.original;
        if (b.title) b.el.title = b.title;
      }
      const fb = stage.querySelector<HTMLElement>("#pd-fb")!;
      fb.innerHTML = `<div class="wb-feedback">
        <div class="wb-feedback-text">
          <span class="${ok ? "wb-feedback-ok" : "wb-feedback-err"}">${ok ? "Correct" : `Expected <span lang="${esc(pack.code)}">${esc(target.forms.join(" / "))}</span>`}</span>
          ${!ok && given ? `<span class="muted">(you wrote “${esc(given)}”)</span>` : ""}
        </div>
        <button class="rule-btn primary" type="button" id="pd-next">${idx + 1 < flatPrompts.length ? "Next →" : "Finish"}</button>
      </div>`;
      fb.querySelector("#pd-next")?.addEventListener("click", next);
      applyDisplayScript(fb, readerId, pack);
    };

    const formEl = stage.querySelector<HTMLFormElement>("#pd-form");
    const inputEl = stage.querySelector<HTMLInputElement>("#pd-input");
    formEl?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!inputEl || answered) return;
      const val = inputEl.value;
      if (!val.trim()) return;
      inputEl.disabled = true;
      revealResult(checkParadigmAnswer(val, target.acceptedForms, pack.fold), val);
    });
    stage.querySelector("#pd-toggle-mc")?.addEventListener("click", () => {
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
    if (!showChoices) inputEl?.focus();
  };

  const next = () => {
    idx++;
    answered = false;
    showChoices = false;
    renderCurrent();
  };

  let loadSeq = 0;
  const loadSet = async () => {
    const mySeq = ++loadSeq;
    stage.innerHTML = `<p class="muted">Preparing inflection set…</p>`;
    drills = await db.call("getParadigmDrills", {
      readerId,
      packId,
      kind: kindFilter || undefined,
      vocabFocus,
      cellsPerParadigm: 2,
      limit: 6,
    });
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
// Tab 4 & Standalone Global Route: Contextual FSRS Review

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

async function renderReviewPane(
  pane: HTMLElement,
  options: { lang?: string; home?: ReaderHomeData; isActive?: () => boolean },
): Promise<() => void> {
  const isActive = options.isActive ?? (() => true);
  let queue: DueReviewItem[] = [];
  let elsewhere: CardsElsewhere[] = [];
  let totalSaved = 0;
  let practiceAll = false;
  let idx = 0;
  let revealed = false;
  let trExpanded = false;
  let ratingInFlight = false;
  let reviewedIds = new Set<number>();
  let renderSeq = 0;
  let unmounted = false;
  /** True once the pane is torn down, its tab was switched away, or a newer render superseded `seq`. */
  const stale = (seq: number) => unmounted || !isActive() || seq !== renderSeq;

  const notifyReviewUpdated = () => {
    window.dispatchEvent(new Event("glossa:review-updated"));
  };

  const loadQueue = async (includeAll: boolean) => {
    const seq = ++renderSeq;
    const res = await db.call("getDueReviews", { lang: options.lang, limit: REVIEW_BATCH_LIMIT, includeAll });
    if (stale(seq)) return;
    practiceAll = includeAll;
    queue = res.items;
    elsewhere = res.elsewhere;
    totalSaved = res.totalSaved;
    idx = 0;
    revealed = false;
    trExpanded = false;
    ratingInFlight = false;
    reviewedIds = new Set();
    await renderCard();
  };

  const renderCard = async () => {
    const seq = ++renderSeq;
    ratingInFlight = false;
    if (!queue.length) {
      pane.innerHTML = `<div class="workbook">
        <p class="wb-prompt">Nothing due for review.</p>
        ${totalSaved > 0
          ? `<p class="muted">${totalSaved} saved ${totalSaved === 1 ? "passage" : "passages"} scheduled for later.</p>
             <p><button class="rule-btn" type="button" id="rv-practice">Practice saved (${totalSaved})</button></p>`
          : elsewhere.length
          ? ""
          : `<p class="muted">While reading any text, click a word and select <em>Save word</em> or <em>Save form</em> in the margin to build contextual review cards.</p>`}
        ${elsewhereHtml(elsewhere)}
      </div>`;
      pane.querySelector("#rv-practice")?.addEventListener("click", () => void loadQueue(true));
      return;
    }
    if (idx >= queue.length) {
      let remainingDue = 0;
      if (!practiceAll) {
        const check = await db.call("getDueReviews", { lang: options.lang, limit: 1, includeAll: false });
        if (stale(seq)) return;
        remainingDue = check.dueCount;
        totalSaved = check.totalSaved;
      }
      const doneCount = reviewedIds.size || queue.length;
      const heading = practiceAll
        ? "Practice session complete."
        : remainingDue > 0
          ? "Batch complete."
          : "Review session complete.";
      const detail = practiceAll
        ? `Practiced ${doneCount} passage card${doneCount === 1 ? "" : "s"} (schedules unchanged).`
        : remainingDue > 0
          ? `Reviewed ${doneCount} passage card${doneCount === 1 ? "" : "s"}. ${remainingDue} more due for review.`
          : `Reviewed ${doneCount} passage card${doneCount === 1 ? "" : "s"}.`;
      pane.innerHTML = `<div class="workbook">
        <p class="wb-prompt">${heading}</p>
        <p class="muted">${detail}</p>
        <div class="wb-meta">
          ${remainingDue > 0 ? `<button class="rule-btn primary" type="button" id="rv-continue">Review next batch (${Math.min(REVIEW_BATCH_LIMIT, remainingDue)})</button>` : ""}
          <a href="#/">Return to catalogue</a>
          ${!remainingDue && totalSaved > 0 ? `<button class="text-action" type="button" id="rv-practice">Practice saved (${totalSaved})</button>` : ""}
        </div>
        ${elsewhereHtml(elsewhere)}
      </div>`;
      pane.querySelector("#rv-continue")?.addEventListener("click", () => void loadQueue(false));
      pane.querySelector("#rv-practice")?.addEventListener("click", () => void loadQueue(true));
      return;
    }

    const item = queue[idx]!;
    const pack = await loadLanguagePack(item.packId || item.langCode);
    if (stale(seq)) return;
    const morphLabel = item.card.morphUd ? pack.describeMorph(item.card.morphUd) : null;
    const readHref = `#/${encodeURIComponent(item.card.corpusId)}/read/${encodeURIComponent(item.card.workSlug)}?cite=${encodeURIComponent(item.card.cite)}&w=${encodeURIComponent(item.excerpt.match)}`;
    const lemmaHtml = item.lemmaId !== null
      ? `<a href="#/${encodeURIComponent(item.card.corpusId)}/lemma/${item.lemmaId}" lang="${esc(item.langCode)}"><strong>${esc(item.card.lemma)}</strong></a>`
      : `<strong lang="${esc(item.langCode)}">${esc(item.card.lemma)}</strong>`;

    const cardState = {
      stability: item.card.stability,
      difficulty: item.card.difficulty,
      dueAt: item.card.dueAt,
      updatedAt: item.card.reviewedAt,
      status: item.vocab.status,
    };
    const ratings: { r: ReviewRating; label: string; ivl: string }[] = ([
      [1, "Again"],
      [2, "Hard"],
      [3, "Good"],
      [4, "Easy"],
    ] as const).map(([r, label]) => {
      const next = scheduleReview(cardState, r);
      return { r, label, ivl: formatInterval(next.intervalDays) };
    });

    const citeLabel = formatCite(
      { slug: item.card.workSlug, abbr: item.workAbbr, levels: item.workLevels },
      item.excerpt.cite,
    );

    const isForm = item.card.kind === "form";
    const parseHtml = morphLabel
      ? `${esc(morphLabel.form || morphLabel.pos)}${morphLabel.form ? ` <span class="muted" style="font-style:italic">${esc(morphLabel.pos)}</span>` : ""}`
      : "";
    let trHtml = "";
    if (item.translation) {
      const hint = item.langCode === "ar" ? "fa" : item.langCode === "fa" ? "ar" : undefined;
      const trAttrs = translationAttrsForWork(options.home, item.card.workSlug, item.translation, hint);
      const cut = truncateAtWord(item.translation, REVIEW_TR_MAX_CHARS, REVIEW_TR_MAX_LINES);
      const shown = cut.truncated && !trExpanded ? `${esc(cut.text)}…` : esc(item.translation);
      const toggle = cut.truncated
        ? ` <button type="button" class="rev-more" id="rv-tr-toggle">${trExpanded ? "Show less" : "Show full"}</button>`
        : "";
      trHtml = `<p class="wb-tr-peek"${trAttrs}>${shown}${toggle}</p>`;
    }
    pane.innerHTML = `<div class="workbook">
      <div class="wb-progress">
        <span>Card ${idx + 1} of ${queue.length}${practiceAll ? " · Practice" : ""} · ${isForm ? "Form" : "Word"} · ${esc(item.langName)}</span>
        <span>${esc(citeLabel)}</span>
      </div>
      <p class="wb-prompt" lang="${esc(item.langCode)}"${item.langDir ? ` dir="${item.langDir}"` : ""}>
        ${esc(item.excerpt.before)}<span class="wb-target">${esc(item.excerpt.match)}</span>${esc(item.excerpt.after)}
      </p>
      <p class="wb-ask">${isForm
        ? `Parse this form of ${lemmaHtml}${item.gloss ? ` <span class="muted">(${esc(item.gloss)})</span>` : ""}`
        : "What does the highlighted word mean here?"}</p>
      ${!revealed
        ? `<p><button class="rule-btn primary" type="button" id="rv-reveal">Show answer <span class="kbd-hint" style="margin-left:0.35rem;border-color:currentColor;color:inherit">Space</span></button></p>`
        : `<div style="border-top:1px solid var(--border);padding-top:0.9rem">
            <p style="margin:0 0 0.25rem;font-size:1.22rem">
              ${isForm
                ? parseHtml
                : `${lemmaHtml}${morphLabel ? ` <span class="muted" style="font-style:italic">${esc(morphLabel.pos)}${morphLabel.form ? ` · ${esc(morphLabel.form)}` : ""}</span>` : ""}`}
            </p>
            ${item.gloss && !isForm ? `<p style="margin:0.2rem 0 0.55rem">${esc(item.gloss)}</p>` : ""}
            ${item.card.userNote ? `<p class="wb-note">${esc(item.card.userNote)}</p>` : ""}
            ${trHtml}
            <div class="wb-meta">
              <a href="${readHref}">Open passage</a>
              <button class="text-action muted-action" type="button" id="rv-delete">Remove card</button>
            </div>
            <div class="rate-strip${trExpanded ? " docked" : ""}">
              ${ratings.map((x) => `<button class="rate-btn" type="button" data-rate="${x.r}">${x.label}${
                practiceAll ? `<small class="rate-key">${x.r}</small>` : `<small><span class="rate-key">${x.r} · </span>${x.ivl}</small>`
              }</button>`).join("")}
            </div>
          </div>`}
    </div>`;

    pane.querySelector("#rv-reveal")?.addEventListener("click", () => {
      revealed = true;
      void renderCard();
    });
    pane.querySelector("#rv-tr-toggle")?.addEventListener("click", () => {
      trExpanded = !trExpanded;
      void renderCard();
    });
    pane.querySelector("#rv-delete")?.addEventListener("click", async () => {
      if (ratingInFlight) return;
      ratingInFlight = true;
      try {
        const res = await db.call("deleteCard", { cardId: item.card.id });
        if (unmounted) return;
        queue = queue.filter((q, i) => i < idx || q.card.id !== item.card.id);
        totalSaved = Math.max(0, totalSaved - 1);
        appState.bootInfo.dueReviewCount = res.dueReviewCount;
        notifyReviewUpdated();
        revealed = false;
        trExpanded = false;
        toast("Card removed");
        void renderCard();
      } catch (err) {
        toast(`Could not remove card: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        ratingInFlight = false;
      }
    });
    const rateButtons = [...pane.querySelectorAll<HTMLButtonElement>("[data-rate]")];
    rateButtons.forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (ratingInFlight) return;
        ratingInFlight = true;
        rateButtons.forEach((b) => { b.disabled = true; });
        try {
          const rating = Number(btn.dataset.rate) as ReviewRating;
          let requeuedItem = item;
          if (!practiceAll) {
            const now = Date.now();
            const res = await db.call("submitReview", { cardId: item.card.id, rating });
            if (unmounted) return;
            appState.bootInfo.dueReviewCount = res.dueReviewCount;
            notifyReviewUpdated();
            if (rating === 1) {
              requeuedItem = {
                ...item,
                card: {
                  ...item.card,
                  stability: res.stability,
                  difficulty: res.difficulty,
                  dueAt: res.dueAt,
                  reviewedAt: now,
                },
                vocab: {
                  ...item.vocab,
                  status: mergeVocabStatusAfterReview(item.vocab.status, res.status),
                },
              };
            }
          }
          reviewedIds.add(item.card.id);
          if (rating === 1) queue = requeueReviewCard(queue, idx, 3, requeuedItem);
          idx++;
          revealed = false;
          trExpanded = false;
          void renderCard();
        } catch (err) {
          ratingInFlight = false;
          rateButtons.forEach((b) => { b.disabled = false; });
          toast(`Could not save review: ${err instanceof Error ? err.message : String(err)}`);
        }
      });
    });
    applyDisplayScript(pane, item.card.corpusId, pack);
  };

  const onKey = (e: KeyboardEvent) => {
    if (studyShortcutBlocked(e)) return;
    if (!revealed && (e.key === " " || e.key === "Enter")) {
      const btn = pane.querySelector<HTMLButtonElement>("#rv-reveal");
      if (btn) {
        e.preventDefault();
        btn.click();
      }
    } else if (revealed && e.key >= "1" && e.key <= "4") {
      const btn = pane.querySelector<HTMLButtonElement>(`[data-rate="${e.key}"]`);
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
    document.removeEventListener("keydown", onKey);
  };
}

export async function renderGlobalReview(host: ViewHost): Promise<() => void> {
  document.title = "Review · Glossa";
  appState.paletteContext = {};
  host.commit(`${renderTopbar({
    crumbs: [...libraryCrumbs(), { label: "Review" }],
    activeNav: "review",
  })}
  <main class="folio">
    <header class="folio-head">
      <h1>Review</h1>
      <p class="folio-meta">Contextual spaced-repetition cards across your installed texts</p>
    </header>
    <div id="global-review-pane"></div>
  </main>`);

  let unmounted = false;
  const unwireBar = wireTopbar({});
  const unwirePane = await renderReviewPane(document.getElementById("global-review-pane")!, { isActive: () => !unmounted });
  return () => {
    unmounted = true;
    unwirePane();
    unwireBar();
  };
}
