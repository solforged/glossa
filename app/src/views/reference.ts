// Flat critical-edition Reference views: Lexicon, Lemma Detail (uncapped concordance), and FTS5 Search.
import { formatCite } from "../../../src/lib/cite";
import { dictionaryHtmlFor } from "../../../src/lib/entry-html";
import { renderTopbar, wireTopbar } from "../chrome";
import { db } from "../db.client";
import { activeDisplayScript, applyDisplayScript, loadLanguagePack } from "../packs";
import { esc, formSearchExamples, grammarInventoryGroups, renderVocabStatusBar } from "../render";
import { appState, findCatalogReader, isCollectionInstalled, libraryCrumbs, packIdForReader, toast } from "../state";
import { buildFtsQuery, highlightSnippet, isRtlLang, nextVocabStatus, scriptLangForText, VOCAB_KNOWN, VOCAB_LABELS, VOCAB_NEW, type VocabStatus } from "../study";
import { partialCoverageHtml, wirePartialCoverage } from "./library";
import type { ViewHost } from "../view-host";
import { SIDE_SEP, UNIT_SEP } from "../../../src/lib/pack-codec";
import { seriesFor } from "../series";

export async function renderLexicon(host: ViewHost, readerId: string, initialQuery = ""): Promise<() => void> {
  const { root } = host;
  const packId = packIdForReader(readerId);
  const home = await db.call("getReaderHome", { readerId, packId });
  const pack = await loadLanguagePack(packId || home.langCode);

  let query = initialQuery;
  let sort: "freq" | "alpha" = "freq";
  let statusFilter: "all" | "new" | "learning" | "known" = "all";
  let offset = 0;
  const pageSize = 80;

  host.commit(`${renderTopbar({
    crumbs: [
      ...libraryCrumbs(),
      { label: home.site.shortName, href: home.works.length > 1 ? `#/${encodeURIComponent(readerId)}` : `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(home.works[0]!.slug)}` },
      { label: "Lexicon" },
    ],
    readerId,
    activeNav: "lexicon",
    pack,
  })}
  <main class="folio lexicon-page">
    <header class="folio-head">
      <div class="folio-row">
        <div class="folio-title">
          <h1>Lexicon · ${esc(home.site.shortName)}</h1>
          <p class="folio-meta" id="lex-summary">${home.vocab.totalLemmas.toLocaleString("en")} lemmas</p>
        </div>
        ${home.site.countNote ? `<details class="folio-note"><summary>How counted</summary><p>${home.site.countNote}</p></details>` : ""}
        ${partialCoverageHtml(readerId, { requireLemmas: true })}
      </div>
    </header>
    <div class="search-line">
      <input type="search" id="lex-q" value="${esc(query)}" placeholder="Filter by lemma or gloss…" autocomplete="off" spellcheck="false" dir="auto" />
    </div>
    <div class="filter-strip">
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

  document.title = `Lexicon · ${home.site.shortName}`;
  appState.paletteContext = {
    readerId,
    works: home.works.map((w) => ({ slug: w.slug, abbr: w.meta.abbr, title: w.meta.title, english: w.meta.english, levels: w.meta.levels })),
  };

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
    const filtered = page.filtered === page.total ? "" : `${page.filtered.toLocaleString("en")} of `;
    summaryEl.textContent = `${filtered}${page.total.toLocaleString("en")} lemmas · ${page.totalOccurrences.toLocaleString("en")} occurrences`;
    pageNewIds = page.rows.filter((r) => r.status === VOCAB_NEW).map((r) => r.id);
    markPageBtn.hidden = pageNewIds.length === 0;
    if (pageNewIds.length) {
      markPageBtn.textContent = `Mark ${pageNewIds.length} new on page known`;
    }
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
            <td><a href="#/${encodeURIComponent(readerId)}/lemma/${r.id}" lang="${esc(pack.code)}">${esc(r.lemma)}</a><span class="lex-pos-sub">${esc(pos)}</span></td>
            <td class="lex-col-class muted" style="font-style:italic">${esc(pos)}</td>
            <td>${esc(r.gloss)}</td>
            <td class="num">${r.count.toLocaleString("en")}</td>
            <td class="num">
              <button class="text-action${r.status === 0 ? " muted-action" : ""}" type="button"
                data-cycle-lemma="${esc(r.lemma)}" data-cycle-hom="${esc(r.homograph)}" data-cycle-status="${r.status}"
                title="Click to cycle New, Learning, Known">${VOCAB_LABELS[r.status]}</button>
            </td>
          </tr>`;
        }).join("")}
      </tbody>
    </table></div>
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
    const next = nextVocabStatus(Number(btn.dataset.cycleStatus) as VocabStatus);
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
    const q = query.trim();
    history.replaceState(null, "", `#/${encodeURIComponent(readerId)}/lexicon${q ? `?q=${encodeURIComponent(q)}` : ""}`);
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
  wirePartialCoverage(root, readerId);
  const unwire = wireTopbar({ readerId, pack, onScriptChange: () => applyDisplayScript(bodyEl, readerId, pack) });
  return () => {
    unmounted = true;
    unwire();
    if (debounce !== null) clearTimeout(debounce);
  };
}

export async function renderLemmaDetail(host: ViewHost, readerId: string, lemmaId: number): Promise<() => void> {
  const { root } = host;
  const packId = packIdForReader(readerId);
  let concOffset = 0;
  const concLimit = 60;
  const data = await db.call("getLemmaDetail", { readerId, packId, lemmaId, concOffset, concLimit });
  const pack = await loadLanguagePack(packId || data.langCode);
  const morphLabel = pack.describeMorph(data.lemma.morph);

  const partsMap = new Map(Object.entries(data.partDicts).map(([k, v]) => [k, v ?? undefined]));
  const dictHtml = dictionaryHtmlFor(pack, data.dict ?? undefined, {
    lemma: data.lemma.lemma,
    morph: data.lemma.morph,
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

  // On a phone, name each run of books once: "Il. 1 (2) · 5 (3) · … · Od. 2 (1)".
  let previousBook: string | undefined;
  const byWorkHtml = data.byWork.length > 1
    ? `<p class="folio-meta">${data.byWork.map((w) => {
        const wLang = scriptLangForText(w.title, pack.code);
        const title = `<bdi${wLang ? ` lang="${esc(wLang)}"` : ""}>${esc(w.title)}</bdi>`;
        const series = seriesFor(readerId, w.slug);
        if (series?.unit !== "book") {
          previousBook = undefined;
          return `${title} (${w.count})`;
        }
        const label = previousBook === series.title ? series.part
          : findCatalogReader(readerId)?.works.find((work) => work.slug === w.slug)?.abbr ?? `${series.title} ${series.part}`;
        previousBook = series.title;
        return `<span class="lemma-book">${title}<bdi title="${esc(w.title)}">${esc(label)}</bdi> (${w.count})</span>`;
      }).join(" · ")}</p>`
    : "";

  host.commit(`${renderTopbar({
    crumbs: [
      ...libraryCrumbs(),
      { label: data.site.shortName, href: `#/${encodeURIComponent(readerId)}` },
      { label: "Lexicon", href: `#/${encodeURIComponent(readerId)}/lexicon` },
      { label: data.lemma.lemma },
    ],
    readerId,
    activeNav: "lexicon",
    pack,
  })}
  <main class="folio lemma-page">
    <header class="folio-head">
      <div class="folio-row">
        <div class="folio-title">
          <h1 lang="${esc(pack.code)}">${esc(data.lemma.lemma)}</h1>
        </div>
        <p class="folio-sub">${data.dict?.reading ? `<span class="reading">${esc(data.dict.reading)}</span> · ` : ""}${esc(morphLabel.pos)}${data.lemma.gloss ? ` — ${esc(data.lemma.gloss)}` : ""}</p>
        <p class="folio-meta">${data.lemma.count.toLocaleString("en")} occurrence${data.lemma.count === 1 ? "" : "s"}${data.vocab.lookups ? ` · looked up ${data.vocab.lookups}×` : ""}</p>
        ${byWorkHtml}
        <div class="wp-learn-bar">
          ${renderVocabStatusBar(data.langCode, data.lemma.lemma, data.lemma.homograph, data.lemma.id, data.vocab.status)}
        </div>
        ${partialCoverageHtml(readerId, { requireLemmas: true })}
      </div>
    </header>

    <section class="dict">${dictHtml}</section>
    ${paradigmsHtml}

    <section style="margin-top:2.2rem;padding-top:1.2rem;border-top:1px solid var(--border)">
      <p class="lang-heading">Concordance (${data.totalPostings.toLocaleString("en")})</p>
      <div id="conc-wrap"></div>
    </section>
  </main>`);

  document.title = `${data.lemma.lemma} · ${data.site.shortName}`;
  appState.paletteContext = { readerId };

  const concWrap = document.getElementById("conc-wrap")!;
  let concSeq = 0;
  let unmounted = false;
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

    const loadPage = async (nextOffset: number) => {
      const seq = ++concSeq;
      try {
        const next = await db.call("getLemmaDetail", { readerId, packId, lemmaId, concOffset: nextOffset, concLimit });
        if (unmounted || seq !== concSeq) return;
        concOffset = nextOffset;
        renderConcordance(next.concordance, next.totalPostings);
      } catch (err) {
        if (!unmounted && seq === concSeq) {
          toast(`Could not load concordance: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
    };
    concWrap.querySelector("#conc-prev")?.addEventListener("click", () => void loadPage(Math.max(0, concOffset - concLimit)));
    concWrap.querySelector("#conc-next")?.addEventListener("click", () => void loadPage(concOffset + concLimit));
  };
  renderConcordance(data.concordance, data.totalPostings);
  applyDisplayScript(root, readerId, pack);

  root.querySelector(".vocab-pills")?.addEventListener("click", async (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-set-status]");
    if (!btn) return;
    const status = Number(btn.dataset.setStatus) as VocabStatus;
    await db.call("setVocabStatus", { lang: data.langCode, lemma: data.lemma.lemma, homograph: data.lemma.homograph, status });
    if (unmounted) return;
    root.querySelectorAll<HTMLButtonElement>(".vocab-pills [data-set-status]").forEach((b) => {
      b.setAttribute("aria-pressed", String(Number(b.dataset.setStatus) === status));
    });
  });

  wirePartialCoverage(root, readerId);
  const unwire = wireTopbar({ readerId, pack, onScriptChange: () => applyDisplayScript(root, readerId, pack) });
  return () => {
    unmounted = true;
    unwire();
  };
}

export async function renderSearch(host: ViewHost, readerId: string, initialQuery = ""): Promise<() => void> {
  const { root } = host;
  const packId = packIdForReader(readerId);
  const [home, inventory] = await Promise.all([
    db.call("getReaderHome", { readerId, packId }),
    db.call("getGrammarInventory", { readerId }),
  ]);
  const pack = await loadLanguagePack(packId || home.langCode);
  // Readers without morphology (no grammar to choose) get no forms link.
  const formExamples = formSearchExamples(grammarInventoryGroups(inventory, pack));

  let rawQuery = initialQuery;
  let sideFilter: "all" | "src" | "tr" = "all";
  let collection = "all";

  host.commit(`${renderTopbar({
    crumbs: [
      ...libraryCrumbs(),
      { label: home.site.shortName, href: home.works.length > 1 ? `#/${encodeURIComponent(readerId)}` : `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(home.works[0]!.slug)}` },
      { label: "Search" },
    ],
    readerId,
    pack,
  })}
  <main class="folio wide">
    <header class="folio-head search-head">
      <div class="folio-row">
        <div class="folio-title">
          <h1>Search · ${esc(home.site.shortName)}</h1>
          <p class="folio-meta" id="sr-count"></p>
        </div>
        ${partialCoverageHtml(readerId)}
      </div>
      <div class="search-line">
        <input type="search" id="sr-q" value="${esc(rawQuery)}" placeholder="${esc(home.site.searchPlaceholder || "Search source or translation…")}" autocomplete="off" spellcheck="false" dir="auto" />
      </div>
      <div class="folio-row filter-strip">
        <label>Column
          <select id="sr-side">
            <option value="all">Both columns</option>
            <option value="src">${esc(home.langName)} only</option>
            <option value="tr">Facing text only</option>
          </select>
        </label>
        ${home.site.collections.length > 1
          ? `<label>Collection
              <select id="sr-col">
                <option value="all">All</option>
                ${home.site.collections.map((c) => isCollectionInstalled(readerId, c.id)
                  ? `<option value="${esc(c.id)}">${esc(c.title)}</option>`
                  : `<option value="${esc(c.id)}" disabled>${esc(c.title)} (not downloaded)</option>`).join("")}
              </select>
            </label>`
          : ""}
        ${home.site.searchHint ? `<details class="folio-note"><summary>Search tips</summary><p>${home.site.searchHint}</p></details>` : ""}
        ${formExamples.length ? `<a href="#/${encodeURIComponent(readerId)}/forms" title="${formExamples.map((f) => `every ${esc(f)}`).join(", ")}">Search by grammatical form</a>` : ""}
      </div>
    </header>
    <div id="sr-results"></div>
  </main>`);

  document.title = `Search · ${home.site.shortName}`;
  appState.paletteContext = {
    readerId,
    works: home.works.map((w) => ({ slug: w.slug, abbr: w.meta.abbr, title: w.meta.title, english: w.meta.english, levels: w.meta.levels })),
  };

  const inputEl = document.getElementById("sr-q") as HTMLInputElement;
  const countEl = document.getElementById("sr-count")!;
  const resultsEl = document.getElementById("sr-results")!;
  const pageSize = 100;
  let shown = 0;
  let searchSeq = 0;
  let unmounted = false;
  const srcLabel = home.site.sides.find((s) => s.role === "source")?.label ?? home.langName;
  const srcAttrs = `lang="${esc(pack.code)}"${pack.dir ? ` dir="${pack.dir}"` : ""}`;
  const trSides = home.site.sides.filter((s) => s.role === "translation");
  const workBySlug = new Map(home.works.map((w) => [w.slug, w]));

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
  resultsEl.addEventListener("click", (e) => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>(".sr-toggle");
    if (!button) return;
    const expanded = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!expanded));
    button.textContent = expanded ? `Show full ${button.dataset.label}` : "Show less";
  });

  const runSearch = async (more = false) => {
    const seq = ++searchSeq;
    const q = rawQuery.trim();
    if (!more) {
      const hash = `#/${encodeURIComponent(readerId)}/search${q ? `?q=${encodeURIComponent(q)}` : ""}`;
      if (location.hash !== hash) history.replaceState(null, "", hash);
    }
    if (!q) {
      previews.disconnect();
      countEl.textContent = "";
      resultsEl.innerHTML = "";
      return;
    }
    const parsed = buildFtsQuery(q, pack.searchKey, pack.searchContext, sideFilter === "all" ? undefined : sideFilter);
    const res = await db.call("searchCorpus", {
      readerId,
      ftsQuery: parsed.ftsQuery,
      rawTerms: parsed.terms,
      trTerms: parsed.trTerms,
      sideFilter,
      collection,
      limit: pageSize,
      offset: more ? shown : 0,
    });
    if (unmounted || seq !== searchSeq) return;
    countEl.textContent = `${res.total.toLocaleString("en")} passage${res.total === 1 ? "" : "s"}`;

    if (!more) {
      previews.disconnect();
      shown = 0;
      if (!res.hits.length) {
        resultsEl.innerHTML = `<p class="muted">No passages match “${esc(q)}”.</p>`;
        return;
      }
      resultsEl.innerHTML = `<ul class="passage-list" id="sr-list"></ul><div class="work-foot" id="sr-foot"></div>`;
    }
    const wholeWords = Boolean(activeDisplayScript(readerId, pack));
    const context = Math.max(100, q.length + 40);
    const itemsHtml = res.hits.map((h, i) => {
      const href = `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(h.workSlug)}?cite=${encodeURIComponent(h.cite)}`;
      const srcHtml = sideFilter === "tr" ? "" : highlightSnippet(h.srcText, parsed.terms, pack, context, wholeWords);
      const trHtml = h.trText && sideFilter !== "src" ? highlightSnippet(h.trText, parsed.trTerms, undefined, context) : "";
      const citeLang = scriptLangForText(h.workTitle, pack.code);
      const sources = workBySlug.get(h.workSlug)?.meta.sources;
      const trSide = (sources ? trSides.find((s) => Boolean(sources[s.id])) : undefined) ?? trSides[0];
      const detectedTr = h.trText ? scriptLangForText(h.trText, trSide?.lang) : "";
      const trLang = !trSide?.lang || (detectedTr && trSide.lang.toLowerCase().split("-")[0] === "en") ? detectedTr : trSide.lang;
      const trRtl = trSide?.dir === "rtl" || isRtlLang(trLang);
      const trAttrs = `${trLang ? `lang="${esc(trLang)}"` : ""}${trRtl ? ' dir="rtl" style="font-style:normal"' : ""}`;

      // The highlighter escapes passage text, so only an actual hit can produce a mark.
      const srcHit = srcHtml.includes("<mark>");
      const trHit = trHtml.includes("<mark>");
      const trFirst = sideFilter === "tr" || (trHit && !srcHit);
      let pair = trFirst ? `<p class="passage-tr" ${trAttrs}>${trHtml}</p>` : `<p class="passage-src" ${srcAttrs}>${srcHtml}</p>`;
      if (srcHit && trHit) {
        pair += `<p class="passage-tr" ${trAttrs}>${trHtml}</p>`;
      } else if (h.trText && h.srcText) {
        const id = `sr-other-${shown + i}`;
        const label = esc(trFirst ? srcLabel : trSide?.label ?? "facing text");
        const text = (trFirst ? h.srcText : h.trText).replaceAll(SIDE_SEP, " ").replaceAll(UNIT_SEP, " ");
        pair += `<p id="${id}" class="${trFirst ? "passage-src" : "passage-tr"} sr-other" ${trFirst ? srcAttrs : trAttrs}>${esc(text)}</p>
          <button type="button" class="text-action sr-toggle" aria-expanded="false" aria-controls="${id}" data-label="${label}" hidden>Show full ${label}</button>`;
      }
      return `<li class="passage-item">
        <div class="passage-top">
          <a class="passage-cite" href="${href}"><bdi${citeLang ? ` lang="${esc(citeLang)}"` : ""}>${esc(h.workTitle)}</bdi> · ${esc(h.cite)}</a>
        </div>
        ${pair}
      </li>`;
    }).join("");
    const listEl = document.getElementById("sr-list")!;
    const tmp = document.createElement("ul");
    tmp.innerHTML = itemsHtml;
    applyDisplayScript(tmp, readerId, pack);
    for (const preview of tmp.querySelectorAll(".sr-other")) previews.observe(preview);
    listEl.append(...tmp.children);
    shown += res.hits.length;
    document.getElementById("sr-foot")!.innerHTML = shown < res.total
      ? `<span></span>
        <span class="ui-sans muted">1–${shown.toLocaleString("en")} of ${res.total.toLocaleString("en")}</span>
        <span><button class="text-action" type="button" id="sr-more">More →</button></span>`
      : "";
    document.getElementById("sr-more")?.addEventListener("click", () => void runSearch(true));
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
  wirePartialCoverage(root, readerId);

  const unwire = wireTopbar({ readerId, pack, onScriptChange: () => applyDisplayScript(resultsEl, readerId, pack) });
  return () => {
    unmounted = true;
    previews.disconnect();
    unwire();
    if (debounce !== null) clearTimeout(debounce);
  };
}
