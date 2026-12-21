// Words: what a learner has collected in one language across its editions (marked and looked-up words, tracked
// grammar, review cards with notes), filterable by work, word class and grammar, and exportable as CSV for Anki or a
// spreadsheet. Without a language, an index of the languages on the device.
import { PACK_CODES, type PackId } from "../../../src/sites/registry";
import { formatCite } from "../../../src/lib/cite";
import { parseMorph } from "../../../src/lib/morph";
import { languageLineHtml, readerHasForms, renderTopbar, wireTopbar } from "../chrome";
import { db } from "../db.client";
import { applyDisplayScript, loadLanguagePack } from "../packs";
import type { MyCardRow, MyWordRow, MyWordsData } from "../protocol";
import { downloadCsv, esc, formatDueDate, formSearchExamples, grammarChipTitle, grammarInventoryGroups } from "../render";
import { appState, languageCrumbs, languageEditions, libraryCrumbs, toast, wordsJoinReviewCopy } from "../state";
import {
  createGrammarMatcher,
  grammarFeatureLabel,
  isUninflectedLang,
  matchesTextQuery,
  nextVocabStatus,
  VOCAB_KNOWN,
  VOCAB_LABELS,
  VOCAB_LEARNING,
  VOCAB_NEW,
  vocabCycleHint,
  wordClassOptions,
  type VocabStatus,
} from "../study";
import type { ViewHost } from "../view-host";

const PAGE_SIZE = 200;

/** The languages with an edition on this device, those you have done most in first; a single one opens directly. */
async function renderWordsIndex(host: ViewHost): Promise<() => void> {
  const installed = Object.keys(appState.catalog?.languages ?? {}).filter((id) => languageEditions(id).length);
  if (installed.length === 1) {
    history.replaceState(null, "", `#/words/${installed[0]}`);
    return renderLanguageWords(host, installed[0]!);
  }
  const summary = new Map((await db.call("getLanguageSummary")).map((s) => [s.lang, s]));
  const entries = installed.map((id) => {
    const s = summary.get(PACK_CODES[id as PackId]);
    const counts = s
      ? [
        s.learning ? `${s.learning.toLocaleString("en")} learning` : "",
        s.known ? `${s.known.toLocaleString("en")} known` : "",
        s.cards ? `${s.cards.toLocaleString("en")} ${s.cards === 1 ? "card" : "cards"}` : "",
        s.highlights ? `${s.highlights.toLocaleString("en")} ${s.highlights === 1 ? "phrase" : "phrases"}` : "",
      ].filter(Boolean)
      : [];
    return { id, name: appState.catalog!.languages[id]!.name, counts, weight: s ? s.learning + s.known + s.lookedUp + s.cards + s.highlights : 0 };
  }).sort((a, b) => b.weight - a.weight || a.name.localeCompare(b.name, "en"));

  host.commit(`${renderTopbar({ crumbs: [...libraryCrumbs(), { label: "Words" }], activeNav: "words" })}
  <main class="folio">
    <header class="folio-head">
      <h1>Words</h1>
      <p class="folio-meta">What you are learning, by language: each language's words and review cards draw on all its editions.</p>
    </header>
    ${entries.length
      ? `<ul class="index-list">${entries.map((e) =>
        `<li><a class="directory-link" href="#/words/${e.id}">${esc(e.name)}<small>${esc(e.counts.join(" · ") || "nothing yet")}</small></a></li>`).join("")}</ul>`
      : `<p class="muted">No texts are on this device yet. Open one from the <a href="#/">Library</a>; the words you look up and mark collect here.</p>`}
  </main>`);
  document.title = "Words · Glossa";
  appState.paletteContext = {};
  return wireTopbar({});
}

export async function renderWords(host: ViewHost, packId?: string): Promise<() => void> {
  return packId ? renderLanguageWords(host, packId) : renderWordsIndex(host);
}

async function renderLanguageWords(host: ViewHost, packId: string): Promise<() => void> {
  const { root } = host;
  const editions = languageEditions(packId);
  const langName = appState.catalog?.languages[packId]?.name ?? packId;
  const crumbs = [...languageCrumbs(packId, langName), { label: "Words" }];
  if (!editions.length) {
    host.commit(`${renderTopbar({ crumbs, lang: packId, activeNav: "words" })}
    <main class="folio">
      <header class="folio-head"><h1>Words · ${esc(langName)}</h1>${languageLineHtml(packId, "words")}</header>
      <p class="muted">No ${esc(langName)} edition is on this device, so there are no texts to show your words in. Open one from the <a href="#/">Library</a>.</p>
    </main>`);
    document.title = `Words · ${langName}`;
    appState.paletteContext = {};
    return wireTopbar({});
  }
  // The first edition gives the language's links to drills and forms, and keeps its display script.
  const primary = editions[0]!;
  const [data, inventory, pack, summaries] = await Promise.all([
    db.call("getMyWords", { lang: PACK_CODES[packId as PackId], readerIds: editions }),
    db.call("getGrammarInventory", { readerId: primary }),
    loadLanguagePack(packId),
    db.call("getLanguageSummary"),
  ]);
  // Phrases come due too, and Review (and the top bar's badge) counts them with the cards.
  const duePhrases = summaries.find((s) => s.lang === PACK_CODES[packId as PackId])?.duePhrases ?? 0;
  const featureLabel = (key: string) => grammarFeatureLabel(key, (m) => pack.describeMorph(m)) || key;
  const dirAttr = data.langDir ? ` dir="${data.langDir}"` : "";
  // The classes the language's words have, named as the Class column names them (a card's class is its word's).
  const classOptions = wordClassOptions(data.words.map((w) => ({ upos: w.upos, label: pack.describeMorph(w.morph).pos })));
  // The grammar to name as examples comes from this language's own texts. A language with no inflection (Classical Chinese)
  // has no grammar to track, and the reader shows no features to click, so it gets no section.
  const grammarExamples = formSearchExamples(grammarInventoryGroups(inventory, pack));
  const hasGrammarSection = !isUninflectedLang(packId);
  const workCount = data.editions.reduce((n, ed) => n + ed.works.length, 0);
  const workOptions = (ed: MyWordsData["editions"][number]) =>
    ed.works.map((w) => `<option value="${esc(ed.readerId)}/${esc(w.slug)}">${esc(w.title)}</option>`).join("");

  let statusFilter: "learning" | "known" | "looked" | "all" = data.words.some((w) => w.status === VOCAB_LEARNING) ? "learning" : "all";
  let workFilter = "";
  let classFilter = "";
  let grammarFilter = "";
  let wordSort: "recent" | "freq" | "lookups" | "alpha" = "recent";
  let cardSort: "due" | "newest" = "due";
  let cardDueFilter: "all" | "due" = "all";
  let cardKindFilter: "all" | "word" | "form" = "all";
  let query = "";
  let wordsShown = PAGE_SIZE;
  let unmounted = false;

  host.commit(`${renderTopbar({ crumbs, lang: packId, activeNav: "words", pack, hasForms: readerHasForms(pack, inventory) })}
  <main class="folio wide">
    <header class="folio-head">
      <div class="folio-row">
        <div class="folio-title">
          <h1>Words · ${esc(data.langName)}</h1>
          <p class="folio-meta" id="mw-summary"></p>
        </div>
      </div>
      ${languageLineHtml(packId, "words")}
    </header>
    ${hasGrammarSection ? `<section class="mw-section">
      <p class="lang-heading">Grammar you track</p>
      ${data.grammar.length ? `<div id="mw-grammar"></div>`
        : `<p class="muted mw-grammar-empty">None yet. While reading, click a word, then a feature of its form${grammarExamples.length ? ` (${esc(grammarExamples.join(", "))})` : ""} to track it in every word.</p>`}
    </section>` : ""}
    <div class="search-line">
      <input type="search" id="mw-q" placeholder="Filter by word, gloss or note…" autocomplete="off" spellcheck="false" dir="auto" />
    </div>
    <div class="filter-strip mw-filters">
      <label>Words
        <select id="mw-status">
          <option value="learning">Learning</option>
          <option value="known">Known</option>
          <option value="looked">Looked up, not marked</option>
          <option value="all">All</option>
        </select>
      </label>
      ${workCount > 1
        ? `<label>Work <select id="mw-work"><option value="">All works</option>${data.editions.length > 1
          ? data.editions.map((ed) => `<optgroup label="${esc(ed.name)}">${workOptions(ed)}</optgroup>`).join("")
          : workOptions(data.editions[0]!)}</select></label>`
        : ""}
      <label>Class
        <select id="mw-class">
          <option value="">All</option>
          ${classOptions.map((c) => `<option value="${c.key}">${c.label}</option>`).join("")}
        </select>
      </label>
      ${data.grammar.length ? `<label title="Cards whose form carries this grammar">Cards with
        <select id="mw-grammar-filter"></select>
      </label>` : ""}
    </div>
    <section class="mw-section">
      <div class="mw-heading">
        <h2 class="lang-heading">Words <span class="faint" id="mw-words-count"></span></h2>
        <div class="mw-heading-actions">
          <label class="mw-inline-sort">Order
            <select id="mw-word-sort">
              <option value="recent">Recent</option>
              <option value="freq">Most frequent</option>
              <option value="lookups">Most looked up</option>
              <option value="alpha">A–Z</option>
            </select>
          </label>
          <button class="text-action" type="button" id="mw-export-words">Export words (CSV)</button>
        </div>
      </div>
      <div id="mw-words"></div>
    </section>
    <section class="mw-section">
      <div class="mw-heading">
        <h2 class="lang-heading">Review cards <span class="faint" id="mw-cards-count"></span></h2>
        <div class="mw-heading-actions">
          <a class="text-action" id="mw-review-due" href="#/review/${packId}" hidden></a>
          <button class="text-action" type="button" id="mw-export-cards">Export cards (CSV)</button>
        </div>
      </div>
      <div class="filter-strip mw-filters mw-card-filters" id="mw-card-filters"${data.cards.length ? "" : " hidden"}>
        <label>Status
          <select id="mw-card-due">
            <option value="all">All</option>
            <option value="due">Due now</option>
          </select>
        </label>
        <label>Kind
          <select id="mw-card-kind">
            <option value="all">All</option>
            <option value="word">Words</option>
            <option value="form">Forms</option>
          </select>
        </label>
        <label>Order
          <select id="mw-card-sort">
            <option value="due">Due soonest</option>
            <option value="newest">Newest</option>
          </select>
        </label>
      </div>
      <div id="mw-cards"></div>
    </section>
  </main>`);

  document.title = `Words · ${data.langName}`;
  appState.paletteContext = { readerId: primary };

  const summaryEl = document.getElementById("mw-summary")!;
  const grammarEl = document.getElementById("mw-grammar");
  const grammarFilterEl = document.getElementById("mw-grammar-filter") as HTMLSelectElement | null;
  const wordsEl = document.getElementById("mw-words")!;
  const cardsEl = document.getElementById("mw-cards")!;
  (document.getElementById("mw-status") as HTMLSelectElement).value = statusFilter;

  const matchesQuery = (...texts: (string | null)[]) => matchesTextQuery(query, (t) => pack.searchKey(t), texts);
  const inClass = (upos: string) => !classFilter || (classOptions.find((c) => c.key === classFilter)?.upos.includes(upos) ?? false);

  const filteredWords = (): MyWordRow[] => {
    const rows = data.words.filter((w) =>
      (statusFilter === "all"
        || (statusFilter === "learning" && w.status === VOCAB_LEARNING)
        || (statusFilter === "known" && w.status === VOCAB_KNOWN)
        || (statusFilter === "looked" && w.status === VOCAB_NEW))
      && (!workFilter || w.works.includes(workFilter))
      && inClass(w.upos)
      && matchesQuery(w.lemma, w.gloss));
    if (wordSort === "freq") rows.sort((a, b) => b.count - a.count || a.lemma.localeCompare(b.lemma, data.langCode));
    else if (wordSort === "lookups") rows.sort((a, b) => b.lookups - a.lookups || b.updatedAt - a.updatedAt);
    else if (wordSort === "alpha") rows.sort((a, b) => pack.fold(a.lemma).localeCompare(pack.fold(b.lemma)) || a.lemma.localeCompare(b.lemma));
    else rows.sort((a, b) => b.updatedAt - a.updatedAt);
    return rows;
  };

  const isDue = (c: MyCardRow, now: number) =>
    c.inReview && c.excerpt !== null && (c.card.dueAt === null || c.card.dueAt <= now);
  const filteredCards = (now = Date.now()): MyCardRow[] => {
    const hasGrammar = grammarFilter ? createGrammarMatcher([grammarFilter]) : null;
    const rows = data.cards.filter((c) =>
      (!workFilter || `${c.card.corpusId}/${c.card.workSlug}` === workFilter)
      && (!classFilter || inClass(parseMorph(c.card.morphUd ?? "").upos))
      && (!hasGrammar || hasGrammar(c.card.morphUd ?? ""))
      && (cardDueFilter === "all" || isDue(c, now))
      && (cardKindFilter === "all" || c.card.kind === cardKindFilter)
      && matchesQuery(c.card.lemma, c.gloss, c.card.userNote));
    if (cardSort === "due") {
      const nextDue = (c: MyCardRow) => c.inReview && c.excerpt ? c.card.dueAt ?? 0 : Infinity;
      rows.sort((a, b) => nextDue(a) - nextDue(b) || b.card.createdAt - a.card.createdAt);
    } else rows.sort((a, b) => b.card.createdAt - a.card.createdAt);
    return rows;
  };

  const parseOf = (morph: string | null) => {
    if (!morph) return "";
    const d = pack.describeMorph(morph);
    return d.form ? `${d.form} (${d.pos})` : d.pos;
  };
  const citeOf = (c: MyCardRow) => formatCite({ slug: c.card.workSlug, abbr: c.workAbbr, levels: c.workLevels }, c.excerpt?.cite ?? c.card.cite);

  const renderSummary = () => {
    const count = (st: VocabStatus) => data.words.filter((w) => w.status === st).length;
    const tracked = data.grammar.filter((g) => g.status !== VOCAB_NEW).length;
    summaryEl.textContent = `${count(VOCAB_LEARNING)} learning · ${count(VOCAB_KNOWN)} known · ${count(VOCAB_NEW)} looked up · `
      + (data.grammar.length ? `${tracked} grammar ${tracked === 1 ? "feature" : "features"} · ` : "")
      + `${data.cards.length} review ${data.cards.length === 1 ? "card" : "cards"}`
      + (data.editions.length > 1 ? ` · in ${data.editions.map((ed) => ed.name).join(" and ")}` : "");
  };

  const renderGrammar = () => {
    if (grammarEl) {
      grammarEl.innerHTML = `<div class="gchips">${data.grammar.map((g) => {
        const label = featureLabel(g.feat);
        const f = encodeURIComponent(g.feat);
        // An uninflected language has no forms search and no parsing drill to land on.
        const links = isUninflectedLang(packId) ? ""
          : ` <a class="faint" href="#/${encodeURIComponent(primary)}/forms?f=${f}" title="Every ${esc(label)} in the texts">find</a>`
            + ` <a class="faint" href="#/words/${packId}/study?tab=parsing&amp;g=${f}" title="Parse ${esc(label)} forms in context">drill</a>`;
        return `<span class="mw-gfeat"><button type="button" class="gchip" data-gfeat="${esc(g.feat)}" data-gstate="${g.status}" aria-pressed="${g.status !== VOCAB_NEW}" title="${esc(grammarChipTitle(label, g.status))}">${esc(label)}</button>${links}</span>`;
      }).join("")}</div>`;
    }
    if (!grammarFilterEl) return;
    const current = grammarFilter;
    grammarFilterEl.innerHTML = `<option value="">Any form</option>`
      + data.grammar.map((g) => `<option value="${esc(g.feat)}">${esc(featureLabel(g.feat))}</option>`).join("");
    grammarFilterEl.value = data.grammar.some((g) => g.feat === current) ? current : "";
  };

  /** `lemma\0homograph` of the words with a review card: those cannot be New. */
  const cardLemmaKeys = () => new Set(data.cards.map((c) => `${c.card.lemma}\0${c.card.homograph}`));

  const renderWords = () => {
    const rows = filteredWords();
    document.getElementById("mw-words-count")!.textContent = `(${rows.length.toLocaleString("en")})`;
    if (!rows.length) {
      wordsEl.innerHTML = `<p class="muted">No words match. Words appear here once you mark them or look them up while reading.</p>`;
      return;
    }
    const carded = cardLemmaKeys();
    wordsEl.innerHTML = `<div class="table-scroll"><table class="ruled-table mw-table">
      <thead><tr><th>Word</th><th class="lex-col-class">Class</th><th>Gloss</th><th class="num">In texts</th><th class="num">Looked up</th><th class="num">Status</th></tr></thead>
      <tbody>${rows.slice(0, wordsShown).map((w) => {
        const pos = pack.describeMorph(w.morph).pos;
        const hasCards = carded.has(`${w.lemma}\0${w.homograph}`);
        return `<tr>
          <td><a href="#/${encodeURIComponent(w.readerId)}/lemma/${w.lemmaId}?scope=language" lang="${esc(pack.code)}">${esc(w.lemma)}</a><span class="lex-pos-sub">${esc(pos)}</span></td>
          <td class="lex-col-class muted" style="font-style:italic">${esc(pos)}</td>
          <td>${esc(w.gloss)}</td>
          <td class="num mw-texts">${w.count.toLocaleString("en")}</td>
          <td class="num mw-lookups">${w.lookups ? `${w.lookups}×` : ""}</td>
          <td class="num mw-status"><button class="text-action${w.status === VOCAB_NEW ? " muted-action" : ""}" type="button" data-cycle-word="${w.lemmaId}" data-edition="${esc(w.readerId)}" data-cycle-status="${w.status}" title="${vocabCycleHint(w.status, hasCards)}">${VOCAB_LABELS[w.status]}</button></td>
        </tr>`;
      }).join("")}</tbody>
    </table></div>
    ${rows.length > wordsShown ? `<p><button class="text-action" type="button" id="mw-more">Show all ${rows.length.toLocaleString("en")}</button></p>` : ""}`;
    applyDisplayScript(wordsEl, primary, pack);
  };

  const renderCards = () => {
    const now = Date.now();
    const dueCount = data.cards.reduce((n, c) => n + Number(isDue(c, now)), 0) + duePhrases;
    const reviewDueEl = document.getElementById("mw-review-due")!;
    reviewDueEl.hidden = dueCount === 0;
    if (dueCount > 0) reviewDueEl.textContent = `Review ${dueCount} due`;
    document.getElementById("mw-card-filters")!.hidden = data.cards.length === 0;
    const rows = filteredCards(now);
    document.getElementById("mw-cards-count")!.textContent = `(${rows.length.toLocaleString("en")})`;
    if (!rows.length) {
      cardsEl.innerHTML = `<p class="muted">No cards match. ${wordsJoinReviewCopy()} with the line where you met it.</p>`;
      return;
    }
    cardsEl.innerHTML = `<ul class="passage-list">${rows.map((c) => {
      const edition = encodeURIComponent(c.card.corpusId);
      const href = `#/${edition}/read/${encodeURIComponent(c.card.workSlug)}?cite=${encodeURIComponent(c.card.cite)}`
        + (c.excerpt ? `&w=${encodeURIComponent(c.excerpt.match)}` : "");
      const lemma = c.lemmaId !== null
        ? `<a href="#/${edition}/lemma/${c.lemmaId}?scope=language" lang="${esc(pack.code)}">${esc(c.card.lemma)}</a>`
        : `<span lang="${esc(pack.code)}">${esc(c.card.lemma)}</span>`;
      const due = !c.excerpt ? "not downloaded" : !c.inReview ? "Known · practice only"
        : isDue(c, now) ? "due now" : `due ${formatDueDate(c.card.dueAt!, now)}`;
      return `<li class="passage-item">
        <div class="passage-top">
          <span><span class="mw-kind">${c.card.kind === "form" ? "Form" : "Word"}</span> <a class="passage-cite" href="${href}">${esc(citeOf(c))}</a>
            · ${lemma}${c.gloss ? ` <span class="faint">(${esc(c.gloss)})</span>` : ""}${c.card.kind === "form" ? ` · ${esc(parseOf(c.card.morphUd))}` : ""}</span>
          <span class="passage-stats passage-due">${due}</span>
        </div>
        ${c.excerpt
          ? `<p class="passage-src" lang="${esc(pack.code)}"${dirAttr}>${esc(c.excerpt.before)}<mark>${esc(c.excerpt.match)}</mark>${esc(c.excerpt.after)}</p>`
          : `<p class="muted">Passage not installed.</p>`}
        <div class="mw-card-foot">
          <textarea class="mw-note" rows="1" dir="auto" data-note-card="${c.card.id}" placeholder="Note, shown when you review this card">${esc(c.card.userNote ?? "")}</textarea>
          <button class="text-action muted-action" type="button" data-remove-card="${c.card.id}">Remove</button>
        </div>
      </li>`;
    }).join("")}</ul>`;
    applyDisplayScript(cardsEl, primary, pack);
  };

  const renderAll = () => {
    renderSummary();
    renderGrammar();
    renderWords();
    renderCards();
  };
  renderAll();

  grammarEl?.addEventListener("click", async (e) => {
    const chip = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-gfeat]");
    if (!chip) return;
    const entry = data.grammar.find((g) => g.feat === chip.dataset.gfeat)!;
    const status = nextVocabStatus(entry.status);
    await db.call("setGrammarStatus", { lang: data.langCode, feat: entry.feat, status });
    // An untracked feature stays listed until the page reloads, so a click too many can be taken back.
    entry.status = status;
    renderSummary();
    renderGrammar();
  });

  wordsEl.addEventListener("click", async (e) => {
    const target = e.target as HTMLElement;
    if (target.closest("#mw-more")) {
      wordsShown = Number.POSITIVE_INFINITY;
      renderWords();
      return;
    }
    const btn = target.closest<HTMLButtonElement>("[data-cycle-word]");
    if (!btn || btn.disabled) return;
    // Lemma ids are edition-local: the same number in another edition can be a different word.
    const id = Number(btn.dataset.cycleWord);
    const word = data.words.find((w) => w.readerId === btn.dataset.edition && w.lemmaId === id)!;
    const hasCards = cardLemmaKeys().has(`${word.lemma}\0${word.homograph}`);
    const status = nextVocabStatus(word.status, hasCards);
    btn.disabled = true;
    try {
      const res = await db.call("setVocabStatus", { lang: data.langCode, lemma: word.lemma, homograph: word.homograph, status });
      appState.bootInfo.dueReviewCount = res.dueReviewCount;
      window.dispatchEvent(new Event("glossa:review-updated"));
      if (unmounted) return;
      word.status = status;
      word.updatedAt = res.updatedAt ?? word.updatedAt;
      btn.dataset.cycleStatus = String(status);
      btn.textContent = VOCAB_LABELS[status];
      btn.title = vocabCycleHint(status, hasCards);
      btn.classList.toggle("muted-action", status === VOCAB_NEW);
      renderSummary();
      // A row the new status moves out of the active filter leaves the list instead of going stale.
      if (!filteredWords().includes(word)) renderWords();
      // Known pauses word cards in every edition; form cards have their own schedules.
      let changed = false;
      for (const row of data.cards) {
        if (row.card.kind !== "word" || row.card.lemma !== word.lemma || row.card.homograph !== word.homograph) continue;
        row.inReview = status !== VOCAB_KNOWN;
        changed = true;
      }
      if (changed) renderCards();
    } catch (err) {
      toast(`Could not update status: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      btn.disabled = false;
    }
  });

  cardsEl.addEventListener("change", async (e) => {
    const area = (e.target as HTMLElement).closest<HTMLTextAreaElement>("[data-note-card]");
    if (!area) return;
    const cardId = Number(area.dataset.noteCard);
    await db.call("setCardNote", { cardId, note: area.value });
    const row = data.cards.find((c) => c.card.id === cardId);
    if (row) row.card.userNote = area.value.trim() || null;
    toast("Note saved");
  });
  cardsEl.addEventListener("click", async (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-remove-card]");
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    const cardId = Number(btn.dataset.removeCard);
    const removedIdx = data.cards.findIndex((c) => c.card.id === cardId);
    const removedRow = removedIdx >= 0 ? data.cards[removedIdx] : undefined;
    try {
      const res = await db.call("deleteCard", { cardId });
      appState.bootInfo.dueReviewCount = res.dueReviewCount;
      window.dispatchEvent(new Event("glossa:review-updated"));
      if (!unmounted) {
        data.cards = data.cards.filter((c) => c.card.id !== cardId);
        renderSummary();
        renderWords();
        renderCards();
      }
      if (res.card && removedRow) {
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
                appState.bootInfo.dueReviewCount = r.dueReviewCount;
                window.dispatchEvent(new Event("glossa:review-updated"));
                if (!unmounted) {
                  if (!data.cards.some((c) => c.card.id === r.card.id)) {
                    data.cards.splice(Math.min(removedIdx, data.cards.length), 0, { ...removedRow, card: r.card });
                  }
                  renderSummary();
                  renderWords();
                  renderCards();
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
    } catch (err) {
      btn.disabled = false;
      toast(`Could not remove card: ${err instanceof Error ? err.message : String(err)}`);
    }
  });

  const refilter = () => {
    wordsShown = PAGE_SIZE;
    renderWords();
    renderCards();
  };
  document.getElementById("mw-q")!.addEventListener("input", (e) => {
    query = (e.target as HTMLInputElement).value.trim();
    refilter();
  });
  document.getElementById("mw-status")!.addEventListener("change", (e) => {
    statusFilter = (e.target as HTMLSelectElement).value as typeof statusFilter;
    refilter();
  });
  document.getElementById("mw-work")?.addEventListener("change", (e) => {
    workFilter = (e.target as HTMLSelectElement).value;
    refilter();
  });
  document.getElementById("mw-class")!.addEventListener("change", (e) => {
    classFilter = (e.target as HTMLSelectElement).value;
    refilter();
  });
  grammarFilterEl?.addEventListener("change", (e) => {
    grammarFilter = (e.target as HTMLSelectElement).value;
    renderCards();
  });
  document.getElementById("mw-word-sort")!.addEventListener("change", (e) => {
    wordSort = (e.target as HTMLSelectElement).value as typeof wordSort;
    wordsShown = PAGE_SIZE;
    renderWords();
  });
  document.getElementById("mw-card-due")!.addEventListener("change", (e) => {
    cardDueFilter = (e.target as HTMLSelectElement).value as typeof cardDueFilter;
    renderCards();
  });
  document.getElementById("mw-card-kind")!.addEventListener("change", (e) => {
    cardKindFilter = (e.target as HTMLSelectElement).value as typeof cardKindFilter;
    renderCards();
  });
  document.getElementById("mw-card-sort")!.addEventListener("change", (e) => {
    cardSort = (e.target as HTMLSelectElement).value as typeof cardSort;
    renderCards();
  });

  const fileBase = `${packId}-${new Date().toISOString().slice(0, 10)}`;
  document.getElementById("mw-export-words")!.addEventListener("click", () => {
    const rows = filteredWords();
    downloadCsv(`${fileBase}-words.csv`, [
      ["Word", "Class", "Gloss", "Status", "Occurrences", "Looked up"],
      ...rows.map((w) => [w.lemma, pack.describeMorph(w.morph).pos, w.gloss, VOCAB_LABELS[w.status], String(w.count), String(w.lookups)]),
    ]);
    toast(`Exported ${rows.length} ${rows.length === 1 ? "word" : "words"}`);
  });
  document.getElementById("mw-export-cards")!.addEventListener("click", () => {
    const rows = filteredCards();
    const isRtl = data.langDir === "rtl";
    // Front and back are HTML, as Anki's CSV import reads them: the passage with the word in bold, then the answer.
    downloadCsv(`${fileBase}-cards.csv`, [
      ["Front", "Back", "Kind", "Citation", "Note"],
      ...rows.map((c) => {
        const rawPassage = c.excerpt
          ? `${esc(c.excerpt.before)}<b>${esc(c.excerpt.match)}</b>${esc(c.excerpt.after)}`
          : esc(c.card.lemma);
        const passage = isRtl ? `<div dir="rtl">${rawPassage}</div>` : rawPassage;
        const word = `${esc(c.card.lemma)}${c.gloss ? ` — ${esc(c.gloss)}` : ""}`;
        const formWord = isRtl ? `<bdi dir="rtl">${esc(c.card.lemma)}</bdi>${c.gloss ? ` — ${esc(c.gloss)}` : ""}` : word;
        const wordBack = isRtl
          ? `<div dir="rtl">${esc(c.card.lemma)}</div>${c.gloss ? esc(c.gloss) : ""}`
          : word;
        return c.card.kind === "form"
          ? [`${passage}${isRtl ? "" : "<br>"}Parse this form of ${formWord}`, esc(parseOf(c.card.morphUd)), "form", citeOf(c), c.card.userNote ?? ""]
          : [passage, `${wordBack}${c.card.morphUd ? `<br>${esc(parseOf(c.card.morphUd))}` : ""}`, "word", citeOf(c), c.card.userNote ?? ""];
      }),
    ]);
    toast(`Exported ${rows.length} ${rows.length === 1 ? "card" : "cards"}`);
  });

  applyDisplayScript(root, primary, pack);
  const unwire = wireTopbar({ readerId: primary, pack, onScriptChange: () => applyDisplayScript(root, primary, pack) });
  return () => {
    unmounted = true;
    unwire();
  };
}
