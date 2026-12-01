// Pinned sources for The Great Learning (大學): Kyoto University Treebank (UD_Classical_Chinese-Kyoto, KR1d0052_043)
// aligned with James Legge's Chinese and English text on English Wikisource (The Chinese Classics, vol. 1, 1893).
import { enWikisourceRawUrl } from "../../../../packs/lzh/build/sources";

export const KYOTO_DOC = "KR1d0052_043";

export const KYOTO = { matchDoc: (id: string) => id === KYOTO_DOC, count: 1 };

export const LEGGE = {
  revid: 13888323,
  sha: "687fd04792699ccba6c40768c9b9cd987ee42171b1bab485e34cebbaf8638524",
} as const;

/** The cache file of Legge's page. */
export const LEGGE_FILE = "legge/daxue.txt";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [url: string, sha: string]>> = {
  [LEGGE_FILE]: [enWikisourceRawUrl(LEGGE.revid), LEGGE.sha],
};
