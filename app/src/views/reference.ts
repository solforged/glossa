// Glossary, lemma concordance and full-text search in a collection, an edition or a whole language.
import type { LanguagePack } from "../../../src/lang/types";
import { formatCite, lookupCite } from "../../../src/lib/cite";
import { dictionaryHtmlFor } from "../../../src/lib/entry-html";
import { readerHasForms, renderTopbar, wireTopbar } from "../chrome";
import { linkCitations } from "../citations";
import { db } from "../db.client";
import { activeDisplayScript, applyDisplayScript, loadLanguagePack } from "../packs";
import type {
  ConcordanceHit, LexiconRow, NoteEntry, ReferenceScope, SavedCardRecord, SearchArgs, SearchWork, SearchWorkHits,
} from "../protocol";
import { esc, formatDueDate, formSearchExamples, grammarInventoryGroups, renderLemmaReadingHtml, renderVocabStatusBar } from "../render";
import {
  appState, findCatalogReader, findCollectionForWork, go, isCollectionInstalled, languageCrumbs, languageEditions, libraryCrumbs,
  packIdForReader, readerCrumbs, toast, workHash,
} from "../state";
import { buildFtsQuery, highlightSnippet, isRtlLang, nextVocabStatus, scriptLangForText, truncateAtWord, VOCAB_KNOWN, VOCAB_LABELS, VOCAB_LEARNING, VOCAB_NEW, vocabCycleHint, type VocabStatus } from "../study";
import { partialCoverageHtml, wirePartialCoverage } from "./library";
import type { ViewHost } from "../view-host";
import { SIDE_SEP, UNIT_SEP, type PackedSiteMeta } from "../../../src/lib/pack-codec";
import { seriesFor } from "../series";
import { foldTranslation } from "../../../src/lib/search-highlight";
import { textMatcher } from "../reference-query";
import { PACK_CODES } from "../../../src/sites/registry";

function referenceScope(readerId: string, packId: string, params: URLSearchParams): ReferenceScope {
  if (params.get("scope") === "language") {
    const readerIds = languageEditions(packId);
    // A deep link can still open an installed edition while the catalogue is unavailable.
    if (!readerIds.includes(readerId)) readerIds.push(readerId);
    return { readerId, readerIds, collection: "all" };
  }
  return { readerId, collection: params.get("collection") || "all" };
}

function referenceHeader(
  scope: ReferenceScope,
  packId: string,
  pack: LanguagePack,
  site: PackedSiteMeta,
  requireLemmas: boolean,
  /** Search alone can also leave the language for the whole library. */
  wholeLibrary = false,
) {
  const { readerId, readerIds, collection } = scope;
  const language = Boolean(readerIds);
  const current = site.collections.find((c) => c.id === collection);
  const title = language ? pack.name : current?.title ?? site.shortName;
  const crumbs = language ? languageCrumbs(packId, pack.name) : readerCrumbs(readerId, packId, site, pack, current?.id);
  const query = language ? "?scope=language" : current ? `?collection=${encodeURIComponent(current.id)}` : "";
  const coverage = current ? "" : partialCoverageHtml(readerId, { language, requireLemmas });
  const picker = `<label style="min-width:0">Scope
    <select id="sr-col" style="max-width:100%">
      ${wholeLibrary ? `<option value="library">Whole library</option>` : ""}
      <option value="language"${language ? " selected" : ""}>All downloaded ${esc(pack.name)} texts</option>
      <option value="all"${!language && !current ? " selected" : ""}>This edition · ${esc(site.shortName)}</option>
      ${site.collections.map((c) => {
        const installed = isCollectionInstalled(readerId, c.id);
        return `<option value="${esc(c.id)}"${current === c ? " selected" : ""}${installed ? "" : " disabled"}>${esc(c.title)}${installed ? "" : " (not downloaded)"}</option>`;
      }).join("")}
    </select>
  </label>`;
  const editionPrefix = (id: string) => readerIds && readerIds.length > 1
    ? `${esc(findCatalogReader(id)?.shortName ?? id)} · ` : "";
  return { title, crumbs, query, coverage, picker, editionPrefix };
}

function referenceHash(params: URLSearchParams): string {
  return location.hash.split("?")[0] + (params.size ? `?${params}` : "");
}

/**
 * Where a result list was left, kept in its history entry: how much of it was loaded (the works a search had open and
 * their hits, or the concordance page's offset), and the first entry on screen with its height there.
 */
interface ListPlace<T> {
  loaded: T;
  index: number;
  top: number;
}

const keptListPlace = <T>(): ListPlace<T> | undefined => (history.state as { list?: ListPlace<T> } | null)?.list;

/** Keeps a list's place as the reader scrolls and leaves, so that Back returns to it. */
function keepListPlace<T>(list: () => Element | null | undefined, loaded: () => T): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  const path = location.hash.split("?")[0];
  let timer: number | undefined;
  const keep = () => {
    window.clearTimeout(timer);
    const items = list()?.children;
    if (!items?.length || location.hash.split("?")[0] !== path) return;
    const bar = document.querySelector(".topbar")!.getBoundingClientRect().bottom;
    let index = 0;
    while (index < items.length - 1 && items[index]!.getBoundingClientRect().bottom <= bar) index++;
    history.replaceState({ list: { loaded: loaded(), index, top: items[index]!.getBoundingClientRect().top } }, "");
  };
  window.addEventListener("scroll", () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(keep, 200);
  }, { passive: true, signal });
  window.addEventListener("click", keep, { capture: true, signal });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Enter") keep();
  }, { capture: true, signal });
  return () => {
    controller.abort();
    window.clearTimeout(timer);
  };
}

/** Scrolls a list to its kept place, and again once the entries above have settled to their heights. */
function restoreListPlace(list: Element | null | undefined, at: ListPlace<unknown>): void {
  const item = list?.children[at.index];
  if (!item) return;
  const scroll = () => window.scrollBy(0, item.getBoundingClientRect().top - at.top);
  scroll();
  requestAnimationFrame(() => requestAnimationFrame(scroll));
}

function setFilter(params: URLSearchParams, key: string, value: string): void {
  if (value) params.set(key, value);
  else params.delete(key);
  history.replaceState(null, "", referenceHash(params));
}

/** Re-route on a change of scope so the breadcrumbs, navigation and download offer all follow it. */
function wireScope(root: HTMLElement, params: URLSearchParams): void {
  const select = root.querySelector<HTMLSelectElement>("#sr-col")!;
  select.addEventListener("change", () => {
    params.delete("scope");
    params.delete("collection");
    if (select.value === "library") {
      go(`#/search${params.size ? `?${params}` : ""}`);
      return;
    }
    if (select.value === "language") params.set("scope", "language");
    else if (select.value !== "all") params.set("collection", select.value);
    go(referenceHash(params));
  });
}

export async function renderGlossary(host: ViewHost, readerId: string, params: URLSearchParams): Promise<() => void> {
  const { root } = host;
  const packId = packIdForReader(readerId);
  const scope = referenceScope(readerId, packId, params);
  const [home, inventory] = await Promise.all([
    db.call("getReaderHome", { readerId, packId }),
    db.call("getGrammarInventory", { readerId }),
  ]);
  const pack = await loadLanguagePack(packId || home.langCode);

  const header = referenceHeader(scope, packId, pack, home.site, true);
  let query = params.get("q") ?? "";
  let sort: "freq" | "alpha" = params.get("sort") === "alpha" ? "alpha" : "freq";
  const status = params.get("status");
  let statusFilter: "all" | "new" | "learning" | "known" = status === "new" || status === "learning" || status === "known" ? status : "all";
  let offset = 0;
  const pageSize = 80;

  host.commit(`${renderTopbar({
    crumbs: [...header.crumbs, { label: "Glossary" }],
    readerId,
    activeNav: "glossary",
    hasForms: readerHasForms(pack, inventory),
    pack,
  })}
  <main class="folio lexicon-page">
    <header class="folio-head">
      <div class="folio-row">
        <div class="folio-title">
          <h1>Glossary · ${esc(header.title)}</h1>
          <p class="folio-meta" id="lex-summary"></p>
        </div>
        ${home.site.countNote ? `<details class="folio-note"><summary>How counted</summary><p>${home.site.countNote}</p></details>` : ""}
        ${header.coverage}
      </div>
    </header>
    <div class="search-line">
      <input type="search" id="lex-q" value="${esc(query)}" placeholder="Filter by lemma or gloss…" autocomplete="off" spellcheck="false" dir="auto" />
    </div>
    <div class="filter-strip">
      ${header.picker}
      <label>Status
        <select id="lex-status">
          <option value="all">All</option>
          <option value="new">New</option>
          <option value="learning">Learning</option>
          <option value="known">Known</option>
        </select>
      </label>
      <label>Order
        <select id="lex-sort">
          <option value="freq">By frequency</option>
          <option value="alpha">Alphabetical</option>
        </select>
      </label>
      <button class="text-action" type="button" id="lex-mark-page" hidden></button>
    </div>
    <div id="lex-body"></div>
  </main>`);

  document.title = `Glossary · ${header.title}`;
  wireScope(root, params);
  appState.paletteContext = {
    readerId,
    works: home.works.map((w) => ({ slug: w.slug, abbr: w.meta.abbr, title: w.meta.title, english: w.meta.english, levels: w.meta.levels })),
  };

  const bodyEl = document.getElementById("lex-body")!;
  const summaryEl = document.getElementById("lex-summary")!;
  const markPageBtn = document.getElementById("lex-mark-page") as HTMLButtonElement;
  let pageRows: LexiconRow[] = [];
  let lexSeq = 0;
  let unmounted = false;

  const updateMarkPage = () => {
    const count = pageRows.reduce((n, row) => n + Number(row.status === VOCAB_NEW), 0);
    markPageBtn.hidden = count === 0;
    if (count) markPageBtn.textContent = `Mark ${count} new on page known`;
  };

  const load = async (): Promise<void> => {
    if (unmounted) return;
    const seq = ++lexSeq;
    const trimmed = query.trim();
    const page = await db.call("getLexicon", {
      ...scope,
      packId,
      query,
      queryKey: trimmed ? pack.searchKey(trimmed) : "",
      queryFold: trimmed ? pack.fold(trimmed) : "",
      sort,
      statusFilter,
      offset,
      limit: pageSize,
    });
    if (unmounted || seq !== lexSeq) return;
    if (offset > 0 && offset >= page.filtered) {
      offset = Math.max(0, Math.floor((page.filtered - 1) / pageSize) * pageSize);
      return load();
    }
    const filtered = page.filtered === page.total ? "" : `${page.filtered.toLocaleString("en")} of `;
    summaryEl.textContent = `${filtered}${page.total.toLocaleString("en")} lemmas · ${page.totalOccurrences.toLocaleString("en")} occurrences`;
    pageRows = page.rows;
    updateMarkPage();
    if (!page.rows.length) {
      bodyEl.innerHTML = `<p class="muted">No matching lemmas.</p>`;
      return;
    }

    bodyEl.innerHTML = `<div class="table-scroll"><table class="ruled-table">
      <thead>
        <tr>
          <th>Lemma</th>
          <th class="lex-col-class">Class</th>
          <th>Gloss</th>
          <th class="num">Count</th>
          <th class="num">Status</th>
        </tr>
      </thead>
      <tbody>
        ${page.rows.map((r) => {
          const pos = pack.describeMorph(r.morph).pos;
          return `<tr>
            <td><a href="#/${encodeURIComponent(r.readerId)}/lemma/${r.id}${header.query}" lang="${esc(pack.code)}">${esc(r.lemma)}</a><span class="lex-pos-sub">${esc(pos)}</span></td>
            <td class="lex-col-class muted" style="font-style:italic">${esc(pos)}</td>
            <td>${esc(r.gloss)}</td>
            <td class="num">${r.count.toLocaleString("en")}</td>
            <td class="num">
              <button class="text-action${r.status === 0 ? " muted-action" : ""}" type="button"
                data-cycle-lemma="${esc(r.lemma)}" data-cycle-hom="${esc(r.homograph)}" data-cycle-status="${r.status}"
                data-has-cards="${r.hasCards}" title="${vocabCycleHint(r.status, r.hasCards)}">${VOCAB_LABELS[r.status]}</button>
            </td>
          </tr>`;
        }).join("")}
      </tbody>
    </table></div>
    <div class="work-foot">
      <span>${offset > 0 ? `<button class="text-action" type="button" id="lex-prev">← Previous</button>` : ""}</span>
      <span class="ui-text muted">${offset + 1}–${Math.min(offset + pageSize, page.filtered)} of ${page.filtered}</span>
      <span>${offset + pageSize < page.filtered ? `<button class="text-action" type="button" id="lex-next">Next →</button>` : ""}</span>
    </div>`;

    applyDisplayScript(bodyEl, readerId, pack);
    bodyEl.querySelector("#lex-prev")?.addEventListener("click", () => {
      offset = Math.max(0, offset - pageSize);
      void load();
      window.scrollTo(0, 0);
    });
    bodyEl.querySelector("#lex-next")?.addEventListener("click", () => {
      offset += pageSize;
      void load();
      window.scrollTo(0, 0);
    });
  };

  bodyEl.addEventListener("click", async (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-cycle-lemma]");
    if (!btn) return;
    const hasCards = btn.dataset.hasCards === "true";
    const next = nextVocabStatus(Number(btn.dataset.cycleStatus) as VocabStatus, hasCards);
    const res = await db.call("setVocabStatus", {
      lang: home.langCode,
      lemma: btn.dataset.cycleLemma!,
      homograph: btn.dataset.cycleHom!,
      status: next,
    });
    // Known takes the word's cards out of review.
    appState.bootInfo.dueReviewCount = res.dueReviewCount;
    window.dispatchEvent(new Event("glossa:review-updated"));
    if (!btn.isConnected) return;
    if (statusFilter !== "all") return load();
    const row = pageRows.find((r) => r.lemma === btn.dataset.cycleLemma && r.homograph === btn.dataset.cycleHom)!;
    row.status = next;
    btn.dataset.cycleStatus = String(next);
    btn.textContent = VOCAB_LABELS[next];
    btn.title = vocabCycleHint(next, hasCards);
    btn.classList.toggle("muted-action", next === VOCAB_NEW);
    updateMarkPage();
  });

  let debounce: number | null = null;
  document.getElementById("lex-q")?.addEventListener("input", (e) => {
    query = (e.target as HTMLInputElement).value;
    offset = 0;
    setFilter(params, "q", query.trim());
    if (debounce !== null) clearTimeout(debounce);
    debounce = window.setTimeout(() => void load(), 120);
  });
  const statusSelect = root.querySelector<HTMLSelectElement>("#lex-status")!;
  statusSelect.value = statusFilter;
  statusSelect.addEventListener("change", () => {
    statusFilter = statusSelect.value as typeof statusFilter;
    setFilter(params, "status", statusFilter === "all" ? "" : statusFilter);
    offset = 0;
    void load();
  });
  const sortSelect = root.querySelector<HTMLSelectElement>("#lex-sort")!;
  sortSelect.value = sort;
  sortSelect.addEventListener("change", () => {
    sort = sortSelect.value as typeof sort;
    setFilter(params, "sort", sort === "freq" ? "" : sort);
    offset = 0;
    void load();
  });

  markPageBtn.addEventListener("click", async () => {
    const batches = Map.groupBy(pageRows.filter((r) => r.status === VOCAB_NEW), (r) => r.readerId);
    const undo = new Map<string, { lemmaId: number; status: VocabStatus }[]>();
    let marked = 0;
    for (const [owner, rows] of batches) {
      const { changes, dueReviewCount } = await db.call("bulkSetVocabStatus", {
        readerId: owner, lemmaIds: rows.map((r) => r.id), status: VOCAB_KNOWN, onlyNew: true,
      });
      appState.bootInfo.dueReviewCount = dueReviewCount;
      if (!changes.length) continue;
      marked += changes.length;
      undo.set(owner, changes.map((c) => ({ lemmaId: c.lemmaId, status: c.prevStatus })));
    }
    if (!marked) return;
    window.dispatchEvent(new Event("glossa:review-updated"));
    await load();
    toast(`Marked ${marked} ${marked === 1 ? "lemma" : "lemmas"} known`, {
      actionLabel: "Undo",
      onAction: async () => {
        for (const [owner, restore] of undo) {
          const undone = await db.call("bulkSetVocabStatus", { readerId: owner, restore });
          appState.bootInfo.dueReviewCount = undone.dueReviewCount;
        }
        window.dispatchEvent(new Event("glossa:review-updated"));
        await load();
        toast("Undid vocabulary change");
      },
    });
  });

  await load();
  wirePartialCoverage(root, readerId);
  const unwire = wireTopbar({ readerId, pack, onScriptChange: () => applyDisplayScript(bodyEl, readerId, pack) });
  return () => {
    unmounted = true;
    unwire();
    if (debounce !== null) clearTimeout(debounce);
  };
}

/** A word in this many works or fewer shows them all; one in more, its collections. */
const OPEN_WORKS_UP_TO = 12;

export async function renderLemmaDetail(host: ViewHost, readerId: string, lemmaId: number, params: URLSearchParams): Promise<() => void> {
  const { root } = host;
  const packId = packIdForReader(readerId);
  const scope = referenceScope(readerId, packId, params);
  const kept = keptListPlace<number>();
  let concOffset = kept?.loaded ?? 0;
  const concLimit = 60;
  /** The one work the concordance is confined to, as "readerId/slug"; "" for all of them. */
  let work = params.get("work") ?? "";
  const concordanceArgs = () => {
    const [edition, slug] = work.split("/");
    return { ...scope, packId, lemmaId, concOffset, concLimit, ...(slug ? { work: { readerId: edition!, slug } } : {}) };
  };
  const [data, inventory] = await Promise.all([
    db.call("getLemmaDetail", concordanceArgs()),
    db.call("getGrammarInventory", { readerId }),
  ]);
  const pack = await loadLanguagePack(packId || data.langCode);
  const header = referenceHeader(scope, packId, pack, data.site, true);
  const morphLabel = pack.describeMorph(data.lemma.morph);
  const lemmaReadingHtml = renderLemmaReadingHtml(pack, data.lemma.lemma, data.dict ?? undefined, pack.dir === "rtl" || isRtlLang(pack.code));

  const partsMap = new Map(Object.entries(data.partDicts).map(([k, v]) => [k, v ?? undefined]));
  const dictHtml = dictionaryHtmlFor(pack, data.dict ?? undefined, {
    lemma: data.lemma.lemma,
    morph: data.lemma.morph,
    collection: scope.collection === "all" ? undefined : scope.collection,
    parts: partsMap,
    properNoun: data.lemma.upos === "PROPN",
    fullTitles: true,
    citeHref: (w, c, r = readerId) => `#/${encodeURIComponent(r)}/read/${encodeURIComponent(w)}?cite=${encodeURIComponent(c)}`,
  });

  const paradigmsHtml = pack.tables && data.paradigms.length
    ? `<section style="margin-top:2rem;padding-top:1.2rem;border-top:1px solid var(--border)">
        <p class="lang-heading">${esc(pack.tables.heading(data.paradigms[0]!.kind))}</p>
        ${data.paradigms.map((p, i) => pack.tables!.html(p, { id: `lemma-para-${i}`, counts: true })).join("")}
      </section>`
    : "";

  // The works the word occurs in, by collection; choosing one confines the concordance to it.
  const workKey = (w: { readerId: string; slug: string }) => `${w.readerId}/${w.slug}`;
  const workItem = (w: (typeof data.byWork)[number]): string => {
    const book = seriesFor(w.readerId, w.slug)?.unit === "book"
      ? findCatalogReader(w.readerId)?.works.find((work) => work.slug === w.slug)?.abbr : undefined;
    const lang = scriptLangForText(w.title, pack.code);
    return `<li><button type="button" class="text-action" data-work="${esc(workKey(w))}" aria-pressed="${work === workKey(w)}" title="${esc(w.title)}">
      <bdi${lang ? ` lang="${esc(lang)}"` : ""}>${esc(book ?? w.title)}</bdi> <span class="lemma-n">${w.count.toLocaleString("en")}</span></button></li>`;
  };
  const collections = Map.groupBy(data.byWork, (w) =>
    `${w.readerId}/${findCollectionForWork(findCatalogReader(w.readerId), w.slug)?.id ?? ""}`);
  const worksHtml = data.byWork.length < 2 ? "" : [...collections.values()].map((works) => {
    const { readerId: edition, slug } = works[0]!;
    const reader = findCatalogReader(edition);
    const title = findCollectionForWork(reader, slug)?.title ?? reader?.shortName ?? edition;
    const open = data.byWork.length <= OPEN_WORKS_UP_TO || works.some((w) => workKey(w) === work);
    return `<details class="lemma-collection"${open ? " open" : ""}>
      <summary>${header.editionPrefix(edition)}${esc(title)}
        <span class="lemma-n">${counted(works.reduce((n, w) => n + w.count, 0), "occurrence")} in ${counted(works.length, "work")}</span></summary>
      <ul class="lemma-works">${works.map(workItem).join("")}</ul>
    </details>`;
  }).join("");

  host.commit(`${renderTopbar({
    crumbs: [
      ...header.crumbs,
      { label: "Glossary", href: `#/${encodeURIComponent(readerId)}/glossary${header.query}` },
      { label: data.lemma.lemma },
    ],
    readerId,
    activeNav: "glossary",
    hasForms: readerHasForms(pack, inventory),
    pack,
  })}
  <main class="folio lemma-page">
    <header class="folio-head">
      <div class="folio-row">
        <div class="folio-title">
          <h1 lang="${esc(pack.code)}">${esc(data.lemma.lemma)}</h1>
        </div>
        <p class="folio-sub">${lemmaReadingHtml ? `${lemmaReadingHtml} · ` : ""}${esc(morphLabel.pos)}${data.lemma.gloss ? ` — ${esc(data.lemma.gloss)}` : ""}</p>
        <p class="folio-meta"><button type="button" class="text-action" id="conc-jump">${counted(data.lemma.count, "occurrence")} ↓</button>${data.vocab.lookups ? ` · looked up ${data.vocab.lookups}×` : ""}</p>
        <div class="wp-learn-bar">
          ${renderVocabStatusBar(data.langCode, data.lemma.lemma, data.lemma.homograph, data.lemma.id, data.vocab.status, data.cards.length > 0)}
          <span id="lemma-save-slot"></span>
        </div>
        ${header.coverage}
      </div>
    </header>

    <section class="dict">${dictHtml}</section>
    ${paradigmsHtml}
    <div id="lemma-cards-wrap"></div>

    <section style="margin-top:2.2rem;padding-top:1.2rem;border-top:1px solid var(--border)">
      <div class="filter-strip">
        <span class="lang-heading" id="conc-heading"></span>
        ${header.picker}
      </div>
      <div id="conc-works">${worksHtml}</div>
      <p class="ui-text" id="conc-filter" hidden></p>
      <div id="conc-wrap"></div>
    </section>
  </main>`);

  document.title = `${data.lemma.lemma} · ${header.title}`;
  appState.paletteContext = { readerId };
  wireScope(root, params);
  linkCitations(root, readerId, pack.code);

  const concWrap = document.getElementById("conc-wrap")!;
  const concHeading = document.getElementById("conc-heading")!;
  const concFilter = document.getElementById("conc-filter")!;
  const worksEl = document.getElementById("conc-works")!;
  const cardsWrap = document.getElementById("lemma-cards-wrap")!;
  const saveSlot = document.getElementById("lemma-save-slot")!;
  const savedCards: SavedCardRecord[] = [...data.cards];
  const firstHit = data.concordance[0] ?? null;
  let currentHits = data.concordance;
  let currentTotal = data.totalPostings;
  let concSeq = 0;
  let unmounted = false;

  const isHitSaved = (h: ConcordanceHit) =>
    savedCards.some((c) => c.placed && c.corpusId === h.readerId && c.kind === "word" && c.workSlug === h.workSlug && c.cite === h.rowCite && c.tokIdx === h.tokIdx);

  const cardWorkLabel = (c: SavedCardRecord): string => {
    if (c.corpusId === readerId) {
      const local = data.byWork.find((w) => w.readerId === c.corpusId && w.slug === c.workSlug);
      if (local) return local.title;
    }
    const reader = findCatalogReader(c.corpusId);
    const work = reader?.works.find((w) => w.slug === c.workSlug);
    if (reader && work) return c.corpusId === readerId ? work.title : `${reader.shortName} · ${work.title}`;
    return c.corpusId === readerId ? c.workSlug : `${c.corpusId} · ${c.workSlug}`;
  };

  const renderSavedCards = () => {
    // A word with a card is not New; the pill is only for words with none.
    root.querySelector<HTMLElement>('.vocab-pills [data-set-status="0"]')!.hidden = savedCards.length > 0;
    if (!savedCards.length && firstHit) {
      saveSlot.innerHTML = `<button class="card-save-btn" type="button" id="lemma-save-first" title="Save the first concordance passage as a review card">Save from first passage</button>`;
      saveSlot.querySelector<HTMLButtonElement>("#lemma-save-first")?.addEventListener("click", (e) => {
        void saveConcordanceCard(firstHit, e.currentTarget as HTMLButtonElement);
      });
    } else if (savedCards.length) {
      saveSlot.innerHTML = `<button class="card-save-btn is-saved" type="button" id="lemma-jump-cards">✓ ${savedCards.length} saved</button>`;
      saveSlot.querySelector("#lemma-jump-cards")?.addEventListener("click", () => {
        cardsWrap.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } else {
      saveSlot.innerHTML = "";
    }
    if (!savedCards.length) {
      cardsWrap.innerHTML = "";
      return;
    }
    const now = Date.now();
    cardsWrap.innerHTML = `<section style="margin-top:2rem;padding-top:1.2rem;border-top:1px solid var(--border)">
      <p class="lang-heading">Saved cards (${savedCards.length})</p>
      <ul class="conc-list">
        ${savedCards.map((c) => {
          const href = `#/${encodeURIComponent(c.corpusId)}/read/${encodeURIComponent(c.workSlug)}?cite=${encodeURIComponent(c.cite)}`;
          const due = c.dueAt === null || c.dueAt <= now ? "due now" : `due ${formatDueDate(c.dueAt, now)}`;
          const note = c.userNote ? truncateAtWord(c.userNote, 120, 1) : null;
          return `<li class="lemma-card-item">
            <span class="mw-kind">${c.kind === "form" ? "Form" : "Word"}</span>
            <a class="conc-cite" href="${href}">${esc(cardWorkLabel(c))} · ${esc(c.cite)}</a>
            <span class="passage-stats passage-due">${due}</span>
            ${note ? `<span class="lemma-card-note muted" dir="auto">${esc(note.text)}${note.truncated ? "…" : ""}</span>` : ""}
          </li>`;
        }).join("")}
      </ul>
    </section>`;
  };

  const loadPage = async (nextOffset: number) => {
    const seq = ++concSeq;
    try {
      const next = await db.call("getLemmaDetail", { ...concordanceArgs(), concOffset: nextOffset });
      if (unmounted || seq !== concSeq) return;
      concOffset = nextOffset;
      renderConcordance(next.concordance, next.totalPostings);
    } catch (err) {
      if (!unmounted && seq === concSeq) {
        toast(`Could not load concordance: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  };

  const renderConcordance = (hits: typeof data.concordance, total: number) => {
    currentHits = hits;
    currentTotal = total;
    concHeading.textContent = `Concordance (${total.toLocaleString("en")})`;
    const chosen = data.byWork.find((w) => workKey(w) === work);
    concFilter.hidden = !chosen;
    concFilter.innerHTML = chosen
      ? `In <bdi>${esc(chosen.title)}</bdi> · <button type="button" class="text-action" data-work="">All works</button>`
      : "";
    for (const button of worksEl.querySelectorAll<HTMLButtonElement>("[data-work]")) {
      button.setAttribute("aria-pressed", String(button.dataset.work === work));
    }
    if (!total) {
      concWrap.innerHTML = `<p class="muted">No occurrences in ${esc(header.title)}.</p>`;
      return;
    }
    concWrap.innerHTML = `<ul class="conc-list">
      ${hits.map((h, i) => {
        const citeLabel = formatCite({ slug: h.workSlug, abbr: h.workAbbr, levels: h.workLevels }, h.excerpt.cite);
        const href = `#/${encodeURIComponent(h.readerId)}/read/${encodeURIComponent(h.workSlug)}?cite=${encodeURIComponent(h.excerpt.cite)}&w=${encodeURIComponent(h.excerpt.match)}`;
        const saved = isHitSaved(h);
        return `<li class="conc-item">
          <a class="conc-cite" href="${href}">${header.editionPrefix(h.readerId)}${esc(citeLabel)}${h.probable ? " ?" : ""}</a>
          <span class="conc-text" lang="${esc(pack.code)}"${pack.dir ? ` dir="${pack.dir}"` : ""}>${esc(h.excerpt.before)}<strong>${esc(h.excerpt.match)}</strong>${esc(h.excerpt.after)}</span>
          <button class="text-action${saved ? "" : " muted-action"} conc-save-btn" type="button" data-conc-save="${i}" aria-pressed="${saved}"${saved ? " disabled" : ""}>${saved ? "Saved" : "Save card"}</button>
        </li>`;
      }).join("")}
    </ul>
    ${total > concLimit
      ? `<div class="work-foot">
          <span>${concOffset > 0 ? `<button class="text-action" type="button" id="conc-prev">← Earlier</button>` : ""}</span>
          <span class="ui-text muted">${concOffset + 1}–${Math.min(concOffset + concLimit, total)} of ${total}</span>
          <span>${concOffset + concLimit < total ? `<button class="text-action" type="button" id="conc-next">More →</button>` : ""}</span>
        </div>`
      : ""}`;
    applyDisplayScript(concWrap, readerId, pack);
    concWrap.querySelector("#conc-prev")?.addEventListener("click", () => void loadPage(Math.max(0, concOffset - concLimit)));
    concWrap.querySelector("#conc-next")?.addEventListener("click", () => void loadPage(concOffset + concLimit));
  };

  const saveConcordanceCard = async (hit: ConcordanceHit, btn: HTMLButtonElement) => {
    if (isHitSaved(hit) || btn.disabled) return;
    btn.disabled = true;
    try {
      const res = await db.call("saveCard", {
        lang: data.langCode,
        lemma: data.lemma.lemma,
        homograph: data.lemma.homograph,
        corpusId: hit.readerId,
        workSlug: hit.workSlug,
        cite: hit.rowCite,
        tokIdx: hit.tokIdx,
        kind: "word",
        morphUd: hit.morph || null,
      });
      if (unmounted) return;
      appState.bootInfo.dueReviewCount = res.dueReviewCount;
      window.dispatchEvent(new Event("glossa:review-updated"));
      if (!savedCards.some((c) => c.id === res.card.id)) savedCards.unshift(res.card);
      const promoted = data.vocab.status === VOCAB_NEW;
      if (promoted) {
        data.vocab.status = VOCAB_LEARNING;
        root.querySelectorAll<HTMLButtonElement>(".vocab-pills [data-set-status]").forEach((b) => {
          b.setAttribute("aria-pressed", String(Number(b.dataset.setStatus) === VOCAB_LEARNING));
        });
      }
      renderSavedCards();
      renderConcordance(currentHits, currentTotal);
      toast(promoted ? "Saved to review · marked Learning" : "Saved to review");
    } catch (err) {
      btn.disabled = false;
      toast(`Could not save card: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  concWrap.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-conc-save]");
    if (!btn) return;
    const hit = currentHits[Number(btn.dataset.concSave)];
    if (hit) void saveConcordanceCard(hit, btn);
  });

  const chooseWork = (e: Event) => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-work]");
    if (!button) return;
    work = button.dataset.work === work ? "" : button.dataset.work!;
    setFilter(params, "work", work);
    void loadPage(0).then(() => {
      if (!unmounted) concHeading.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  };
  worksEl.addEventListener("click", chooseWork);
  concFilter.addEventListener("click", chooseWork);
  // The dictionary comes first and can run long.
  document.getElementById("conc-jump")!.addEventListener("click", () => concHeading.scrollIntoView({ behavior: "smooth" }));

  renderSavedCards();
  renderConcordance(data.concordance, data.totalPostings);
  applyDisplayScript(root, readerId, pack);
  const concList = () => concWrap.querySelector(".conc-list");
  if (kept) restoreListPlace(concList(), kept);
  const unkeep = keepListPlace(concList, () => concOffset);

  root.querySelector(".vocab-pills")?.addEventListener("click", async (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-set-status]");
    if (!btn) return;
    const status = Number(btn.dataset.setStatus) as VocabStatus;
    const res = await db.call("setVocabStatus", { lang: data.langCode, lemma: data.lemma.lemma, homograph: data.lemma.homograph, status });
    appState.bootInfo.dueReviewCount = res.dueReviewCount;
    window.dispatchEvent(new Event("glossa:review-updated"));
    if (unmounted) return;
    data.vocab.status = status;
    root.querySelectorAll<HTMLButtonElement>(".vocab-pills [data-set-status]").forEach((b) => {
      b.setAttribute("aria-pressed", String(Number(b.dataset.setStatus) === status));
    });
  });

  wirePartialCoverage(root, readerId);
  const unwire = wireTopbar({ readerId, pack, onScriptChange: () => applyDisplayScript(root, readerId, pack) });
  return () => {
    unmounted = true;
    unkeep();
    unwire();
  };
}

/** Hits a work opens with, and how many More adds. */
const HITS_PER_PAGE = 20;
/** Up to this many matches in all, every work opens by itself. */
const OPEN_ALL_UP_TO = 30;

/** Where a search looks and what stands above its results: an edition or language, or the whole library. */
interface SearchPage {
  title: string;
  topbar: Parameters<typeof renderTopbar>[0];
  /** The databases asked, smallest first, so that one large edition does not hold up the rest. */
  targets: Pick<SearchArgs, "readerId" | "collection">[];
  /** Whose notes are searched; all of them across the whole library. */
  noteReaderIds?: string[];
  /** Results can come from more than one edition, so each work says which. */
  severalEditions: boolean;
  /** What an edition's page says of its downloads, beside the title. */
  coverage: string;
  /** What the library's page says it searches, under the title. */
  reach: string;
  picker: string;
  wirePicker: () => void;
  srcOption: string;
  trOption: string;
  extras: string;
  placeholder: string;
}

const editionName = (readerId: string): string => findCatalogReader(readerId)?.shortName ?? readerId;

function smallestFirst(readerIds: readonly string[]): string[] {
  const bytes = new Map(appState.bootInfo.installed.filter((p) => p.kind === "corpus").map((p) => [p.packId, p.bytes]));
  return [...readerIds].sort((a, b) => (bytes.get(a) ?? 0) - (bytes.get(b) ?? 0));
}

function libraryPage(root: HTMLElement, params: URLSearchParams): SearchPage {
  const installed = appState.bootInfo.installed.filter((p) => p.kind === "corpus").map((p) => p.packId);
  // One option for each language on the device, in the catalog's order.
  const languages = new Map<string, string>();
  for (const reader of appState.catalog?.readers ?? []) {
    if (installed.includes(reader.id) && !languages.has(reader.pack)) {
      languages.set(reader.pack, appState.catalog!.languages[reader.pack]?.name ?? reader.language);
    }
  }
  const options = [...languages].map(([packId, name]) =>
    `<option value="${esc(`#/${encodeURIComponent(languageEditions(packId)[0]!)}/search?scope=language`)}">All downloaded ${esc(name)} texts</option>`);
  return {
    title: "Whole library",
    topbar: { crumbs: [...libraryCrumbs(), { label: "Search" }] },
    targets: smallestFirst(installed).map((readerId) => ({ readerId, collection: "all" })),
    severalEditions: true,
    coverage: "",
    reach: `<p class="sr-reach ui-text muted">${installed.length
      ? `In the texts on this device: ${esc(installed.map(editionName).join(", "))}.`
      : "No text is on this device yet."} <a href="#/">Download more in the Library</a></p>`,
    picker: `<label style="min-width:0">Scope
      <select id="sr-col" style="max-width:100%"><option value="library" selected>Whole library</option>${options.join("")}</select>
    </label>`,
    wirePicker: () => {
      const select = root.querySelector<HTMLSelectElement>("#sr-col")!;
      select.addEventListener("change", () => go(`${select.value}${params.size ? `&${params}` : ""}`));
    },
    srcOption: "Originals only",
    trOption: "Translations only",
    extras: "",
    placeholder: "Search every downloaded text and its footnotes…",
  };
}

async function editionPage(root: HTMLElement, readerId: string, params: URLSearchParams): Promise<SearchPage> {
  const packId = packIdForReader(readerId);
  const scope = referenceScope(readerId, packId, params);
  const [home, inventory] = await Promise.all([
    db.call("getReaderHome", { readerId, packId }),
    db.call("getGrammarInventory", { readerId }),
  ]);
  const pack = await loadLanguagePack(packId || home.langCode);
  // Readers without morphology (no grammar to choose) get no forms link.
  const formExamples = formSearchExamples(grammarInventoryGroups(inventory, pack));
  const header = referenceHeader(scope, packId, pack, home.site, false, true);
  const readerIds = scope.readerIds ?? [readerId];
  appState.paletteContext = {
    readerId,
    works: home.works.map((w) => ({ slug: w.slug, abbr: w.meta.abbr, title: w.meta.title, english: w.meta.english, levels: w.meta.levels })),
  };
  return {
    title: header.title,
    topbar: {
      crumbs: [...header.crumbs, { label: "Search" }],
      readerId,
      activeNav: "search",
      hasForms: readerHasForms(pack, inventory),
      pack,
    },
    targets: smallestFirst(readerIds).map((id) => ({ readerId: id, collection: scope.collection })),
    noteReaderIds: readerIds,
    severalEditions: readerIds.length > 1,
    coverage: header.coverage,
    reach: "",
    picker: header.picker,
    wirePicker: () => wireScope(root, params),
    srcOption: `${home.langName} only`,
    trOption: "Facing text only",
    extras: `${home.site.searchHint ? `<details class="folio-note"><summary>Search tips</summary><p>${home.site.searchHint}</p></details>` : ""}
      ${formExamples.length ? `<a href="#/${encodeURIComponent(readerId)}/forms${header.query}" title="${formExamples.map((f) => `every ${esc(f)}`).join(", ")}">Search by grammatical form</a>` : ""}`,
    placeholder: home.site.searchPlaceholder || "Search source or translation…",
  };
}

/** A work with matches: its heading in the results, and the hits under it once it is opened. */
interface SearchGroup {
  readerId: string;
  work: SearchWork;
  total: number;
  /** The search that found it, which its further pages repeat. */
  search: Pick<SearchArgs, "query" | "side">;
  el: HTMLLIElement;
  hits: SearchWorkHits["hits"];
  /** What the hits are marked and labeled by; unset until the first page answers. */
  page?: Omit<SearchWorkHits, "hits">;
  loading?: Promise<void>;
}

/** What Back restores of a search: each open work and how many of its hits it showed. */
type OpenGroups = [key: string, shown: number][];

const groupKey = (group: SearchGroup): string => `${group.readerId}/${group.work.slug}`;

const counted = (n: number, one: string): string => `${n.toLocaleString("en")} ${one}${n === 1 ? "" : "s"}`;

const snippetLabel = (label: string): string => `<span class="sr-label" lang="en">${esc(label)}</span>`;

/** Search of one edition or language, or with no `readerId` of the whole library. */
export async function renderSearch(host: ViewHost, readerId: string | null, params: URLSearchParams): Promise<() => void> {
  const { root } = host;
  if (readerId === null) appState.paletteContext = {};
  const page = readerId === null ? libraryPage(root, params) : await editionPage(root, readerId, params);
  let rawQuery = params.get("q") ?? "";
  const kept = keptListPlace<OpenGroups>();
  const side = params.get("side");
  let sideFilter: SearchArgs["side"] = side === "src" || side === "tr" ? side : "all";

  host.commit(`${renderTopbar(page.topbar)}
  <main class="folio wide search-page">
    <header class="folio-head search-head">
      <div class="folio-row">
        <div class="folio-title">
          <h1>Search · ${esc(page.title)}</h1>
          <p class="folio-meta" id="sr-count" role="status"></p>
        </div>
        ${page.coverage}
      </div>
      ${page.reach}
      <div class="search-line">
        <input type="search" id="sr-q" value="${esc(rawQuery)}" placeholder="${esc(page.placeholder)}" aria-label="Search" aria-describedby="sr-rule" autocomplete="off" spellcheck="false" dir="auto" />
      </div>
      <p class="ui-text muted" id="sr-rule">Whole words; end one with * to find words beginning with it. Accents you type must match.</p>
      <div class="folio-row filter-strip">
        <label>Search in
          <select id="sr-side">
            <option value="all">Everything</option>
            <option value="src">${esc(page.srcOption)}</option>
            <option value="tr">${esc(page.trOption)}</option>
          </select>
        </label>
        ${page.picker}
        ${page.extras}
      </div>
    </header>
    <section class="sr-goto" id="sr-goto" aria-label="Go to a passage" hidden></section>
    <section class="sr-saved" id="sr-saved" aria-labelledby="sr-saved-head" hidden></section>
    <ul class="sr-groups" id="sr-list"></ul>
    <p class="muted" id="sr-none" hidden></p>
  </main>`);

  document.title = `Search · ${page.title}`;
  page.wirePicker();

  const inputEl = document.getElementById("sr-q") as HTMLInputElement;
  const countEl = document.getElementById("sr-count")!;
  const gotoEl = document.getElementById("sr-goto")!;
  const savedEl = document.getElementById("sr-saved")!;
  const listEl = document.getElementById("sr-list")!;
  const noneEl = document.getElementById("sr-none")!;
  let groups: SearchGroup[] = [];
  let groupSeq = 0;
  let searchSeq = 0;
  let unmounted = false;

  // Only offer expansion when the facing passage actually exceeds two rendered lines.
  const previews = new ResizeObserver((entries) => {
    const changes: HTMLButtonElement[] = [];
    for (const { target } of entries) {
      const button = target.nextElementSibling as HTMLButtonElement;
      if (button.getAttribute("aria-expanded") === "true") continue;
      const fits = target.scrollHeight <= target.clientHeight;
      if (button.hidden !== fits) changes.push(button);
    }
    for (const button of changes) button.hidden = !button.hidden;
  });

  const hitHtml = (group: SearchGroup, pack: LanguagePack, hit: SearchWorkHits["hits"][number], index: number): string => {
    const { readerId: edition, work, search } = group;
    const shown = group.page!;
    const context = Math.max(100, search.query.length + 40);
    const cite = hit.cite === "t" ? "Title" : formatCite({ slug: work.slug, abbr: shown.workAbbr, levels: shown.workLevels }, hit.cite);
    const passage = `#/${encodeURIComponent(edition)}/read/${encodeURIComponent(work.slug)}?cite=${encodeURIComponent(hit.cite)}`;
    const top = (href: string) => `<div class="passage-top"><a class="passage-cite" href="${href}">${esc(cite)}</a></div>`;

    if ("note" in hit) {
      const html = highlightSnippet(hit.note.text, shown.typed, undefined, context * 2);
      return `<li class="passage-item">
        ${top(`${passage}&note=${encodeURIComponent(hit.note.key)}`)}
        ${snippetLabel("Footnote")}<p class="passage-tr" lang="${esc(hit.note.lang ?? "en")}">${html}</p>
      </li>`;
    }

    const srcAttrs = `lang="${esc(pack.code)}"${pack.dir ? ` dir="${pack.dir}"` : ""}`;
    const wholeWords = Boolean(activeDisplayScript(edition, pack));
    const srcHtml = search.side === "tr" ? ""
      : highlightSnippet(hit.srcText, shown.typed, pack, context, wholeWords, new Set(hit.marks));
    const trHtml = hit.trText && search.side !== "src" ? highlightSnippet(hit.trText, shown.typed, undefined, context) : "";
    const { trSide } = shown;
    const detectedTr = hit.trText ? scriptLangForText(hit.trText, trSide?.lang) : "";
    const trLang = !trSide?.lang || (detectedTr && trSide.lang.toLowerCase().split("-")[0] === "en") ? detectedTr : trSide.lang;
    const trRtl = trSide?.dir === "rtl" || isRtlLang(trLang);
    const trAttrs = `${trLang ? `lang="${esc(trLang)}"` : ""}${trRtl ? ' dir="rtl" style="font-style:normal"' : ""}`;
    const srcLabel = shown.srcLabel ?? "Original";
    const trLabel = trSide?.label ?? "Translation";

    // The highlighter escapes passage text, so only an actual hit can produce a mark.
    const srcHit = srcHtml.includes("<mark>");
    const trHit = trHtml.includes("<mark>");
    const trFirst = search.side === "tr" || (trHit && !srcHit);
    let pair = trFirst
      ? `${snippetLabel(trLabel)}<p class="passage-tr" ${trAttrs}>${trHtml}</p>`
      : `${snippetLabel(srcLabel)}<p class="passage-src" ${srcAttrs}>${srcHtml}</p>`;
    if (srcHit && trHit) {
      pair += `${snippetLabel(trLabel)}<p class="passage-tr" ${trAttrs}>${trHtml}</p>`;
    } else if (hit.trText && hit.srcText) {
      const id = `${group.el.dataset.id}-other-${index}`;
      const label = esc(trFirst ? srcLabel : trLabel);
      const text = (trFirst ? hit.srcText : hit.trText).replaceAll(SIDE_SEP, " ").replaceAll(UNIT_SEP, " ");
      pair += `<p id="${id}" class="${trFirst ? "passage-src" : "passage-tr"} sr-other" ${trFirst ? srcAttrs : trAttrs}>${esc(text)}</p>
        <button type="button" class="text-action sr-toggle" aria-expanded="false" aria-controls="${id}" data-label="${label}" hidden>Show full ${label}</button>`;
    }
    const word = hit.word ? `&w=${encodeURIComponent(hit.word)}` : "";
    return `<li class="passage-item">${top(passage + word)}${pair}</li>`;
  };

  /** Writes a work's hits from `from` on under its heading, and what is still to come. */
  const appendHits = (group: SearchGroup, pack: LanguagePack, from: number) => {
    const tmp = document.createElement("ul");
    tmp.innerHTML = group.hits.slice(from).map((hit, i) => hitHtml(group, pack, hit, from + i)).join("");
    applyDisplayScript(tmp, group.readerId, pack);
    for (const preview of tmp.querySelectorAll(".sr-other")) previews.observe(preview);
    group.el.querySelector(".passage-list")!.append(...tmp.children);
    const more = group.el.querySelector<HTMLButtonElement>(".sr-more")!;
    more.hidden = group.hits.length >= group.total;
    more.textContent = `More · ${group.hits.length.toLocaleString("en")} of ${group.total.toLocaleString("en")}`;
  };

  const loadHits = (group: SearchGroup, limit: number): Promise<void> => group.loading ??= (async () => {
    const [{ hits, ...shown }, pack] = await Promise.all([
      db.call("searchWork", { ...group.search, readerId: group.readerId, workSlug: group.work.slug, offset: group.hits.length, limit }),
      loadLanguagePack(packIdForReader(group.readerId)),
    ]);
    // A newer search has taken this work off the page.
    if (unmounted || !group.el.isConnected) return;
    const from = group.hits.length;
    group.page = shown;
    group.hits.push(...hits);
    appendHits(group, pack, from);
  })().catch((err: unknown) => toast(`Could not load results: ${err instanceof Error ? err.message : String(err)}`))
    .finally(() => { group.loading = undefined; });

  const openGroup = (group: SearchGroup, open: boolean, limit = HITS_PER_PAGE): Promise<void> => {
    group.el.querySelector(".sr-group-head")!.setAttribute("aria-expanded", String(open));
    group.el.querySelector<HTMLElement>(".sr-group-body")!.hidden = !open;
    return open && !group.page ? loadHits(group, limit) : Promise.resolve();
  };

  /** Places a work among those found so far: most matches first, the earlier answer first among equals. */
  const insertGroup = (edition: string, work: SearchWork, search: SearchGroup["search"]) => {
    const total = work.passages + work.notes;
    // Within one collection's results its name would repeat on every work.
    const book = page.targets[0]!.collection === "all"
      ? findCatalogReader(edition)?.collections?.find((c) => c.id === work.collection)?.title
      : undefined;
    const where = [book === work.title ? undefined : book, page.severalEditions ? editionName(edition) : undefined]
      .filter(Boolean).join(" · ");
    const count = [work.passages && counted(work.passages, "passage"), work.notes && counted(work.notes, "footnote")]
      .filter(Boolean).join(" · ");
    const lang = scriptLangForText(work.title, PACK_CODES[packIdForReader(edition) as keyof typeof PACK_CODES]);
    const id = `sr-g${++groupSeq}`;
    const el = document.createElement("li");
    el.className = "sr-group";
    el.dataset.id = id;
    el.innerHTML = `<h2><button type="button" class="sr-group-head" aria-expanded="false" aria-controls="${id}">
        <span><bdi class="sr-work"${lang ? ` lang="${esc(lang)}"` : ""}>${esc(work.title)}</bdi>
          ${where ? `<span class="sr-where">${esc(where)}</span>` : ""}</span>
        <span class="sr-n">${count}</span>
      </button></h2>
      <div class="sr-group-body" id="${id}" hidden>
        <ul class="passage-list"></ul>
        <button type="button" class="text-action sr-more" hidden></button>
      </div>`;
    const group: SearchGroup = { readerId: edition, work, total, search, el, hits: [] };
    let at = groups.findIndex((g) => g.total < total);
    if (at < 0) at = groups.length;
    listEl.insertBefore(el, groups[at]?.el ?? null);
    groups.splice(at, 0, group);
  };

  // The searched editions' works, which a citation is read against first, and everyone else's.
  const searched = new Set(page.noteReaderIds);
  const readers = appState.catalog?.readers ?? [];
  const citedHere = readers.filter((r) => searched.has(r.id)).flatMap((r) => r.works);
  const citedElsewhere = readers.filter((r) => !searched.has(r.id)).flatMap((r) => r.works);

  /** Where a typed citation leads, above what the words find. */
  const showJumps = (query: string) => {
    const { targets, missing } = lookupCite(query, citedHere, citedElsewhere);
    // A work's title alone is a search for the words; a number or a passage asks to be taken there.
    const cited = /\d/.test(query) || targets.some((t) => t.cite);
    gotoEl.hidden = !cited || !(targets.length || missing);
    if (gotoEl.hidden) return;
    const items = targets.slice(0, 8).map(({ work, cite }) => {
      const owner = readers.find((r) => r.works.includes(work))!;
      const label = cite ? formatCite(work, cite) : work.title;
      const lang = scriptLangForText(label, PACK_CODES[packIdForReader(owner.id) as keyof typeof PACK_CODES]);
      return `<li class="passage-item"><div class="passage-top">
        <a class="passage-cite" href="${workHash(owner.id, work.slug, cite)}">Go to <bdi${lang ? ` lang="${esc(lang)}"` : ""}>${esc(label)}</bdi></a>
        <span class="passage-stats">${esc(cite ? `${work.title} · ${owner.shortName}` : owner.shortName)}</span>
      </div></li>`;
    }).join("");
    gotoEl.innerHTML = targets.length
      ? `<ul class="passage-list">${items}</ul>`
      : `<p class="ui-text muted">“${esc(query)}” is not a passage in this library.</p>`;
  };

  /** The learner's own notes that match, above the texts. */
  const showNotes = (notes: readonly NoteEntry[], query: string) => {
    savedEl.hidden = !notes.length;
    if (!notes.length) return;
    const { typed } = buildFtsQuery(query, foldTranslation);
    const items = notes.map((n) => {
      const work = `#/${encodeURIComponent(n.readerId)}/read/${encodeURIComponent(n.workSlug)}?cite=${encodeURIComponent(n.cite)}`;
      const href = !n.placed ? work
        : n.highlightId ? `${work}&hl=${encodeURIComponent(n.highlightId)}`
        : n.quote ? `${work}&w=${encodeURIComponent(n.quote)}` : work;
      const cite = formatCite({ slug: n.workSlug, abbr: n.workAbbr, levels: n.workLevels }, n.cite);
      const quoteLang = n.side === "source" ? n.lang : "en";
      return `<li class="passage-item">
        <div class="passage-top">
          <a class="passage-cite" href="${href}"><bdi>${esc(n.workTitle)}</bdi> · ${esc(cite)}</a>
          <span class="passage-stats">${n.kind === "card" ? "Card" : "Phrase"}</span>
        </div>
        ${n.quote ? `<p class="passage-src" lang="${esc(quoteLang)}" dir="auto">${esc(truncateAtWord(n.quote, 160).text)}</p>` : ""}
        ${n.note ? `<p class="passage-tr" dir="auto">${highlightSnippet(n.note, typed)}</p>` : ""}
        ${n.tags.length ? `<p class="ui-text muted">${n.tags.map((t) => `#${esc(t)}`).join(" ")}</p>` : ""}
      </li>`;
    }).join("");
    savedEl.innerHTML = `<h2 class="lib-kicker" id="sr-saved-head">Your notes · ${notes.length.toLocaleString("en")}</h2>
      <ul class="passage-list">${items}</ul>`;
  };

  const showCount = (pending: string | undefined) => {
    const passages = groups.reduce((n, g) => n + g.work.passages, 0);
    const notes = groups.reduce((n, g) => n + g.work.notes, 0);
    const found = groups.length
      ? [passages && counted(passages, "passage"), notes && counted(notes, "footnote")].filter(Boolean).join(" and ")
        + ` in ${counted(groups.length, "work")}`
      : "";
    countEl.textContent = pending ? `${found}${found ? " · " : ""}Searching ${editionName(pending)}…` : found;
  };

  /** Asks each database in turn, showing what each finds. False when a newer search or another page took over. */
  const runSearch = async (): Promise<boolean> => {
    const seq = ++searchSeq;
    const stale = () => unmounted || seq !== searchSeq;
    const search = { query: rawQuery.trim(), side: sideFilter };
    showJumps(search.query);
    let cleared = false;
    // The last search's results stay on screen until this one's first answer.
    const clear = () => {
      if (cleared) return;
      cleared = true;
      previews.disconnect();
      groups = [];
      listEl.replaceChildren();
      savedEl.hidden = true;
      noneEl.hidden = true;
      countEl.textContent = "";
    };
    if (!search.query) {
      clear();
      return true;
    }
    const answer = await db.call("getNotes", { readerIds: page.noteReaderIds });
    if (stale()) return false;
    const matches = textMatcher(search.query, false);
    const notes = answer.filter((n) => {
      if (n.kind === "bookmark" || !(n.note || n.tags.length)) return false;
      if (![n.quote, n.note, ...n.tags].some((text) => text && matches(text))) return false;
      if (search.side !== "all" && (n.side === "source") !== (search.side === "src")) return false;
      const collection = page.targets[0]?.collection;
      return !collection || collection === "all"
        || findCollectionForWork(findCatalogReader(n.readerId), n.workSlug)?.id === collection;
    });
    if (notes.length) {
      clear();
      showNotes(notes, search.query);
    }
    for (const target of page.targets) {
      showCount(target.readerId);
      const works = await db.call("searchCorpus", { ...target, ...search });
      if (stale()) return false;
      clear();
      if (notes.length && savedEl.hidden) showNotes(notes, search.query);
      for (const work of works) insertGroup(target.readerId, work, search);
    }
    clear();
    showCount(undefined);
    noneEl.hidden = groups.length > 0 || notes.length > 0 || !gotoEl.hidden;
    noneEl.innerHTML = `No passages or footnotes match “${esc(search.query)}”.${search.query.endsWith("*") ? ""
      : ' <button type="button" class="text-action">Search for words beginning with it</button>'}`;
    return true;
  };

  /** A handful of matches is shown outright. */
  const openFew = () => {
    if (groups.length === 1 || groups.reduce((n, g) => n + g.total, 0) <= OPEN_ALL_UP_TO) {
      for (const group of groups) void openGroup(group, true);
    }
  };

  const search = async () => {
    if (await runSearch()) openFew();
  };

  listEl.addEventListener("click", (e) => {
    const button = (e.target as HTMLElement).closest("button");
    if (!button) return;
    if (button.classList.contains("sr-toggle")) {
      const expanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!expanded));
      button.textContent = expanded ? `Show full ${button.dataset.label}` : "Show less";
      return;
    }
    const group = groups.find((g) => g.el === button.closest(".sr-group"))!;
    if (button.classList.contains("sr-more")) void loadHits(group, HITS_PER_PAGE);
    else void openGroup(group, button.getAttribute("aria-expanded") !== "true");
  });

  let debounce: number | undefined;
  inputEl.addEventListener("input", () => {
    rawQuery = inputEl.value;
    setFilter(params, "q", rawQuery.trim());
    window.clearTimeout(debounce);
    debounce = window.setTimeout(() => void search(), 110);
  });
  noneEl.addEventListener("click", (e) => {
    if (!(e.target as HTMLElement).closest("button")) return;
    inputEl.value = `${rawQuery.trim()}*`;
    inputEl.dispatchEvent(new Event("input"));
  });
  const sideSelect = root.querySelector<HTMLSelectElement>("#sr-side")!;
  sideSelect.value = sideFilter;
  sideSelect.addEventListener("change", () => {
    sideFilter = sideSelect.value as SearchArgs["side"];
    setFilter(params, "side", sideFilter === "all" ? "" : sideFilter);
    void search();
  });

  const openGroups = (): OpenGroups => groups.flatMap((g) =>
    g.el.querySelector(".sr-group-head")!.getAttribute("aria-expanded") === "true" ? [[groupKey(g), g.hits.length]] : []);
  let unkeep = () => {};
  const keep = () => {
    if (!unmounted) unkeep = keepListPlace(() => listEl, openGroups);
  };
  // The page is usable while the databases answer; a place to return to is only kept once it has been restored.
  if (!kept) keep();
  if (!rawQuery) inputEl.focus();
  else {
    void (async () => {
      const done = await runSearch();
      if (kept) {
        if (done) {
          await Promise.all(kept.loaded.map(([key, shown]) => {
            const group = groups.find((g) => groupKey(g) === key);
            return group && openGroup(group, true, Math.max(HITS_PER_PAGE, shown));
          }));
          if (!unmounted) restoreListPlace(listEl, kept);
        }
        keep();
      } else if (done) openFew();
    })();
  }
  if (readerId !== null) wirePartialCoverage(root, readerId);

  const unwire = wireTopbar({
    readerId: readerId ?? undefined,
    pack: page.topbar.pack,
    // Snippets are written in the display script, so a change writes them again.
    onScriptChange: () => {
      const pack = page.topbar.pack!;
      previews.disconnect();
      for (const group of groups) {
        if (!group.page) continue;
        group.el.querySelector(".passage-list")!.replaceChildren();
        appendHits(group, pack, 0);
      }
    },
  });
  return () => {
    unmounted = true;
    unkeep();
    previews.disconnect();
    unwire();
    window.clearTimeout(debounce);
  };
}
