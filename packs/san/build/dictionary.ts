import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Article } from "../../../src/lib/dict";
import { fold } from "../spelling";
import { repairSpelling } from "./repair";

export interface DictionaryRow {
  id: string;
  word: string;
  grammar: string;
  preverbs: string;
  meanings: string[];
}

export interface DcsDictionary {
  byId: Map<string, DictionaryRow>;
  byWord: Map<string, DictionaryRow[]>;
}

/**
 * Some DCS meanings are left in German ("allvolkstümlich", "in allen Landen bekannt"): umlauts and ß (which no English
 * gloss has, and which the export also garbles into halfwidth forms, "gr\uFFF6\uFFDFte"), German function words and
 * dictionary abbreviations, or spellings and word endings English lacks mark them. Word edges are Unicode-aware: "Pādas"
 * holds no "das". A capitalized "Sch…" or "Pf…" before a full stop is a botanist ("Schrad.").
 */
const GERMAN = /[ÄÖÜäöüß\uFFDF-\uFFFC]|(?<!\p{L})(?:[Uu]nd|[Oo]der|[Dd]er|[Dd]as|[Dd]em|[Dd]es|[Ee]in|[Ee]ine|[Ee]iner|[Ee]ines|[Ee]inem|[Ee]inen|[Nn]icht|[Mm]it|[Vv]on|[Zz]u|[Zz]um|[Zz]ur|[Ss]ich|[Aa]uf|[Ff]ür|[Bb]ei|[Aa]us|[Ww]ie|als|[Ss]ehr|[Ww]erden|alle|allen|aller|[Ee]twas|[Jj]emand|[Jj]emandem|[Jj]emanden|[Oo]hne|[Vv]or|[Nn]ach|[Ii]m|[Bb]eim|[Ii]hn|[Ii]hm|samt|[Mm]achen|[Gg]eben|[Hh]aben|[Ll]assen|[Nn]ehmen|[Hh]alten|[Ss]tehen|[Ss]ehen|[Kk]ommen|jd[mns]|[Jj]md|[Ee]tw(?=\.)|usw|[Dd]essen|[Dd]eren|[Dd]iese[rsnm]?|[Ww]elche[rsnm]?|[Kk]eine[rnsm]?|[Ss]eine[rnm]|[Ii]hr(?:e[rnsm]?)?|einander|am \p{Ll}+sten|(?:[Aa]n|[Ii]n) die|den(?= \p{Lu}))(?!\p{L})|\p{Ll} sein$|\p{L}(?:keit|heit|lich|lichen|ungen|schaft)(?!\p{L})|\p{Lu}\p{Ll}{3,}ung(?!\p{L})|\p{L}{2}(?:ieren|isch|ische|ischen)(?!\p{L})|\p{L}{3}[b-df-hj-km-np-tv-z]los(?:e|er|en)?(?!\p{L})|(?<!\p{L})(?:[Ss]ch[lmnruüw]|[Zz]w|Pf|[Gg]es?ch|[Vv]er(?:sch|z|w[aäe]))\p{L}*(?![\p{L}.])/u;

/** The German meanings no such mark gives away ("Schmuck", "heilige Handlung"), one to a line. */
const UNMARKED_GERMAN: ReadonlySet<string> = new Set(readFileSync(join(import.meta.dir, "german.txt"), "utf8").split("\n"));

/** A meaning in English: not left in German. */
const englishMeaning = (sense: string): boolean => !GERMAN.test(sense) && !UNMARKED_GERMAN.has(sense);

/** Five tab-separated columns, with occasional unquoted newlines inside a field. Numeric ids start records. */
export function parseDictionary(source: string): DcsDictionary {
  const lines = source.split(/\r?\n(?=\d+\t)/u);
  if (lines.shift() !== "id\tword\tgrammar\tpreverbs\tmeanings") throw new Error("Unexpected DCS dictionary header");
  const byId = new Map<string, DictionaryRow>();
  const byWord = new Map<string, DictionaryRow[]>();
  for (const line of lines) {
    if (!line) continue;
    const cols = line.split("\t");
    if (cols.length !== 5) throw new Error(`Expected five DCS dictionary columns: ${line}`);
    const [id, word, grammar, preverbs, meanings_] = cols as [string, string, string, string, string];
    if (byId.has(id)) throw new Error(`Duplicate DCS dictionary id ${id}`);
    const meanings = meanings_.split(";").map((sense) => sense.trim()).filter((sense) => sense && englishMeaning(sense));
    const row = { id, word: repairSpelling(word), grammar, preverbs, meanings };
    byId.set(id, row);
    const key = fold(row.word);
    const group = byWord.get(key) ?? [];
    group.push(row);
    byWord.set(key, group);
  }
  return { byId, byWord };
}

const esc = (text: string) => text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;").replace(/"/gu, "&quot;");

export function dictionaryArticle(row: DictionaryRow): Article | undefined {
  if (!row.meanings.length) return undefined;
  const grammar = [row.grammar, row.preverbs ? `preverbs: ${row.preverbs}` : ""].filter(Boolean).join("; ");
  return {
    head: row.word,
    sections: [{
      grammar: esc(grammar),
      // DCS meanings are short glosses of one sense each; one line reads better than a column of single words.
      senses: [{ gloss: esc(row.meanings.join("; ")) }],
    }],
  };
}
