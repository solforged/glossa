// Lazy code-split registry of all language packs + per-reader display script helper (e.g. Sanskrit Devanagari).
import type { DisplayScript, LanguagePack } from "../../src/lang/types";
import { resolvePackId, type PackId } from "../../src/sites/registry";
import { readStorage, writeStorage } from "./state";

type PackLoader = () => Promise<{ pack: LanguagePack }>;

const PACK_LOADERS: Readonly<Record<PackId, PackLoader>> = {
  akk: () => import("../../packs/akk/index"),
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
  cop: () => import("../../packs/cop/index"),
  gmh: () => import("../../packs/gmh/index"),
  rus: () => import("../../packs/rus/index"),
  fas: () => import("../../packs/fas/index"),
  deu: () => import("../../packs/deu/index"),
  egy: () => import("../../packs/egy/index"),
  fra: () => import("../../packs/fra/index"),
  fro: () => import("../../packs/fro/index"),
  osp: () => import("../../packs/osp/index"),
  pli: () => import("../../packs/pli/index"),
};

const loaded = new Map<PackId, Promise<LanguagePack>>();

export function loadLanguagePack(packIdOrCode: string): Promise<LanguagePack> {
  const id = resolvePackId(packIdOrCode);
  if (!id) {
    return Promise.reject(new Error(`Unknown language pack "${packIdOrCode}"`));
  }
  let p = loaded.get(id);
  if (!p) {
    p = PACK_LOADERS[id]()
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
// Display script switching, per language pack (with per-reader override fallback) at runtime

const BASE_SCRIPT = "__base__";
const originals = new WeakMap<Text, string>();

export function activeDisplayScript(readerId: string, pack: LanguagePack): DisplayScript | undefined {
  if (!pack.scripts?.length) return undefined;
  const saved = readStorage(`${readerId}-script`) ?? readStorage(`script-${pack.code}`);
  if (saved === BASE_SCRIPT) return undefined;
  if (saved) return pack.scripts.find((s) => s.id === saved);
  if (pack.defaultScript) return pack.scripts.find((s) => s.id === pack.defaultScript);
  return undefined;
}

export function setDisplayScript(readerId: string, scriptId: string, pack?: LanguagePack): void {
  const value = scriptId || BASE_SCRIPT;
  writeStorage(`${readerId}-script`, value);
  if (pack) writeStorage(`script-${pack.code}`, value);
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
