// Builds the Middle Egyptian reader (Sinuhe and the Shipwrecked Sailor) into generated/egyptian/: AED's transliterated
// sentences with each word's lemma, form and hieroglyphs, a row per sentence beside the English of data/en/, and a
// dictionary of the lemmas from AED (data/aed.jsonl, glosses reworded in data/glosses.tsv). Run
// `READER=egyptian bun run fetch` first.
import { join } from "node:path";
import { describeMorph } from "../../../packs/egy/morph";
import { fold } from "../../../packs/egy/spelling";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { esc } from "../../../scripts/core/html";
import { identification, nameArticles } from "../../../scripts/core/names";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import type { Piece, Row, Work } from "../../../scripts/core/types";
import type { DictHit } from "../../../src/lib/dict";
import { parseMorph } from "../../../src/lib/morph";
import { AED_EXTRACT, readText, type AedEntry, type WorkSlug } from "./fetch";
import { writingFromCodes } from "./lib/hiero";
import { morphOf } from "./lib/morph";
import { sentenceRows, workSentences, type SentenceRow } from "./lib/rows";
import type { TeiWord } from "./lib/tei";
import { NAMES } from "./names";
import { site } from "./site";

const data = (name: string) => Bun.file(join(import.meta.dir, "data", name)).text();
const lines = async (name: string) => (await data(name)).split("\n").filter(Boolean).map((line) => line.split("\t"));

const aed = new Map((await Bun.file(AED_EXTRACT).text()).split("\n").filter(Boolean).map((line) => {
  const entry = JSON.parse(line) as AedEntry;
  return [entry.id, entry] as const;
}));
const glosses = new Map((await lines("glosses.tsv")).map(([id, gloss]) => [id!, gloss!]));

/**
 * The words the database gives no lemma, by their spelling without the edition's brackets and plural dots: an AED lemma
 * they belong to, or a headword, word class and gloss of their own.
 */
const UNLEMMATIZED: Readonly<Record<string, { id: string } | { head: string; feats: string[]; gloss: string }>> = {
  "=j": { id: "10030" },
  "=f": { id: "10050" },
  "H̱nm.t-s.tpl": { head: "H̱nm.t-s.wt", feats: ["entity_name", "artifact_name"], gloss: "" },
  "rw.tj-wr.tj": { head: "rw.tj-wr.tj", feats: ["substantive"], gloss: "the great double gate" },
  "rmṯ-Km.t": { head: "r(m)ṯ-Km.t", feats: ["substantive"], gloss: "people of Egypt, Egyptians" },
  "m-ꜥr.w": { head: "m-ꜥr(.w)", feats: ["adverb"], gloss: "near, close by" },
  "mj-m": { head: "mj-m", feats: ["adverb"], gloss: "like what? how?" },
  "mj-jḫ.t": { head: "mj-(j)ḫ.t", feats: ["adverb"], gloss: "likewise, accordingly" },
  "r-nḥḥ": { head: "r-nḥḥ", feats: ["adverb"], gloss: "forever" },
  "m-mꜣꜥ.t": { head: "m-mꜣꜥ.t", feats: ["adverb"], gloss: "truly, really" },
  "m-mꜣw.t": { head: "m-mꜣw.t", feats: ["adverb"], gloss: "anew, newly" },
  "m-ḥtp": { head: "m-ḥtp", feats: ["adverb"], gloss: "in peace; content" },
};

/** Other spellings a search should find a name by, by lemma id: the usual English forms of its Egyptian writing. */
const ALIASES: Readonly<Record<string, string>> = {
  "705989": "Sanehat (Sinuhe)", "400161": "Amenemhat", "400051": "Senusret (Sesostris)", "400449": "Sehetepibre",
  "400021": "Kheperkare", "712483": "Ammunenshi", "26060": "Amun", "400015": "Re", "71660": "Montu",
  "107500": "Horus", "99960": "Hathor", "142250": "Sekhmet", "163970": "Byblos", "854941": "Qatna",
  "401123": "Yaa", "96590": "Retenu",
};

interface Lemma {
  /** AED's lemma id, or the headword of a word AED does not lemmatize. */
  key: string;
  head: string;
  /** AED's word class tags for the lemma. */
  feats: string[];
  gloss: string;
  count: number;
  /** Writings and how often each occurs, to head the dictionary entry with the commonest. */
  writings: Map<string, number>;
  /** The lemma as shown: the headword, numbered where several lemmas share it. */
  shown: string;
}

/** One word of the edition. */
interface Token {
  lemma: Lemma;
  /** AED's form tags for this occurrence. */
  feats: string[];
  /** Its hieroglyphs, or "". */
  writing: string;
}

/** A word as it is written: a word of the edition with the suffix pronouns written on it. */
interface Written {
  text: string;
  lost: boolean;
  parts: (Token & { text: string })[];
}

const lemmas = new Map<string, Lemma>();
const clean = (text: string): string => text.normalize("NFC").replace(/[\[\]⟨⟩{}⸢⸣()]/gu, "").replace(/\.(?:pl|du)(?=-|$)/gu, "");

function lemmaFor(key: string, head: string, feats: string[], gloss: string): Lemma {
  let lemma = lemmas.get(key);
  if (!lemma) lemmas.set(key, lemma = { key, head: head.normalize("NFC"), feats, gloss, count: 0, writings: new Map(), shown: "" });
  return lemma;
}

function token(word: TeiWord): Token {
  let id = word.lemma;
  let feats = word.feats;
  let lemma: Lemma;
  const own = id === "0" ? UNLEMMATIZED[clean(word.text)] : undefined;
  if (id === "0" && !own) throw new Error(`Word without a lemma: ${word.text} (${word.id})`);
  if (own && "head" in own) {
    lemma = lemmaFor(own.head, own.head, own.feats, own.gloss);
    feats = [...own.feats, ...word.feats.slice(1)];
  } else {
    if (own) {
      id = own.id;
      feats = ["pronoun", "personal_pronoun"];
    }
    const entry = aed.get(id);
    if (!entry) throw new Error(`No AED entry ${id} for ${word.text}`);
    const gloss = glosses.get(id) ?? entry.en.replace(/[;,\s]+$/u, "");
    lemma = lemmaFor(id, entry.head, entry.pos.split(/:\s*/u).map((tag) => tag.trim()).filter(Boolean), gloss);
  }
  const writing = word.hiero || (word.codes ? writingFromCodes(word.codes) : "");
  lemma.count++;
  if (writing) lemma.writings.set(writing, (lemma.writings.get(writing) ?? 0) + 1);
  return { lemma, feats, writing };
}

/** A transliterated suffix pronoun opens with "=", inside the edition's brackets if it has them. */
const SUFFIX = /^[\[⟨{⸢(]*=/u;

const SUPERSCRIPT: Readonly<Record<string, string>> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻",
};
const superscript = (text: string): string => [...text].map((c) => SUPERSCRIPT[c]!).join("");

// ---------------------------------------------------------------- the texts

/** The episodes of each work: the row each opens at and its title. */
const EPISODES: Readonly<Record<WorkSlug, readonly (readonly [cite: string, title: string])[]>> = {
  "sinuhe-r": [["1", "Sinuhe’s titles"], ["5", "The king’s death"]],
  "sinuhe-b": [
    ["1", "The flight"], ["29", "In Upper Retenu"], ["43", "In praise of the new king"], ["81", "Life in Yaa"],
    ["109", "The champion of Retenu"], ["156", "A prayer to return"], ["178", "The king’s decree"],
    ["204", "Sinuhe’s reply"], ["238", "The return"], ["250", "Before the king"], ["286", "Home"],
  ],
  "shipwrecked-sailor": [
    ["1", "The return"], ["23", "The storm"], ["39", "The island"], ["56", "The serpent"],
    ["125", "The serpent’s story"], ["138", "Promises and gifts"], ["154", "The voyage home"], ["183", "The count’s answer"],
  ],
};

interface Parsed {
  slug: WorkSlug;
  rows: { row: SentenceRow; tokens: Token[] }[];
}

const parsed: Parsed[] = [];
for (const { slug } of site.works as readonly { slug: WorkSlug }[]) {
  const rows = sentenceRows(workSentences(slug, await readText(slug))).map((row) => ({
    row,
    tokens: row.items.flatMap((item) => (item.kind === "word" && item.word.text !== "[…]" ? [token(item.word)] : [])),
  }));
  parsed.push({ slug, rows });
}

// Lemmas sharing a headword are numbered, the commonest first.
const DIGITS = ["¹", "²", "³", "⁴", "⁵"];
for (const same of Map.groupBy(lemmas.values(), (lemma) => lemma.head).values()) {
  if (same.length === 1) {
    same[0]!.shown = same[0]!.head;
    continue;
  }
  same.sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
  same.forEach((lemma, i) => lemma.shown = `${lemma.head}${DIGITS[i]!}`);
}

let written = 0, words = 0;

const works: Work[] = [];
for (const { slug, rows } of parsed) {
  const table = new AnalysisTable();
  const notes: Record<string, string> = {};
  const english = new Map((await lines(`en/${slug}.tsv`)).map(([id, text, note]) => [id!, { text: text!, note }]));
  const built = rows.map(({ row, tokens }): Row => {
    const run: (string | Written)[] = [];
    let between = "";
    let next = 0;
    for (const item of row.items) {
      if (item.kind === "line") {
        between += ` ${superscript(item.line)}`;
      } else if (item.kind === "gap" || item.word.text === "[…]") {
        between += `${run.length || between ? " " : ""}[…]`;
      } else {
        const { text, lost } = item.word;
        const part = { ...tokens[next++]!, text };
        const suffix = SUFFIX.test(text);
        const host = run.at(-1);
        // A suffix pronoun is written on the word before it, even where a new line of the papyrus falls between.
        if (suffix && typeof host === "object" && !between.includes("[…]")) {
          host.text += between.trimStart() + text;
          host.lost &&= lost;
          host.parts.push(part);
        } else {
          // A line number stands against the word that opens the line.
          if (!suffix && (run.length || between) && !/ [⁰¹²³⁴-⁹⁻]+$/u.test(between)) between += " ";
          if (between) run.push(between);
          run.push({ text, lost, parts: [part] });
        }
        between = "";
      }
    }
    if (between) run.push(between);
    const source = run.map((word): Piece => {
      if (typeof word === "string") return word;
      // The hieroglyphs of the whole written word go with its first part, whose reading the page shows above it.
      const writing = word.parts.map((part) => part.writing).join("");
      const ids = word.parts.map(({ lemma, feats, text }, i) => {
        const morph = morphOf({ lemma: lemma.key, head: lemma.head, feats }, i ? "" : writing);
        const segment = word.parts.length > 1 ? text : ALIASES[lemma.key];
        return table.add(segment ? [lemma.shown, morph, "e", segment] : [lemma.shown, morph, "e"]);
      });
      words++;
      if (writing) written++;
      return word.lost ? [word.text, ids, 1] : [word.text, ids];
    });
    const en = english.get(row.id);
    if (!en) throw new Error(`${slug}: no English for row ${row.id}`);
    english.delete(row.id);
    if (en.note) notes[row.id] = `<p>${esc(en.note)}</p>`;
    return {
      id: row.id,
      sides: {
        egy: [{ key: row.id, kind: "prose", lines: [source] }],
        en: [{ key: row.id, kind: "prose", lines: [en.text], ...(en.note ? { notes: [row.id] } : {}) }],
      },
      ...(row.holds.length ? { holds: row.holds } : {}),
    };
  });
  if (english.size) throw new Error(`${slug}: English for rows the text lacks: ${[...english.keys()].join(", ")}`);
  const outline = EPISODES[slug].map(([cite, text]) => {
    if (!built.some((row) => row.id === cite)) throw new Error(`${slug}: no row ${cite} for "${text}"`);
    return { cite, num: cite, text };
  });
  works.push({ slug, rows: built, analyses: table.list, notes, outline });
}

// ---------------------------------------------------------------- the dictionary

/** The word class line of an entry: "feminine noun", "3-consonant verb", "3rd person masculine singular suffix pronoun". */
function grammar(lemma: Lemma): string {
  const morph = morphOf({ lemma: lemma.key, head: lemma.head, feats: lemma.feats }, "");
  const { pos, form, props } = describeMorph(morph);
  if (parseMorph(morph).upos === "VERB") return props.join(", ") || pos;
  return [[form, pos].filter(Boolean).join(" "), ...props].join(", ");
}

const unglossed = [...lemmas.values()].filter((l) => l.feats[0] !== "entity_name" && (!l.gloss || l.gloss.startsWith("[")));
if (unglossed.length) throw new Error(`No gloss for ${unglossed.map((l) => `${l.shown} (${l.key})`).join(", ")}`);

const records = new Map<string, DictHit>();
const glossOf = new Map<string, string>();
for (const lemma of lemmas.values()) {
  const name = lemma.feats[0] === "entity_name";
  const hit: DictHit = {
    entries: name ? {} : { aed: [{ head: lemma.shown, sections: [{ grammar: grammar(lemma), senses: [{ gloss: esc(lemma.gloss) }] }] }] },
  };
  const writing = [...lemma.writings].filter(([w]) => !w.includes("{")).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (writing) hit.reading = writing;
  records.set(fold(lemma.shown), hit);
  glossOf.set(lemma.shown, lemma.gloss);
}
for (const [key, articles] of nameArticles(NAMES, works, "egy", fold)) records.get(key)!.entries.names = articles;
const unnamed = [...lemmas.values()].filter((l) => !Object.keys(records.get(fold(l.shown))!.entries).length);
if (unnamed.length) throw new Error(`Names without a line in names.ts: ${unnamed.map((l) => l.shown).join(", ")}`);

// ---------------------------------------------------------------- outputs

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
for (const work of works) {
  await outputs.writeWork(work);
  console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
}
await outputs.writeShards("lex", records);
await concordance.write(outputs, (lemma, morph) =>
  (parseMorph(morph).upos === "PROPN" ? identification(NAMES[lemma]!) : glossOf.get(lemma)!));
console.log(`words ${words}, with hieroglyphs ${written} (${((100 * written) / words).toFixed(1)}%), lemmas ${lemmas.size}`);
