// My words: what a learner has collected in one reader's language (marked and looked-up words, tracked grammar,
// review cards with notes), filterable by work, word class and grammar, and exportable as CSV for Anki or a spreadsheet.
import { formatCite } from "../../../src/lib/cite";
import { parseMorph } from "../../../src/lib/morph";
import { renderTopbar, wireTopbar } from "../chrome";
import { db } from "../db.client";
import { applyDisplayScript, loadLanguagePack } from "../packs";
import type { MyCardRow, MyWordRow } from "../protocol";
import { esc, grammarChipTitle } from "../render";
import { appState, libraryCrumbs, packIdForReader, toast } from "../state";
import {
  createGrammarMatcher,
  grammarFeatureLabel,
  nextVocabStatus,
  toCsv,
  VOCAB_KNOWN,
  VOCAB_LABELS,
  VOCAB_LEARNING,
  VOCAB_NEW,
  type VocabStatus,
} from "../study";
import type { ViewHost } from "../view-host";

const CLASS_UPOS: Readonly<Record<string, readonly string[]>> = {
  verb: ["VERB", "AUX"],
  noun: ["NOUN", "PROPN"],
  adj: ["ADJ"],
  pron: ["PRON", "DET"],
};
const PAGE_SIZE = 200;

function downloadCsv(name: string, rows: string[][]): void {
  // The byte order mark lets spreadsheets read the file as UTF-8 (Greek, Devanagari).
  const url = URL.createObjectURL(new Blob([`\ufeff${toCsv(rows)}`], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export async function renderMyWords(host: ViewHost, readerId: string): Promise<() => void> {
  const { root } = host;
  const packId = packIdForReader(readerId);
  const data = await db.call("getMyWords", { readerId });
  const pack = await loadLanguagePack(packId || data.langCode);
  const featureLabel = (key: string) => grammarFeatureLabel(key, (m) => pack.describeMorph(m)) || key;
  const dirAttr = data.langDir ? ` dir="${data.langDir}"` : "";

  let statusFilter: "learning" | "known" | "looked" | "all" = data.words.some((w) => w.status === VOCAB_LEARNING) ? "learning" : "all";
  let workFilter = "";
  let classFilter = "";
  let grammarFilter = "";
  let query = "";
  let wordsShown = PAGE_SIZE;

  host.commit(`${renderTopbar({
    crumbs: [
      ...libraryCrumbs(),
      { label: data.site.shortName, href: `#/${encodeURIComponent(readerId)}` },
      { label: "My words" },
    ],
    readerId,
    activeNav: "words",
    pack,
  })}
  <main class="folio wide">
    <header class="folio-head">
      <div class="folio-row">
        <div class="folio-title">
          <h1>My words · ${esc(data.site.shortName)}</h1>
          <p class="folio-meta" id="mw-summary"></p>
        </div>
        ${data.grammar.length ? "" : `<details class="folio-note">
          <summary>Grammar you track (0)</summary>
          <p>None yet. In the word panel, click a form’s feature (optative, dative, aorist) to track it in every word.</p>
        </details>`}
      </div>
    </header>
    ${data.grammar.length ? `<section class="mw-section">
      <p class="lang-heading">Grammar you track</p>
      <div id="mw-grammar"></div>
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
      ${data.works.length > 1
        ? `<label>Work <select id="mw-work"><option value="">All works</option>${data.works.map((w) => `<option value="${esc(w.slug)}">${esc(w.title)}</option>`).join("")}</select></label>`
        : ""}
      <label>Class
        <select id="mw-class">
          <option value="">All</option>
          <option value="verb">Verbs</option>
          <option value="noun">Nouns</option>
          <option value="adj">Adjectives</option>
          <option value="pron">Pronouns</option>
        </select>
      </label>
      <label title="Cards whose form carries this grammar">Cards with
        <select id="mw-grammar-filter"></select>
      </label>
    </div>
    <section class="mw-section">
      <div class="mw-heading">
        <h2 class="lang-heading">Words <span class="faint" id="mw-words-count"></span></h2>
        <button class="text-action" type="button" id="mw-export-words">Export words (CSV)</button>
      </div>
      <div id="mw-words"></div>
    </section>
    <section class="mw-section">
      <div class="mw-heading">
        <h2 class="lang-heading">Review cards <span class="faint" id="mw-cards-count"></span></h2>
        <button class="text-action" type="button" id="mw-export-cards">Export cards (CSV)</button>
      </div>
      <div id="mw-cards"></div>
    </section>
  </main>`);

  document.title = `My words · ${data.site.shortName}`;
  appState.paletteContext = { readerId };

  const summaryEl = document.getElementById("mw-summary")!;
  const grammarEl = document.getElementById("mw-grammar");
  const grammarFilterEl = document.getElementById("mw-grammar-filter") as HTMLSelectElement;
  const wordsEl = document.getElementById("mw-words")!;
  const cardsEl = document.getElementById("mw-cards")!;
  (document.getElementById("mw-status") as HTMLSelectElement).value = statusFilter;

  const matchesQuery = (...texts: (string | null)[]) => {
    if (!query) return true;
    const q = query.toLowerCase();
    const key = pack.searchKey(query);
    return texts.some((t) => t && (t.toLowerCase().includes(q) || pack.searchKey(t).includes(key)));
  };
  const inClass = (upos: string) => !classFilter || (CLASS_UPOS[classFilter]?.includes(upos) ?? false);

  const filteredWords = (): MyWordRow[] => data.words.filter((w) =>
    (statusFilter === "all"
      || (statusFilter === "learning" && w.status === VOCAB_LEARNING)
      || (statusFilter === "known" && w.status === VOCAB_KNOWN)
      || (statusFilter === "looked" && w.status === VOCAB_NEW))
    && (!workFilter || w.workSlugs.includes(workFilter))
    && inClass(w.upos)
    && matchesQuery(w.lemma, w.gloss));

  const filteredCards = (): MyCardRow[] => {
    const hasGrammar = grammarFilter ? createGrammarMatcher([grammarFilter]) : null;
    return data.cards.filter((c) =>
      (!workFilter || c.card.workSlug === workFilter)
      && inClass(parseMorph(c.card.morphUd ?? "").upos)
      && (!hasGrammar || hasGrammar(c.card.morphUd ?? ""))
      && matchesQuery(c.card.lemma, c.gloss, c.card.userNote));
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
    summaryEl.textContent = (data.langName === data.site.shortName ? "" : `${data.langName} · `)
      + `${count(VOCAB_LEARNING)} learning · ${count(VOCAB_KNOWN)} known · ${count(VOCAB_NEW)} looked up · `
      + (data.grammar.length ? `${tracked} grammar ${tracked === 1 ? "feature" : "features"} · ` : "")
      + `${data.cards.length} review ${data.cards.length === 1 ? "card" : "cards"}`;
  };

  const renderGrammar = () => {
    if (grammarEl) {
      const base = `#/${encodeURIComponent(readerId)}`;
      grammarEl.innerHTML = `<div class="gchips">${data.grammar.map((g) => {
        const label = featureLabel(g.feat);
        const f = encodeURIComponent(g.feat);
        return `<span class="mw-gfeat"><button type="button" class="gchip" data-gfeat="${esc(g.feat)}" data-gstate="${g.status}" aria-pressed="${g.status !== VOCAB_NEW}" title="${esc(grammarChipTitle(label, g.status))}">${esc(label)}</button>`
          + ` <a class="faint" href="${base}/forms?f=${f}" title="Every ${esc(label)} in the texts">find</a>`
          + ` <a class="faint" href="${base}/study?tab=parsing&amp;g=${f}" title="Parse ${esc(label)} forms in context">drill</a></span>`;
      }).join("")}</div>`;
    }
    const current = grammarFilter;
    grammarFilterEl.innerHTML = `<option value="">Any form</option>`
      + data.grammar.map((g) => `<option value="${esc(g.feat)}">${esc(featureLabel(g.feat))}</option>`).join("");
    grammarFilterEl.value = data.grammar.some((g) => g.feat === current) ? current : "";
  };

  const renderWords = () => {
    const rows = filteredWords();
    document.getElementById("mw-words-count")!.textContent = `(${rows.length.toLocaleString("en")})`;
    if (!rows.length) {
      wordsEl.innerHTML = `<p class="muted">No words match. Words appear here once you mark them or look them up while reading.</p>`;
      return;
    }
    wordsEl.innerHTML = `<div class="table-scroll"><table class="ruled-table">
      <thead><tr><th>Word</th><th class="lex-col-class">Class</th><th>Gloss</th><th class="num">In texts</th><th class="num">Looked up</th><th class="num">Status</th></tr></thead>
      <tbody>${rows.slice(0, wordsShown).map((w) => {
        const pos = pack.describeMorph(w.morph).pos;
        return `<tr>
          <td><a href="#/${encodeURIComponent(readerId)}/lemma/${w.lemmaId}" lang="${esc(pack.code)}">${esc(w.lemma)}</a><span class="lex-pos-sub">${esc(pos)}</span></td>
          <td class="lex-col-class muted" style="font-style:italic">${esc(pos)}</td>
          <td>${esc(w.gloss)}</td>
          <td class="num">${w.count.toLocaleString("en")}</td>
          <td class="num">${w.lookups ? `${w.lookups}×` : ""}</td>
          <td class="num"><button class="text-action${w.status === VOCAB_NEW ? " muted-action" : ""}" type="button" data-cycle-word="${w.lemmaId}" title="Click to cycle New, Learning, Known">${VOCAB_LABELS[w.status]}</button></td>
        </tr>`;
      }).join("")}</tbody>
    </table></div>
    ${rows.length > wordsShown ? `<p><button class="text-action" type="button" id="mw-more">Show all ${rows.length.toLocaleString("en")}</button></p>` : ""}`;
    applyDisplayScript(wordsEl, readerId, pack);
  };

  const renderCards = () => {
    const rows = filteredCards();
    document.getElementById("mw-cards-count")!.textContent = `(${rows.length.toLocaleString("en")})`;
    if (!rows.length) {
      cardsEl.innerHTML = `<p class="muted">No cards match. Use Save word or Save form in the word panel to add passages to review.</p>`;
      return;
    }
    const now = Date.now();
    cardsEl.innerHTML = `<ul class="passage-list">${rows.map((c) => {
      const href = `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(c.card.workSlug)}?cite=${encodeURIComponent(c.card.cite)}`
        + (c.excerpt ? `&w=${encodeURIComponent(c.excerpt.match)}` : "");
      const lemma = c.lemmaId !== null
        ? `<a href="#/${encodeURIComponent(readerId)}/lemma/${c.lemmaId}" lang="${esc(pack.code)}">${esc(c.card.lemma)}</a>`
        : `<span lang="${esc(pack.code)}">${esc(c.card.lemma)}</span>`;
      const due = c.card.dueAt === null || c.card.dueAt <= now ? "due now" : `due ${new Date(c.card.dueAt).toLocaleDateString()}`;
      return `<li class="passage-item">
        <div class="passage-top">
          <span><span class="mw-kind">${c.card.kind === "form" ? "Form" : "Word"}</span> <a class="passage-cite" href="${href}">${esc(citeOf(c))}</a>
            · ${lemma}${c.gloss ? ` <span class="faint">(${esc(c.gloss)})</span>` : ""}${c.card.kind === "form" ? ` · ${esc(parseOf(c.card.morphUd))}` : ""}</span>
          <span class="passage-stats">${due}</span>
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
    applyDisplayScript(cardsEl, readerId, pack);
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
    if (!btn) return;
    const word = data.words.find((w) => w.lemmaId === Number(btn.dataset.cycleWord))!;
    const status = nextVocabStatus(word.status);
    await db.call("setVocabStatus", { lang: data.langCode, lemma: word.lemma, homograph: word.homograph, status });
    word.status = status;
    btn.textContent = VOCAB_LABELS[status];
    btn.classList.toggle("muted-action", status === VOCAB_NEW);
    renderSummary();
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
    if (!btn) return;
    const cardId = Number(btn.dataset.removeCard);
    const res = await db.call("deleteCard", { cardId });
    appState.bootInfo.dueReviewCount = res.dueReviewCount;
    window.dispatchEvent(new Event("glossa:review-updated"));
    data.cards = data.cards.filter((c) => c.card.id !== cardId);
    renderSummary();
    renderCards();
    toast("Card removed");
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
  grammarFilterEl.addEventListener("change", () => {
    grammarFilter = grammarFilterEl.value;
    renderCards();
  });

  const fileBase = `${readerId}-${new Date().toISOString().slice(0, 10)}`;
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

  applyDisplayScript(root, readerId, pack);
  return wireTopbar({ readerId, pack, onScriptChange: () => applyDisplayScript(root, readerId, pack) });
}
