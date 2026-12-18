// Pinned Cologne Digital Sanskrit Dictionaries (CDSL) sources shared across Sanskrit readers.
// Repository: https://github.com/sanskrit-lexicon/csl-orig (CC BY-SA 4.0).
// Underlying print dictionaries are public domain:
// - Arthur Anthony Macdonell, A Practical Sanskrit Dictionary (London, 1893)
// - A. A. Macdonell & A. B. Keith, Vedic Index of Names and Subjects (London, 1912)
import { cacheDir, fetchPinned } from "../../../scripts/core/fetch";

export const CSL_COMMIT = "cf53a4240ac83c8f7dfd275533ebd0a0639e6b57";

const CSL_BASE = `https://raw.githubusercontent.com/sanskrit-lexicon/csl-orig/${CSL_COMMIT}/v02`;

export const SAN_CACHE = cacheDir("san");

export const SAN_DICT_SOURCES: Readonly<Record<string, string>> = {
  "md.txt": `${CSL_BASE}/md/md.txt`,
  "vei.txt": `${CSL_BASE}/vei/vei.txt`,
};

export const fetchSanDictionaries = (force = false): Promise<void> => fetchPinned({ reader: "san", sources: SAN_DICT_SOURCES }, force);
