// Phrases: a language's saved phrases and passage spans across all its editions — filterable by
// tag, work, review state, and text, with inline note/tag editing, pause/resume, and Anki CSV export.
import { PACK_CODES, type PackId } from "../../../src/sites/registry";
import { languageLineHtml, readerHasForms, renderTopbar, wireTopbar } from "../chrome";
import { db } from "../db.client";
import { formatSpanCite, normalizeTags, type HighlightReviewState } from "../highlights";
import { applyDisplayScript, loadLanguagePack } from "../packs";
import type { MyHighlightRow, MyHighlightsData } from "../protocol";
import { downloadCsv, esc, formatDueDate, renderRowTranslation, renderSavedPassage, renderTagChipsHtml, translationLines } from "../render";
import { appState, languageCrumbs, languageEditions, toast } from "../state";
import { matchesTextQuery } from "../study";
import type { ViewHost } from "../view-host";

export async function renderHighlights(host: ViewHost, packId: string, initialTag?: string): Promise<() => void> {
  const { root } = host;
  const editions = languageEditions(packId);
  const langName = appState.catalog?.languages[packId]?.name ?? packId;
  const crumbs = [...languageCrumbs(packId, langName), { label: "Phrases" }];
  if (!editions.length) {
    host.commit(`${renderTopbar({ crumbs, lang: packId, activeNav: "highlights" })}
    <main class="folio">
      <header class="folio-head"><h1>Phrases · ${esc(langName)}</h1>${languageLineHtml(packId, "highlights")}</header>
      <p class="muted">No ${esc(langName)} edition is on this device, so there are no texts to show your phrases in. Open one from the <a href="#/">Library</a>.</p>
    </main>`);
    document.title = `Phrases · ${langName}`;
    appState.paletteContext = {};
    return wireTopbar({});
  }

  const primary = editions[0]!;
  const [data, inventory, pack] = await Promise.all([
    db.call("getMyHighlights", { lang: PACK_CODES[packId as PackId], readerIds: editions }),
    db.call("getGrammarInventory", { readerId: primary }),
    loadLanguagePack(packId),
  ]);
  const dirAttr = data.langDir ? ` dir="${data.langDir}"` : "";
  const workCount = data.editions.reduce((n, ed) => n + ed.works.length, 0);
  const workOptions = (ed: MyHighlightsData["editions"][number]) =>
    ed.works.map((w) => `<option value="${esc(ed.readerId)}/${esc(w.slug)}">${esc(w.title)}</option>`).join("");

  let query = "";
  let tagFilter = initialTag ? (normalizeTags([initialTag])[0] ?? "") : "";
  let workFilter = "";
  let stateFilter: "all" | "due" | HighlightReviewState = "all";
  let sortBy: "newest" | "due" | "work" = "newest";
  let unmounted = false;

  host.commit(`${renderTopbar({ crumbs, lang: packId, activeNav: "highlights", pack, hasForms: readerHasForms(pack, inventory) })}
  <main class="folio wide">
    <header class="folio-head">
      <div class="folio-row">
        <div class="folio-title">
          <h1>Phrases · ${esc(data.langName)}</h1>
          <p class="folio-meta" id="hl-summary"></p>
        </div>
      </div>
      ${languageLineHtml(packId, "highlights")}
    </header>
    <div id="hl-tag-bar"></div>
    <div class="search-line">
      <input type="search" id="hl-q" placeholder="Filter by phrase, note, tag, or translation…" autocomplete="off" spellcheck="false" dir="auto" />
    </div>
    <div class="filter-strip mw-filters">
      <label>Status
        <select id="hl-state">
          <option value="all">All</option>
          <option value="due">Due now</option>
          <option value="active">In review</option>
          <option value="mastered">Mastered</option>
          <option value="paused">Paused</option>
        </select>
      </label>
      ${workCount > 1
        ? `<label>Work <select id="hl-work"><option value="">All works</option>${data.editions.length > 1
          ? data.editions.map((ed) => `<optgroup label="${esc(ed.name)}">${workOptions(ed)}</optgroup>`).join("")
          : workOptions(data.editions[0]!)}</select></label>`
        : ""}
      <label>Order
        <select id="hl-sort">
          <option value="newest">Newest</option>
          <option value="due">Due soonest</option>
          <option value="work">By work</option>
        </select>
      </label>
    </div>
    <section class="mw-section">
      <div class="mw-heading">
        <h2 class="lang-heading">Saved phrases <span class="faint" id="hl-count"></span></h2>
        <div class="mw-heading-actions">
          <a class="text-action" id="hl-review-due" href="#/review/${packId}?kind=highlight" hidden></a>
          <button class="text-action" type="button" id="hl-export">Export phrases (CSV)</button>
        </div>
      </div>
      <div id="hl-list"></div>
    </section>
    <datalist id="hl-all-tags"></datalist>
  </main>`);

  document.title = `Phrases · ${data.langName}`;
  appState.paletteContext = { readerId: primary };

  const summaryEl = document.getElementById("hl-summary")!;
  const tagBarEl = document.getElementById("hl-tag-bar")!;
  const listEl = document.getElementById("hl-list")!;
  const countEl = document.getElementById("hl-count")!;
  const reviewDueEl = document.getElementById("hl-review-due") as HTMLAnchorElement;
  const datalistEl = document.getElementById("hl-all-tags")!;

  // Phrases whose passage translation the learner has opened; a tag or note edit redraws the list but keeps these open.
  const openTranslations = new Set<string>();
  listEl.addEventListener("toggle", (e) => {
    const el = e.target;
    if (!(el instanceof HTMLDetailsElement) || !el.id.startsWith("hl-tr-")) return;
    const id = el.id.slice("hl-tr-".length);
    if (el.open) openTranslations.add(id);
    else openTranslations.delete(id);
  }, true);

  const isDue = (r: MyHighlightRow, now: number) =>
    r.inReview && r.excerpt !== null && (r.highlight.dueAt === null || r.highlight.dueAt <= now);

  const recomputeTags = () => {
    const counts = new Map<string, number>();
    for (const r of data.highlights) {
      for (const t of r.highlight.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    data.tags = [...counts.entries()]
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, "en"));
    if (tagFilter && !counts.has(tagFilter)) tagFilter = "";
    datalistEl.innerHTML = data.tags.map((t) => `<option value="${esc(t.tag)}"></option>`).join("");
  };

  const filtered = (now = Date.now()): MyHighlightRow[] => {
    const rows = data.highlights.filter((r) =>
      (!tagFilter || r.highlight.tags.includes(tagFilter))
      && (!workFilter || `${r.highlight.corpusId}/${r.highlight.workSlug}` === workFilter)
      && (stateFilter === "all"
        || (stateFilter === "due" && isDue(r, now))
        || r.highlight.reviewState === stateFilter)
      && matchesTextQuery(query, (t) => pack.searchKey(t), [
        r.excerpt?.match ?? r.highlight.quote?.exact,
        r.excerpt?.before ?? r.highlight.quote?.before,
        r.excerpt?.after ?? r.highlight.quote?.after,
        r.highlight.note,
        r.highlight.tags.join(" "),
        r.translation,
        r.workTitle,
      ]),
    );
    if (sortBy === "due") {
      const nextDue = (r: MyHighlightRow) => r.inReview && r.excerpt ? r.highlight.dueAt ?? 0 : Infinity;
      rows.sort((a, b) => nextDue(a) - nextDue(b) || b.highlight.createdAt - a.highlight.createdAt);
    } else if (sortBy === "work") {
      rows.sort((a, b) =>
        a.workTitle.localeCompare(b.workTitle, "en")
        || a.highlight.startCite.localeCompare(b.highlight.startCite, undefined, { numeric: true })
        || a.highlight.startTok - b.highlight.startTok,
      );
    } else {
      rows.sort((a, b) => b.highlight.createdAt - a.highlight.createdAt);
    }
    return rows;
  };

  const citeOf = (r: MyHighlightRow) => formatSpanCite(
    { slug: r.highlight.workSlug, abbr: r.workAbbr, levels: r.workLevels },
    r.excerpt?.cite ?? r.highlight.startCite,
    r.excerpt?.endCite ?? (r.highlight.endCite !== r.highlight.startCite ? r.highlight.endCite : undefined),
  );

  const renderSummary = () => {
    const now = Date.now();
    let active = 0;
    let due = 0;
    let mastered = 0;
    let paused = 0;
    for (const r of data.highlights) {
      if (r.highlight.reviewState === "active") active++;
      else if (r.highlight.reviewState === "mastered") mastered++;
      else paused++;
      if (isDue(r, now)) due++;
    }
    const parts = [
      `${data.highlights.length} ${data.highlights.length === 1 ? "phrase" : "phrases"}`,
      active ? `${active} in review${due ? ` (${due} due)` : ""}` : "",
      mastered ? `${mastered} mastered` : "",
      paused ? `${paused} paused` : "",
      data.tags.length ? `${data.tags.length} ${data.tags.length === 1 ? "tag" : "tags"}` : "",
    ].filter(Boolean);
    summaryEl.textContent = parts.join(" · ")
      + (data.editions.length > 1 ? ` · in ${data.editions.map((ed) => ed.name).join(" and ")}` : "");
  };

  const renderTagBar = () => {
    if (!data.tags.length) {
      tagBarEl.innerHTML = "";
      return;
    }
    tagBarEl.innerHTML = `<div class="hl-tag-bar" role="group" aria-label="Filter by tag">
      <button type="button" class="gchip" data-filter-tag="" aria-pressed="${tagFilter === ""}">All (${data.highlights.length})</button>
      ${data.tags.map((t) =>
        `<button type="button" class="gchip" data-filter-tag="${esc(t.tag)}" aria-pressed="${tagFilter === t.tag}">${esc(t.tag)} <span class="faint">${t.count}</span></button>`,
      ).join("")}
    </div>`;
  };

  const renderList = () => {
    const now = Date.now();
    const rows = filtered(now);
    const matchingDue = rows.reduce((n, r) => n + Number(isDue(r, now)), 0);
    reviewDueEl.hidden = matchingDue === 0;
    if (matchingDue > 0) {
      const qs = new URLSearchParams({ kind: "highlight" });
      if (tagFilter) qs.set("tag", tagFilter);
      reviewDueEl.href = `#/review/${packId}?${qs}`;
      reviewDueEl.textContent = `Review ${matchingDue} due`;
    }
    countEl.textContent = `(${rows.length.toLocaleString("en")})`;
    if (!rows.length) {
      listEl.innerHTML = data.highlights.length
        ? `<p class="muted">No phrases match the current filter.</p>`
        : `<p class="muted">No phrases yet. Drag across a phrase or sentence while reading and tap <strong>Save phrase</strong> (or tap <strong>Expand to phrase</strong> inside any word lookup) to collect and review constructions here.</p>`;
      return;
    }

    listEl.innerHTML = `<ul class="passage-list">${rows.map((r) => {
      const h = r.highlight;
      const edition = encodeURIComponent(h.corpusId);
      const href = `#/${edition}/read/${encodeURIComponent(h.workSlug)}?cite=${encodeURIComponent(h.startCite)}&hl=${encodeURIComponent(h.id)}`;
      const statusLabel = !r.excerpt
        ? h.placed ? "not downloaded" : "not found in the text"
        : h.reviewState === "paused"
          ? "Paused · practice only"
          : h.reviewState === "mastered"
            ? "Mastered · practice only"
            : isDue(r, now)
              ? "due now"
              : `due ${formatDueDate(h.dueAt!, now)}`;
      const toggleLabel = h.reviewState === "active" ? "Pause review" : h.reviewState === "mastered" ? "Review again" : "Resume review";
      const nextState: HighlightReviewState = h.reviewState === "active" ? "paused" : "active";
      return `<li class="passage-item" data-hl-item="${esc(h.id)}">
        <div class="passage-top">
          <span><a class="passage-cite" href="${href}">${esc(citeOf(r))}</a></span>
          <span class="passage-stats passage-due">${esc(statusLabel)}</span>
        </div>
        ${renderSavedPassage(r.excerpt, h.quote, h.placed, `lang="${esc(pack.code)}"${dirAttr}`, "hl-excerpt")}
        ${r.translation ? renderRowTranslation(r.translation, { cls: "passage-tr", ref: r.translationRef, id: `hl-tr-${h.id}`, open: openTranslations.has(h.id) }) : ""}
        <div class="sp-hl-tags">
          <div class="hl-tag-list">${renderTagChipsHtml(h.tags)}</div>
          <input class="hl-tag-input" type="text" data-hl-tag-input list="hl-all-tags" autocomplete="off" spellcheck="false" placeholder="Add tag…" />
        </div>
        <div class="mw-card-foot">
          <textarea class="mw-note" rows="1" dir="auto" data-note-hl="${esc(h.id)}" placeholder="Note on phrasing or translation…">${esc(h.note ?? "")}</textarea>
          <button class="text-action muted-action" type="button" data-toggle-hl-state="${nextState}" data-hl-id="${esc(h.id)}">${toggleLabel}</button>
          <button class="text-action muted-action" type="button" data-remove-hl="${esc(h.id)}">Remove</button>
        </div>
      </li>`;
    }).join("")}</ul>`;
    applyDisplayScript(listEl, primary, pack);
  };

  const renderAll = () => {
    recomputeTags();
    renderSummary();
    renderTagBar();
    renderList();
  };
  renderAll();

  const hlMutations = new Map<string, Promise<unknown>>();
  const queueMutation = (id: string, fn: () => Promise<void>) => {
    const prev = hlMutations.get(id) ?? Promise.resolve();
    const next = prev.then(fn, fn);
    hlMutations.set(id, next);
    void next.finally(() => {
      if (hlMutations.get(id) === next) hlMutations.delete(id);
    });
    return next;
  };

  const updateTags = (id: string, transform: (prev: readonly string[]) => string[], opts?: { focusInput?: boolean }) =>
    queueMutation(id, async () => {
      const row = data.highlights.find((r) => r.highlight.id === id);
      if (!row) return;
      const normalized = normalizeTags(transform(row.highlight.tags));
      if (normalized.join("\0") === row.highlight.tags.join("\0")) return;
      try {
        const res = await db.call("updateHighlight", { id, tags: normalized });
        if (unmounted) return;
        row.highlight = res.highlight;
        recomputeTags();
        renderSummary();
        renderTagBar();
        const itemEl = listEl.querySelector<HTMLElement>(`[data-hl-item="${CSS.escape(id)}"]`);
        const stillVisible = filtered().some((r) => r.highlight.id === id);
        if (itemEl && stillVisible) {
          const tagListEl = itemEl.querySelector<HTMLElement>(".hl-tag-list");
          if (tagListEl) tagListEl.innerHTML = renderTagChipsHtml(res.highlight.tags);
          if (opts?.focusInput) itemEl.querySelector<HTMLInputElement>("[data-hl-tag-input]")?.focus();
        } else {
          renderList();
        }
      } catch (err) {
        toast(`Could not update tags: ${err instanceof Error ? err.message : String(err)}`);
      }
    });

  tagBarEl.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-filter-tag]");
    if (!btn) return;
    tagFilter = btn.dataset.filterTag!;
    renderTagBar();
    renderList();
  });

  listEl.addEventListener("change", (e) => {
    const area = (e.target as HTMLElement).closest<HTMLTextAreaElement>("[data-note-hl]");
    if (!area) return;
    const id = area.dataset.noteHl!;
    const raw = area.value;
    void queueMutation(id, async () => {
      try {
        const res = await db.call("updateHighlight", { id, note: raw });
        if (unmounted) return;
        const row = data.highlights.find((r) => r.highlight.id === id);
        if (row) row.highlight = res.highlight;
        toast("Note saved");
      } catch (err) {
        toast(`Could not save note: ${err instanceof Error ? err.message : String(err)}`);
      }
    });
  });

  listEl.addEventListener("keydown", (e) => {
    const input = (e.target as HTMLElement).closest<HTMLInputElement>("[data-hl-tag-input]");
    if (!input || (e.key !== "Enter" && e.key !== ",")) return;
    e.preventDefault();
    const id = input.closest<HTMLElement>("[data-hl-item]")?.dataset.hlItem;
    if (id && input.value.trim()) {
      const added = normalizeTags(input.value);
      input.value = "";
      void updateTags(id, (prev) => [...prev, ...added], { focusInput: true });
    }
  });

  listEl.addEventListener("focusout", (e) => {
    const input = (e.target as HTMLElement).closest<HTMLInputElement>("[data-hl-tag-input]");
    const nextFocus = e.relatedTarget as HTMLElement | null;
    if (!input || !input.value.trim() || nextFocus?.closest("[data-remove-hl], [data-hl-tag-rm]")) return;
    const id = input.closest<HTMLElement>("[data-hl-item]")?.dataset.hlItem;
    if (id) {
      const added = normalizeTags(input.value);
      input.value = "";
      void updateTags(id, (prev) => [...prev, ...added]);
    }
  });

  listEl.addEventListener("click", async (e) => {
    const target = e.target as HTMLElement;
    const rmTag = target.closest<HTMLButtonElement>("[data-hl-tag-rm]");
    if (rmTag) {
      const id = rmTag.closest<HTMLElement>("[data-hl-item]")?.dataset.hlItem;
      const toRemove = rmTag.dataset.hlTagRm;
      if (id && toRemove) {
        await updateTags(id, (prev) => prev.filter((t) => t !== toRemove));
      }
      return;
    }

    const stateBtn = target.closest<HTMLButtonElement>("[data-toggle-hl-state]");
    if (stateBtn && !stateBtn.disabled) {
      stateBtn.disabled = true;
      const id = stateBtn.dataset.hlId!;
      const nextState = stateBtn.dataset.toggleHlState as HighlightReviewState;
      try {
        const res = await db.call("updateHighlight", { id, reviewState: nextState });
        appState.bootInfo.dueReviewCount = res.dueReviewCount;
        window.dispatchEvent(new Event("glossa:review-updated"));
        if (unmounted) return;
        const row = data.highlights.find((r) => r.highlight.id === id);
        if (row) {
          row.highlight = res.highlight;
          row.inReview = res.highlight.reviewState === "active";
        }
        renderAll();
        toast(nextState === "paused" ? "Review paused" : "Resumed in review");
      } catch (err) {
        stateBtn.disabled = false;
        toast(`Could not update review state: ${err instanceof Error ? err.message : String(err)}`);
      }
      return;
    }

    const rmBtn = target.closest<HTMLButtonElement>("[data-remove-hl]");
    if (!rmBtn || rmBtn.disabled) return;
    rmBtn.disabled = true;
    const id = rmBtn.dataset.removeHl!;
    const removedIdx = data.highlights.findIndex((r) => r.highlight.id === id);
    const removedRow = removedIdx >= 0 ? data.highlights[removedIdx] : undefined;
    try {
      const res = await db.call("deleteHighlight", { id });
      appState.bootInfo.dueReviewCount = res.dueReviewCount;
      window.dispatchEvent(new Event("glossa:review-updated"));
      if (!unmounted) {
        data.highlights = data.highlights.filter((r) => r.highlight.id !== id);
        renderAll();
      }
      if (res.highlight && removedRow) {
        const deletedHl = res.highlight;
        const deletedAt = res.deletedAt;
        let restored = false;
        toast("Phrase removed", {
          actionLabel: "Undo",
          onAction: () => {
            if (restored) return;
            restored = true;
            void (async () => {
              try {
                const r = await db.call("restoreHighlight", { highlight: deletedHl, deletedAt });
                appState.bootInfo.dueReviewCount = r.dueReviewCount;
                window.dispatchEvent(new Event("glossa:review-updated"));
                if (!unmounted) {
                  if (!data.highlights.some((x) => x.highlight.id === r.highlight.id)) {
                    data.highlights.splice(Math.min(removedIdx, data.highlights.length), 0, {
                      ...removedRow,
                      highlight: r.highlight,
                      inReview: r.highlight.reviewState === "active",
                    });
                  }
                  renderAll();
                }
                toast("Phrase restored");
              } catch (err) {
                restored = false;
                toast(`Could not restore phrase: ${err instanceof Error ? err.message : String(err)}`);
              }
            })();
          },
        });
      } else {
        toast("Phrase removed");
      }
    } catch (err) {
      rmBtn.disabled = false;
      toast(`Could not remove phrase: ${err instanceof Error ? err.message : String(err)}`);
    }
  });

  document.getElementById("hl-q")!.addEventListener("input", (e) => {
    query = (e.target as HTMLInputElement).value.trim();
    renderList();
  });
  document.getElementById("hl-state")!.addEventListener("change", (e) => {
    stateFilter = (e.target as HTMLSelectElement).value as typeof stateFilter;
    renderList();
  });
  document.getElementById("hl-work")?.addEventListener("change", (e) => {
    workFilter = (e.target as HTMLSelectElement).value;
    renderList();
  });
  document.getElementById("hl-sort")!.addEventListener("change", (e) => {
    sortBy = (e.target as HTMLSelectElement).value as typeof sortBy;
    renderList();
  });

  document.getElementById("hl-export")!.addEventListener("click", () => {
    const rows = filtered();
    const isRtl = data.langDir === "rtl";
    const fileBase = `${packId}-${new Date().toISOString().slice(0, 10)}`;
    downloadCsv(`${fileBase}-phrases.csv`, [
      ["Front", "Back", "Tags", "Citation"],
      ...rows.map((r) => {
        const { quote } = r.highlight;
        const rawPassage = r.excerpt
          ? `${esc(r.excerpt.before)}<b>${esc(r.excerpt.match).replace(/\n/g, "<br>")}</b>${esc(r.excerpt.after)}`
          : quote ? `<b>${esc(quote.exact).replace(/\n/g, "<br>")}</b>` : esc(citeOf(r));
        const front = isRtl ? `<div dir="rtl">${rawPassage}</div>` : rawPassage;
        const backParts: string[] = [];
        if (r.highlight.note) backParts.push(esc(r.highlight.note).replace(/\n/g, "<br>"));
        if (r.translation) backParts.push(`<i>${translationLines(r.translation).map(esc).join("<br>")}</i>`);
        return [front, backParts.join("<br><br>"), r.highlight.tags.join(" "), citeOf(r)];
      }),
    ]);
    toast(`Exported ${rows.length} ${rows.length === 1 ? "phrase" : "phrases"}`);
  });

  applyDisplayScript(root, primary, pack);
  const unwire = wireTopbar({ readerId: primary, pack, onScriptChange: () => applyDisplayScript(root, primary, pack) });
  return () => {
    unmounted = true;
    unwire();
  };
}
