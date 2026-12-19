// kaikki.org's Wiktionary extracts: one JSON object per entry and part of speech, hundreds of megabytes per language.
// Readers that keep a small extract in the repository (packs/lat, packs/grc build/wiktionary.ts) stream the dump with
// scanKaikki and write their entries one per line.

/**
 * Each entry of the dump, parsed, whose word folds to one of `keys`. kaikki writes an entry's own word just before its
 * language name, so a cheap test on the raw line skips most of the dump.
 */
export async function* scanKaikki<T>(path: string, language: string, fold: (word: string) => string,
  keys: ReadonlySet<string>): AsyncGenerator<T> {
  const decoder = new TextDecoder();
  const escapedLang = language.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  const wordPattern = /"word"\s*:\s*"((?:[^"\\]|\\.)*)"/gu;
  const langPattern = new RegExp(`"lang"\\s*:\\s*"${escapedLang}"`, "u");
  let rest = "";
  const lines = async function* () {
    for await (const chunk of Bun.file(path).stream()) {
      rest += decoder.decode(chunk, { stream: true });
      let end: number;
      while ((end = rest.indexOf("\n")) >= 0) {
        yield rest.slice(0, end);
        rest = rest.slice(end + 1);
      }
    }
    rest += decoder.decode();
    let end: number;
    while ((end = rest.indexOf("\n")) >= 0) {
      yield rest.slice(0, end);
      rest = rest.slice(end + 1);
    }
    if (rest) yield rest;
  };
  for await (const line of lines()) {
    if (!line.trim() || !langPattern.test(line)) continue;
    let candidate = false;
    wordPattern.lastIndex = 0;
    for (let match = wordPattern.exec(line); match; match = wordPattern.exec(line)) {
      if (keys.has(fold(JSON.parse(`"${match[1]!}"`) as string))) {
        candidate = true;
        break;
      }
    }
    if (!candidate) continue;
    const parsed = JSON.parse(line) as { word?: unknown; lang?: unknown };
    if (parsed.lang === language && typeof parsed.word === "string" && keys.has(fold(parsed.word))) {
      yield parsed as T;
    }
  }
}

/** Entries sorted by word, keeping the dump's order within a word. */
export function sortEntries<T extends { word: string }>(entries: readonly T[]): T[] {
  const order = new Map(entries.map((entry, i) => [entry, i]));
  return [...entries].sort((a, b) => (a.word < b.word ? -1 : a.word > b.word ? 1 : order.get(a)! - order.get(b)!));
}

/** One entry per line. */
export const formatEntries = (entries: readonly object[]): string =>
  entries.map((entry) => JSON.stringify(entry)).join("\n") + "\n";

export const parseEntries = <T>(text: string): T[] =>
  text.split("\n").filter(Boolean).map((line) => JSON.parse(line) as T);
