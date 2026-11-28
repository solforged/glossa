// Reader page behaviour: column view, word panel, translator's notes, go-to, citation links, reading position.
import { lang, shardOf } from "../lang";
import { formatCite, resolveCite, type CitationIndex, type CiteWork } from "../lib/cite";
import type { DictHit } from "../lib/dict";
import { dictionaryHtml } from "../lib/entry";
import { renderReadingsHtml } from "../lib/morph";
import { selectParadigm, type Paradigm } from "../lib/paradigm";
import { applyScript, sourceText } from "./script";

/** [lemma, morph, source, lemma page slug, corpus count, segmented word] (see src/pages/[slug]/index.astro). */
type ClientAnalysis = [
  lemma: string, morph: string, source: "e" | "a" | "w" | "n", slug: string, count: number, word?: string,
];

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, "/");
const json = <T,>(id: string): T => JSON.parse(document.getElementById(id)?.textContent ?? "null") as T;
const analyses = json<ClientAnalysis[]>("analyses");
const notes = json<Record<string, string>>("notes");
const rowIds = new Set(json<string[]>("row-ids"));
const works = json<CiteWork[]>("works");
const site = json<{ sourceNotes: Record<string, string>; noteCredit: string }>("site");
const READER = import.meta.env.PUBLIC_READER;
// The library root on the combined site ("/"), where citations.json lists every reader's works; "" when standalone.
const LIBRARY: string = import.meta.env.PUBLIC_LIBRARY ?? "";
const text = document.querySelector<HTMLElement>(".text")!;
const slug = text.dataset.slug!;
const work = works.find((w) => w.slug === slug)!;

// ------------------------------------------------------------ view toggle
// "all" shows every side; a side id shows only that column (the page's inline style hides the others).
const VIEW_KEY = `${READER}-view`;
const viewButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-view]")];
const views = viewButtons.map((b) => b.dataset.view!);
function setView(view: string) {
  for (const v of views) document.body.classList.remove(`view-${v}`);
  document.body.classList.add(`view-${view}`);
  document.body.classList.toggle("view-single", view !== "all");
  for (const b of viewButtons) b.setAttribute("aria-pressed", String(b.dataset.view === view));
  localStorage.setItem(VIEW_KEY, view);
}
if (views.length) {
  const saved = localStorage.getItem(VIEW_KEY);
  setView(saved && views.includes(saved) ? saved : "all");
}
for (const b of viewButtons) b.addEventListener("click", () => setView(b.dataset.view!));

// ------------------------------------------------------------ navigation

function jump(id: string) {
  const row = document.getElementById(id);
  if (!row) return false;
  history.replaceState(null, "", `#${id}`);
  row.scrollIntoView({ block: "start" });
  row.classList.add("flash");
  setTimeout(() => row.classList.remove("flash"), 1600);
  return true;
}

/**
 * A numbered verse inside a passage (an epic's "1.23" when its rows cite their first lines, 1.12 and 1.34): the
 * last level is the line (data-n), the levels before it must start the row id.
 */
function verseLine(cite: string): HTMLElement | undefined {
  const parts = cite.split(".");
  const line = parts.pop()!;
  const prefix = parts.length ? `${parts.join(".")}.` : "";
  return [...text.querySelectorAll<HTMLElement>(`.l[data-n="${CSS.escape(line)}"]`)]
    .find((el) => el.closest<HTMLElement>(".row")?.id.startsWith(prefix));
}

/** Scrolls to a numbered line and flashes it; the address cites the line ("#1.23"). */
function jumpToLine(el: HTMLElement, cite: string) {
  history.replaceState(null, "", `#${cite}`);
  el.scrollIntoView({ block: "center" });
  el.classList.add("flash");
  setTimeout(() => el.classList.remove("flash"), 1600);
}

/**
 * Goes to a row, a stanza label or a numbered line of this work ("12", "1.23"); false when there is none.
 * A citation ending at a listed level opens that division's first row (Genesis 3 or Disc. 1.11).
 */
function goLocal(want: string): boolean {
  if (rowIds.has(want) && jump(want)) return true;
  const parts = want.split(".");
  if (parts.length < work.levels.length && work.levels[parts.length - 1]?.list && parts.every((part) => /^\d+$/.test(part))) {
    const first = [...rowIds].find((id) => id.startsWith(`${want}.`));
    if (first && jump(first)) return true;
  }
  for (const lab of text.querySelectorAll<HTMLElement>(".col.source .slabel, .col.source .chap, .col.translation .slabel")) {
    if (lab.textContent === want) {
      const row = lab.closest<HTMLElement>(".row");
      if (row && jump(row.id)) return true;
    }
  }
  const line = verseLine(want);
  if (!line) return false;
  jumpToLine(line, want);
  return true;
}

/** Every reader's works, from the combined site's citation index; empty when the reader stands alone. */
let libraryWorks: Promise<CitationIndex["works"]> | undefined;
const loadLibraryWorks = (): Promise<CitationIndex["works"]> =>
  (libraryWorks ??= LIBRARY
    ? fetch(`${LIBRARY}citations.json`)
      .then((r) => (r.ok ? (r.json() as Promise<CitationIndex>) : undefined))
      .then((index) => index?.works ?? [], () => [])
    : Promise.resolve([]));

// The go-to box takes a place in this work ("12", "1 23", "1:23") or a citation of any work ("Háv 77"), in this
// reader first and then, on the combined site, in the others ("Aen. 1.157" from the Edda); other words open search.
document.getElementById("goto")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("goto-input") as HTMLInputElement;
  const typed = input.value.trim();
  if (!typed) return;
  if (goLocal(typed.replace(/\s*[\s,:]\s*/g, "."))) return;
  const found = resolveCite(typed, works);
  if (found && found.work.slug !== slug) {
    location.href = `${BASE}${found.work.slug}/${found.cite ? `#${found.cite}` : ""}`;
    return;
  }
  if (found && (!found.cite || goLocal(found.cite))) return;
  if (!found) {
    const elsewhere = resolveCite(typed, (await loadLibraryWorks()).filter((w) => w.reader !== READER));
    if (elsewhere) {
      location.href = `${LIBRARY}${elsewhere.work.reader}/${elsewhere.work.slug}/${elsewhere.cite ? `#${elsewhere.cite}` : ""}`;
      return;
    }
  }
  if (!found && /\p{L}{2,}/u.test(typed)) {
    location.href = `${BASE}search/?q=${encodeURIComponent(typed)}`;
    return;
  }
  input.setCustomValidity(`No passage ${typed}`);
  input.reportValidity();
  setTimeout(() => input.setCustomValidity(""), 1500);
});

// A link to a line inside a passage (#1.23) or to a stanza by its label opens there.
const openHashCite = () => {
  const hashCite = decodeURIComponent(location.hash.slice(1));
  if (hashCite && !rowIds.has(hashCite)) goLocal(hashCite);
};
openHashCite();
window.addEventListener("hashchange", openHashCite);

// Citation links copy a stable URL.
text.addEventListener("click", (e) => {
  const cite = (e.target as HTMLElement).closest<HTMLAnchorElement>("a.cite");
  if (!cite) return;
  e.preventDefault();
  const id = cite.getAttribute("href")!.slice(1);
  jump(id);
  const url = `${location.origin}${location.pathname}#${id}`;
  navigator.clipboard?.writeText(url).then(
    () => toast(`Copied link to ${formatCite(work, id)}`),
    () => undefined,
  );
});

function toast(msg: string) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 1800);
}

// ------------------------------------------------------------ outline and position bar
const outline = document.getElementById("outline");
const outlineLinks = [...document.querySelectorAll<HTMLAnchorElement>(".outline-entries a[data-row]")];
const rowOrder = new Map([...text.querySelectorAll<HTMLElement>(".row")].map((row, i) => [row.id, i]));
const outlineRows = outlineLinks.map((a) => rowOrder.get(a.dataset.row!) ?? 0);
const prevStep = document.querySelector<HTMLAnchorElement>(".pb-prev");
const nextStep = document.querySelector<HTMLAnchorElement>(".pb-next");

function setStep(link: HTMLAnchorElement | null, entry: HTMLAnchorElement | undefined) {
  if (!link) return;
  link.hidden = !entry;
  if (!entry) return;
  link.href = entry.getAttribute("href")!;
  const num = entry.querySelector(".onum")?.textContent ?? "";
  const words = entry.querySelector(".otext")?.textContent ?? "";
  link.querySelector("span")!.textContent = words ? `${num} ${words}` : num;
}

/** Marks the outline entry containing a row and points the position bar's steps at its neighbours. */
function showPosition(rowId: string) {
  const at = rowOrder.get(rowId) ?? 0;
  let current = -1;
  outlineRows.forEach((row, i) => {
    if (row <= at) current = i;
  });
  outlineLinks.forEach((a, i) => (i === current ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")));
  setStep(prevStep, outlineLinks[current - 1]);
  setStep(nextStep, outlineLinks[current + 1]);
  // Keep the current entry in view inside the outline, without scrolling the page.
  const link = outlineLinks[current];
  if (outline && link && (link.offsetTop < outline.scrollTop || link.offsetTop > outline.scrollTop + outline.clientHeight - 40)) {
    outline.scrollTop = link.offsetTop - outline.clientHeight / 3;
  }
}
const firstRow = text.querySelector<HTMLElement>(".row");
if (firstRow) showPosition(firstRow.id);

// Following a link in the outline sheet closes the sheet.
outline?.addEventListener("click", (e) => {
  if ((e.target as HTMLElement).closest("a") && outline.matches(":popover-open")) outline.hidePopover();
});

const fill = document.querySelector<HTMLElement>(".pb-fill");
const track = document.querySelector<HTMLElement>(".pb-track");
let progressFrame = 0;
function showProgress() {
  progressFrame = 0;
  if (!fill || !track) return;
  const top = text.getBoundingClientRect().top + scrollY;
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const share = atEnd ? 1 : Math.min(1, Math.max(0, (scrollY + innerHeight * 0.3 - top) / text.offsetHeight));
  fill.style.width = `${(share * 100).toFixed(1)}%`;
  track.setAttribute("aria-valuenow", String(Math.round(share * 100)));
}
addEventListener("scroll", () => {
  progressFrame ||= requestAnimationFrame(showProgress);
}, { passive: true });
showProgress();

// Remember the reading position for "Continue reading", with its time, so the library can show the latest reader's.
const seen = new IntersectionObserver(
  (entries) => {
    const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    if (!top) return;
    const row = (top.target as HTMLElement).id;
    localStorage.setItem(`${READER}-last`, JSON.stringify({ slug, row, at: Date.now() }));
    showPosition(row);
  },
  { rootMargin: "-20% 0px -70% 0px" },
);
for (const row of text.querySelectorAll(".row")) seen.observe(row);

// ------------------------------------------------------------ side panel
const panel = document.getElementById("word-panel")!;
const title = document.getElementById("wp-title")!;
const body = document.getElementById("wp-body")!;
const back = document.getElementById("wp-back") as HTMLButtonElement;
let selected: HTMLElement | null = null;
// Words shown before the current one, most recent last; the panel's back button returns to them.
const shown: HTMLElement[] = [];

function remember(el: HTMLElement | null) {
  if (el && shown.at(-1) !== el) shown.push(el);
  if (shown.length > 30) shown.shift();
}

function showBack() {
  const previous = shown.at(-1);
  back.hidden = !previous;
  if (!previous) return;
  const label = back.querySelector("span")!;
  label.textContent = sourceText(previous);
  label.setAttribute("lang", lang.code);
  applyScript(back);
}
back.addEventListener("click", () => {
  const previous = shown.pop();
  if (previous) void showWord(previous, true);
});

function closePanel() {
  panel.hidden = true;
  document.body.classList.remove("panel-open");
  selected?.classList.remove("sel");
  selected = null;
  shown.length = 0;
  showBack();
}
document.getElementById("wp-close")!.addEventListener("click", closePanel);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePanel();
});

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const shards = new Map<string, Promise<Record<string, DictHit>>>();
function dictionary(lemma: string): Promise<DictHit | undefined> {
  const key = lang.fold(lemma);
  const shard = shardOf(key, "lex");
  let p = shards.get(shard);
  if (!p) {
    p = fetch(`${BASE}lex/${shard}.json`).then((r) => (r.ok ? r.json() : {}));
    shards.set(shard, p);
  }
  return p.then((data) => Object.hasOwn(data, key) ? data[key] : undefined);
}

const paradigmShards = new Map<string, Promise<Record<string, Paradigm[]>>>();
function paradigms(lemma: string): Promise<Paradigm[]> {
  const key = lang.fold(lemma);
  const shard = shardOf(key, "para");
  let p = paradigmShards.get(shard);
  if (!p) {
    p = fetch(`${BASE}para/${shard}.json`).then((r) => (r.ok ? r.json() : {}));
    paradigmShards.set(shard, p);
  }
  return p.then((data) => Object.hasOwn(data, key) ? data[key]! : []);
}

const readingsHtml = (readings: ClientAnalysis[]): string =>
  renderReadingsHtml(readings.map((reading) => reading[1]), (morph) => lang.describeMorph(morph));

/** Shows a word's analyses; `fromHistory` is set when the back button returns to it, so it is not remembered again. */
async function showWord(el: HTMLElement, fromHistory = false) {
  if (!fromHistory && !panel.hidden && selected !== el) remember(selected);
  showBack();
  selected?.classList.remove("sel");
  selected = el;
  el.classList.add("sel");
  const ids = (el.dataset.a ?? "").split(" ").filter(Boolean).map(Number);
  const word = sourceText(el);
  title.textContent = word;
  title.setAttribute("lang", lang.code);
  applyScript(title);
  panel.hidden = false;
  document.body.classList.add("panel-open");
  if (!ids.length) {
    const form = encodeURIComponent(word);
    body.innerHTML = `<p class="wp-empty">No analysis is available for this form.</p><p><a href="${BASE}lexicon/?q=${form}">Search the lexicon</a> · <a href="${BASE}search/?q=${form}">Find other passages</a></p>`;
    return;
  }
  const items = ids.map((id) => analyses[id]!).filter(Boolean);
  // One card per lemma and word class: vit the noun and vit the pronoun are different words.
  const grouped = new Map<string, ClientAnalysis[]>();
  for (const item of items) {
    const key = `${item[0]}\t${lang.describeMorph(item[1]).pos}`;
    const readings = grouped.get(key);
    if (readings) readings.push(item);
    else grouped.set(key, [item]);
  }
  const groups = [...grouped.values()];
  const lemmasShown = new Set(items.map((item) => item[0]));
  const editionLemmas = new Set(items.filter((item) => item[2] === "e").map((item) => item[0]));
  // A sandhi or compound token lists its words in order; an Old Norse enclitic form shows as several lemmas.
  const segmented = items.filter((item) => item[5]).length;
  const combined = segmented || editionLemmas.size;
  const enclitic = combined > 1;
  const candidates = items.some((item) => item[2] === "a" || item[2] === "w");
  const blocks = groups.map((readings, i) => {
    const [lemma, , source, lemmaSlug, count] = readings[0]!;
    const words = [...new Set(readings.map((reading) => reading[5]).filter(Boolean))];
    const morphs = readings.map((reading) => lang.describeMorph(reading[1]));
    const pos = [...new Set(morphs.map((m) => m.pos))].join(" / ");
    const props = [...new Set(morphs.flatMap((m) => m.props))];
    const href = lemmaSlug ? `${BASE}lexicon/${encodeURIComponent(lemmaSlug)}/` : "";
    const lemmaHtml = href ? `<a href="${href}">${esc(lemma)}</a>` : esc(lemma);
    const occurs = href && count
      ? `<div class="meta">${count.toLocaleString("en")} occurrence${count === 1 ? "" : "s"} in the reader · ` +
        `<a href="${href}">concordance</a></div>`
      : "";
    const slot = `<div class="dict-slot"><p class="wp-empty">Loading dictionary…</p></div>`;
    const dictionaryBlock = i > 0 && candidates && !enclitic
      ? `<details class="candidate-dictionary"><summary>Dictionary</summary>${slot}</details>`
      : slot;
    const seg = words.length ? `<div class="seg" lang="${lang.code}">${esc(words.join(" / "))}</div>` : "";
    return `<div class="an" data-i="${i}">
      ${seg}<div><span class="lemma" lang="${lang.code}">${lemmaHtml}</span> <span class="pos">${esc(pos)}</span>${site.sourceNotes[source] ?? ""}</div>
      ${readingsHtml(readings)}
      ${props.length ? `<div class="props">${esc(props.join(" · "))}</div>` : ""}
      ${occurs}
      <div class="paradigm-slot"></div>
      ${dictionaryBlock}
    </div>`;
  });
  const note = enclitic
    ? `<p class="props">This written form combines ${combined} grammatical words.</p>`
    : candidates
      ? `<p class="props">Possible analyses (the edition does not annotate this word):</p>`
      : "";
  body.innerHTML = note + blocks.join("");
  applyScript(body);
  const [hits, tableRecords] = await Promise.all([
    Promise.all([...lemmasShown].map(async (lemma) => [lemma, await dictionary(lemma)] as const)).then(
      (entries) => new Map(entries),
    ),
    Promise.all([...lemmasShown].map(async (lemma) => [lemma, lang.tables ? await paradigms(lemma) : []] as const)).then(
      (entries) => new Map(entries),
    ),
  ]);
  const partNames = new Set([...hits.values()].flatMap((hit) => hit?.parts ?? []));
  const parts = new Map(await Promise.all([...partNames].map(async (part) => [part, await dictionary(part)] as const)));
  if (selected !== el) return;
  body.querySelectorAll<HTMLElement>(".an").forEach((block) => {
    const index = Number(block.dataset.i);
    const readings = groups[index]!;
    const [lemma, morph, source] = readings[0]!;
    const tables = lang.tables;
    const paradigm = tables && selectParadigm(tableRecords.get(lemma) ?? [], lemma, tables.kind(morph, lemma));
    if (tables && paradigm) {
      const highlight = readings.flatMap((reading) => tables.cells(reading[1], reading[0]));
      // An enclitic group's segments are fragments (vild + u for vildu), so its spelling is not noted.
      const segments = [...new Set(readings.map((reading) => reading[5]).filter(Boolean))];
      const form = enclitic ? undefined : segments.length === 1 ? segments[0] : word;
      block.querySelector(".paradigm-slot")!.outerHTML =
        `<details class="paradigm-details"${index === 0 ? " open" : ""}><summary>${tables.heading(paradigm.kind)}</summary>`
        + tables.html(paradigm, { id: `word-paradigm-${index}`, highlight, form }) + "</details>";
    } else {
      block.querySelector(".paradigm-slot")!.remove();
    }
    if (paradigm?.label) {
      const props = [...new Set(readings.flatMap((reading) =>
        lang.describeMorph(reading[1], { tableLabel: paradigm.label }).props))];
      const area = block.querySelector<HTMLElement>(".props");
      if (area) {
        area.textContent = props.join(" · ");
        area.hidden = !props.length;
      }
    }
    // A dictionary may record how the lemma is read (Chinese: pinyin and Middle Chinese), shown beside it.
    const reading = hits.get(lemma)?.reading;
    if (reading) block.querySelector(".lemma")!.insertAdjacentHTML("afterend", ` <span class="reading">${esc(reading)}</span>`);
    const content = dictionaryHtml(hits.get(lemma), {
      lemma,
      morph,
      work: slug,
      parts,
      properNoun: source === "n",
      citeHref: (w, c) => `${BASE}${w}/#${c}`,
    });
    block.querySelector(".dict-slot")!.outerHTML = `<div class="dict">${content}</div>`;
  });
  applyScript(body);
}

function showNote(key: string) {
  if (!panel.hidden) remember(selected);
  showBack();
  selected?.classList.remove("sel");
  selected = null;
  title.textContent = "Translator’s note";
  title.removeAttribute("lang");
  body.innerHTML = `<div class="wp-note">${notes[key] ?? ""}</div><p class="props">${site.noteCredit}</p>`;
  panel.hidden = false;
  document.body.classList.add("panel-open");
}

text.addEventListener("click", (e) => {
  const target = e.target as HTMLElement;
  const w = target.closest<HTMLElement>(".w");
  if (w) return void showWord(w);
  const n = target.closest<HTMLElement>(".note-btn");
  if (n) showNote(n.dataset.note!);
});

// Highlight a word passed from the lexicon (?w=form#row, or #1.742 for a numbered line).
const want = new URLSearchParams(location.search).get("w");
if (want && location.hash) {
  const cite = decodeURIComponent(location.hash.slice(1));
  const row = document.getElementById(cite) ?? verseLine(cite);
  const hit = [...(row?.querySelectorAll<HTMLElement>(".w") ?? [])].find((w) => sourceText(w) === want);
  if (hit) {
    hit.classList.add("sel");
    selected = hit;
  }
}
