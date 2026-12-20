// A language's Study room (parsing, paradigm cloze and recommended passages), drawing on one of its editions at a time,
// and Contextual FSRS Review by language (#/review/<pack>, with an index at #/review). What is readable now is marked in
// each edition's contents (views/library.ts).
import type { LanguagePack } from "../../../src/lang/types";
import { formatCite } from "../../../src/lib/cite";
import { PACK_CODES, resolvePackId, type PackId } from "../../../src/sites/registry";
import { setReviewInProgress } from "../account";
import { languageLineHtml, matterLineHtml, readerHasForms, renderTopbar, wireTopbar } from "../chrome";
import { db } from "../db.client";
import { applyDisplayScript, loadLanguagePack } from "../packs";
import type {
  CardKind,
  CardsElsewhere,
  DueReviewItem,
  LanguageSummary,
  MorphDrillItem,
  ParadigmDrillItem,
  ReaderHomeData,
  ReviewFacet,
  ReviewSnapshot,
} from "../protocol";
import { esc, renderLemmaReadingHtml } from "../render";
import { appState, findCatalogReader, languageCrumbs, languageEditions, libraryCrumbs, toast } from "../state";
import {
  availableParadigmKinds,
  checkParadigmAnswer,
  formatInterval,
  formatSessionDuration,
  grammarFeatureLabel,
  isRtlLang,
  learningGrammarKeys,
  mergeVocabStatusAfterReview,
  mulberry32,
  NEW_CARDS_PER_DAY,
  pickMorphDistractors,
  requeueReviewCard,
  scheduleReview,
  scriptLangForText,
  shuffleInPlace,
  truncateAtWord,
  VOCAB_KNOWN,
  VOCAB_LEARNING,
  type MorphChoiceCandidate,
  type MorphDrillChoice,
  type ReviewRating,
} from "../study";
import { partialCoverageHtml, wirePartialCoverage } from "./library";
import type { ViewHost } from "../view-host";

type StudyTab = "parsing" | "paradigms" | "passages";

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
  if (document.getElementById("cr-palette-modal") || document.getElementById("cr-storage-modal") || document.getElementById("cr-sync-modal") || document.querySelector("dialog[open]")) return true;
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
  const studyHash = (tab: StudyTab | undefined, edition: string) => {
    const qs = new URLSearchParams(tab ? { tab } : {});
    if (editions.length > 1) qs.set("ed", edition);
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
      ? `<div class="tab-strip" role="tablist" id="study-tabs">
        ${validTabs.map((t) => `<button class="tab-btn" type="button" role="tab" data-tab="${t}" aria-selected="${t === activeTab}">${tabLabel[t]}</button>`).join("")}
      </div>`
      : `<p class="muted">${esc(home.site.shortName)} has no passages or drills available yet.</p>`}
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
    if (btn) void switchTab(btn.dataset.tab as StudyTab);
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
          <a href="#/${encodeURIComponent(readerId)}/lemma/${item.lemmaId}?scope=language" lang="${esc(pack.code)}">${esc(item.lemma)}</a>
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
// Paradigms tab: paradigm-cell cloze drills (`getParadigmDrills`)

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
          <option value="learning">Learning</option>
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
      ? (pack.tables.sliceHtml?.(item.paradigm, { id: `pd-tbl-${idx}`, highlight: [target.cellKey] })
        || pack.tables.html(item.paradigm, { id: `pd-tbl-${idx}`, highlight: [target.cellKey] }))
      : "";

    const choices = shuffleInPlace(
      [target.forms[0]!, ...target.distractors],
      mulberry32(idx * 31 + item.lemmaId),
    );

    const headerTitle = item.gloss ? `${item.lemma} — ${item.gloss}` : item.lemma;
    stage.innerHTML = `<div class="wb-progress">
        <span class="wb-progress-main" title="${esc(headerTitle)}">Form ${idx + 1} of ${flatPrompts.length} · <a href="#/${encodeURIComponent(readerId)}/lemma/${item.lemmaId}?scope=language" lang="${esc(pack.code)}">${esc(item.lemma)}</a>${item.gloss ? ` <span class="faint">(${esc(item.gloss)})</span>` : ""}</span>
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
      const fb = stage.querySelector<HTMLElement>("#pd-fb")!;
      const passage = item.passages?.[target.cellKey];
      const passageLink = passage
        ? (() => {
            const citeLabel = formatCite({ slug: passage.workSlug, abbr: passage.workAbbr, levels: passage.workLevels }, passage.rowCite);
            const href = `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(passage.workSlug)}?cite=${encodeURIComponent(passage.rowCite)}&w=${encodeURIComponent(passage.match)}`;
            return ` · <a href="${href}">In context (${esc(citeLabel)})</a>`;
          })()
        : "";
      fb.innerHTML = `<div class="wb-feedback">
        <div class="wb-feedback-text">
          <span class="${ok ? "wb-feedback-ok" : "wb-feedback-err"}">${ok ? "Correct" : `Expected <span lang="${esc(pack.code)}">${esc(target.forms.join(" / "))}</span>`}</span>
          ${!ok && given ? `<span class="muted">(you wrote “${esc(given)}”)</span>` : ""}${passageLink}
        </div>
        <button class="rule-btn primary" type="button" id="pd-next">${idx + 1 < flatPrompts.length ? "Next →" : "Finish"}</button>
      </div>`;
      fb.querySelector("#pd-next")?.addEventListener("click", next);
      applyDisplayScript(fb, readerId, pack);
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
    drills = await db.call("getParadigmDrills", {
      readerId,
      packId,
      kind: kindFilter || undefined,
      vocabFocus,
      grammar: activeGrammar,
      grammarAll,
      allowedCells,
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

interface LapsedKnown {
  lang: string;
  lemma: string;
  homograph: string;
}

interface ReviewUndoEntry {
  idx: number;
  item: DueReviewItem;
  rating: ReviewRating;
  snapshot: ReviewSnapshot | null;
  promoted: boolean;
  /** Other due passages paused when this rating made the word Known, in descending index order. */
  paused?: { idx: number; item: DueReviewItem }[];
  wasReviewedBefore: boolean;
  wasPracticedBefore: boolean;
  prevLapsedKnown: LapsedKnown | null;
}

async function renderReviewPane(
  pane: HTMLElement,
  options: { lang?: string; isActive: () => boolean; onVocabChange: () => void },
): Promise<() => void> {
  const { isActive } = options;
  pane.innerHTML = `<div id="rv-filters"></div><div id="rv-stage"></div>`;
  const filtersEl = pane.querySelector<HTMLElement>("#rv-filters")!;
  const stageEl = pane.querySelector<HTMLElement>("#rv-stage")!;

  let queue: DueReviewItem[] = [];
  let elsewhere: CardsElsewhere[] = [];
  let facets: ReviewFacet[] = [];
  let availableKinds: CardKind[] = [];
  let totalSaved = 0;
  let practiceAll = false;
  let practiceRemaining = 0;
  let corpusFilter = "";
  let kindFilter: CardKind | "" = "";
  let idx = 0;
  let revealed = false;
  let trExpanded = false;
  let editingNote = false;
  let busy = false;
  let reviewedIds = new Set<number>();
  const practicedIds = new Set<number>();
  let ratingCounts: Record<ReviewRating, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let promotedCount = 0;
  let sessionStartedAt: number | null = null;
  let sessionEndedAt: number | null = null;
  let undoStack: ReviewUndoEntry[] = [];
  let lastLapsedKnown: LapsedKnown | null = null;
  let renderSeq = 0;
  let queueGen = 0;
  let unmounted = false;
  /** True once the pane is torn down, its tab was switched away, or a newer render superseded `seq`. */
  const stale = (seq: number) => unmounted || !isActive() || seq !== renderSeq;
  const sameLemma = (a: LapsedKnown, b: LapsedKnown) =>
    a.lang === b.lang && a.lemma === b.lemma && a.homograph === b.homograph;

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
    lastLapsedKnown = null;
  };

  const renderFilters = () => {
    const showCorpus = facets.length > 1 || Boolean(corpusFilter);
    const showKind = availableKinds.length > 1 || Boolean(kindFilter);
    if (!showCorpus && !showKind) {
      filtersEl.innerHTML = "";
      return;
    }
    const allDue = facets.reduce((n, f) => n + f.due, 0);
    filtersEl.innerHTML = `<div class="filter-strip rv-filters">
      ${showCorpus
        ? `<label>Edition
            <select id="rv-corpus">
              <option value="">All editions${allDue > 0 ? ` (${allDue} due)` : ""}</option>
              ${facets.map((f) => {
                const name = findCatalogReader(f.corpusId)?.shortName ?? f.corpusId;
                const count = f.due > 0 ? `${f.due} due` : String(f.total);
                return `<option value="${esc(f.corpusId)}"${f.corpusId === corpusFilter ? " selected" : ""}>${esc(name)} (${count})</option>`;
              }).join("")}
            </select>
          </label>`
        : ""}
      ${showKind
        ? `<label>Cards
            <select id="rv-kind">
              <option value=""${kindFilter === "" ? " selected" : ""}>All</option>
              <option value="word"${kindFilter === "word" ? " selected" : ""}>Words</option>
              <option value="form"${kindFilter === "form" ? " selected" : ""}>Forms</option>
            </select>
          </label>`
        : ""}
    </div>`;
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
      practicedIds.clear();
      void loadQueue(false);
    } else if (target.id === "rv-kind") {
      kindFilter = target.value as CardKind | "";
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
        await loadQueue(includeAll, { ...opts, _retried: true });
        return;
      }
      if (kindFilter && !res.availableKinds.includes(kindFilter)) {
        kindFilter = "";
        await loadQueue(includeAll, { ...opts, _retried: true });
        return;
      }
    }
    practiceAll = includeAll;
    queue = res.items;
    elsewhere = res.elsewhere;
    facets = res.facets;
    availableKinds = res.availableKinds;
    totalSaved = res.totalSaved;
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

  const setQueuedVocabStatus = (target: LapsedKnown, status: typeof VOCAB_LEARNING | typeof VOCAB_KNOWN) => {
    for (const q of queue) {
      if (sameLemma(q.vocab, target)) q.vocab = { ...q.vocab, status };
    }
  };

  const demoteToLearning = async (target: LapsedKnown) => {
    if (busy) return;
    busy = true;
    try {
      const res = await db.call("setVocabStatus", { ...target, status: VOCAB_LEARNING });
      notifyReviewUpdated(res.dueReviewCount);
      setQueuedVocabStatus(target, VOCAB_LEARNING);
      if (lastLapsedKnown && sameLemma(lastLapsedKnown, target)) lastLapsedKnown = null;
      options.onVocabChange();
      if (!unmounted && isActive()) await renderCard();
      toast("Moved back to Learning", {
        actionLabel: "Undo",
        onAction: () => {
          void db.call("setVocabStatus", { ...target, status: VOCAB_KNOWN })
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

  const undoLastRating = async (expectedEntry?: ReviewUndoEntry) => {
    if (busy || !undoStack.length) return;
    if (expectedEntry && undoStack.at(-1) !== expectedEntry) return;
    const entry = undoStack.pop()!;
    busy = true;
    document.querySelectorAll(".toast").forEach((n) => n.remove());
    try {
      let restoredItem = entry.item;
      if (entry.snapshot) {
        const res = await db.call("restoreReview", { snapshot: entry.snapshot });
        notifyReviewUpdated(res.dueReviewCount);
        if (unmounted || !isActive()) return;
        if (!res.card) {
          await renderCard();
          toast("Card was removed — cannot undo rating");
          return;
        }
        const nextStatus = res.vocabStatus ?? entry.item.vocab.status;
        restoredItem = { ...entry.item, card: res.card, vocab: { ...entry.item.vocab, status: nextStatus } };
        if (entry.snapshot.vocabStatus !== undefined && res.vocabStatus !== null) {
          if (entry.paused) {
            for (let i = entry.paused.length - 1; i >= 0; i--) {
              const saved = entry.paused[i]!;
              queue.splice(saved.idx, 0, saved.item);
            }
          }
          for (const q of queue) {
            if (sameLemma(q.vocab, entry.item.vocab)) q.vocab = { ...q.vocab, status: res.vocabStatus };
          }
          options.onVocabChange();
        }
      }
      if (entry.rating === 1) {
        // An intervening undo may have replaced the lapsed item with a fresh copy of the same card.
        const rIdx = queue.findIndex((q, i) => i > entry.idx && q.card.id === restoredItem.card.id);
        if (rIdx !== -1) queue.splice(rIdx, 1);
      }
      queue[entry.idx] = restoredItem;
      if (!entry.wasReviewedBefore) reviewedIds.delete(restoredItem.card.id);
      if (!entry.wasPracticedBefore) practicedIds.delete(restoredItem.card.id);
      ratingCounts[entry.rating] = Math.max(0, ratingCounts[entry.rating] - 1);
      if (entry.promoted) promotedCount = Math.max(0, promotedCount - 1);
      lastLapsedKnown = entry.prevLapsedKnown;
      sessionEndedAt = null;
      idx = entry.idx;
      revealed = true;
      trExpanded = false;
      editingNote = false;
      await renderCard();
      toast("Undid rating");
    } catch (err) {
      undoStack.push(entry);
      toast(`Could not undo rating: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      busy = false;
    }
  };

  const renderLapseCue = () => {
    if (!lastLapsedKnown) return "";
    const rtl = isRtlLang(lastLapsedKnown.lang);
    return `<p class="wb-lapse-cue muted"><bdi lang="${esc(lastLapsedKnown.lang)}"${rtl ? ' dir="rtl"' : ""}>${esc(lastLapsedKnown.lemma)}</bdi> is still marked Known. <button class="text-action" type="button" id="rv-demote-lapsed">Move back to Learning</button></p>`;
  };

  const renderCard = async () => {
    const seq = ++renderSeq;
    syncReviewGuard();
    const hasFilter = Boolean(corpusFilter || kindFilter);
    if (!queue.length) {
      stageEl.innerHTML = `<div class="workbook">
        <p class="wb-prompt">${hasFilter ? "Nothing due for this filter." : "Nothing due for review."}</p>
        ${totalSaved > 0
          ? `<p class="muted">${totalSaved} saved ${totalSaved === 1 ? "passage" : "passages"} available for practice.</p>
             <p><button class="rule-btn" type="button" id="rv-practice">Practice saved (${totalSaved})</button></p>`
          : elsewhere.length
          ? ""
          : hasFilter
          ? `<p><button class="text-action" type="button" id="rv-clear-filters">Clear filters</button></p>`
          : `<p class="muted">Words you look up a second time while reading, or mark Learning, join review with the line where you met them. You can also save words and forms yourself. Up to ${NEW_CARDS_PER_DAY} new cards enter review a day.</p>`}
        ${elsewhereHtml(elsewhere)}
      </div>`;
      stageEl.querySelector("#rv-practice")?.addEventListener("click", () => void loadQueue(true));
      stageEl.querySelector("#rv-clear-filters")?.addEventListener("click", () => {
        corpusFilter = "";
        kindFilter = "";
        practicedIds.clear();
        void loadQueue(false);
      });
      return;
    }
    if (idx >= queue.length) {
      sessionEndedAt ??= Date.now();
      let remainingDue = 0;
      if (!practiceAll) {
        const check = await db.call("getDueReviews", {
          lang: options.lang,
          corpusId: corpusFilter || undefined,
          kind: kindFilter || undefined,
          limit: 0,
          includeAll: false,
        });
        if (stale(seq)) return;
        remainingDue = check.dueCount;
        totalSaved = check.totalSaved;
        elsewhere = check.elsewhere;
        facets = check.facets;
        availableKinds = check.availableKinds;
        renderFilters();
      }
      const doneCount = reviewedIds.size || queue.length;
      const heading = practiceAll
        ? (practiceRemaining > 0 ? "Practice batch complete." : "Practice session complete.")
        : remainingDue > 0
          ? "Batch complete."
          : "Review session complete.";
      const detail = practiceAll
        ? `Practiced ${doneCount} passage card${doneCount === 1 ? "" : "s"}${practiceRemaining > 0 ? ` · ${practiceRemaining} more remaining` : ""} (schedules unchanged).`
        : remainingDue > 0
          ? `Reviewed ${doneCount} passage card${doneCount === 1 ? "" : "s"}. ${remainingDue} more due for review.`
          : `Reviewed ${doneCount} passage card${doneCount === 1 ? "" : "s"}.`;
      const statParts: string[] = [];
      for (const [r, label] of RATING_LABELS) {
        if (ratingCounts[r] > 0) statParts.push(`${ratingCounts[r]} ${label}`);
      }
      if (!practiceAll && promotedCount > 0) {
        statParts.push(`${promotedCount} promoted to known`);
      }
      if (sessionStartedAt !== null) {
        statParts.push(formatSessionDuration(Math.max(0, sessionEndedAt - sessionStartedAt)));
      }
      stageEl.innerHTML = `<div class="workbook">
        <p class="wb-prompt">${heading}</p>
        <p class="muted">${detail}</p>
        ${statParts.length ? `<p class="wb-stats muted">${esc(statParts.join(" · "))}</p>` : ""}
        ${renderLapseCue()}
        <div class="wb-meta">
          ${!practiceAll && remainingDue > 0 ? `<button class="rule-btn primary" type="button" id="rv-continue">Review next batch (${Math.min(REVIEW_BATCH_LIMIT, remainingDue)})</button>` : ""}
          ${practiceAll && practiceRemaining > 0 ? `<button class="rule-btn primary" type="button" id="rv-practice-next">Practice next ${Math.min(REVIEW_BATCH_LIMIT, practiceRemaining)}</button>` : ""}
          ${practiceAll && totalSaved > 0 ? `<button class="text-action" type="button" id="rv-practice-reset">Start over</button>` : ""}
          ${!practiceAll && !remainingDue && totalSaved > 0 ? `<button class="text-action" type="button" id="rv-practice">Practice saved (${totalSaved})</button>` : ""}
          ${undoStack.length ? `<button class="text-action muted-action" type="button" id="rv-undo" title="Undo last rating (z)">Undo last</button>` : ""}
          <a href="#/">Return to Library</a>
        </div>
        ${elsewhereHtml(elsewhere)}
      </div>`;
      stageEl.querySelector("#rv-continue")?.addEventListener("click", () => void loadQueue(false));
      stageEl.querySelector("#rv-practice")?.addEventListener("click", () => void loadQueue(true));
      stageEl.querySelector("#rv-practice-next")?.addEventListener("click", () => void loadQueue(true, { continuePractice: true }));
      stageEl.querySelector("#rv-practice-reset")?.addEventListener("click", () => void loadQueue(true));
      stageEl.querySelector("#rv-undo")?.addEventListener("click", () => void undoLastRating());
      stageEl.querySelector("#rv-demote-lapsed")?.addEventListener("click", () => {
        if (lastLapsedKnown) void demoteToLearning(lastLapsedKnown);
      });
      return;
    }

    const item = queue[idx]!;
    const pack = await loadLanguagePack(item.packId || item.langCode);
    if (stale(seq)) return;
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
    const allSameIvl = !practiceAll && ratings.every((x) => x.ivl === ratings[0]!.ivl);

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

    let trHtml = "";
    if (item.translation) {
      const hint = item.langCode === "ar" ? "fa" : item.langCode === "fa" ? "ar" : undefined;
      const trAttrs = translationAttrsForWork(undefined, item.card.workSlug, item.translation, hint);
      const cut = truncateAtWord(item.translation, REVIEW_TR_MAX_CHARS, REVIEW_TR_MAX_LINES);
      const shown = cut.truncated && !trExpanded ? `${esc(cut.text)}…` : esc(item.translation);
      const toggle = cut.truncated
        ? ` <button type="button" class="rev-more" id="rv-tr-toggle">${trExpanded ? "Show less" : "Show full"}</button>`
        : "";
      trHtml = `<p class="wb-tr-peek"${trAttrs}>${shown}${toggle}</p>`;
    }

    const noteHtml = editingNote
      ? `<div class="wb-note-edit">
          <textarea class="mw-note" id="rv-note-input" rows="2" dir="auto" placeholder="Add a note for future reviews…">${esc(item.card.userNote ?? "")}</textarea>
          <div class="wb-note-actions">
            <button class="text-action" type="button" id="rv-note-save">Save</button>
            <button class="text-action muted-action" type="button" id="rv-note-cancel">Cancel</button>
          </div>
        </div>`
      : item.card.userNote
        ? `<p class="wb-note">${esc(item.card.userNote)}</p>`
        : "";

    stageEl.innerHTML = `<div class="workbook">
      <div class="wb-progress">
        <span>Card ${idx + 1} of ${queue.length}${practiceAll ? " · Practice" : ""} · ${isForm ? "Form" : "Word"} · ${esc(item.langName)}</span>
        <span class="wb-progress-right">${undoStack.length ? `<button class="text-action muted-action" type="button" id="rv-undo" title="Undo last rating (z)">Undo</button>` : ""}<span>${esc(citeLabel)}</span></span>
      </div>
      ${renderLapseCue()}
      <p class="wb-prompt" lang="${esc(item.langCode)}"${dirAttr}>
        ${esc(item.excerpt.before)}<span class="wb-target">${esc(item.excerpt.match)}</span>${esc(item.excerpt.after)}
      </p>
      <p class="wb-ask">${askHtml}</p>
      ${!revealed
        ? `<p><button class="rule-btn primary" type="button" id="rv-reveal">Show answer <span class="kbd-hint" style="margin-left:0.35rem;border-color:currentColor;color:inherit">Space</span></button></p>`
        : `<div style="border-top:1px solid var(--border);padding-top:0.9rem">
            <p style="margin:0 0 0.25rem;font-size:1.22rem">
              ${isForm
                ? parseHtml
                : `${lemmaHtml}${morphLabel ? ` <span class="muted" style="font-style:italic">${esc(morphLabel.pos)}${morphLabel.form ? ` · ${esc(morphLabel.form)}` : ""}</span>` : ""}`}
            </p>
            ${answerReadingHtml}
            ${item.gloss && !isForm ? `<p style="margin:0.2rem 0 0.55rem">${esc(item.gloss)}</p>` : ""}
            ${noteHtml}
            ${trHtml}
            <div class="wb-meta">
              <a href="${readHref}">Open passage</a>
              ${!editingNote ? `<button class="text-action muted-action" type="button" id="rv-note-edit">${item.card.userNote ? "Edit note" : "Add note"}</button>` : ""}
              ${!isForm && item.vocab.status === VOCAB_KNOWN ? `<button class="text-action muted-action" type="button" id="rv-demote">Move back to Learning</button>` : ""}
              <button class="text-action muted-action" type="button" id="rv-delete">Remove card</button>
            </div>
            <div class="rate-strip${trExpanded ? " docked" : ""}">
              ${ratings.map((x) => `<button class="rate-btn" type="button" data-rate="${x.r}">${x.label}${
                practiceAll ? `<small class="rate-key">${x.r}</small>` : `<small><span class="rate-key">${x.r} · </span>${x.ivl}</small>`
              }</button>`).join("")}
            </div>
            ${allSameIvl ? `<p class="wb-ivl-note faint">Reviewed recently — intervals stay at ${ratings[0]!.ivl} until more time passes.</p>` : ""}
          </div>`}
    </div>`;

    stageEl.querySelector("#rv-undo")?.addEventListener("click", () => void undoLastRating());
    stageEl.querySelector("#rv-demote-lapsed")?.addEventListener("click", () => {
      if (lastLapsedKnown) void demoteToLearning(lastLapsedKnown);
    });
    stageEl.querySelector("#rv-demote")?.addEventListener("click", () => {
      void demoteToLearning({ lang: item.card.lang, lemma: item.card.lemma, homograph: item.card.homograph });
    });
    stageEl.querySelector("#rv-reveal")?.addEventListener("click", () => {
      sessionStartedAt ??= Date.now();
      revealed = true;
      void renderCard();
    });
    stageEl.querySelector("#rv-tr-toggle")?.addEventListener("click", () => {
      trExpanded = !trExpanded;
      void renderCard();
    });
    stageEl.querySelector("#rv-note-edit")?.addEventListener("click", () => {
      editingNote = true;
      void renderCard();
    });

    const noteInput = stageEl.querySelector<HTMLTextAreaElement>("#rv-note-input");
    if (noteInput) {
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
        if (nextNote === (item.card.userNote ?? null)) {
          editingNote = false;
          void renderCard();
          return;
        }
        const generation = queueGen;
        try {
          await db.call("setCardNote", { cardId: item.card.id, note: noteInput.value });
          if (unmounted || !isActive() || generation !== queueGen) return;
          for (const q of queue) {
            if (q.card.id === item.card.id) q.card = { ...q.card, userNote: nextNote };
          }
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
    }

    stageEl.querySelector("#rv-delete")?.addEventListener("click", async () => {
      if (busy) return;
      busy = true;
      const snapshotIdx = idx;
      const wasRevealed = revealed;
      const wasDue = (isForm || item.vocab.status !== VOCAB_KNOWN) && (item.card.dueAt === null || item.card.dueAt <= Date.now());
      const sessionGen = queueGen;
      const removedEntries = queue.map((q, i) => ({ q, i })).filter(({ q, i }) => i >= idx && q.card.id === item.card.id);
      try {
        const res = await db.call("deleteCard", { cardId: item.card.id });
        notifyReviewUpdated(res.dueReviewCount);
        if (unmounted) return;
        queue = queue.filter((q, i) => i < idx || q.card.id !== item.card.id);
        totalSaved = Math.max(0, totalSaved - 1);
        const facet = facets.find((f) => f.corpusId === item.card.corpusId);
        if (facet) {
          facet.total = Math.max(0, facet.total - 1);
          if (wasDue) facet.due = Math.max(0, facet.due - 1);
          renderFilters();
        }
        revealed = false;
        trExpanded = false;
        editingNote = false;
        if (res.card) {
          const deletedCard = res.card;
          const deletedAt = res.deletedAt;
          let restored = false;
          toast("Card removed", {
            actionLabel: "Undo",
            onAction: () => {
              if (restored) return;
              restored = true;
              void (async () => {
                try {
                  const r = await db.call("restoreCard", { card: deletedCard, deletedAt });
                  notifyReviewUpdated(r.dueReviewCount);
                  if (!unmounted && isActive()) {
                    if (sessionGen === queueGen) {
                      if (r.card.id !== deletedCard.id) {
                        for (const u of undoStack) {
                          if (u.item.card.id === deletedCard.id) u.item = { ...u.item, card: { ...u.item.card, id: r.card.id } };
                          if (u.snapshot?.cardId === deletedCard.id) u.snapshot = { ...u.snapshot, cardId: r.card.id };
                        }
                        if (reviewedIds.delete(deletedCard.id)) reviewedIds.add(r.card.id);
                        if (practicedIds.delete(deletedCard.id)) practicedIds.add(r.card.id);
                      }
                      for (const { q, i } of removedEntries) {
                        queue.splice(Math.min(i, queue.length), 0, { ...q, card: r.card });
                      }
                      totalSaved++;
                      if (facet) {
                        facet.total++;
                        if (wasDue) facet.due++;
                        renderFilters();
                      }
                      idx = Math.min(snapshotIdx, Math.max(0, queue.length - 1));
                      revealed = wasRevealed;
                      sessionEndedAt = null;
                      await renderCard();
                    } else {
                      await loadQueue(practiceAll);
                    }
                  }
                  toast("Card restored");
                } catch (err) {
                  restored = false;
                  toast(`Could not restore card: ${err instanceof Error ? err.message : String(err)}`);
                }
              })();
            },
          });
        } else {
          toast("Card removed");
        }
        await renderCard();
      } catch (err) {
        toast(`Could not remove card: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        busy = false;
      }
    });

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
          let snapshot: ReviewSnapshot | null = null;
          let promoted = false;
          let requeuedItem: DueReviewItem | undefined;
          let paused: ReviewUndoEntry["paused"];
          if (!practiceAll) {
            const res = await db.call("submitReview", { cardId: item.card.id, rating });
            notifyReviewUpdated(res.dueReviewCount);
            if (unmounted) return;
            snapshot = res.snapshot;
            promoted = res.promoted;
            const nextStatus = isForm ? item.vocab.status : mergeVocabStatusAfterReview(item.vocab.status, res.status);
            if (res.snapshot.vocabStatus !== undefined) {
              for (let i = queue.length - 1; i >= 0; i--) {
                const q = queue[i]!;
                if (!sameLemma(q.vocab, item.vocab)) continue;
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
          const wasReviewedBefore = reviewedIds.has(item.card.id);
          const wasPracticedBefore = practicedIds.has(item.card.id);
          const entry: ReviewUndoEntry = {
            idx,
            item,
            rating,
            snapshot,
            promoted,
            paused,
            wasReviewedBefore,
            wasPracticedBefore,
            prevLapsedKnown: lastLapsedKnown,
          };
          undoStack.push(entry);
          reviewedIds.add(item.card.id);
          if (practiceAll) practicedIds.add(item.card.id);
          ratingCounts[rating]++;
          if (promoted) promotedCount++;
          lastLapsedKnown = rating === 1 && !isForm && item.vocab.status === VOCAB_KNOWN
            ? { lang: item.card.lang, lemma: item.card.lemma, homograph: item.card.homograph }
            : null;
          if (requeuedItem) queue = requeueReviewCard(queue, idx, 3, requeuedItem);
          idx++;
          revealed = false;
          trExpanded = false;
          editingNote = false;
          await renderCard();
          toast(`Rated ${label}`, { actionLabel: "Undo", onAction: () => void undoLastRating(entry) });
        } catch (err) {
          rateButtons.forEach((b) => { b.disabled = false; });
          toast(`Could not save review: ${err instanceof Error ? err.message : String(err)}`);
        } finally {
          busy = false;
        }
      });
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
  const entries = languages.map(({ summary, id }) => ({ ...summary, id, name: appState.catalog?.languages[id]?.name ?? summary.lang }))
    .sort((a, b) => b.due - a.due || a.name.localeCompare(b.name, "en"));
  const due = entries.reduce((n, e) => n + e.due, 0);
  host.commit(`${renderTopbar({ crumbs: [...libraryCrumbs(), { label: "Review" }], activeNav: "review" })}
  <main class="folio">
    <header class="folio-head">
      <h1>Review</h1>
      <p class="folio-meta">${due ? `${due.toLocaleString("en")} due` : "Nothing due"} in ${entries.length} languages. Each language's cards are reviewed on their own.</p>
    </header>
    <ul class="index-list">${entries.map((e) => `<li><a class="directory-link" href="#/review/${e.id}">${esc(e.name)}<small>${
      [e.due ? `${e.due.toLocaleString("en")} due` : "", `${e.cards.toLocaleString("en")} ${e.cards === 1 ? "card" : "cards"}`].filter(Boolean).join(" · ")
    }</small></a></li>`).join("")}</ul>
  </main>`);
  document.title = "Review · Glossa";
  appState.paletteContext = {};
  return wireTopbar({});
}

/** One language's cards, #/review/<pack>. Without a language: the index, or the queue itself when only one language has cards. */
export async function renderReview(host: ViewHost, packId?: string): Promise<() => void> {
  let lang = packId;
  const summaries = await db.call("getLanguageSummary");
  if (!lang) {
    const withCards = summaries.flatMap((summary) => {
      const id = resolvePackId(summary.lang);
      return summary.cards > 0 && id ? [{ summary, id }] : [];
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
  host.commit(`${renderTopbar({
    crumbs: [...(lang ? languageCrumbs(lang, langName) : libraryCrumbs()), { label: "Review" }],
    lang,
    pack,
    activeNav: "review",
  })}
  <main class="folio">
    <header class="folio-head">
      <h1>Review${lang ? ` · ${esc(langName)}` : ""}</h1>
      ${lang ? `<p class="folio-meta" id="review-vocab-meta">${vocabMeta(summaries)}</p>${languageLineHtml(lang, "review")}` : `<p class="folio-meta">Cards from the passages where you met each word</p>`}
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
