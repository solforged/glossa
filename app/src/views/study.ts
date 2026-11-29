// Unified quiet Study room (Passages & Coverage · Parsing drills · Paradigm cloze · Contextual FSRS Review)
// and global Review view (#/review).
import type { LanguagePack } from "../../../src/lang/types";
import { formatCite } from "../../../src/lib/cite";
import { renderTopbar, wireTopbar } from "../chrome";
import { db } from "../db.client";
import { applyDisplayScript, loadLanguagePack } from "../packs";
import type { DueReviewItem, MorphDrillItem, ParadigmDrillItem, ReaderHomeData } from "../protocol";
import { esc } from "../render";
import { appState, libraryCrumbs, packIdForReader, toast } from "../state";
import {
  checkParadigmAnswer,
  formatInterval,
  mulberry32,
  pickMorphDistractors,
  scheduleReview,
  shuffleInPlace,
  type MorphChoiceCandidate,
  type MorphDrillChoice,
  type ReviewRating,
} from "../study";

type StudyTab = "passages" | "parsing" | "paradigms" | "review";

export async function renderStudyRoom(root: HTMLElement, readerId: string, initialTab?: string): Promise<() => void> {
  const packId = packIdForReader(readerId);
  const home = await db.call("getReaderHome", { readerId, packId });
  const pack = await loadLanguagePack(packId || home.langCode);
  const hasParadigms = Boolean(pack.tables);

  document.title = `Study · ${home.site.shortName}`;
  appState.paletteContext = {
    readerId,
    works: home.works.map((w) => ({ slug: w.slug, abbr: w.meta.abbr, title: w.meta.title, english: w.meta.english, levels: w.meta.levels })),
  };

  const validTabs: StudyTab[] = hasParadigms
    ? ["passages", "parsing", "paradigms", "review"]
    : ["passages", "parsing", "review"];
  let activeTab: StudyTab = validTabs.includes(initialTab as StudyTab) ? (initialTab as StudyTab) : "passages";
  let tabCleanup: (() => void) | null = null;

  const tabLabel: Record<StudyTab, string> = {
    passages: "Passages",
    parsing: "Parsing",
    paradigms: "Paradigms",
    review: "Review",
  };

  root.innerHTML = `${renderTopbar({
    crumbs: [
      ...libraryCrumbs(readerId),
      { label: home.site.shortName, href: home.works.length > 1 ? `#/${encodeURIComponent(readerId)}` : `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(home.works[0]!.slug)}` },
      { label: "Study" },
    ],
    readerId,
    activeNav: "study",
    pack,
  })}
  <main class="folio wide">
    <header class="folio-head">
      <h1>Study · ${esc(home.site.shortName)}</h1>
      <p class="folio-meta">${esc(home.langName)} · ${home.vocab.known + home.vocab.familiar} of ${home.vocab.totalLemmas.toLocaleString("en")} lemmas known or familiar${home.vocab.learning ? ` · ${home.vocab.learning} learning` : ""}</p>
    </header>
    <div class="tab-strip" role="tablist" id="study-tabs">
      ${validTabs.map((t) => `<button class="tab-btn" type="button" role="tab" data-tab="${t}" aria-selected="${t === activeTab}">${tabLabel[t]}</button>`).join("")}
    </div>
    <div id="study-pane"></div>
  </main>`;

  const pane = document.getElementById("study-pane")!;
  const unwireBar = wireTopbar({
    readerId,
    pack,
    onScriptChange: () => applyDisplayScript(pane, readerId, pack),
  });

  let tabSeq = 0;
  let unmounted = false;

  const switchTab = async (tab: StudyTab) => {
    const seq = ++tabSeq;
    tabCleanup?.();
    tabCleanup = null;
    activeTab = tab;
    document.querySelectorAll<HTMLButtonElement>("#study-tabs [data-tab]").forEach((b) => {
      b.setAttribute("aria-selected", String(b.dataset.tab === tab));
    });
    const newHash = `#/${encodeURIComponent(readerId)}/study?tab=${tab}`;
    if (location.hash !== newHash) history.replaceState(null, "", newHash);

    let nextCleanup: (() => void) | null = null;
    if (tab === "passages") {
      await renderPassagesTab(pane, readerId, packId, home, pack);
    } else if (tab === "parsing") {
      nextCleanup = await renderParsingTab(pane, readerId, home, pack);
    } else if (tab === "paradigms") {
      nextCleanup = await renderParadigmsTab(pane, readerId, packId, pack);
    } else {
      nextCleanup = await renderReviewPane(pane, { lang: home.langCode });
    }
    if (unmounted || seq !== tabSeq) {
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
): Promise<void> {
  const coverage = await db.call("getWorkCoverage", { readerId });
  let selectedWork = "";

  const covTableHtml = coverage.length > 1
    ? `<section style="margin-bottom:2.2rem">
        <p class="lang-heading">Coverage by work</p>
        <table class="ruled-table">
          <thead>
            <tr>
              <th>Work</th>
              <th class="num">Running words known</th>
              <th class="num">Lemmas</th>
              <th class="num">i+1 passages</th>
            </tr>
          </thead>
          <tbody>
            ${coverage.map((c) => `<tr>
              <td><a href="#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(c.workSlug)}">${esc(c.workTitle)}</a></td>
              <td class="num">${Math.round(c.tokenCoverage * 100)}%</td>
              <td class="num">${c.knownUnique + c.familiarUnique} / ${c.uniqueLemmas}</td>
              <td class="num">${c.iPlusOneRows}</td>
            </tr>`).join("")}
          </tbody>
        </table>
      </section>`
    : (coverage[0]
      ? `<p class="ui-sans muted" style="margin:0 0 1.4rem">
          ${Math.round(coverage[0].tokenCoverage * 100)}% of running words known ·
          ${coverage[0].fluentRows} fluent passages · ${coverage[0].iPlusOneRows} i+1 passages
        </p>`
      : "");

  const workFilterHtml = home.works.length > 1
    ? `<div class="filter-strip">
        <label>Work
          <select id="ps-work">
            <option value="">All works</option>
            ${home.works.map((w) => `<option value="${esc(w.slug)}">${esc(w.meta.title)}</option>`).join("")}
          </select>
        </label>
      </div>`
    : "";

  pane.innerHTML = `${covTableHtml}
    <p class="lang-heading">Recommended passages</p>
    ${workFilterHtml}
    <div id="ps-list"></div>`;

  const listEl = pane.querySelector<HTMLElement>("#ps-list")!;
  const loadPassages = async () => {
    listEl.innerHTML = `<p class="muted">Ranking passages…</p>`;
    const hits = await db.call("getStudyPassages", {
      readerId,
      packId,
      workSlug: selectedWork || undefined,
      limit: 25,
    });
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
        return `<li class="passage-item">
          <div class="passage-top">
            <a class="passage-cite" href="${href}">${esc(citeLabel)}</a>
            <span class="passage-stats">${Math.round(h.coverage * 100)}% known (${h.knownLemmas}/${h.totalLemmas} lemmas)</span>
          </div>
          <p class="passage-src" lang="${esc(pack.code)}"${pack.dir ? ` dir="${pack.dir}"` : ""}>${esc(h.srcPreview)}</p>
          ${h.trPreview ? `<p class="passage-tr">${esc(h.trPreview)}</p>` : ""}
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
): Promise<() => void> {
  let workSlug = "";
  let uposFilter = "";
  let vocabFocus: "all" | "known" | "learning" = "all";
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
      stage.innerHTML = `<p class="muted">No inflected parsing prompts match this filter${home.langCode === "lzh" ? " (Classical Chinese is uninflected)" : ""}.</p>`;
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
        <span>${score} / ${answered ? idx + 1 : idx} correct</span>
      </div>
      <p class="wb-prompt" lang="${esc(pack.code)}"${pack.dir ? ` dir="${pack.dir}"` : ""}>
        ${esc(item.excerpt.before)}<span class="wb-target">${esc(item.excerpt.match)}</span>${esc(item.excerpt.after)}
      </p>
      <div class="wb-meta">
        <span>${esc(citeLabel)}</span>
        ${item.translation ? `<button class="text-action muted-action" type="button" id="md-peek">${peekTr ? "Hide translation" : "Peek translation"}</button>` : ""}
      </div>
      ${peekTr && item.translation ? `<p class="wb-tr-peek">${esc(item.translation)}</p>` : ""}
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

      stage.querySelectorAll<HTMLButtonElement>("#md-choices .choice-btn").forEach((btn, i) => {
        btn.disabled = true;
        if (item.choices[i]?.correct) btn.classList.add("is-correct");
        else if (i === choiceIdx) btn.classList.add("is-wrong");
      });

      const fb = stage.querySelector<HTMLElement>("#md-fb")!;
      fb.innerHTML = `<div class="wb-feedback">
        <div class="wb-feedback-text">
          <span class="${choice.correct ? "wb-feedback-ok" : "wb-feedback-err"}">${choice.correct ? "Correct" : "Not quite"}</span>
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

  const loadSet = async () => {
    stage.innerHTML = `<p class="muted">Preparing parsing set…</p>`;
    const raw = await db.call("getMorphDrills", {
      readerId,
      workSlug: workSlug || undefined,
      upos: uposFilter ? uposFilter.split(",") : undefined,
      vocabFocus,
      limit: 10,
    });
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
  pane.querySelector("#md-new")?.addEventListener("click", () => void loadSet());

  const onKey = (e: KeyboardEvent) => {
    if (document.getElementById("cr-palette-modal") || document.getElementById("cr-storage-modal")) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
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
): Promise<() => void> {
  let vocabFocus: "all" | "learning" | "known" | "frequent" = "all";
  let kindFilter = "";
  let drills: ParadigmDrillItem[] = [];
  let flatPrompts: { item: ParadigmDrillItem; targetIdx: number }[] = [];
  let idx = 0;
  let score = 0;
  let answered = false;
  let showChoices = false;

  pane.innerHTML = `<div class="filter-strip">
      <label>Class
        <select id="pd-kind">
          <option value="">All classes</option>
          <option value="noun">Nouns</option>
          <option value="verb">Verbs</option>
          <option value="adj">Adjectives</option>
          <option value="personal">Pronouns</option>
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
              placeholder="Type the highlighted form…" lang="${esc(pack.code)}" />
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

    // Blank out the target cell in the rendered paradigm table until answered.
    const tableWrap = stage.querySelector<HTMLElement>("#pd-table-wrap")!;
    const blankedCells: { el: HTMLElement; original: string }[] = [];
    tableWrap.querySelectorAll<HTMLElement>(".para-cell.is-current").forEach((cellEl) => {
      blankedCells.push({ el: cellEl, original: cellEl.innerHTML });
      cellEl.classList.add("is-cloze-blank");
      cellEl.innerHTML = "_____";
    });

    const revealResult = (ok: boolean, given: string) => {
      if (answered) return;
      answered = true;
      if (ok) score++;
      for (const b of blankedCells) {
        b.el.classList.remove("is-cloze-blank");
        b.el.innerHTML = b.original;
      }
      const fb = stage.querySelector<HTMLElement>("#pd-fb")!;
      fb.innerHTML = `<div class="wb-feedback">
        <div class="wb-feedback-text">
          <span class="${ok ? "wb-feedback-ok" : "wb-feedback-err"}">${ok ? "Correct" : `Expected ${target.forms.join(" / ")}`}</span>
          ${!ok && given ? `<span class="muted">(you wrote “${esc(given)}”)</span>` : ""}
        </div>
        <button class="rule-btn primary" type="button" id="pd-next">${idx + 1 < flatPrompts.length ? "Next →" : "Finish"}</button>
      </div>`;
      fb.querySelector("#pd-next")?.addEventListener("click", next);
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
    if (!showChoices) inputEl?.focus();
  };

  const next = () => {
    idx++;
    answered = false;
    showChoices = false;
    renderCurrent();
  };

  const loadSet = async () => {
    stage.innerHTML = `<p class="muted">Preparing inflection set…</p>`;
    drills = await db.call("getParadigmDrills", {
      readerId,
      packId,
      kind: kindFilter || undefined,
      vocabFocus,
      cellsPerParadigm: 2,
      limit: 6,
    });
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
    if (document.getElementById("cr-palette-modal") || document.getElementById("cr-storage-modal")) return;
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
  return () => document.removeEventListener("keydown", onKey);
}

// ---------------------------------------------------------------------------------------------------------------
// Tab 4 & Standalone Global Route: Contextual FSRS Review

async function renderReviewPane(pane: HTMLElement, options: { lang?: string }): Promise<() => void> {
  let queue: DueReviewItem[] = [];
  let totalSaved = 0;
  let practiceAll = false;
  let idx = 0;
  let revealed = false;

  const loadQueue = async (includeAll: boolean) => {
    const res = await db.call("getDueReviews", { lang: options.lang, limit: 30, includeAll });
    practiceAll = includeAll;
    queue = res.items;
    totalSaved = res.totalSaved;
    idx = 0;
    revealed = false;
    await renderCard();
  };

  const renderCard = async () => {
    if (!queue.length) {
      pane.innerHTML = `<div class="workbook">
        <p class="wb-prompt">Nothing due for review.</p>
        ${totalSaved > 0
          ? `<p class="muted">${totalSaved} saved ${totalSaved === 1 ? "passage" : "passages"} scheduled for later.</p>
             <p><button class="rule-btn" type="button" id="rv-practice">Practice saved (${totalSaved})</button></p>`
          : `<p class="muted">While reading any text, click a word and select <em>Save passage</em> in the margin to build contextual review cards.</p>`}
      </div>`;
      pane.querySelector("#rv-practice")?.addEventListener("click", () => void loadQueue(true));
      return;
    }
    if (idx >= queue.length) {
      pane.innerHTML = `<div class="workbook">
        <p class="wb-prompt">${practiceAll ? "Practice session complete." : "Review session complete."}</p>
        <p class="muted">Reviewed ${queue.length} passage card${queue.length === 1 ? "" : "s"}.</p>
        <div class="wb-meta">
          <a href="#/">Return to catalogue</a>
          ${totalSaved > 0 ? `<button class="text-action" type="button" id="rv-practice">Practice saved (${totalSaved})</button>` : ""}
        </div>
      </div>`;
      pane.querySelector("#rv-practice")?.addEventListener("click", () => void loadQueue(true));
      return;
    }

    const item = queue[idx]!;
    const pack = await loadLanguagePack(item.packId || item.langCode);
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

    pane.innerHTML = `<div class="workbook">
      <div class="wb-progress">
        <span>Card ${idx + 1} of ${queue.length}${practiceAll ? " · Practice" : ""} · ${esc(item.langName)}</span>
        <span>${esc(citeLabel)}</span>
      </div>
      <p class="wb-prompt" lang="${esc(item.langCode)}"${item.langDir ? ` dir="${item.langDir}"` : ""}>
        ${esc(item.excerpt.before)}<span class="wb-target">${esc(item.excerpt.match)}</span>${esc(item.excerpt.after)}
      </p>
      ${!revealed
        ? `<p><button class="rule-btn primary" type="button" id="rv-reveal">Show answer <span class="kbd-hint" style="margin-left:0.35rem;border-color:currentColor;color:inherit">Space</span></button></p>`
        : `<div style="border-top:1px solid var(--border);padding-top:0.9rem">
            <p style="margin:0 0 0.25rem;font-size:1.22rem">
              ${lemmaHtml}
              ${morphLabel ? ` <span class="muted" style="font-style:italic">${esc(morphLabel.pos)}${morphLabel.form ? ` · ${esc(morphLabel.form)}` : ""}</span>` : ""}
            </p>
            ${item.gloss ? `<p style="margin:0.2rem 0 0.55rem">${esc(item.gloss)}</p>` : ""}
            ${item.translation ? `<p class="wb-tr-peek">${esc(item.translation)}</p>` : ""}
            <div class="wb-meta">
              <a href="${readHref}">Open passage</a>
              <button class="text-action muted-action" type="button" id="rv-delete">Remove card</button>
            </div>
            <div class="rate-strip">
              ${ratings.map((x) => `<button class="rate-btn" type="button" data-rate="${x.r}">${x.label}<small>${x.r} · ${x.ivl}</small></button>`).join("")}
            </div>
          </div>`}
    </div>`;

    pane.querySelector("#rv-reveal")?.addEventListener("click", () => {
      revealed = true;
      void renderCard();
    });
    pane.querySelector("#rv-delete")?.addEventListener("click", async () => {
      const res = await db.call("deleteCard", { cardId: item.card.id });
      queue.splice(idx, 1);
      totalSaved = Math.max(0, totalSaved - 1);
      appState.bootInfo.dueReviewCount = res.dueReviewCount;
      revealed = false;
      toast("Card removed");
      void renderCard();
    });
    pane.querySelectorAll<HTMLButtonElement>("[data-rate]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const rating = Number(btn.dataset.rate) as ReviewRating;
        const res = await db.call("submitReview", { cardId: item.card.id, rating });
        appState.bootInfo.dueReviewCount = res.dueReviewCount;
        idx++;
        revealed = false;
        void renderCard();
      });
    });
    applyDisplayScript(pane, item.card.corpusId, pack);
  };

  const onKey = (e: KeyboardEvent) => {
    if (document.getElementById("cr-palette-modal") || document.getElementById("cr-storage-modal")) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (!revealed && (e.key === " " || e.key === "Enter")) {
      const btn = pane.querySelector<HTMLButtonElement>("#rv-reveal");
      if (btn) {
        e.preventDefault();
        btn.click();
      }
    } else if (revealed && e.key >= "1" && e.key <= "4") {
      const btn = pane.querySelector<HTMLButtonElement>(`[data-rate="${e.key}"]`);
      if (btn) {
        e.preventDefault();
        btn.click();
      }
    }
  };
  document.addEventListener("keydown", onKey);
  await loadQueue(false);
  return () => document.removeEventListener("keydown", onKey);
}

export async function renderGlobalReview(root: HTMLElement): Promise<() => void> {
  document.title = "Review · Glossa";
  appState.paletteContext = {};
  root.innerHTML = `${renderTopbar({
    crumbs: [...libraryCrumbs(), { label: "Review" }],
    activeNav: "review",
  })}
  <main class="folio">
    <header class="folio-head">
      <h1>Review</h1>
      <p class="folio-meta">Contextual spaced-repetition cards across your installed texts</p>
    </header>
    <div id="global-review-pane"></div>
  </main>`;

  const unwireBar = wireTopbar({});
  const unwirePane = await renderReviewPane(document.getElementById("global-review-pane")!, {});
  return () => {
    unwirePane();
    unwireBar();
  };
}
