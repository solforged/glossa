// Notes: every saved phrase, card note and bookmark in every language, by work in reading order — filterable by
// language, kind, tag and text, edited in place, copied with citation, and exported as Markdown or Anki CSV.
import { resolvePackId, type PackId } from "../../../src/sites/registry";
import { languageLineHtml, readerHasForms, renderTopbar, wireTopbar } from "../chrome";
import { db } from "../db.client";
import {
  citedCopy, formatSpanCite, normalizeTags, notesMarkdown, type HighlightReviewState,
} from "../highlights";
import type { LanguagePack } from "../../../src/lang/types";
import type { CatalogWork } from "../../../src/lib/pack-codec";
import { applyDisplayScript, loadLanguagePack } from "../packs";
import type { NoteEntry } from "../protocol";
import { textMatcher } from "../reference-query";
import {
  downloadCsv, downloadText, esc, formatDueDate, renderRowTranslation, renderSavedPassage, renderTagChipsHtml,
  translationLines,
} from "../render";
import {
  appState, findCatalogReader, languageCrumbs, languageEditions, libraryCrumbs, toast, workHash,
} from "../state";
import type { ViewHost } from "../view-host";

type Phrase = Extract<NoteEntry, { kind: "highlight" }>;

/** What the "Show" menu offers; the review states are those of phrases on the original. */
const SHOW = {
  phrase: "Phrases",
  due: "Phrases due now",
  active: "Phrases in review",
  paused: "Phrases paused",
  mastered: "Phrases mastered",
  card: "Word notes",
  bookmark: "Bookmarks",
} as const;
type Show = keyof typeof SHOW;

/** Reading order groups the list by work; the others run across works. */
const ORDER = { "": "Reading order", newest: "Newest", due: "Due soonest" } as const;
type Order = keyof typeof ORDER;

const workOf = (e: NoteEntry): string => `${e.readerId}/${e.workSlug}`;

const keyOf = (e: NoteEntry): string => e.kind === "highlight" ? e.highlightId
  : e.kind === "card" ? `card ${e.cardId}`
  : `bookmark ${e.readerId}/${e.workSlug}/${e.cite}`;

const isDue = (e: NoteEntry, now: number): boolean => e.kind === "highlight" && e.excerpt !== null
  && e.highlight.reviewState === "active" && (e.highlight.dueAt === null || e.highlight.dueAt <= now);

const plural = (n: number, one: string, many = `${one}s`): string => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

export async function renderNotes(host: ViewHost, params: URLSearchParams): Promise<() => void> {
  const { root } = host;
  const lang = resolvePackId(params.get("lang") ?? "") ?? "";
  let entries = await db.call("getNotes", {});
  const packIdOf = (e: NoteEntry): PackId | undefined => resolvePackId(e.lang);
  const packs = new Map<PackId, LanguagePack>(await Promise.all(
    [...new Set([...entries.map(packIdOf), lang || undefined])].filter((id) => id !== undefined)
      .map(async (id) => [id, await loadLanguagePack(id)] as const),
  ));

  const languageName = (id: string) => appState.catalog?.languages[id]?.name ?? packs.get(id as PackId)?.name ?? id;
  const primary = lang ? languageEditions(lang)[0] : undefined;
  const pack = lang ? packs.get(lang) : undefined;
  const hasForms = primary && pack ? readerHasForms(pack, await db.call("getGrammarInventory", { readerId: primary })) : undefined;
  const title = lang ? `Notes · ${languageName(lang)}` : "Notes";

  let show = (params.get("show") ?? "") as Show | "";
  if (!(show in SHOW)) show = "";
  let tagFilter = normalizeTags([params.get("tag") ?? ""])[0] ?? "";
  let query = params.get("q") ?? "";
  let workFilter = params.get("work") ?? "";
  let order = (params.get("order") ?? "") as Order;
  if (!(order in ORDER)) order = "";
  let unmounted = false;

  const languages = [...new Set([...entries.map(packIdOf), lang || undefined])].filter((id) => id !== undefined)
    .sort((a, b) => languageName(a).localeCompare(languageName(b), "en"));

  host.commit(`${renderTopbar({
    crumbs: lang ? [...languageCrumbs(lang, languageName(lang)), { label: "Notes" }] : [...libraryCrumbs(), { label: "Notes" }],
    activeNav: lang ? "notes" : undefined,
    lang: lang || undefined,
    pack,
    hasForms,
  })}
  <main class="folio wide">
    <header class="folio-head">
      <div class="folio-row">
        <div class="folio-title">
          <h1>${esc(title)}</h1>
          <p class="folio-meta" id="nt-summary"></p>
        </div>
      </div>
      ${lang ? languageLineHtml(lang, "notes") : ""}
    </header>
    <div id="nt-tag-bar"></div>
    <div class="search-line">
      <input type="search" id="nt-q" value="${esc(query)}" placeholder="Filter by words, note, tag, or work…" aria-label="Filter notes" autocomplete="off" spellcheck="false" dir="auto" />
    </div>
    <div class="filter-strip mw-filters">
      ${languages.length > 1 || lang
        ? `<label>Language <select id="nt-lang"><option value="">All languages</option>${languages.map((id) =>
          `<option value="${esc(id)}"${id === lang ? " selected" : ""}>${esc(languageName(id))}</option>`).join("")}</select></label>`
        : ""}
      <label>Show <select id="nt-show"><option value="">Everything</option>${Object.entries(SHOW).map(([value, label]) =>
        `<option value="${value}"${value === show ? " selected" : ""}>${label}</option>`).join("")}</select></label>
      <label id="nt-work-label">Work <select id="nt-work"></select></label>
      <label>Order <select id="nt-order">${Object.entries(ORDER).map(([value, label]) =>
        `<option value="${value}"${value === order ? " selected" : ""}>${label}</option>`).join("")}</select></label>
    </div>
    <div class="mw-heading">
      <p class="muted" id="nt-count" role="status"></p>
      <div class="mw-heading-actions">
        <a class="text-action" id="nt-review-due" href="#/review" hidden></a>
        <button class="text-action" type="button" id="nt-export-md">Export Markdown</button>
        <button class="text-action" type="button" id="nt-export-csv">Export phrases (CSV)</button>
      </div>
    </div>
    <div id="nt-list"></div>
    <datalist id="nt-all-tags"></datalist>
  </main>`);

  document.title = title;
  appState.paletteContext = primary ? { readerId: primary } : {};

  const summaryEl = document.getElementById("nt-summary")!;
  const tagBarEl = document.getElementById("nt-tag-bar")!;
  const listEl = document.getElementById("nt-list")!;
  const countEl = document.getElementById("nt-count")!;
  const reviewDueEl = document.getElementById("nt-review-due") as HTMLAnchorElement;
  const datalistEl = document.getElementById("nt-all-tags")!;
  const csvBtn = document.getElementById("nt-export-csv")!;

  const inLanguage = () => lang ? entries.filter((e) => packIdOf(e) === lang) : entries;
  /** The entry's work, from the catalog when its edition is off the device. */
  const citedWork = (e: NoteEntry): Pick<CatalogWork, "slug" | "title" | "abbr" | "levels"> =>
    (e.workLevels.length ? undefined : findCatalogReader(e.readerId)?.works.find((w) => w.slug === e.workSlug))
      ?? { slug: e.workSlug, title: e.workTitle, abbr: e.workAbbr, levels: e.workLevels };
  const titleOf = (e: NoteEntry) => citedWork(e).title;
  const citeOf = (e: NoteEntry) => formatSpanCite(citedWork(e), e.cite, e.endCite);
  const hrefOf = (e: NoteEntry): string => {
    if (e.kind === "highlight") return `${workHash(e.readerId, e.workSlug, e.highlight.startCite)}&hl=${encodeURIComponent(e.highlightId)}`;
    const at = workHash(e.readerId, e.workSlug, e.cite);
    return e.kind === "card" && e.placed && e.quote ? `${at}&w=${encodeURIComponent(e.quote)}` : at;
  };
  const urlOf = (e: NoteEntry) => `${location.origin}${location.pathname}${hrefOf(e)}`;

  const filtered = (now = Date.now()): NoteEntry[] => {
    const matches = textMatcher(query);
    const rows = inLanguage().filter((e) =>
      (!tagFilter || e.tags.includes(tagFilter))
      && (!workFilter || workOf(e) === workFilter)
      && (!show
        || (show === "phrase" && e.kind === "highlight")
        || (show === "due" && isDue(e, now))
        || (e.kind === "highlight" && e.highlight.side === null && e.highlight.reviewState === show)
        || e.kind === show)
      && (!query || [e.quote, e.note, titleOf(e), e.kind === "highlight" ? e.translation : null, ...e.tags]
        .some((text) => text && matches(text))),
    );
    const nextDue = (e: NoteEntry) => e.kind === "highlight" && e.excerpt && e.highlight.reviewState === "active"
      ? e.highlight.dueAt ?? 0 : Infinity;
    if (order === "newest") rows.sort((a, b) => b.createdAt - a.createdAt);
    else if (order === "due") rows.sort((a, b) => nextDue(a) - nextDue(b) || b.createdAt - a.createdAt);
    return rows;
  };

  /** Keeps the filters in the address, so Back and reload return to the same list. */
  const keepFilters = () => {
    const next = new URLSearchParams();
    for (const [key, value] of [
      ["lang", lang], ["show", show], ["work", workFilter], ["order", order], ["tag", tagFilter], ["q", query],
    ] as const) {
      if (value) next.set(key, value);
    }
    history.replaceState(history.state, "", next.size ? `#/notes?${next}` : "#/notes");
  };

  const renderHead = () => {
    const scope = inLanguage();
    const now = Date.now();
    const tags = new Map<string, number>();
    for (const e of scope) for (const t of e.tags) tags.set(t, (tags.get(t) ?? 0) + 1);
    if (tagFilter && !tags.has(tagFilter)) tagFilter = "";
    const works = new Map(scope.map((e) => [workOf(e), titleOf(e)]));
    if (workFilter && !works.has(workFilter)) workFilter = "";
    document.getElementById("nt-work-label")!.hidden = works.size < 2;
    document.getElementById("nt-work")!.innerHTML = `<option value="">All works</option>${[...works].map(([value, name]) =>
      `<option value="${esc(value)}"${value === workFilter ? " selected" : ""}>${esc(name)}</option>`).join("")}`;
    const sorted = [...tags].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "en"));
    datalistEl.innerHTML = sorted.map(([tag]) => `<option value="${esc(tag)}"></option>`).join("");
    tagBarEl.innerHTML = sorted.length
      ? `<div class="hl-tag-bar" role="group" aria-label="Filter by tag">
        <button type="button" class="gchip" data-filter-tag="" aria-pressed="${!tagFilter}">All tags</button>
        ${sorted.map(([tag, n]) =>
          `<button type="button" class="gchip" data-filter-tag="${esc(tag)}" aria-pressed="${tagFilter === tag}">${esc(tag)} <span class="faint">${n}</span></button>`).join("")}
      </div>`
      : "";
    const count = (kind: NoteEntry["kind"]) => scope.filter((e) => e.kind === kind).length;
    const due = scope.filter((e) => isDue(e, now)).length;
    const [phrases, cards, bookmarks] = [count("highlight"), count("card"), count("bookmark")];
    summaryEl.textContent = [
      phrases ? `${plural(phrases, "phrase")}${due ? ` (${due} due)` : ""}` : "",
      cards ? plural(cards, "word note") : "",
      bookmarks ? plural(bookmarks, "bookmark") : "",
    ].filter(Boolean).join(" · ");
  };

  // Phrases whose passage translation the learner has opened; redrawing the list keeps these open.
  const openTranslations = new Set<string>();
  listEl.addEventListener("toggle", (e) => {
    const el = e.target;
    if (!(el instanceof HTMLDetailsElement) || !el.id.startsWith("nt-tr-")) return;
    const id = el.id.slice("nt-tr-".length);
    if (el.open) openTranslations.add(id);
    else openTranslations.delete(id);
  }, true);

  const itemHtml = (e: NoteEntry, now: number, withWork: boolean): string => {
    const id = packIdOf(e);
    const entryPack = id && packs.get(id);
    const onSide = e.side !== "source";
    const attrs = !onSide && entryPack
      ? `lang="${esc(entryPack.code)}"${entryPack.dir ? ` dir="${entryPack.dir}"` : ' dir="auto"'}`
      : 'dir="auto"';
    const missing = e.placed ? "not downloaded" : "not found in the text";
    let status: string;
    let passage: string;
    let extra = "";
    let reviewBtn = "";
    if (e.kind === "highlight" && !onSide) {
      const h = e.highlight;
      status = !e.excerpt ? `Phrase · ${missing}`
        : h.reviewState === "paused" ? "Phrase · review paused"
        : h.reviewState === "mastered" ? "Phrase · mastered"
        : isDue(e, now) ? "Phrase · due now" : `Phrase · due ${formatDueDate(h.dueAt!, now)}`;
      passage = renderSavedPassage(e.excerpt, h.quote, h.placed, attrs, "hl-excerpt");
      if (e.translation) {
        extra = renderRowTranslation(e.translation, {
          cls: "passage-tr", ref: e.translationRef, id: `nt-tr-${e.highlightId}`, open: openTranslations.has(e.highlightId),
        });
      }
      const label = h.reviewState === "active" ? "Pause review" : h.reviewState === "mastered" ? "Review again" : "Resume review";
      reviewBtn = `<button class="text-action muted-action" type="button" data-toggle-state="${h.reviewState === "active" ? "paused" : "active"}">${label}</button>`;
    } else {
      status = e.kind === "highlight" ? "Phrase · translation" : e.kind === "card" ? `Word note · ${e.lemma}` : "Bookmark";
      if (e.kind === "highlight" && !e.placed) status += " · not found in the text";
      passage = e.quote ? `<p class="passage-src" ${attrs}>${esc(e.quote)}</p>` : "";
    }
    const placeholder = e.kind === "highlight" ? "Note on phrasing or translation…"
      : e.kind === "card" ? "Note, shown when you review this card" : "Label this bookmark…";
    const rows = Math.min(8, (e.note ?? "").split("\n").reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 45)), 0));
    const tags = e.kind === "highlight"
      ? `<div class="sp-hl-tags">
          <div class="hl-tag-list">${renderTagChipsHtml(e.tags)}</div>
          <input class="hl-tag-input" type="text" data-hl-tag-input list="nt-all-tags" autocomplete="off" spellcheck="false" placeholder="Add tag…" aria-label="Add tag" />
        </div>`
      : "";
    return `<li class="passage-item" data-note-item="${esc(keyOf(e))}" data-reader="${esc(e.readerId)}">
      <div class="passage-top">
        <span><a class="passage-cite" href="${esc(hrefOf(e))}">${withWork ? `<bdi>${esc(titleOf(e))}</bdi> · ` : ""}${esc(citeOf(e))}</a></span>
        <span class="passage-stats passage-due">${esc(status)}</span>
      </div>
      ${passage}
      ${extra}
      ${tags}
      <div class="mw-card-foot">
        <textarea class="mw-note" rows="${rows}" dir="auto" data-note aria-label="${e.kind === "bookmark" ? "Bookmark label" : "Note"}" placeholder="${placeholder}">${esc(e.note ?? "")}</textarea>
        <button class="text-action muted-action" type="button" data-copy>Copy</button>
        ${reviewBtn}
        <button class="text-action muted-action" type="button" data-remove>${e.kind === "card" ? "Remove note" : "Remove"}</button>
      </div>
    </li>`;
  };

  const renderList = () => {
    const now = Date.now();
    const rows = filtered(now);
    const due = rows.filter((e) => isDue(e, now)).length;
    reviewDueEl.hidden = due === 0;
    if (due) {
      const qs = new URLSearchParams({ kind: "highlight" });
      if (tagFilter) qs.set("tag", tagFilter);
      reviewDueEl.href = `#/review${lang ? `/${lang}` : ""}?${qs}`;
      reviewDueEl.textContent = `Review ${due} due`;
    }
    const narrowed = Boolean(query || show || tagFilter || workFilter);
    countEl.textContent = narrowed ? plural(rows.length, "match", "matches") : "";
    csvBtn.hidden = !rows.some((e) => e.kind === "highlight" && e.side === "source");
    document.getElementById("nt-export-md")!.hidden = !rows.length;
    if (!rows.length) {
      listEl.innerHTML = inLanguage().length
        ? `<p class="muted">Nothing matches the current filter.</p>`
        : `<p class="muted">Nothing saved yet. Drag across words while reading and tap <strong>Save phrase</strong>, or tap ☆ beside a passage to bookmark it.</p>`;
      return;
    }
    if (order) {
      listEl.innerHTML = `<ul class="passage-list">${rows.map((e) => itemHtml(e, now, true)).join("")}</ul>`;
    } else {
      const works = new Map<string, NoteEntry[]>();
      for (const e of rows) {
        const group = works.get(workOf(e));
        if (group) group.push(e);
        else works.set(workOf(e), [e]);
      }
      listEl.innerHTML = [...works.values()].map((group) => {
        const first = group[0]!;
        const id = packIdOf(first);
        const where = [lang || !id ? "" : languageName(id), findCatalogReader(first.readerId)?.shortName ?? first.readerId]
          .filter((part, i, all) => part && all.indexOf(part) === i).join(" · ");
        return `<section class="mw-section">
          <h2 class="lang-heading"><bdi>${esc(titleOf(first))}</bdi> <span class="faint">${esc(where)}</span></h2>
          <ul class="passage-list">${group.map((e) => itemHtml(e, now, false)).join("")}</ul>
        </section>`;
      }).join("");
    }
    for (const item of listEl.querySelectorAll<HTMLElement>("[data-reader]")) {
      const readerId = item.dataset.reader!;
      const id = findCatalogReader(readerId)?.pack;
      const itemPack = id ? packs.get(id as PackId) : undefined;
      if (itemPack) applyDisplayScript(item, readerId, itemPack);
    }
  };

  const renderAll = () => {
    renderHead();
    renderList();
  };
  renderAll();

  const mutations = new Map<string, Promise<unknown>>();
  /** Changes to one entry run one after another; `failure` leads the message when one throws. */
  const mutate = (key: string, failure: string, fn: (entry: NoteEntry) => Promise<void>) => {
    const run = async () => {
      const entry = entries.find((e) => keyOf(e) === key);
      if (!entry) return;
      try {
        await fn(entry);
      } catch (err) {
        toast(`${failure}: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
    const next = (mutations.get(key) ?? Promise.resolve()).then(run);
    mutations.set(key, next);
    void next.finally(() => {
      if (mutations.get(key) === next) mutations.delete(key);
    });
  };

  const reviewChanged = (dueReviewCount: number) => {
    appState.bootInfo.dueReviewCount = dueReviewCount;
    window.dispatchEvent(new Event("glossa:review-updated"));
  };

  /** Takes a saved phrase's record as the worker returned it. */
  const applyHighlight = (entry: Phrase, highlight: Phrase["highlight"]) => {
    entry.highlight = highlight;
    entry.note = highlight.note;
    entry.tags = highlight.tags;
  };

  const saveNote = (key: string, raw: string) => mutate(key, "Could not save note", async (entry) => {
    const note = raw.trim() || null;
    if (note === entry.note) return;
    if (entry.kind === "highlight") applyHighlight(entry, (await db.call("updateHighlight", { id: entry.highlightId, note: raw })).highlight);
    else if (entry.kind === "card") {
      await db.call("setCardNote", { cardId: entry.cardId, note: raw });
      entry.note = note;
    } else {
      await db.call("setBookmarkLabel", { corpusId: entry.readerId, workSlug: entry.workSlug, cite: entry.cite, label: raw });
      entry.note = note;
    }
    toast("Note saved");
  });

  const updateTags = (key: string, transform: (prev: readonly string[]) => string[], focusInput = false) =>
    mutate(key, "Could not update tags", async (entry) => {
      if (entry.kind !== "highlight") return;
      const tags = normalizeTags(transform(entry.tags));
      if (tags.join("\0") === entry.tags.join("\0")) return;
      applyHighlight(entry, (await db.call("updateHighlight", { id: entry.highlightId, tags })).highlight);
      if (unmounted) return;
      renderAll();
      if (focusInput) listEl.querySelector<HTMLInputElement>(`[data-note-item="${CSS.escape(key)}"] [data-hl-tag-input]`)?.focus();
    });

  /** Removes an entry (a card keeps its place in review and loses only its note) and offers it back. */
  const remove = (key: string) => mutate(key, "Could not remove", async (entry) => {
    let restore: () => Promise<NoteEntry>;
    let done: string;
    if (entry.kind === "highlight") {
      const { highlight, deletedAt, dueReviewCount } = await db.call("deleteHighlight", { id: entry.highlightId });
      reviewChanged(dueReviewCount);
      done = "Phrase removed";
      restore = async () => {
        const res = await db.call("restoreHighlight", { highlight: highlight!, deletedAt });
        reviewChanged(res.dueReviewCount);
        applyHighlight(entry, res.highlight);
        return entry;
      };
    } else if (entry.kind === "card") {
      await db.call("setCardNote", { cardId: entry.cardId, note: "" });
      done = "Note removed";
      restore = async () => {
        await db.call("setCardNote", { cardId: entry.cardId, note: entry.note! });
        return entry;
      };
    } else {
      const toggle = () => db.call("toggleBookmark", {
        corpusId: entry.readerId, workSlug: entry.workSlug, cite: entry.cite, label: entry.note ?? undefined,
      });
      await toggle();
      done = "Bookmark removed";
      restore = async () => {
        await toggle();
        return entry;
      };
    }
    const at = entries.indexOf(entry);
    entries = entries.filter((e) => e !== entry);
    if (!unmounted) renderAll();
    let restored = false;
    toast(done, {
      actionLabel: "Undo",
      onAction: () => {
        if (restored) return;
        restored = true;
        void restore().then((back) => {
          if (unmounted) return;
          entries.splice(at, 0, back);
          renderAll();
          toast("Restored");
        }).catch((err) => {
          restored = false;
          toast(`Could not restore: ${err instanceof Error ? err.message : String(err)}`);
        });
      },
    });
  });

  const itemKey = (el: Element) => el.closest<HTMLElement>("[data-note-item]")!.dataset.noteItem!;

  tagBarEl.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-filter-tag]");
    if (!btn) return;
    tagFilter = btn.dataset.filterTag!;
    keepFilters();
    renderAll();
  });

  listEl.addEventListener("change", (e) => {
    const area = (e.target as HTMLElement).closest<HTMLTextAreaElement>("[data-note]");
    if (area) saveNote(itemKey(area), area.value);
  });

  const addTags = (input: HTMLInputElement, focusInput: boolean) => {
    const added = normalizeTags(input.value);
    input.value = "";
    if (added.length) updateTags(itemKey(input), (prev) => [...prev, ...added], focusInput);
  };

  listEl.addEventListener("keydown", (e) => {
    const input = (e.target as HTMLElement).closest<HTMLInputElement>("[data-hl-tag-input]");
    if (!input || (e.key !== "Enter" && e.key !== ",")) return;
    e.preventDefault();
    addTags(input, true);
  });

  listEl.addEventListener("focusout", (e) => {
    const input = (e.target as HTMLElement).closest<HTMLInputElement>("[data-hl-tag-input]");
    const next = e.relatedTarget as HTMLElement | null;
    if (input && !next?.closest("[data-remove], [data-hl-tag-rm]")) addTags(input, false);
  });

  listEl.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
    if (!btn) return;
    const key = itemKey(btn);
    if (btn.dataset.hlTagRm) {
      const gone = btn.dataset.hlTagRm;
      updateTags(key, (prev) => prev.filter((t) => t !== gone));
    } else if (btn.hasAttribute("data-copy")) {
      const entry = entries.find((x) => keyOf(x) === key)!;
      const note = btn.closest("li")!.querySelector<HTMLTextAreaElement>("[data-note]")!.value;
      navigator.clipboard?.writeText(citedCopy(entry.quote, citeOf(entry), note, urlOf(entry))).catch(() => {});
      toast("Copied");
    } else if (btn.dataset.toggleState) {
      const reviewState = btn.dataset.toggleState as HighlightReviewState;
      mutate(key, "Could not update review state", async (entry) => {
        if (entry.kind !== "highlight") return;
        const res = await db.call("updateHighlight", { id: entry.highlightId, reviewState });
        reviewChanged(res.dueReviewCount);
        applyHighlight(entry, res.highlight);
        if (unmounted) return;
        renderAll();
        toast(reviewState === "paused" ? "Review paused" : "Resumed in review");
      });
    } else if (btn.hasAttribute("data-remove")) {
      remove(key);
    }
  });

  document.getElementById("nt-q")!.addEventListener("input", (e) => {
    query = (e.target as HTMLInputElement).value.trim();
    keepFilters();
    renderList();
  });
  document.getElementById("nt-show")!.addEventListener("change", (e) => {
    show = (e.target as HTMLSelectElement).value as Show | "";
    keepFilters();
    renderList();
  });
  document.getElementById("nt-work")!.addEventListener("change", (e) => {
    workFilter = (e.target as HTMLSelectElement).value;
    keepFilters();
    renderList();
  });
  document.getElementById("nt-order")!.addEventListener("change", (e) => {
    order = (e.target as HTMLSelectElement).value as Order;
    keepFilters();
    renderList();
  });
  // Another language has its own top bar, so it is another page.
  document.getElementById("nt-lang")?.addEventListener("change", (e) => {
    const value = (e.target as HTMLSelectElement).value;
    const next = new URLSearchParams();
    if (value) next.set("lang", value);
    if (show) next.set("show", show);
    if (order) next.set("order", order);
    if (query) next.set("q", query);
    location.hash = next.size ? `#/notes?${next}` : "#/notes";
  });

  document.getElementById("nt-export-md")!.addEventListener("click", () => {
    const rows = filtered();
    // Markdown groups by work, whatever order the list is in.
    if (order) rows.sort((a, b) => entries.indexOf(a) - entries.indexOf(b));
    const day = new Date().toISOString().slice(0, 10);
    downloadText(`${lang || "glossa"}-notes-${day}.md`, notesMarkdown(rows.map((e) => {
      const id = packIdOf(e);
      return {
        heading: [titleOf(e), id ? languageName(id) : ""].filter(Boolean).join(" · "),
        quote: e.quote,
        cite: e.kind === "bookmark" ? `${citeOf(e)} (bookmark)` : citeOf(e),
        note: e.note,
        tags: e.tags,
        url: urlOf(e),
      };
    })), "text/markdown");
    toast(`Exported ${plural(rows.length, "note")}`);
  });

  // For Anki: phrases on the original, which are what review drills.
  csvBtn.addEventListener("click", () => {
    const rows = filtered().filter((e): e is Phrase => e.kind === "highlight" && e.side === "source");
    downloadCsv(`${lang || "glossa"}-${new Date().toISOString().slice(0, 10)}-phrases.csv`, [
      ["Front", "Back", "Tags", "Citation"],
      ...rows.map((r) => {
        const { quote } = r.highlight;
        const rawPassage = r.excerpt
          ? `${esc(r.excerpt.before)}<b>${esc(r.excerpt.match).replace(/\n/g, "<br>")}</b>${esc(r.excerpt.after)}`
          : quote ? `<b>${esc(quote.exact).replace(/\n/g, "<br>")}</b>` : esc(citeOf(r));
        const id = packIdOf(r);
        const front = id && packs.get(id)?.dir === "rtl" ? `<div dir="rtl">${rawPassage}</div>` : rawPassage;
        const back: string[] = [];
        if (r.note) back.push(esc(r.note).replace(/\n/g, "<br>"));
        if (r.translation) back.push(`<i>${translationLines(r.translation).map(esc).join("<br>")}</i>`);
        return [front, back.join("<br><br>"), r.tags.join(" "), citeOf(r)];
      }),
    ]);
    toast(`Exported ${plural(rows.length, "phrase")}`);
  });

  if (pack && primary) applyDisplayScript(root, primary, pack);
  const unwire = wireTopbar(primary && pack
    ? { readerId: primary, pack, onScriptChange: () => applyDisplayScript(root, primary, pack) }
    : {});
  return () => {
    unmounted = true;
    unwire();
  };
}
