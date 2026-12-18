// Pinned sources of the Upaniṣads collection (Kena, Kaṭha, Muṇḍaka, Chāndogya), under .cache/sources/sanskrit/upanishads/.
// - DCS CoNLL-U morphology & dictionary: Oliver Hellwig (OliverHellwig/sanskrit), CC BY 4.0.
// - English translation & scholarly footnotes: Friedrich Max Müller, The Upanishads (Sacred Books of the East,
//   Vols. 1 & 15, Oxford, 1879/1884), public domain, DjVu-proofread on English Wikisource (pinned by Page: revid).
// - Canonical sandhied Devanagari Sanskrit (Kena, Muṇḍaka, Chāndogya): Sanskrit Wikisource (CC BY-SA 4.0 / PD,
//   pinned by revid). Kaṭha uses DCS's native sandhied text with verse counters and multiword tokens directly.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CACHE as READER_CACHE, DCS_COMMIT } from "../sources";

export const CACHE = join(READER_CACHE, "upanishads");

export type UpanishadKey = "kena" | "katha" | "mundaka" | "chandogya";

export interface DcsFilePin {
  key: UpanishadKey;
  path: string;
  local: string;
}

export interface SbePagePin {
  key: UpanishadKey;
  volume: 1 | 15;
  page: number;
  revid: number;
  local: string;
}

export interface SaWikisourcePin {
  id: string;
  key: UpanishadKey;
  chapter?: number;
  title: string;
  revid: number;
  local: string;
}

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "data");

export const DCS_FILES: readonly DcsFilePin[] = readFileSync(join(DATA_DIR, "dcs-files.tsv"), "utf8")
  .trim()
  .split(/\r?\n/)
  .map((line, i) => {
    const [key, path] = line.split("\t") as [UpanishadKey, string];
    const base = path.split("/").pop()!;
    return { key, path, local: `dcs/${key}/${String(i).padStart(3, "0")}-${base}` };
  });

export const SBE_PAGES: readonly SbePagePin[] = readFileSync(join(DATA_DIR, "sbe-pages.tsv"), "utf8")
  .trim()
  .split(/\r?\n/)
  .map((line) => {
    const [key, vol, page, revid] = line.split("\t") as [UpanishadKey, string, string, string];
    return {
      key,
      volume: Number(vol) as 1 | 15,
      page: Number(page),
      revid: Number(revid),
      local: `sbe/${key}/vol${vol}-p${String(page).padStart(3, "0")}.wiki`,
    };
  });

export const SA_WIKISOURCE_PAGES: readonly SaWikisourcePin[] = [
  { id: "kena", key: "kena", title: "केनोपनिषद्", revid: 407400, local: "sa/kena.wiki" },
  { id: "mundaka", key: "mundaka", title: "मुण्डकोपनिषद्", revid: 415828, local: "sa/mundaka.wiki" },
  { id: "chandogya-1", key: "chandogya", chapter: 1, title: "छान्दोग्योपनिषद्/अध्यायः १", revid: 409248, local: "sa/chandogya-1.wiki" },
  { id: "chandogya-2", key: "chandogya", chapter: 2, title: "छान्दोग्योपनिषद्/अध्यायः २", revid: 311182, local: "sa/chandogya-2.wiki" },
  { id: "chandogya-3", key: "chandogya", chapter: 3, title: "छान्दोग्योपनिषद्/अध्यायः ३", revid: 369805, local: "sa/chandogya-3.wiki" },
  { id: "chandogya-4", key: "chandogya", chapter: 4, title: "छान्दोग्योपनिषद्/अध्यायः ४", revid: 334286, local: "sa/chandogya-4.wiki" },
  { id: "chandogya-5", key: "chandogya", chapter: 5, title: "छान्दोग्योपनिषद्/अध्यायः ५", revid: 223617, local: "sa/chandogya-5.wiki" },
  { id: "chandogya-6", key: "chandogya", chapter: 6, title: "छान्दोग्योपनिषद्/अध्यायः ६", revid: 223618, local: "sa/chandogya-6.wiki" },
  { id: "chandogya-7", key: "chandogya", chapter: 7, title: "छान्दोग्योपनिषद्/अध्यायः ७", revid: 223782, local: "sa/chandogya-7.wiki" },
  { id: "chandogya-8", key: "chandogya", chapter: 8, title: "छान्दोग्योपनिषद्/अध्यायः ८", revid: 403509, local: "sa/chandogya-8.wiki" },
];

export const DCS_RAW = `https://raw.githubusercontent.com/OliverHellwig/sanskrit/${DCS_COMMIT}`;

export function dcsRawUrl(repoPath: string): string {
  return `${DCS_RAW}/${repoPath.split("/").map(encodeURIComponent).join("/")}`;
}

/** Cache path → URL of the DCS files; the Wikisource pages are fetched by revision (lib/wikisource.ts). */
export const SOURCES: Readonly<Record<string, string>> = Object.fromEntries(DCS_FILES.map(({ local, path }) => [local, dcsRawUrl(path)]));
