// Flat critical-edition Reference views: Lexicon, Lemma Detail (uncapped concordance), and FTS5 Search.
import { formatCite } from "../../../src/lib/cite";
import { dictionaryHtmlFor } from "../../../src/lib/entry-html";
import { renderTopbar, wireTopbar } from "../chrome";
import { db } from "../db.client";
import { activeDisplayScript, applyDisplayScript, loadLanguagePack } from "../packs";
import { esc, renderVocabStatusBar } from "../render";
import { appState, libraryCrumbs, packIdForReader, toast } from "../state";
import { buildFtsQuery, highlightSnippet, VOCAB_KNOWN, VOCAB_LABELS, VOCAB_NEW, type VocabStatus } from "../study";

export async function renderLexicon(root: HTMLElement, readerId: string, initialQuery = ""): Promise<() => void> {
  const packId = packIdForReader(readerId);
  const home = await db.call("getReaderHome", { readerId, packId });
  const pack = await loadLanguagePack(packId || home.langCode);

  document.title = `Lexicon · ${home.site.shortName}`;
  appState.paletteContext = {
    readerId,
    works: home.works.map((w) => ({ slug: w.slug, abbr: w.meta.abbr, title: w.meta.title, english: w.meta.english, levels: w.meta.levels })),
  };

  let query = initialQuery;
  let sort: "freq" | "alpha" = "freq";
  let statusFilter: "all" | "new" | "learning" | "familiar" | "known" = "all";
  let offset = 0;
  const pageSize = 80;

  root.innerHTML = `${renderTopbar({
    crumbs: [
      ...libraryCrumbs(readerId),
      { label: home.site.shortName, href: home.works.length > 1 ? `#/${encodeURIComponent(readerId)}` : `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(home.works[0]!.slug)}` },
      { label: "Lexicon" },
    ],
    readerId,
    activeNav: "lexicon",
    pack,
  })}
  <main class="folio wide">
    <header class="folio-head">
      <h1>Lexicon · ${esc(home.site.shortName)}</h1>
      <p class="folio-meta" id="lex-summary">${home.vocab.totalLemmas.toLocaleString("en")} lemmas</p>
    </header>
    <div class="search-line">
      <input type="search" id="lex-q" value="${esc(query)}" placeholder="Filter by lemma or gloss…" autocomplete="off" spellcheck="false" />
    </div>
    <div class="filter-strip">
      <label>Familiarity
        <select id="lex-status">
          <option value="all">All</option>
          <option value="new">New</option>
          <option value="learning">Learning</option>
          <option value="familiar">Familiar</option>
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
  </main>`;

  const bodyEl = document.getElementById("lex-body")!;
  const summaryEl = document.getElementById("lex-summary")!;
  const markPageBtn = document.getElementById("lex-mark-page") as HTMLButtonElement;
  let pageNewIds: number[] = [];
  let lexSeq = 0;
  let unmounted = false;

  const load = async () => {
    const seq = ++lexSeq;
    const trimmed = query.trim();
    const page = await db.call("getLexicon", {
      readerId,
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
    summaryEl.textContent = `${page.filtered.toLocaleString("en")} of ${page.total.toLocaleString("en")} lemmas · ${page.totalOccurrences.toLocaleString("en")} occurrences`;
    pageNewIds = page.rows.filter((r) => r.status === VOCAB_NEW).map((r) => r.id);
    markPageBtn.hidden = pageNewIds.length === 0;
    if (pageNewIds.length) {
      markPageBtn.textContent = `Mark ${pageNewIds.length} new on page known`;
    }
    if (!page.rows.length) {
      bodyEl.innerHTML = `<p class="muted">No matching lemmas.</p>`;
      return;
    }

    bodyEl.innerHTML = `<table class="ruled-table">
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
            <td><a href="#/${encodeURIComponent(readerId)}/lemma/${r.id}" lang="${esc(pack.code)}">${esc(r.lemma)}</a><span class="lex-pos-sub">${esc(pos)}</span></td>
            <td class="lex-col-class muted" style="font-style:italic">${esc(pos)}</td>
            <td>${esc(r.gloss)}</td>
            <td class="num">${r.count.toLocaleString("en")}</td>
            <td class="num">
              <button class="text-action${r.status === 0 ? " muted-action" : ""}" type="button"
                data-cycle-lemma="${esc(r.lemma)}" data-cycle-hom="${esc(r.homograph)}" data-cycle-status="${r.status}"
                title="Click to cycle familiarity">${VOCAB_LABELS[r.status]}</button>
            </td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>
    <div class="work-foot">
      <span>${offset > 0 ? `<button class="text-action" type="button" id="lex-prev">← Previous</button>` : ""}</span>
      <span class="ui-sans muted">${offset + 1}–${Math.min(offset + pageSize, page.filtered)} of ${page.filtered}</span>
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
    const next = (((Number(btn.dataset.cycleStatus) + 1) % 4) as VocabStatus);
    await db.call("setVocabStatus", {
      lang: home.langCode,
      lemma: btn.dataset.cycleLemma!,
      homograph: btn.dataset.cycleHom!,
      status: next,
    });
    btn.dataset.cycleStatus = String(next);
    btn.textContent = VOCAB_LABELS[next];
    btn.classList.toggle("muted-action", next === 0);
  });

  let debounce: number | null = null;
  document.getElementById("lex-q")?.addEventListener("input", (e) => {
    query = (e.target as HTMLInputElement).value;
    offset = 0;
    if (debounce !== null) clearTimeout(debounce);
    debounce = window.setTimeout(() => void load(), 120);
  });
  document.getElementById("lex-status")?.addEventListener("change", (e) => {
    statusFilter = (e.target as HTMLSelectElement).value as typeof statusFilter;
    offset = 0;
    void load();
  });
  document.getElementById("lex-sort")?.addEventListener("change", (e) => {
    sort = (e.target as HTMLSelectElement).value as typeof sort;
    offset = 0;
    void load();
  });

  markPageBtn.addEventListener("click", async () => {
    if (!pageNewIds.length) return;
    const { changes } = await db.call("bulkSetVocabStatus", {
      readerId,
      lemmaIds: pageNewIds,
      status: VOCAB_KNOWN,
      onlyNew: true,
    });
    if (!changes.length) return;
    await load();
    toast(`Marked ${changes.length} ${changes.length === 1 ? "lemma" : "lemmas"} known`, {
      actionLabel: "Undo",
      onAction: () => {
        void (async () => {
          await db.call("bulkSetVocabStatus", {
            readerId,
            restore: changes.map((c) => ({ lemmaId: c.lemmaId, status: c.prevStatus })),
          });
          await load();
          toast("Undid vocabulary change");
        })();
      },
    });
  });

  await load();
  const unwire = wireTopbar({ readerId, pack, onScriptChange: () => applyDisplayScript(bodyEl, readerId, pack) });
  return () => {
    unmounted = true;
    unwire();
    if (debounce !== null) clearTimeout(debounce);
  };
}

export async function renderLemmaDetail(root: HTMLElement, readerId: string, lemmaId: number): Promise<() => void> {
  const packId = packIdForReader(readerId);
  let concOffset = 0;
  const concLimit = 60;
  const data = await db.call("getLemmaDetail", { readerId, packId, lemmaId, concOffset, concLimit });
  const pack = await loadLanguagePack(packId || data.langCode);
  const morphLabel = pack.describeMorph(data.lemma.morph);

  document.title = `${data.lemma.lemma} · ${data.site.shortName}`;
  appState.paletteContext = { readerId };

  const partsMap = new Map(Object.entries(data.partDicts).map(([k, v]) => [k, v ?? undefined]));
  const dictHtml = dictionaryHtmlFor(pack, data.dict ?? undefined, {
    lemma: data.lemma.lemma,
    morph: data.lemma.morph,
    parts: partsMap,
    properNoun: data.lemma.upos === "PROPN",
    fullTitles: true,
    citeHref: (w, c) => `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(w)}?cite=${encodeURIComponent(c)}`,
  });

  const paradigmsHtml = pack.tables && data.paradigms.length
    ? `<section style="margin-top:2rem;padding-top:1.2rem;border-top:1px solid var(--border)">
        <p class="lang-heading">${esc(pack.tables.heading(data.paradigms[0]!.kind))}</p>
        ${data.paradigms.map((p, i) => pack.tables!.html(p, { id: `lemma-para-${i}` })).join("")}
      </section>`
    : "";

  const byWorkHtml = data.byWork.length > 1
    ? `<p class="folio-meta">${data.byWork.map((w) => `${esc(w.title)} (${w.count})`).join(" · ")}</p>`
    : "";

  root.innerHTML = `${renderTopbar({
    crumbs: [
      ...libraryCrumbs(readerId),
      { label: data.site.shortName, href: `#/${encodeURIComponent(readerId)}` },
      { label: "Lexicon", href: `#/${encodeURIComponent(readerId)}/lexicon` },
      { label: data.lemma.lemma },
    ],
    readerId,
    activeNav: "lexicon",
    pack,
  })}
  <main class="folio">
    <header class="folio-head">
      <h1 lang="${esc(pack.code)}">${esc(data.lemma.lemma)}</h1>
      <p class="folio-sub">${esc(morphLabel.pos)}${data.lemma.gloss ? ` — ${esc(data.lemma.gloss)}` : ""}</p>
      <p class="folio-meta">${data.lemma.count.toLocaleString("en")} occurrence${data.lemma.count === 1 ? "" : "s"}${data.vocab.lookups ? ` · looked up ${data.vocab.lookups}×` : ""}</p>
      ${byWorkHtml}
      <div class="wp-learn-bar" style="margin-top:0.9rem;margin-bottom:0">
        ${renderVocabStatusBar(data.langCode, data.lemma.lemma, data.lemma.homograph, data.lemma.id, data.vocab.status)}
      </div>
    </header>

    <section class="dict">${dictHtml}</section>
    ${paradigmsHtml}

    <section style="margin-top:2.2rem;padding-top:1.2rem;border-top:1px solid var(--border)">
      <p class="lang-heading">Concordance (${data.totalPostings.toLocaleString("en")})</p>
      <div id="conc-wrap"></div>
    </section>
  </main>`;

  const concWrap = document.getElementById("conc-wrap")!;
  const renderConcordance = (hits: typeof data.concordance, total: number) => {
    concWrap.innerHTML = `<ul class="conc-list">
      ${hits.map((h) => {
        const citeLabel = formatCite({ slug: h.workSlug, abbr: h.workAbbr, levels: h.workLevels }, h.excerpt.cite);
        const href = `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(h.workSlug)}?cite=${encodeURIComponent(h.rowCite)}&w=${encodeURIComponent(h.excerpt.match)}`;
        return `<li class="conc-item">
          <a class="conc-cite" href="${href}">${esc(citeLabel)}${h.probable ? " ?" : ""}</a>
          <span class="conc-text" lang="${esc(pack.code)}"${pack.dir ? ` dir="${pack.dir}"` : ""}>${esc(h.excerpt.before)}<strong>${esc(h.excerpt.match)}</strong>${esc(h.excerpt.after)}</span>
        </li>`;
      }).join("")}
    </ul>
    ${total > concLimit
      ? `<div class="work-foot">
          <span>${concOffset > 0 ? `<button class="text-action" type="button" id="conc-prev">← Earlier</button>` : ""}</span>
          <span class="ui-sans muted">${concOffset + 1}–${Math.min(concOffset + concLimit, total)} of ${total}</span>
          <span>${concOffset + concLimit < total ? `<button class="text-action" type="button" id="conc-next">More →</button>` : ""}</span>
        </div>`
      : ""}`;
    applyDisplayScript(concWrap, readerId, pack);

    concWrap.querySelector("#conc-prev")?.addEventListener("click", async () => {
      concOffset = Math.max(0, concOffset - concLimit);
      const next = await db.call("getLemmaDetail", { readerId, packId, lemmaId, concOffset, concLimit });
      renderConcordance(next.concordance, next.totalPostings);
    });
    concWrap.querySelector("#conc-next")?.addEventListener("click", async () => {
      concOffset += concLimit;
      const next = await db.call("getLemmaDetail", { readerId, packId, lemmaId, concOffset, concLimit });
      renderConcordance(next.concordance, next.totalPostings);
    });
  };
  renderConcordance(data.concordance, data.totalPostings);
  applyDisplayScript(root, readerId, pack);

  root.querySelector(".vocab-pills")?.addEventListener("click", async (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-set-status]");
    if (!btn) return;
    const status = Number(btn.dataset.setStatus) as VocabStatus;
    await db.call("setVocabStatus", { lang: data.langCode, lemma: data.lemma.lemma, homograph: data.lemma.homograph, status });
    root.querySelectorAll<HTMLButtonElement>(".vocab-pills [data-set-status]").forEach((b) => {
      b.setAttribute("aria-pressed", String(Number(b.dataset.setStatus) === status));
    });
  });

  return wireTopbar({ readerId, pack, onScriptChange: () => applyDisplayScript(root, readerId, pack) });
}

export async function renderSearch(root: HTMLElement, readerId: string, initialQuery = ""): Promise<() => void> {
  const packId = packIdForReader(readerId);
  const home = await db.call("getReaderHome", { readerId, packId });
  const pack = await loadLanguagePack(packId || home.langCode);

  document.title = `Search · ${home.site.shortName}`;
  appState.paletteContext = {
    readerId,
    works: home.works.map((w) => ({ slug: w.slug, abbr: w.meta.abbr, title: w.meta.title, english: w.meta.english, levels: w.meta.levels })),
  };

  let rawQuery = initialQuery;
  let sideFilter: "all" | "src" | "tr" = "all";
  let collection = "all";

  root.innerHTML = `${renderTopbar({
    crumbs: [
      ...libraryCrumbs(readerId),
      { label: home.site.shortName, href: home.works.length > 1 ? `#/${encodeURIComponent(readerId)}` : `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(home.works[0]!.slug)}` },
      { label: "Search" },
    ],
    readerId,
    activeNav: "search",
    pack,
  })}
  <main class="folio">
    <header class="folio-head">
      <h1>Search · ${esc(home.site.shortName)}</h1>
      ${home.site.searchHint ? `<p class="folio-meta">${home.site.searchHint}</p>` : ""}
    </header>
    <div class="search-line">
      <input type="search" id="sr-q" value="${esc(rawQuery)}" placeholder="${esc(home.site.searchPlaceholder || "Search source or translation…")}" autocomplete="off" spellcheck="false" />
    </div>
    <div class="filter-strip">
      <label>Column
        <select id="sr-side">
          <option value="all">Both columns</option>
          <option value="src">${esc(home.langName)} only</option>
          <option value="tr">Translation only</option>
        </select>
      </label>
      ${home.site.collections.length > 1
        ? `<label>Collection
            <select id="sr-col">
              <option value="all">All</option>
              ${home.site.collections.map((c) => `<option value="${esc(c.id)}">${esc(c.title)}</option>`).join("")}
            </select>
          </label>`
        : ""}
      <span id="sr-count" class="num"></span>
    </div>
    <div id="sr-results"></div>
  </main>`;

  const inputEl = document.getElementById("sr-q") as HTMLInputElement;
  const countEl = document.getElementById("sr-count")!;
  const resultsEl = document.getElementById("sr-results")!;
  let searchSeq = 0;
  let unmounted = false;

  const runSearch = async () => {
    const seq = ++searchSeq;
    const q = rawQuery.trim();
    if (!q) {
      countEl.textContent = "";
      resultsEl.innerHTML = "";
      return;
    }
    const t0 = performance.now();
    const parsed = buildFtsQuery(q, pack.searchKey, pack.searchContext, sideFilter === "all" ? undefined : sideFilter);
    const res = await db.call("searchCorpus", {
      readerId,
      ftsQuery: parsed.ftsQuery,
      rawTerms: parsed.terms,
      trTerms: parsed.trTerms,
      sideFilter,
      collection,
      limit: 100,
    });
    if (unmounted || seq !== searchSeq) return;
    const ms = Math.max(0.1, performance.now() - t0).toFixed(1);
    countEl.textContent = `${res.total.toLocaleString("en")} passage${res.total === 1 ? "" : "s"} (${ms} ms)`;

    if (!res.hits.length) {
      resultsEl.innerHTML = `<p class="muted">No passages match “${esc(q)}”.</p>`;
      return;
    }
    const wholeWords = Boolean(activeDisplayScript(readerId, pack));
    resultsEl.innerHTML = `<ul class="passage-list">
      ${res.hits.map((h) => {
        const href = `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(h.workSlug)}?cite=${encodeURIComponent(h.cite)}`;
        const srcHtml = highlightSnippet(h.srcText, parsed.terms, pack, 240, wholeWords);
        const trHtml = h.trText ? highlightSnippet(h.trText, parsed.trTerms) : "";
        return `<li class="passage-item">
          <div class="passage-top">
            <a class="passage-cite" href="${href}">${esc(h.workTitle)} · ${esc(h.cite)}</a>
          </div>
          <p class="passage-src" lang="${esc(pack.code)}"${pack.dir ? ` dir="${pack.dir}"` : ""}>${srcHtml}</p>
          ${trHtml ? `<p class="passage-tr">${trHtml}</p>` : ""}
        </li>`;
      }).join("")}
    </ul>`;
    applyDisplayScript(resultsEl, readerId, pack);
  };

  let debounce: number | null = null;
  inputEl.addEventListener("input", () => {
    rawQuery = inputEl.value;
    if (debounce !== null) clearTimeout(debounce);
    debounce = window.setTimeout(() => void runSearch(), 110);
  });
  document.getElementById("sr-side")?.addEventListener("change", (e) => {
    sideFilter = (e.target as HTMLSelectElement).value as typeof sideFilter;
    void runSearch();
  });
  document.getElementById("sr-col")?.addEventListener("change", (e) => {
    collection = (e.target as HTMLSelectElement).value;
    void runSearch();
  });

  if (rawQuery) await runSearch();
  else inputEl.focus();

  const unwire = wireTopbar({ readerId, pack, onScriptChange: () => applyDisplayScript(resultsEl, readerId, pack) });
  return () => {
    unmounted = true;
    unwire();
    if (debounce !== null) clearTimeout(debounce);
  };
}
