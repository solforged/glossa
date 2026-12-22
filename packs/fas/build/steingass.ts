// Steingass's Comprehensive Persian-English Dictionary (1892) from the SQLite file of steingass-scraper, which holds the
// Digital Dictionaries of South Asia's HTML of each entry (raw_html): <lang> the language of origin when not Persian
// (A Arabic, T Turkish, …, which the scraper spells out in its own column), <hw> the head (the Persian headword in <pa>, its transliteration in <i>, and sometimes
// variants and an etymology), then ", " and the definitions, in which Persian words are <pa> and Arabic <at>. An entry is
// one headword's article; homographs are entries of their own, in the dictionary's order.
import { Database } from "bun:sqlite";
import type { Article } from "../../../src/lib/dict";
import { fold } from "../spelling";

export interface SteingassEntry {
  id: number;
  head: string;
  /** The transliteration of the headword, as printed ("bar āmadan"). */
  latin: string;
  article: Article;
}

/** The entry's HTML as the reader shows it: Persian and Arabic words tagged with lang and dir="rtl" for font and direction, the scraper's tags gone. */
function html(raw: string, id: number): string {
  const out = raw
    .replace(/<pa>/gu, '<span lang="fa" dir="rtl">').replace(/<\/pa>/gu, "</span>")
    .replace(/<at>/gu, '<span lang="ar" dir="rtl">').replace(/<\/at>/gu, "</span>")
    .replace(/<iw>/gu, "<i>").replace(/<\/iw>/gu, "</i>")
    .replace(/<smallcaps>/gu, '<span class="sc">').replace(/<\/smallcaps>/gu, "</span>")
    .replace(/<img[^>]*>|<!--.*?-->/gu, "").replace(/<br\s*\/?>/gu, " ")
    .replace(/&nbsp;/gu, " ").replace(/\s+/gu, " ").trim();
  if (/<(?!\/?(?:i|span)\b)[^>]*>/u.test(out)) throw new Error(`Steingass ${id}: unexpected markup in ${out.slice(0, 120)}`);
  return out;
}

/**
 * One entry. `lang` is the scraper's reading of the <lang> mark ("Arabic & Persian", "Unmarked (i.e., Persian)"), which
 * the article prints in parentheses unless the word is plain Persian.
 */
function parse(id: number, persian: string, latin: string, lang: string, raw: string): SteingassEntry {
  const body = raw.trim().replace(/^<div>/u, "").replace(/<\/div>$/u, "").replace(/&nbsp;/gu, " ").trim()
    // A letter's own article opens with the letter in <c>.
    .replace(/^<c>.*?<\/c>\s*/u, "");
  // Before the head, now and then, a query of Steingass's own on the origin ("(?)") or a word in parentheses.
  const found = /^(?:<lang>.*?<\/lang>\s*)?((?:(?!<hw>).)*?)\s*<hw>(.*?)<\/hw>\s*(.*)$/su.exec(body);
  if (!found) throw new Error(`Steingass ${id}: no headword in ${body.slice(0, 120)}`);
  const [, before, hw, rest] = found as unknown as [string, string, string, string];
  const query = html(before, id);
  // The head after the headword itself: its transliteration, variants, an etymology in parentheses.
  const head = html(hw.replace(/^<pa>[^<]*<\/pa>\s*/u, ""), id);
  const definitions = html(rest.replace(/^,\s*/u, ""), id);
  const origin = lang.startsWith("Unmarked") || lang === "Persian" ? "" : lang.replaceAll(" & ", " and ");
  const grammar = [origin ? `(${origin}${query ? ` ${query}` : ""})` : query, head].filter(Boolean).join(" ");
  return {
    id,
    head: persian,
    latin: latin.replace(/\*/gu, "").trim(),
    article: { head: persian, sections: [{ ...(grammar ? { grammar } : {}), text: definitions }] },
  };
}

export class Steingass {
  private readonly byKey = new Map<string, SteingassEntry[]>();
  private readonly byId = new Map<number, SteingassEntry>();

  constructor(path: string) {
    const db = new Database(path, { readonly: true });
    const rows = db.query("SELECT id, headword_persian, headword_latin, lang, raw_html FROM entries ORDER BY id").all() as
      { id: number; headword_persian: string; headword_latin: string; lang: string; raw_html: string }[];
    db.close();
    for (const row of rows) {
      const entry = parse(row.id, row.headword_persian, row.headword_latin, row.lang, row.raw_html);
      this.byId.set(row.id, entry);
      const key = fold(row.headword_persian);
      const list = this.byKey.get(key);
      if (list) list.push(entry);
      else this.byKey.set(key, [entry]);
    }
  }

  /**
   * The entries whose headword folds like `word`, in the dictionary's order. Steingass heads many Arabic nouns as Arabic
   * writes them, where Persian ends them otherwise (رحمة for رحمت, لواء for لوا): a word without an entry of its own is
   * looked up in the Arabic spelling.
   */
  lookup(word: string): readonly SteingassEntry[] {
    const own = this.byKey.get(fold(word));
    if (own) return own;
    const arabic = word.endsWith("ت") ? `${word.slice(0, -1)}ة` : word.endsWith("ا") ? `${word}ء` : undefined;
    if (!arabic) return [];
    // The fold reads ة as ه, so a Persian word in ه has the same key: only heads that print the Arabic ending count.
    return this.byKey.get(fold(arabic))?.filter((entry) => entry.head.endsWith(arabic.slice(-1))) ?? [];
  }

  /** The entry with this id in the SQLite file. */
  entry(id: number): SteingassEntry {
    const entry = this.byId.get(id);
    if (!entry) throw new Error(`Steingass has no entry ${id}`);
    return entry;
  }
}
