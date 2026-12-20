import { formatCite } from "../../../src/lib/cite";
import type { CatalogCollection, CatalogReader, PackCatalog } from "../../../src/lib/pack-codec";
import { PACK_CODES, resolvePackId } from "../../../src/sites/registry";
import { guides } from "../guides";
import { esc, formatBytes } from "../render";
import {
  authorLinks, collectionHash, downloadBytes, isCollectionInstalled, isReaderInstalled,
  isWorkInstalled, languageHash, readerEntryHash, savedLabel, workHash,
} from "../state";
import { scriptLangForText } from "../study";
import "./directory.css";

const alphabetical = new Intl.Collator("en", { sensitivity: "base", numeric: true }).compare;

/** In an index of a multivolume work, keep the volume number without repeating the title. */
export function collectionLabel(readerName: string, title: string): string {
  const cut = title.indexOf(" · ");
  return cut > 0 && readerName.endsWith(title.slice(0, cut)) ? title.slice(cut + 3) : title;
}

/** One choice on a language page and one download: a named collection or a standalone edition. */
export interface LibraryEntry {
  reader: CatalogReader;
  collection?: CatalogCollection;
  title: string;
  href: string;
  installed: boolean;
}

export function libraryEntries(readers: readonly CatalogReader[]): LibraryEntry[] {
  return readers.flatMap<LibraryEntry>((reader) => reader.collections?.length
    ? reader.collections.map((collection) => ({
      reader, collection, title: collection.title, href: collectionHash(reader.id, collection.id),
      installed: isCollectionInstalled(reader.id, collection.id),
    }))
    : { reader, title: reader.name, href: readerEntryHash(reader), installed: isReaderInstalled(reader.id) });
}

/** Shelves retain their editorial groupings and shortcuts to individual collections. */
function readerLink(reader: CatalogReader, offline: boolean, expanded: string | null): string {
  const cols = reader.collections ?? [];
  const saved = cols.filter((c) => isCollectionInstalled(reader.id, c.id));
  const status = saved.length ? `${saved.length}/${cols.length} ${savedLabel().toLowerCase()}`
    : isReaderInstalled(reader.id) ? savedLabel() : cols.length ? "" : formatBytes(downloadBytes(reader));
  const links = offline ? saved : cols;
  const preview = links.length > 4 ? 3 : links.length;
  const open = expanded === reader.id;
  const contents = links.map((c, i) =>
    `<span${i >= preview ? ` data-extra${open ? "" : " hidden"}` : ""}><a href="${collectionHash(reader.id, c.id)}">${esc(collectionLabel(reader.name, c.title))}</a></span>`);
  if (links.length > preview) {
    contents.push(`<button type="button" data-expand="${esc(reader.id)}" aria-label="All collections in ${esc(reader.name)}"
      aria-expanded="${open}">${open ? "Less" : `+${links.length - preview}`}</button>`);
  }
  return `<div class="directory-reader">
    <a class="directory-link" href="${readerEntryHash(reader)}"><span>${esc(reader.name)}</span>
      ${status ? `<small>${esc(status)}</small>` : ""}</a>
    ${contents.length ? `<div class="directory-contents">${contents.join("")}</div>` : ""}
  </div>`;
}

function shelves(catalog: PackCatalog, readers: CatalogReader[], offline: boolean, params: URLSearchParams): string {
  const sections = catalog.sections?.length ? catalog.sections : [{ id: "classics", title: "Classics" }];
  const groups = sections.map((s) => ({ ...s, members: readers.filter((r) => (r.section ?? "classics") === s.id) }))
    .filter((s) => s.members.length);
  const wide = !matchMedia("(max-width: 760px)").matches;
  const section = params.get("section");
  const expanded = params.get("expand");
  return `<div class="shelf-directory">${groups.map((s) => {
    const open = wide || groups.length === 1 || section === s.id || s.shelves?.some((sh) => sh.id === section)
      || s.members.some((r) => r.id === expanded);
    const shelves = s.shelves?.length ? s.shelves : [{ id: "", title: "" }];
    const subjects: string[] = [];
    const body = shelves.map((sh) => {
      const list = sh.id ? s.members.filter((r) => r.shelf === sh.id) : s.members;
      if (!list.length) return "";
      if (sh.title) subjects.push(sh.title);
      else subjects.push(...list.map((r) => r.shortName));
      return `<section class="shelf-group">${sh.title ? `<h3>${esc(sh.title)}</h3>` : ""}
        ${list.map((r) => readerLink(r, offline, expanded)).join("")}</section>`;
    }).join("");
    const n = s.members.length;
    return `<details class="shelf-section${n > 8 ? " broad" : ""}" data-section="${esc(s.id)}"${open ? " open" : ""}>
      <summary><h2>${esc(s.title)}</h2><small>${n} reader${n === 1 ? "" : "s"}</small>
        <span class="shelf-preview">${esc(subjects.join(" · "))}</span>
      </summary>
      <div class="shelf-groups">${body}</div>
    </details>`;
  }).join("")}</div>`;
}

function languages(catalog: PackCatalog, offline: boolean): string {
  const packs = Array.from(Map.groupBy(catalog.readers, (r) => r.pack), ([id, readers]) => ({
    id, readers, name: catalog.languages[id]?.name ?? readers[0]!.language,
  })).sort((a, b) => alphabetical(a.name, b.name));
  return `<div class="directory-columns language-list">${packs.map(({ id, name, readers }) => {
    const entries = libraryEntries(readers);
    const saved = entries.filter((e) => e.installed);
    const visible = offline ? saved : entries;
    if (!visible.length) return "";
    // Give each contributing edition a place in the specimen, even after a long run of classical authors.
    const sample = Array.from(Map.groupBy(visible, (e) => e.reader).values(), ([first]) => first!).slice(0, 3);
    for (const entry of visible) {
      if (sample.length === 3) break;
      if (!sample.includes(entry)) sample.push(entry);
    }
    const status = saved.length ? `${saved.length}/${entries.length} ${savedLabel().toLowerCase()}`
      : `${entries.length} collection${entries.length === 1 ? "" : "s"}`;
    return `<a class="language-group directory-link" href="${languageHash(id, offline)}">
      <h2>${esc(name)}<small>${status}</small></h2>
      <div class="index-sub">${esc(sample.map((e) => e.title).join(" · "))}${visible.length > sample.length ? " …" : ""}</div>
    </a>`;
  }).join("")}</div>`;
}

function authors(readers: CatalogReader[], offline: boolean, initial: string | null, href: string): string {
  const entries = authorLinks(readers, offline).sort((a, b) => alphabetical(a.sort ?? a.name, b.sort ?? b.name));
  if (!entries.length) return `<p class="muted">No named authors in these texts.</p>`;
  const groups = Map.groupBy(entries, (a) => a.name);
  const byLetter = Map.groupBy(groups.values(), (targets) => {
    const first = targets[0]!;
    return (first.sort ?? first.name).normalize("NFD").replace(/^[ʿʾ]/, "").charAt(0).toUpperCase();
  });
  const selected = initial && byLetter.has(initial) ? initial : "";
  const letters = ["", ...byLetter.keys()].map((letter) =>
    `<a href="${href}${letter ? `&amp;letter=${letter}` : ""}"${letter === selected ? ' aria-current="page"' : ""}>${letter || "All"}</a>`);
  const rows = selected ? byLetter.get(selected)! : groups.values();
  const langByName = new Map<string, string>();
  for (const r of readers) {
    const pid = resolvePackId(r.pack);
    if (pid && !langByName.has(r.language)) langByName.set(r.language, PACK_CODES[pid]);
  }
  return `<nav class="author-letters" aria-label="Author initials">${letters.join("")}</nav>
  <div class="directory-columns author-index">${Array.from(rows, (targets) => {
    const first = targets[0]!;
    const name = first.name;
    const nativeLang = first.native ? scriptLangForText(first.native, langByName.get(first.language)) : "";
    const nativeLangAttr = nativeLang ? ` lang="${esc(nativeLang)}"` : "";
    const label = `<span>${esc(name)}${first.native ? ` <bdi class="author-native"${nativeLangAttr} dir="auto">${esc(first.native)}</bdi>` : ""}</span>`;
    if (targets.length === 1) return `<a class="directory-link" href="${first.href}">${label}<small>${esc(first.language)}</small></a>`;
    return `<details class="shelf"><summary>${label}</summary><div>${targets.map((a) => {
      const tLang = scriptLangForText(a.title, langByName.get(a.language));
      return `<a class="directory-link" href="${a.href}"><bdi${tLang ? ` lang="${esc(tLang)}"` : ""} dir="auto">${esc(a.title)}</bdi><small>${esc(a.language)}</small></a>`;
    }).join("")}</div></details>`;
  }).join("")}</div>`;
}

function readingGuides(readers: CatalogReader[], offline: boolean, selected: string | null): string {
  const items = guides.map((guide) => {
    const links = guide.passages.flatMap((p) => {
      const reader = readers.find((r) => r.id === p.reader);
      const work = reader?.works.find((w) => w.slug === p.slug);
      if (!reader || !work || (offline && !isWorkInstalled(p.reader, p.slug))) return [];
      return `<li><a class="directory-link" href="${workHash(p.reader, p.slug, p.cite)}">
        <span>${esc(p.label)}</span><small>${esc(reader.language)} <bdi>${esc(formatCite(work, p.cite))}</bdi></small>
      </a></li>`;
    });
    return links.length ? `<details class="guide" data-guide="${esc(guide.id)}"${!selected || selected === guide.id ? " open" : ""}>
      <summary><h2>${esc(guide.title)}</h2><small>${links.length} passage${links.length === 1 ? "" : "s"}</small></summary>
      <p>${esc(guide.intro)}</p><ol>${links.join("")}</ol>
    </details>` : "";
  }).join("");
  return items ? `<div class="guide-index">${items}</div>` : `<p class="muted">No reading guides for these texts.</p>`;
}

const views = [["languages", "Languages"], ["authors", "Authors"], ["shelves", "Shelves"], ["guides", "Reading guides"]] as const;

export function renderDirectory(catalog: PackCatalog, params: URLSearchParams): string {
  const view = views.find(([id]) => id === params.get("view"))?.[0] ?? "languages";
  const offline = params.has("offline");
  const readers = offline ? catalog.readers.filter((r) => isReaderInstalled(r.id)) : catalog.readers;
  const href = (id: string, saved: boolean) => {
    const query = new URLSearchParams();
    if (id !== "languages") query.set("view", id);
    if (saved) query.set("offline", "1");
    return query.size ? `#/?${esc(query.toString())}` : "#/";
  };
  const body = !readers.length ? `<p class="muted">No texts downloaded. <a href="${href(view, false)}">Show all texts</a></p>`
    : view === "languages" ? languages(catalog, offline)
    : view === "authors" ? authors(readers, offline, params.get("letter"), href(view, offline))
    : view === "guides" ? readingGuides(readers, offline, params.get("guide"))
    : shelves(catalog, readers, offline, params);
  return `<div class="directory-heading">
    <h1>Library</h1>
    <nav class="index-tabs" aria-label="Browse the library">${views.map(([id, label]) =>
      `<a href="${href(id, offline)}"${view === id ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav>
    <a class="offline-filter" href="${href(view, !offline)}"${offline ? ' aria-current="true"' : ""}>${savedLabel()} only</a>
  </div>${body}`;
}
