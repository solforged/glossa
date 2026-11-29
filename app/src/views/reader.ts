// Three-zone critical-edition Reading Desk:
//   Left: collapsible Outline rail   Center: facing text (Parallel / Veil / Source)   Right: Scholia apparatus margin
import { formatCite } from "../../../src/lib/cite";
import { renderTopbar, wireTopbar } from "../chrome";
import { db } from "../db.client";
import {
  applyManuscriptAttrs,
  decorateOpeningDropCap,
  hasManuscript,
  renderCantoWoodcut,
  renderExplicitTailpiece,
  renderManuscriptDivider,
} from "../manuscript";
import { applyDisplayScript, loadLanguagePack, readOriginalText } from "../packs";
import type { AnalysisSummary } from "../protocol";
import { esc, renderRowHtml, renderWordPanelBody } from "../render";
import {
  appState,
  getManuscriptEnabled,
  getMarksEnabled,
  getOutlineOpen,
  getReadingMode,
  libraryCrumbs,
  packIdForReader,
  setMarksEnabled,
  setOutlineOpen,
  setReadingMode,
  toast,
  type ReadingMode,
} from "../state";
import { VOCAB_KNOWN, VOCAB_LEARNING, VOCAB_NEW, type VocabStatus } from "../study";

const CHUNK_SIZE = 45;

export async function renderWorkView(
  root: HTMLElement,
  readerId: string,
  slug: string,
  targetCite?: string,
  targetWord?: string,
): Promise<() => void> {
  const packId = packIdForReader(readerId);
  const meta = await db.call("getWorkMeta", { readerId, packId, slug });
  const pack = await loadLanguagePack(packId || meta.langCode);

  document.title = `${meta.work.title} · ${meta.site.shortName}`;
  const isManuscriptReader = hasManuscript(readerId);
  applyManuscriptAttrs(readerId, getManuscriptEnabled(), meta.work.collection);

  const activeSideIds = meta.activeSideIds;
  const hasTranslation = activeSideIds.length > 1;
  const collection = meta.site.collections.find((c) => c.id === meta.work.collection);
  const siblings = meta.works.filter((w) => w.collection === meta.work.collection);
  const workIndex = meta.works.findIndex((w) => w.slug === slug);
  const prevWork = meta.works[workIndex - 1];
  const nextWork = meta.works[workIndex + 1];
  const hasOutline = meta.outline.length > 0 || siblings.length > 1;

  let readingMode: ReadingMode = hasTranslation ? getReadingMode() : "source";
  let marksOn = getMarksEnabled();
  let outlineOpen = hasOutline ? getOutlineOpen() : false;
  let scholiaOpen = false;

  const syncBodyClasses = () => {
    document.body.classList.toggle("mode-veil", hasTranslation && readingMode === "veil");
    document.body.classList.toggle("mode-source", !hasTranslation || readingMode === "source");
    document.body.classList.toggle("marks-on", marksOn);
  };
  syncBodyClasses();

  // Resolve starting row window only when an explicit targetCite is requested.
  let initialCite = targetCite;
  let startOrd = 0;
  if (initialCite) {
    const found = await db.call("findRowOrd", { readerId, slug, cite: initialCite });
    if (found) {
      initialCite = found.cite;
      startOrd = Math.max(0, found.ord - 6);
    }
  }
  const initialChunk = await db.call("getWorkRows", { readerId, slug, startOrd, limit: CHUNK_SIZE });

  let loadedStart = startOrd;
  let loadedEnd = startOrd + initialChunk.rows.length;
  const analysesCache: Record<number, AnalysisSummary> = { ...initialChunk.analyses };
  const vocabStatuses: Record<number, VocabStatus> = { ...meta.vocabStatuses };
  const bookmarks = new Set(meta.bookmarkedCites);

  // Outline HTML
  const outlineHtml = hasOutline
    ? `<aside class="outline-rail no-print" id="outline-rail" aria-label="Outline">
        ${meta.outline.length
          ? `<p class="outline-label">${esc(meta.work.title)}</p>
             <ol class="outline-entries">
               ${meta.outline.map((entry) => `<li><a href="#" data-jump-cite="${esc(entry.cite)}" data-jump-ord="${entry.ord}">
                 <span class="onum">${esc(entry.num)}</span>
                 <span class="otext" lang="${esc(pack.code)}">${esc(entry.text)}</span>
               </a></li>`).join("")}
             </ol>`
          : ""}
        ${siblings.length > 1
          ? `<p class="outline-label">${esc(collection?.title ?? meta.site.shortName)}</p>
             <ol class="outline-works">
               ${siblings.map((w) => `<li><a href="#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(w.slug)}"${w.slug === slug ? ' aria-current="page"' : ""}>${esc(w.title)}</a></li>`).join("")}
             </ol>`
          : ""}
      </aside>`
    : "";

  const sourcesHtml = meta.site.sides.map((s) => {
    const src = meta.work.sources[s.id];
    return src ? `<dt>${esc(s.label)}</dt><dd>${esc(src)}</dd>` : "";
  }).join("");

  const notes = collection?.notes ?? meta.site.notes;
  const introHtml = meta.work.intro?.length
    ? `<details class="work-intro"><summary>${esc(notes?.introLabel ?? "Introduction")}</summary>${meta.work.intro.map((p) => `<p>${p}</p>`).join("")}</details>`
    : "";

  const crumbs = meta.works.length > 1
    ? [
      ...libraryCrumbs(readerId),
      { label: meta.site.shortName, href: `#/${encodeURIComponent(readerId)}` },
      { label: meta.work.title },
    ]
    : [...libraryCrumbs(readerId), { label: meta.work.title }];

  root.innerHTML = `${renderTopbar({
    crumbs,
    readerId,
    pack,
    reading: { hasTranslation, mode: readingMode, marksOn, outlineOpen, hasOutline },
  })}
  <div class="desk${outlineOpen ? " has-outline" : ""}" id="reading-desk">
    ${outlineHtml}
    <main class="desk-main">
      <div class="desk-inner">
        <header class="work-colophon">
          <div class="work-colophon-text">
            <p class="work-colophon-kicker">${esc(collection ? `${collection.title} · ` : "")}${esc(meta.work.abbr)}</p>
            <h1>${esc(meta.work.title)}</h1>
            ${meta.work.english && meta.work.english !== meta.work.title ? `<p class="english">${esc(meta.work.english)}</p>` : ""}
            ${meta.work.summary ? `<p class="summary">${esc(meta.work.summary)}</p>` : ""}
            ${sourcesHtml ? `<details class="work-sources"><summary>Text &amp; translation</summary><dl>${sourcesHtml}</dl></details>` : ""}
            ${introHtml}
          </div>
          ${isManuscriptReader ? renderCantoWoodcut(meta.work.collection) : ""}
        </header>
        ${isManuscriptReader ? renderManuscriptDivider(meta.work.collection) : ""}

        <div class="chunk-bar" id="load-prev-bar"${loadedStart === 0 ? " hidden" : ""}>
          <button class="text-action" type="button" id="load-prev-btn">Load earlier passages</button>
        </div>

        <div class="text${hasTranslation ? "" : " single"}" id="text-container" style="--cols:${activeSideIds.length}"${meta.langDir ? ` dir="${meta.langDir}"` : ""}>
          ${initialChunk.rows.map((r) =>
            renderRowHtml(r, meta.site, pack, activeSideIds, analysesCache, vocabStatuses, bookmarks.has(r.cite), meta.work),
          ).join("")}
        </div>

        <div class="chunk-bar" id="load-next-bar"${loadedEnd >= meta.rowCount ? " hidden" : ""}>
          <button class="text-action" type="button" id="load-next-btn">Load more passages</button>
        </div>
        ${isManuscriptReader ? renderExplicitTailpiece(meta.work.title) : ""}

        <div class="work-complete-bar no-print">
          <button class="rule-btn" type="button" id="mark-work-known">Mark remaining untouched words known</button>
          <span class="ui-sans muted">Keeps Learning &amp; Familiar words untouched</span>
        </div>

        <nav class="work-foot no-print" aria-label="Adjacent works">
          <span>${prevWork ? `<a href="#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(prevWork.slug)}">← ${esc(prevWork.title)}</a>` : ""}</span>
          <span>${nextWork ? `<a href="#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(nextWork.slug)}">${esc(nextWork.title)} →</a>` : ""}</span>
        </nav>
      </div>
    </main>

    <div class="desk-scrim no-print" id="desk-scrim" aria-hidden="true"></div>
    <div class="sel-bar no-print" id="sel-bar" hidden role="toolbar" aria-label="Mark selected words"></div>

    <aside class="scholia no-print" id="scholia" aria-live="polite" aria-label="Word analysis">
      <div class="scholia-head">
        <button class="scholia-back" type="button" id="sc-back" hidden>‹ <span></span></button>
        <h2 id="sc-title"></h2>
        <button class="scholia-close" type="button" id="sc-close" aria-label="Close margin">×</button>
      </div>
      <div class="scholia-body" id="sc-body"></div>
    </aside>
  </div>`;

  const deskEl = document.getElementById("reading-desk")!;
  const textEl = document.getElementById("text-container")!;
  const selBarEl = document.getElementById("sel-bar")!;
  const scholiaEl = document.getElementById("scholia")!;
  const scholiaTitle = document.getElementById("sc-title")!;
  const scholiaBody = document.getElementById("sc-body")!;
  const scholiaBack = document.getElementById("sc-back") as HTMLButtonElement;
  const loadPrevBar = document.getElementById("load-prev-bar")!;
  const loadNextBar = document.getElementById("load-next-bar")!;
  const loadPrevBtn = document.getElementById("load-prev-btn") as HTMLButtonElement;
  const loadNextBtn = document.getElementById("load-next-btn") as HTMLButtonElement;

  applyDisplayScript(root, readerId, pack);
  if (isManuscriptReader) decorateOpeningDropCap(textEl);

  const setDeskOutline = (open: boolean) => {
    outlineOpen = hasOutline && open;
    setOutlineOpen(outlineOpen);
    deskEl.classList.toggle("has-outline", outlineOpen);
    document.getElementById("tb-outline")?.setAttribute("aria-pressed", String(outlineOpen));
  };

  const setDeskMode = (mode: ReadingMode) => {
    if (!hasTranslation) return;
    readingMode = mode;
    setReadingMode(mode);
    syncBodyClasses();
    document.querySelectorAll<HTMLButtonElement>("[data-read-mode]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.readMode === mode));
    });
  };

  const toggleMarks = () => {
    marksOn = !marksOn;
    setMarksEnabled(marksOn);
    syncBodyClasses();
    document.getElementById("tb-marks")?.setAttribute("aria-pressed", String(marksOn));
    const menuMarks = document.getElementById("tb-menu-marks");
    if (menuMarks) {
      menuMarks.setAttribute("aria-pressed", String(marksOn));
      const stateEl = menuMarks.querySelector(".tb-menu-state");
      if (stateEl) stateEl.textContent = marksOn ? "On" : "Off";
    }
  };

  let lookupSeq = 0;
  let unmounted = false;

  const openScholia = () => {
    scholiaOpen = true;
    deskEl.classList.add("has-scholia");
  };

  const closeScholia = () => {
    lookupSeq++;
    scholiaOpen = false;
    deskEl.classList.remove("has-scholia");
    textEl.querySelector(".w.is-active")?.classList.remove("is-active");
  };

  // Refresh data-s attributes on rendered tokens & any open scholia pills whenever vocab statuses change.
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
    scholiaBody.querySelectorAll<HTMLElement>(".vocab-pills[data-lemma-id]").forEach((group) => {
      const lid = Number(group.dataset.lemmaId);
      if (!idSet.has(lid)) return;
      const st: VocabStatus = vocabStatuses[lid] ?? VOCAB_NEW;
      group.querySelectorAll<HTMLButtonElement>("[data-set-status]").forEach((b) => {
        b.setAttribute("aria-pressed", String(Number(b.dataset.setStatus) === st));
      });
    });
  };

  const applyBulkVocab = async (
    args: Parameters<typeof db.call<"bulkSetVocabStatus">>[1],
    emptyMsg: string,
    describeDone: (count: number) => string,
  ) => {
    const { changes } = await db.call("bulkSetVocabStatus", args);
    if (!changes.length) {
      toast(emptyMsg);
      return;
    }
    for (const c of changes) vocabStatuses[c.lemmaId] = c.status;
    refreshTokenMarks(changes.map((c) => c.lemmaId));
    toast(describeDone(changes.length), {
      actionLabel: "Undo",
      onAction: () => {
        void (async () => {
          const undone = await db.call("bulkSetVocabStatus", {
            readerId,
            restore: changes.map((c) => ({ lemmaId: c.lemmaId, status: c.prevStatus })),
          });
          for (const c of undone.changes) vocabStatuses[c.lemmaId] = c.status;
          refreshTokenMarks(undone.changes.map((c) => c.lemmaId));
          toast("Undid vocabulary change");
        })();
      },
    });
  };

  // Word inspection history
  interface WordEntry {
    word: string;
    cite: string;
    tokIdx: number;
    analysisIds: number[];
    el?: HTMLElement;
  }
  let currentWord: WordEntry | null = null;
  const wordHistory: WordEntry[] = [];

  const updateBackButton = () => {
    const prev = wordHistory.at(-1);
    scholiaBack.hidden = !prev;
    if (prev) {
      const span = scholiaBack.querySelector("span")!;
      span.textContent = prev.word;
      span.setAttribute("lang", pack.code);
    }
  };

  const inspectWord = async (entry: WordEntry, pushHistory: boolean, recordLookup: boolean) => {
    const seq = ++lookupSeq;
    if (pushHistory && currentWord && (currentWord.word !== entry.word || currentWord.cite !== entry.cite || currentWord.tokIdx !== entry.tokIdx)) {
      wordHistory.push(currentWord);
    }
    currentWord = entry;
    updateBackButton();

    textEl.querySelector(".w.is-active")?.classList.remove("is-active");
    entry.el?.classList.add("is-active");

    scholiaTitle.textContent = entry.word;
    scholiaTitle.setAttribute("lang", pack.code);
    scholiaBody.innerHTML = `<p class="wp-empty">Looking up…</p>`;
    applyDisplayScript(scholiaEl, readerId, pack);
    openScholia();

    const result = await db.call("lookupWord", {
      readerId,
      packId,
      workSlug: slug,
      cite: entry.cite,
      tokIdx: entry.tokIdx,
      analysisIds: entry.analysisIds,
      recordLookup,
    });
    if (unmounted || seq !== lookupSeq || !scholiaOpen) return;

    // Reflect quiet New → Learning auto-promotion immediately in local vocabStatuses.
    const changedIds: number[] = [];
    for (const an of result.analyses) {
      const vState = result.vocab[`${an.lemma}\0${an.homograph}`];
      if (vState && vocabStatuses[an.lemmaId] !== vState.status) {
        vocabStatuses[an.lemmaId] = vState.status;
        changedIds.push(an.lemmaId);
      }
    }
    if (changedIds.length) refreshTokenMarks(changedIds);

    scholiaBody.innerHTML = renderWordPanelBody({
      readerId,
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
    });
    applyDisplayScript(scholiaEl, readerId, pack);
  };

  scholiaBack.addEventListener("click", () => {
    const prev = wordHistory.pop();
    if (prev) void inspectWord(prev, false, false);
  });
  document.getElementById("sc-close")?.addEventListener("click", closeScholia);
  document.getElementById("desk-scrim")?.addEventListener("click", () => {
    if (scholiaOpen) closeScholia();
    if (outlineOpen && window.innerWidth < 1120) setDeskOutline(false);
  });

  // Delegate familiarity & save-card actions inside scholia margin.
  scholiaBody.addEventListener("click", async (e) => {
    const target = e.target as HTMLElement;
    const statusBtn = target.closest<HTMLButtonElement>("[data-set-status]");
    if (statusBtn) {
      const group = statusBtn.closest<HTMLElement>(".vocab-pills")!;
      const status = Number(statusBtn.dataset.setStatus) as VocabStatus;
      const lemmaId = Number(group.dataset.lemmaId);
      await db.call("setVocabStatus", {
        lang: group.dataset.lang!,
        lemma: group.dataset.lemma!,
        homograph: group.dataset.homograph!,
        status,
      });
      vocabStatuses[lemmaId] = status;
      group.querySelectorAll<HTMLButtonElement>("[data-set-status]").forEach((b) => {
        b.setAttribute("aria-pressed", String(Number(b.dataset.setStatus) === status));
      });
      refreshTokenMarks([lemmaId]);
      return;
    }

    const saveBtn = target.closest<HTMLButtonElement>("[data-save-card]");
    if (saveBtn) {
      const existingId = Number(saveBtn.dataset.cardId);
      const otherCards = Number(saveBtn.dataset.otherCards ?? 0);
      if (existingId) {
        const res = await db.call("deleteCard", { cardId: existingId });
        delete saveBtn.dataset.cardId;
        saveBtn.classList.remove("is-saved");
        saveBtn.setAttribute("aria-pressed", "false");
        saveBtn.textContent = otherCards > 0 ? `Save passage (${otherCards})` : "Save passage";
        appState.bootInfo.dueReviewCount = res.dueReviewCount;
        toast("Removed from review");
      } else {
        const res = await db.call("saveCard", {
          lang: pack.code,
          lemma: saveBtn.dataset.lemma!,
          homograph: saveBtn.dataset.homograph!,
          corpusId: readerId,
          workSlug: slug,
          cite: saveBtn.dataset.cite!,
          tokIdx: Number(saveBtn.dataset.tok),
          morphUd: saveBtn.dataset.morph || null,
        });
        saveBtn.dataset.cardId = String(res.card.id);
        saveBtn.classList.add("is-saved");
        saveBtn.setAttribute("aria-pressed", "true");
        saveBtn.textContent = "✓ Saved";
        appState.bootInfo.dueReviewCount = res.dueReviewCount;
        const lemmaId = Number(saveBtn.dataset.lemmaId);
        if (!Number.isNaN(lemmaId) && (vocabStatuses[lemmaId] ?? VOCAB_NEW) === VOCAB_NEW) {
          vocabStatuses[lemmaId] = VOCAB_LEARNING;
          refreshTokenMarks([lemmaId]);
        }
        toast("Passage saved to review");
      }
    }
  });

  // Chunk loaders (prev / next)
  let loadingChunk = false;
  const loadMore = async (direction: "prev" | "next") => {
    if (loadingChunk) return;
    loadingChunk = true;
    try {
      if (direction === "next" && loadedEnd < meta.rowCount) {
        const chunk = await db.call("getWorkRows", { readerId, slug, startOrd: loadedEnd, limit: CHUNK_SIZE });
        Object.assign(analysesCache, chunk.analyses);
        const frag = document.createElement("div");
        frag.innerHTML = chunk.rows.map((r) =>
          renderRowHtml(r, meta.site, pack, activeSideIds, analysesCache, vocabStatuses, bookmarks.has(r.cite), meta.work),
        ).join("");
        applyDisplayScript(frag, readerId, pack);
        textEl.append(...frag.childNodes);
        loadedEnd += chunk.rows.length;
        loadNextBar.hidden = loadedEnd >= meta.rowCount;
      } else if (direction === "prev" && loadedStart > 0) {
        const prevStart = Math.max(0, loadedStart - CHUNK_SIZE);
        const count = loadedStart - prevStart;
        const prevHeight = document.documentElement.scrollHeight;
        const chunk = await db.call("getWorkRows", { readerId, slug, startOrd: prevStart, limit: count });
        Object.assign(analysesCache, chunk.analyses);
        const frag = document.createElement("div");
        frag.innerHTML = chunk.rows.map((r) =>
          renderRowHtml(r, meta.site, pack, activeSideIds, analysesCache, vocabStatuses, bookmarks.has(r.cite), meta.work),
        ).join("");
        applyDisplayScript(frag, readerId, pack);
        textEl.prepend(...frag.childNodes);
        if (isManuscriptReader && prevStart === 0) decorateOpeningDropCap(textEl);
        loadedStart = prevStart;
        loadPrevBar.hidden = loadedStart === 0;
        window.scrollBy(0, document.documentElement.scrollHeight - prevHeight);
      }
    } finally {
      loadingChunk = false;
    }
  };

  loadNextBtn.addEventListener("click", () => void loadMore("next"));
  loadPrevBtn.addEventListener("click", () => void loadMore("prev"));

  // Jump to any citation in the current work (re-windowing if outside loaded range).
  const jumpToCite = async (cite: string, highlightWord?: string, instant = false) => {
    const found = await db.call("findRowOrd", { readerId, slug, cite });
    if (!found) {
      toast(`Passage “${cite}” not found`);
      return;
    }
    if (found.ord < loadedStart || found.ord >= loadedEnd) {
      const winStart = Math.max(0, found.ord - 6);
      const chunk = await db.call("getWorkRows", { readerId, slug, startOrd: winStart, limit: CHUNK_SIZE });
      Object.assign(analysesCache, chunk.analyses);
      loadedStart = winStart;
      loadedEnd = winStart + chunk.rows.length;
      textEl.innerHTML = chunk.rows.map((r) =>
        renderRowHtml(r, meta.site, pack, activeSideIds, analysesCache, vocabStatuses, bookmarks.has(r.cite), meta.work),
      ).join("");
      applyDisplayScript(textEl, readerId, pack);
      if (isManuscriptReader && winStart === 0) decorateOpeningDropCap(textEl);
      loadPrevBar.hidden = loadedStart === 0;
      loadNextBar.hidden = loadedEnd >= meta.rowCount;
    }

    const rowEl = textEl.querySelector<HTMLElement>(`.row[data-cite="${CSS.escape(found.cite)}"]`);
    if (rowEl) {
      textEl.querySelector(".row.is-focus")?.classList.remove("is-focus");
      textEl.querySelector(".l.is-focus")?.classList.remove("is-focus");
      const lineEl = found.line !== undefined
        ? rowEl.querySelector<HTMLElement>(`.l[data-n="${CSS.escape(String(found.line))}"]`)
        : null;
      (lineEl ?? rowEl).classList.add("is-focus");
      (lineEl ?? rowEl).scrollIntoView({ behavior: instant ? "auto" : "smooth", block: "center" });
      if (highlightWord) {
        const key = pack.searchKey(highlightWord);
        const searchIn = lineEl ?? rowEl;
        const wordEl = [...searchIn.querySelectorAll<HTMLElement>(".w")].find((w) => pack.searchKey(readOriginalText(w)) === key)
          ?? (lineEl ? [...rowEl.querySelectorAll<HTMLElement>(".w")].find((w) => pack.searchKey(readOriginalText(w)) === key) : undefined);
        if (wordEl) {
          wordEl.classList.add("is-active");
          const aIds = (wordEl.dataset.a ?? "").split(" ").filter(Boolean).map(Number);
          void inspectWord({ word: readOriginalText(wordEl), cite: found.cite, tokIdx: Number(wordEl.dataset.t ?? 0), analysisIds: aIds, el: wordEl }, false, false);
        }
      }
    }
  };

  // Drag-selection floating bar for marking spans of words (across a phrase, tercet, or multiple passages).
  let selectedLemmaIds: number[] = [];
  const hideSelBar = () => {
    selBarEl.hidden = true;
    selectedLemmaIds = [];
    textEl.classList.remove("is-selecting-source");
  };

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

  const updateSelBar = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      hideSelBar();
      return;
    }
    const range = sel.getRangeAt(0);
    if (!range.intersectsNode(textEl)) {
      hideSelBar();
      return;
    }
    const idSet = new Set<number>();
    let minL = Infinity;
    let maxR = -Infinity;
    let minT = Infinity;
    let maxB = -Infinity;
    const rows = textEl.querySelectorAll<HTMLElement>(".row");
    for (const row of rows) {
      if (!range.intersectsNode(row)) continue;
      for (const w of row.querySelectorAll<HTMLElement>(".col.source .w[data-l]")) {
        if (!strictlyIntersects(range, w)) continue;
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
    if (!idSet.size || !Number.isFinite(minL)) {
      hideSelBar();
      return;
    }

    selectedLemmaIds = [...idSet];
    const total = selectedLemmaIds.length;
    const newCount = selectedLemmaIds.filter((id) => (vocabStatuses[id] ?? VOCAB_NEW) === VOCAB_NEW).length;
    const knownBtn = newCount > 0 && newCount < total
      ? `<button type="button" class="sel-btn is-primary" data-sel-act="new-known">Mark ${newCount} new known</button>
         <button type="button" class="sel-btn" data-sel-act="all-known">All known</button>`
      : `<button type="button" class="sel-btn is-primary" data-sel-act="all-known">Mark known</button>`;
    const resetBtn = newCount < total
      ? `<button type="button" class="sel-btn" data-sel-act="new">Reset</button>`
      : "";

    selBarEl.innerHTML = `<span class="sel-count">${total} ${total === 1 ? "word" : "words"}</span>
      <span class="sel-sep" aria-hidden="true"></span>
      ${knownBtn}
      <button type="button" class="sel-btn" data-sel-act="learning">Learning</button>
      ${resetBtn}`;
    selBarEl.hidden = false;

    const dockBottom = window.innerWidth <= 760 || window.matchMedia("(pointer: coarse)").matches;
    selBarEl.classList.toggle("is-docked", dockBottom);
    if (dockBottom) {
      selBarEl.style.left = "";
      selBarEl.style.top = "";
      selBarEl.classList.remove("is-below");
    } else {
      const placeBelow = minT < 92;
      const barW = selBarEl.offsetWidth || 260;
      const cx = Math.min(window.innerWidth - barW / 2 - 12, Math.max(barW / 2 + 12, (minL + maxR) / 2));
      selBarEl.style.left = `${cx}px`;
      selBarEl.style.top = placeBelow ? `${maxB + 10}px` : `${minT - 10}px`;
      selBarEl.classList.toggle("is-below", placeBelow);
    }
  };

  let selRaf = 0;
  const scheduleSelUpdate = () => {
    if (selRaf) cancelAnimationFrame(selRaf);
    selRaf = requestAnimationFrame(() => {
      selRaf = 0;
      updateSelBar();
    });
  };
  const onPointerStart = (e: Event) => {
    const inSource = Boolean((e.target as HTMLElement | null)?.closest?.(".col.source"));
    textEl.classList.toggle("is-selecting-source", inSource);
  };
  document.addEventListener("selectionchange", scheduleSelUpdate);
  textEl.addEventListener("mousedown", onPointerStart);
  textEl.addEventListener("touchstart", onPointerStart, { passive: true });
  textEl.addEventListener("mouseup", scheduleSelUpdate);
  textEl.addEventListener("touchend", scheduleSelUpdate, { passive: true });
  selBarEl.addEventListener("mousedown", (e) => e.preventDefault());
  selBarEl.addEventListener("click", async (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-sel-act]");
    if (!btn || !selectedLemmaIds.length) return;
    const ids = [...selectedLemmaIds];
    const act = btn.dataset.selAct!;
    window.getSelection()?.removeAllRanges();
    hideSelBar();
    if (act === "new-known") {
      await applyBulkVocab(
        { readerId, lemmaIds: ids, status: VOCAB_KNOWN, onlyNew: true },
        "No untouched words in selection",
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
      `No untouched words left in ${meta.work.title}`,
      (n) => `Marked ${n} untouched ${n === 1 ? "word" : "words"} in ${meta.work.title} known`,
    );
  });

  // Delegate clicks inside the reading text (words, notes, veil peek, bookmarks, mark-known, copy cite).
  let focusedRowEl: HTMLElement | null = null;
  textEl.addEventListener("click", async (e) => {
    const target = e.target as HTMLElement;

    const wordEl = target.closest<HTMLElement>(".w");
    if (wordEl) {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) return;
      const rowEl = wordEl.closest<HTMLElement>(".row")!;
      focusedRowEl = rowEl;
      const aIds = (wordEl.dataset.a ?? "").split(" ").filter(Boolean).map(Number);
      void inspectWord(
        {
          word: readOriginalText(wordEl),
          cite: rowEl.dataset.cite!,
          tokIdx: Number(wordEl.dataset.t ?? 0),
          analysisIds: aIds,
          el: wordEl,
        },
        true,
        true,
      );
      return;
    }

    const noteBtn = target.closest<HTMLButtonElement>(".note-btn");
    if (noteBtn) {
      const seq = ++lookupSeq;
      const key = noteBtn.dataset.note!;
      const html = await db.call("getNote", { readerId, workSlug: slug, key });
      if (unmounted || seq !== lookupSeq) return;
      scholiaTitle.textContent = "Translator’s note";
      scholiaTitle.removeAttribute("lang");
      scholiaBack.hidden = true;
      scholiaBody.innerHTML = html ? `<div class="wp-note">${html}</div>` : `<p class="wp-empty">Note unavailable.</p>`;
      openScholia();
      return;
    }

    const bmBtn = target.closest<HTMLButtonElement>("[data-bm]");
    if (bmBtn) {
      const cite = bmBtn.dataset.bm!;
      const saved = await db.call("toggleBookmark", { corpusId: readerId, workSlug: slug, cite });
      if (saved) bookmarks.add(cite);
      else bookmarks.delete(cite);
      bmBtn.classList.toggle("is-saved", saved);
      bmBtn.setAttribute("aria-pressed", String(saved));
      bmBtn.textContent = saved ? "★" : "☆";
      toast(saved ? `Bookmarked ${cite}` : `Removed bookmark ${cite}`);
      return;
    }

    const markBtn = target.closest<HTMLButtonElement>("[data-mark-known]");
    if (markBtn) {
      const cite = markBtn.dataset.markKnown!;
      await applyBulkVocab(
        { readerId, workSlug: slug, cite, status: VOCAB_KNOWN, onlyNew: true },
        `No untouched words left in ${cite}`,
        (n) => `Marked ${n} untouched ${n === 1 ? "word" : "words"} in ${cite} known`,
      );
      return;
    }

    const citeLink = target.closest<HTMLAnchorElement>("[data-cite-copy]");
    if (citeLink) {
      e.preventDefault();
      const cite = citeLink.dataset.citeCopy!;
      const url = `${location.origin}${location.pathname}#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(slug)}?cite=${encodeURIComponent(cite)}`;
      navigator.clipboard?.writeText(url).catch(() => {});
      toast(`Copied link to ${formatCite(meta.work, cite)}`);
      return;
    }

    // In Veil mode, clicking a veiled translation toggles peek lock on that passage.
    const trCol = target.closest<HTMLElement>(".col.translation");
    if (trCol && readingMode === "veil") {
      const rowEl = trCol.closest<HTMLElement>(".row");
      if (rowEl) {
        focusedRowEl = rowEl;
        rowEl.classList.toggle("is-peeked");
      }
    }
  });

  // Outline click navigation
  document.getElementById("outline-rail")?.addEventListener("click", (e) => {
    const link = (e.target as HTMLElement).closest<HTMLAnchorElement>("[data-jump-cite]");
    if (!link) return;
    e.preventDefault();
    void jumpToCite(link.dataset.jumpCite!);
    if (window.innerWidth < 1120) setDeskOutline(false);
  });

  // Automatic chunk loading & reading progress tracking
  const nextObs = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) void loadMore("next");
    },
    { rootMargin: "600px 0px" },
  );
  nextObs.observe(loadNextBar);

  let progressTimer: number | null = null;
  let lastSavedCite = "";
  const onScroll = () => {
    if (!selBarEl.hidden) scheduleSelUpdate();
    if (progressTimer !== null) return;
    progressTimer = window.setTimeout(() => {
      progressTimer = null;
      const rows = textEl.querySelectorAll<HTMLElement>(".row");
      let current: HTMLElement | null = null;
      for (const r of rows) {
        const top = r.getBoundingClientRect().top;
        if (top <= 140) current = r;
        else break;
      }
      if (!current) current = rows[0] ?? null;
      if (!current) return;
      focusedRowEl = current;
      const cite = current.dataset.cite!;
      const ord = Number(current.dataset.ord ?? 0);
      if (cite !== lastSavedCite) {
        lastSavedCite = cite;
        void db.call("saveProgress", { corpusId: readerId, workSlug: slug, cite, ord });
        const rec = { corpusId: readerId, workSlug: slug, lastCite: cite, furthestOrd: ord, updatedAt: Date.now() };
        appState.bootInfo.latestProgress = rec;
        appState.bootInfo.recentProgress = [
          rec,
          ...(appState.bootInfo.recentProgress ?? []).filter((p) => !(p.corpusId === readerId && p.workSlug === slug)),
        ].slice(0, 5);
      }
      // Highlight matching outline entry
      const outlineLinks = document.querySelectorAll<HTMLAnchorElement>("#outline-rail [data-jump-ord]");
      let activeLink: HTMLAnchorElement | null = null;
      outlineLinks.forEach((a) => {
        a.classList.remove("is-here");
        if (Number(a.dataset.jumpOrd) <= ord) activeLink = a;
      });
      (activeLink as HTMLAnchorElement | null)?.classList.add("is-here");
    }, 350);
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  // Keyboard ergonomics on the reading desk
  const onDeskKey = (e: KeyboardEvent) => {
    if (document.getElementById("cr-palette-modal") || document.getElementById("cr-storage-modal")) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) {
      return;
    }
    if (e.key === "Escape") {
      if (!selBarEl.hidden) {
        window.getSelection()?.removeAllRanges();
        hideSelBar();
      } else if (scholiaOpen) closeScholia();
      else if (window.innerWidth < 1120 && outlineOpen) setDeskOutline(false);
    } else if (e.key === "k" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const rowEl = focusedRowEl ?? textEl.querySelector<HTMLElement>(".row");
      const cite = rowEl?.dataset.cite;
      if (cite) {
        void applyBulkVocab(
          { readerId, workSlug: slug, cite, status: VOCAB_KNOWN, onlyNew: true },
          `No untouched words left in ${cite}`,
          (n) => `Marked ${n} untouched ${n === 1 ? "word" : "words"} in ${cite} known`,
        );
      }
    } else if (e.key === "o" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (hasOutline) setDeskOutline(!outlineOpen);
    } else if (e.key === "m" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      toggleMarks();
    } else if (e.key === "v" && !e.metaKey && !e.ctrlKey && !e.altKey && hasTranslation) {
      setDeskMode(readingMode === "veil" ? "parallel" : "veil");
      toast(readingMode === "veil" ? "Translation veiled (click or hover to peek)" : "Parallel view");
    } else if (e.key === " " && readingMode === "veil" && focusedRowEl) {
      e.preventDefault();
      focusedRowEl.classList.toggle("is-peeked");
    }
  };
  document.addEventListener("keydown", onDeskKey);

  // Wire top bar & command palette context
  appState.paletteContext = {
    readerId,
    workSlug: slug,
    works: meta.works,
    onJumpWorkCite: (cite) => void jumpToCite(cite),
    onToggleMode: hasTranslation ? setDeskMode : undefined,
    onToggleMarks: toggleMarks,
    onToggleOutline: hasOutline ? () => setDeskOutline(!outlineOpen) : undefined,
  };

  const unwireTopbar = wireTopbar({
    readerId,
    pack,
    onModeChange: setDeskMode,
    onMarksToggle: toggleMarks,
    onOutlineToggle: () => setDeskOutline(!outlineOpen),
    onScriptChange: () => {
      applyDisplayScript(root, readerId, pack);
      if (currentWord) {
        void inspectWord(currentWord, false, false);
      }
    },
  });

  // Scroll to initial target citation if supplied in URL
  if (targetCite) {
    requestAnimationFrame(() => void jumpToCite(targetCite, targetWord, true));
  }

  return () => {
    unmounted = true;
    lookupSeq++;
    unwireTopbar();
    nextObs.disconnect();
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("keydown", onDeskKey);
    document.removeEventListener("selectionchange", scheduleSelUpdate);
    if (selRaf) cancelAnimationFrame(selRaf);
    if (progressTimer !== null) clearTimeout(progressTimer);
  };
}
