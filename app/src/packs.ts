// Lazy code-split registry of all language packs + per-reader display script helper (e.g. Sanskrit Devanagari).
import type { DisplayScript, LanguagePack } from "../../src/lang/types";

type PackLoader = () => Promise<{ pack: LanguagePack }>;

const PACK_LOADERS: Readonly<Record<string, PackLoader>> = {
  non: () => import("../../packs/non/index"),
  san: () => import("../../packs/san/index"),
  lat: () => import("../../packs/lat/index"),
  grc: () => import("../../packs/grc/index"),
  ang: () => import("../../packs/ang/index"),
  lzh: () => import("../../packs/lzh/index"),
  hbo: () => import("../../packs/hbo/index"),
  ita: () => import("../../packs/ita/index"),
  ara: () => import("../../packs/ara/index"),
  chu: () => import("../../packs/chu/index"),
  got: () => import("../../packs/got/index"),
  gmh: () => import("../../packs/gmh/index"),
  rus: () => import("../../packs/rus/index"),
  fas: () => import("../../packs/fas/index"),
  deu: () => import("../../packs/deu/index"),
  fra: () => import("../../packs/fra/index"),
  osp: () => import("../../packs/osp/index"),
};

/** Maps BCP-47 language codes stored in corpus/user DBs back to pack ids. */
const CODE_TO_PACK: Readonly<Record<string, string>> = {
  non: "non",
  "sa-Latn": "san",
  la: "lat",
  grc: "grc",
  ang: "ang",
  "lzh-Hant": "lzh",
  hbo: "hbo",
  it: "ita",
  ar: "ara",
  cu: "chu",
  got: "got",
  gmh: "gmh",
  ru: "rus",
  fa: "fas",
  de: "deu",
  fr: "fra",
  osp: "osp",
};

const loaded = new Map<string, Promise<LanguagePack>>();

export function loadLanguagePack(packIdOrCode: string): Promise<LanguagePack> {
  const id = PACK_LOADERS[packIdOrCode] ? packIdOrCode : CODE_TO_PACK[packIdOrCode];
  if (!id || !PACK_LOADERS[id]) {
    return Promise.reject(new Error(`Unknown language pack "${packIdOrCode}"`));
  }
  let p = loaded.get(id);
  if (!p) {
    p = PACK_LOADERS[id]!()
      .then((m) => m.pack)
      .catch((err) => {
        loaded.delete(id);
        throw err;
      });
    loaded.set(id, p);
  }
  return p;
}

// ---------------------------------------------------------------------------------------------------------------
// Display script switching, per reader at runtime

const originals = new WeakMap<Text, string>();

export function activeDisplayScript(readerId: string, pack: LanguagePack): DisplayScript | undefined {
  if (!pack.scripts?.length) return undefined;
  const saved = localStorage.getItem(`${readerId}-script`);
  return pack.scripts.find((s) => s.id === saved);
}

export function setDisplayScript(readerId: string, scriptId: string): void {
  if (scriptId) localStorage.setItem(`${readerId}-script`, scriptId);
  else localStorage.removeItem(`${readerId}-script`);
}

function collectTextNodes(el: Element): Text[] {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const out: Text[] = [];
  while (walker.nextNode()) out.push(walker.currentNode as Text);
  return out;
}

export function readOriginalText(el: Element): string {
  return collectTextNodes(el).map((node) => originals.get(node) ?? node.data).join("");
}

export function applyDisplayScript(root: Element, readerId: string, pack: LanguagePack): void {
  if (!pack.scripts?.length) return;
  const script = activeDisplayScript(readerId, pack);
  const tags = [pack.code, ...pack.scripts.map((s) => s.tag)];
  const selector = tags.map((t) => `[lang="${t}"]`).join(",");
  const elements = [...root.querySelectorAll(selector)];
  if (root.matches(selector)) elements.push(root);
  for (const el of elements) {
    for (const node of collectTextNodes(el)) {
      const original = originals.get(node) ?? node.data;
      originals.set(node, original);
      const shown = script ? script.convert(original) : original;
      if (node.data !== shown) node.data = shown;
    }
    el.setAttribute("lang", script?.tag ?? pack.code);
  }
}
