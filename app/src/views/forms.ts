// Forms: every occurrence whose reading carries the chosen grammar ("aorist passive participles", "optatives of known
// verbs"), with links to the passages, the grammar's tracking chips and a parsing drill over the same forms.
import { formatCite } from "../../../src/lib/cite";
import { readerHasForms, renderTopbar, wireTopbar } from "../chrome";
import { db } from "../db.client";
import { applyDisplayScript, loadLanguagePack } from "../packs";
import type { FormSearchResponse } from "../protocol";
import { esc, grammarChipTitle, grammarInventoryGroups } from "../render";
import { appState, packIdForReader, readerCrumbs } from "../state";
import { grammarDimension, grammarFeatureLabel, nextVocabStatus, VOCAB_NEW, type VocabStatus } from "../study";
import type { ViewHost } from "../view-host";

const PAGE_SIZE = 50;
const CLASS_UPOS: Readonly<Record<string, string[]>> = {
  verb: ["VERB", "AUX"],
  noun: ["NOUN", "PROPN"],
  adj: ["ADJ"],
  pron: ["PRON", "DET"],
};
type WordStatusFilter = "any" | "new" | "learning" | "known";

export async function renderForms(host: ViewHost, readerId: string, params: URLSearchParams): Promise<() => void> {
  const { root } = host;
  const packId = packIdForReader(readerId);
  const [home, inventory] = await Promise.all([
    db.call("getReaderHome", { readerId, packId }),
    db.call("getGrammarInventory", { readerId }),
  ]);
  const pack = await loadLanguagePack(packId || home.langCode);
  const requestedCollection = params.get("collection");
  const collectionId = home.site.collections.find((c) => c.id === requestedCollection)?.id;
  const collectionQuery = collectionId ? `?collection=${encodeURIComponent(collectionId)}` : "";
  const grammarStatuses: Record<string, VocabStatus> = await db.call("getGrammarStatuses", { lang: home.langCode });
  const groups = grammarInventoryGroups(inventory, pack);
  const featureLabel = (key: string) => grammarFeatureLabel(key, (m) => pack.describeMorph(m)) || key;

  /** Chosen feature per dimension. */
  const chosen = new Map<string, string>();
  for (const key of params.getAll("f")) if (inventory.includes(key)) chosen.set(grammarDimension(key), key);
  let workSlug = home.works.some((w) => w.slug === params.get("work")) ? params.get("work")! : "";
  const rawClass = params.get("class") ?? "";
  let classFilter = Object.hasOwn(CLASS_UPOS, rawClass) ? rawClass : "";
  const rawWords = params.get("words") ?? "any";
  let wordStatus: WordStatusFilter = rawWords === "new" || rawWords === "learning" || rawWords === "known" ? rawWords : "any";
  let offset = 0;
  let seq = 0;
  let unmounted = false;

  host.commit(`${renderTopbar({
    crumbs: [
      ...readerCrumbs(readerId, packId, home.site, pack, collectionId),
      { label: "Search", href: `#/${encodeURIComponent(readerId)}/search${collectionQuery}` },
      { label: "Forms" },
    ],
    readerId,
    collectionId,
    activeNav: "forms",
    hasForms: readerHasForms(pack, inventory),
    pack,
  })}
  <main class="folio wide">
    <header class="folio-head">
      <h1>Forms · ${esc(home.site.shortName)}</h1>
      <p class="folio-meta">Every occurrence whose reading carries all the grammar you choose.</p>
    </header>
    ${groups.length
      ? `<div class="filter-strip" id="fm-feats">
          ${groups.map((g) => `<label>${esc(g.label)}
            <select data-dimension="${esc(g.dimension)}">
              <option value="">Any</option>
              ${g.options.map((o) => `<option value="${esc(o.key)}"${chosen.get(g.dimension) === o.key ? " selected" : ""}>${esc(o.label)}</option>`).join("")}
            </select>
          </label>`).join("")}
        </div>`
      : `<p class="muted">This reader’s analyses carry no inflection to search.</p>`}
    <div class="filter-strip">
      ${home.works.length > 1
        ? `<label>Work <select id="fm-work"><option value="">All works</option>${home.works.map((w) => `<option value="${esc(w.slug)}"${w.slug === workSlug ? " selected" : ""}>${esc(w.meta.title)}</option>`).join("")}</select></label>`
        : ""}
      <label>Class
        <select id="fm-class">
          <option value="">All</option>
          <option value="verb">Verbs</option>
          <option value="noun">Nouns</option>
          <option value="adj">Adjectives</option>
          <option value="pron">Pronouns</option>
        </select>
      </label>
      <label>Words
        <select id="fm-words">
          <option value="any">Any word</option>
          <option value="known">Words I know</option>
          <option value="learning">Words I am learning</option>
          <option value="new">New words</option>
        </select>
      </label>
    </div>
    <div class="fm-actions" id="fm-actions"></div>
    <div id="fm-results"></div>
  </main>`);

  document.title = `Forms · ${home.site.shortName}`;
  appState.paletteContext = { readerId };

  (document.getElementById("fm-class") as HTMLSelectElement).value = classFilter;
  (document.getElementById("fm-words") as HTMLSelectElement).value = wordStatus;
  const actionsEl = document.getElementById("fm-actions")!;
  const resultsEl = document.getElementById("fm-results")!;

  const syncHash = () => {
    const qs = new URLSearchParams();
    if (collectionId) qs.set("collection", collectionId);
    for (const key of chosen.values()) qs.append("f", key);
    if (workSlug) qs.set("work", workSlug);
    if (classFilter) qs.set("class", classFilter);
    if (wordStatus !== "any") qs.set("words", wordStatus);
    const next = `#/${encodeURIComponent(readerId)}/forms${qs.size ? `?${qs}` : ""}`;
    if (location.hash !== next) history.replaceState(null, "", next);
  };

  const renderActions = (res: FormSearchResponse | null) => {
    const feats = [...chosen.values()];
    if (!feats.length) {
      actionsEl.innerHTML = "";
      return;
    }
    const drill = new URLSearchParams({ tab: "parsing", ed: readerId });
    for (const key of feats) drill.append("g", key);
    actionsEl.innerHTML = `<div class="gchips"><span class="gchips-label">Track</span>${feats.map((key) => {
      const st = grammarStatuses[key] ?? VOCAB_NEW;
      const label = featureLabel(key);
      return `<button type="button" class="gchip" data-gfeat="${esc(key)}" data-gstate="${st}" aria-pressed="${st !== VOCAB_NEW}" title="${esc(grammarChipTitle(label, st))}">${esc(label)}</button>`;
    }).join("")}
      ${res?.total ? `<a class="text-action fm-drill" href="#/words/${packId}/study?${drill}">Drill these forms</a>` : ""}
    </div>`;
  };

  const load = async () => {
    const mySeq = ++seq;
    syncHash();
    const feats = [...chosen.values()];
    if (!feats.length) {
      renderActions(null);
      resultsEl.innerHTML = `<p class="muted">Choose a tense, mood, case or other feature above.</p>`;
      return;
    }
    resultsEl.innerHTML = `<p class="muted">Searching…</p>`;
    const res = await db.call("searchForms", {
      readerId,
      feats,
      workSlug: workSlug || undefined,
      upos: classFilter ? CLASS_UPOS[classFilter] : undefined,
      wordStatus,
      offset,
      limit: PAGE_SIZE,
    });
    if (unmounted || mySeq !== seq) return;
    renderActions(res);
    if (!res.total) {
      resultsEl.innerHTML = `<p class="muted">No occurrences carry ${esc(feats.map(featureLabel).join(" + "))} in this selection.</p>`;
      return;
    }
    resultsEl.innerHTML = `<p class="lang-heading">${res.total.toLocaleString("en")} ${res.total === 1 ? "occurrence" : "occurrences"}</p>
      <ul class="conc-list">${res.hits.map((h) => {
        const cite = formatCite({ slug: h.workSlug, abbr: h.workAbbr, levels: h.workLevels }, h.excerpt.cite);
        const href = `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(h.workSlug)}?cite=${encodeURIComponent(h.excerpt.cite)}&w=${encodeURIComponent(h.excerpt.match)}`;
        const d = pack.describeMorph(h.morph);
        return `<li class="conc-item">
          <a class="conc-cite" href="${href}">${esc(cite)}</a>
          <span class="conc-text" lang="${esc(pack.code)}"${pack.dir ? ` dir="${pack.dir}"` : ""}>${esc(h.excerpt.before)}<strong>${esc(h.excerpt.match)}</strong>${esc(h.excerpt.after)}</span>
          <span class="fm-parse"><a href="#/${encodeURIComponent(readerId)}/lemma/${h.lemmaId}${collectionQuery}" lang="${esc(pack.code)}">${esc(h.lemma)}</a>${h.gloss ? ` <span class="faint">${esc(h.gloss)}</span>` : ""} · ${esc(d.form || d.pos)}</span>
        </li>`;
      }).join("")}</ul>
      ${res.total > PAGE_SIZE
        ? `<div class="work-foot">
            <span>${offset > 0 ? `<button class="text-action" type="button" id="fm-prev">← Earlier</button>` : ""}</span>
            <span class="ui-text muted">${offset + 1}–${Math.min(offset + PAGE_SIZE, res.total)} of ${res.total.toLocaleString("en")}</span>
            <span>${offset + PAGE_SIZE < res.total ? `<button class="text-action" type="button" id="fm-next">More →</button>` : ""}</span>
          </div>`
        : ""}`;
    applyDisplayScript(resultsEl, readerId, pack);
  };

  const restart = () => {
    offset = 0;
    void load();
  };
  document.getElementById("fm-feats")?.addEventListener("change", (e) => {
    const select = e.target as HTMLSelectElement;
    const dimension = select.dataset.dimension!;
    if (select.value) chosen.set(dimension, select.value);
    else chosen.delete(dimension);
    restart();
  });
  document.getElementById("fm-work")?.addEventListener("change", (e) => {
    workSlug = (e.target as HTMLSelectElement).value;
    restart();
  });
  document.getElementById("fm-class")!.addEventListener("change", (e) => {
    classFilter = (e.target as HTMLSelectElement).value;
    restart();
  });
  document.getElementById("fm-words")!.addEventListener("change", (e) => {
    wordStatus = (e.target as HTMLSelectElement).value as WordStatusFilter;
    restart();
  });
  resultsEl.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    const step = target.closest("#fm-prev") ? -PAGE_SIZE : target.closest("#fm-next") ? PAGE_SIZE : 0;
    if (!step) return;
    offset = Math.max(0, offset + step);
    void load();
    window.scrollTo(0, 0);
  });
  actionsEl.addEventListener("click", async (e) => {
    const chip = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-gfeat]");
    if (!chip) return;
    const feat = chip.dataset.gfeat!;
    const status = nextVocabStatus(grammarStatuses[feat] ?? VOCAB_NEW);
    await db.call("setGrammarStatus", { lang: home.langCode, feat, status });
    if (unmounted) return;
    if (status === VOCAB_NEW) delete grammarStatuses[feat];
    else grammarStatuses[feat] = status;
    chip.dataset.gstate = String(status);
    chip.setAttribute("aria-pressed", String(status !== VOCAB_NEW));
    chip.title = grammarChipTitle(featureLabel(feat), status);
  });

  await load();
  const unwire = wireTopbar({ readerId, pack, onScriptChange: () => applyDisplayScript(root, readerId, pack) });
  return () => {
    unmounted = true;
    unwire();
  };
}
