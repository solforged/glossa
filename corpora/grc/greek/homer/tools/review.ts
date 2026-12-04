// Lists the words of Homer where GLAUx's annotation, as the build repairs it, and AGDT's disagree in part of speech,
// person, number, tense, mood, voice, gender, case, degree or lemma, for review by hand: a disagreement is either an
// error in GLAUx, to repair in annotation.ts, or a correction GLAUx made. Where the two treebanks follow different
// conventions they are not compared (same, LEMMA_CONVENTIONS). A word reviewed and left as GLAUx has it is listed again
// on the next run, so run it for the books not yet reviewed.
// Writes .cache/homer-review/<work>.tsv, one line per token in doubt, and prints the counts.
// Usage: READER=greek bun run fetch, then bun corpora/grc/greek/homer/tools/review.ts [work ...] (default: every book built)
import { exists, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { readAgdt, type AgdtWord } from "../../../../../packs/grc/build/agdt";
import { searchKey } from "../../../../../packs/grc/spelling";
import { CACHE, cached } from "../../common";
import { TAG_PATCHES } from "../annotation";
import { alignBook, books, emptyUsed, glauxBooks, repairWord } from "../build";
import { REVIEW_SOURCES } from "../sources";
import { sha256 } from "../../../../../scripts/core/pins";

const OUT = join(CACHE, "..", "..", "homer-review");
const POSITIONS = ["part of speech", "person", "number", "tense", "mood", "voice", "gender", "case", "degree"] as const;
const MAX_TOKENS = 3;
const RESYNC = 25;

/**
 * Where the treebanks' conventions differ, not their analyses: at a position, either leaves out a feature the other
 * gives (the person of ἐγώ, the voice of εἰμί); either tags an uninflected word as another uninflected class (δέ and
 * τε a conjunction or a particle, γε a particle or an adverb, ἐπί an adverb or a preposition); a pronoun is an
 * adjective (αὐτός, ἄλλος) or Homer's ὁ an article in the other; AGDT's "e" (middle or passive) is either; "c"
 * (common) gender is any gender.
 */
const UNINFLECTED = new Set(["b", "c", "d", "g", "r", "i"]);
const PRONOUNS = new Set(["p", "a", "l"]);
const same = (position: number, glaux: string, agdt: string): boolean => {
  if (glaux === agdt) return true;
  if (position > 0 && (glaux === "-" || agdt === "-")) return true;
  switch (position) {
    case 0: return (UNINFLECTED.has(glaux) && UNINFLECTED.has(agdt)) || (PRONOUNS.has(glaux) && PRONOUNS.has(agdt));
    case 5: return agdt === "e" && (glaux === "m" || glaux === "p");
    case 6: return glaux === "c" || agdt === "c";
    default: return false;
  }
};

/**
 * GLAUx's lemma and AGDT's for the same word, where GLAUx files a form under another headword by its rule: suppletive
 * and Epic forms under the Attic verb (εἶπε under λέγω, εἶσι under ἔρχομαι, γαῖα under γῆ), comparatives and
 * superlatives under the positive, οὐδέ and μηδέ under οὐ and μή, adverbial τι under τις.
 */
const LEMMA_CONVENTIONS = new Set([
  "ἔρχομαι/εἶμι", "ἀνέρχομαι/ἄνειμι", "ἐξέρχομαι/ἔξειμι", "ἐπέρχομαι/ἔπειμι", "λέγω/εἶπον", "λέγω/ἐρῶ", "λέγω/ἐρέω",
  "προσλέγω/προσεῖπον", "μεταλέγω/μετεῖπον", "ἀπολέγω/ἀπεῖπον", "παραλέγω/παρεῖπον", "ὁράω/εἶδον", "οἶδα/εἴδω",
  "ἐσθίω/ἔδω", "ἐσθίω/φαγεῖν", "κατεσθίω/κατέδω", "γῆ/γαῖα", "ἥλιος/ἠέλιος", "Ποσειδῶν/Ποσειδεών", "κέαρ/κῆρ",
  "ἐκεῖνος/κεῖνος", "μείγνυμι/μίγνυμι", "συμμείγνυμι/συμμίγνυμι", "ἀπειθέω/ἀπιθέω", "εὐθύς/ἰθύς", "ἴσος/ἔισος",
  "ἀείρω/αἴρω", "ἕωθεν/ἠῶθεν", "ἤ/ἠέ", "ζάω/ζώω", "τέταρτος/τέτρατος", "ἔντοσθε/ἔντοσθεν", "πυνθάνομαι/πεύθομαι",
  "χαρίζω/χαρίζομαι", "ἀγαθός/ἄριστος", "ἀγαθός/ἀμείνων", "ἀγαθός/κράτιστος", "κρατύς/κρείσσων", "πρότερος/πρῶτος",
  "πρότερος/πρώτιστος", "μάλα/μάλιστα", "μάλα/μᾶλλον", "πολύς/πλείων", "πολύς/πλεῖστος", "ἐχθρός/ἔχθιστος",
  "ὕστερος/ὕστατος", "ὑπέρ/ὑπέρτερος", "νέος/νεώτατος", "ταχύς/θᾶσσον", "οὐ/οὐδέ", "οὐ/οὔτι", "οὐ/οὔτε", "μή/μηδέ",
  "τις/τί",
].map((pair) => pair.normalize("NFC")));
const sameLemma = (glaux: string, agdt: string): boolean =>
  !agdt || searchKey(glaux) === searchKey(agdt.replace(/^[\u02bd\u1fbf\u1ffe\u2018\u2019']+|\d+$/gu, "")) ||
  LEMMA_CONVENTIONS.has(`${glaux}/${agdt}`);


async function fetchAgdt(rel: string): Promise<string> {
  const [url, sha] = REVIEW_SOURCES[rel]!;
  const dest = join(CACHE, "homer", rel);
  if (!await exists(dest)) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    await Bun.write(dest, await response.text());
  }
  const text = await Bun.file(dest).text();
  if (sha256(text) !== sha) throw new Error(`${dest}: SHA-256 differs from REVIEW_SOURCES`);
  return text;
}

/**
 * AGDT's tokens for each printed word, by sequence: the run of up to three tokens that spells the word, or none where
 * AGDT's text differs there; after such a word, the tokens skip ahead to where this word and the next are spelled.
 */
function alignAgdt(words: readonly string[], tokens: readonly AgdtWord[]): (AgdtWord[] | undefined)[] {
  const real = tokens.filter((token) => /\p{L}/u.test(token.form));
  const spell = (w: number, from: number): number | undefined => {
    let spelled = "";
    for (let length = 1; length <= MAX_TOKENS && from + length <= real.length; length++) {
      spelled += searchKey(real[from + length - 1]!.form);
      if (spelled === searchKey(words[w]!)) return from + length;
    }
    return undefined;
  };
  const out: (AgdtWord[] | undefined)[] = [];
  let next = 0;
  for (let w = 0; w < words.length; w++) {
    let end = spell(w, next);
    if (end === undefined) {
      for (let skip = 1; skip <= RESYNC && end === undefined; skip++) {
        const found = spell(w, next + skip);
        if (found !== undefined && (w + 1 === words.length || spell(w + 1, found) !== undefined)) {
          next += skip;
          end = found;
        }
      }
    }
    if (end === undefined) {
      out.push(undefined);
      continue;
    }
    out.push(real.slice(next, end));
    next = end;
  }
  return out;
}

const wanted = process.argv.slice(2);
await mkdir(OUT, { recursive: true });
const read = cached("homer");
const pairs = new Map<string, number>();
const glauxTokens = new Map<string, Awaited<ReturnType<typeof glauxBooks>>>();
for (const [poem, book] of books()) {
  const slug = `${poem.name}-${book}`;
  if (wanted.length && !wanted.includes(slug)) continue;
  if (!glauxTokens.has(poem.name)) glauxTokens.set(poem.name, await glauxBooks(poem, new Set()));
  const { lines } = await alignBook(poem, book, glauxTokens.get(poem.name)!.get(book) ?? []);
  const agdt = readAgdt(await fetchAgdt(`agdt-${poem.name}.xml`), book);
  const printed = lines.flatMap((line, i) => line.aligned.map((word) => ({ line, word, i })));
  const agdtWords = alignAgdt(printed.map(({ word }) => word.surface), agdt);
  const rows = ["key\ttoken\tglaux_form\tglaux_lemma\tglaux_tag\tagdt_lemma\tagdt_tag\tdiffers\tpatched\tline\tprevious\tnext"];
  let unmatched = 0;
  let compared = 0;
  for (const [w, { line, word, i }] of printed.entries()) {
    const theirs = agdtWords[w];
    if (!theirs || theirs.length !== word.tokens.length) {
      unmatched++;
      continue;
    }
    const key = `${poem.abbr} ${book}.${line.n} ${word.surface}`;
    const patches = TAG_PATCHES[key];
    const repaired = repairWord(key, word.tokens, emptyUsed());
    for (const [k, token] of word.tokens.entries()) {
      compared++;
      const ours = repaired[k]!;
      const other = theirs[k]!;
      if (/^[-x]/u.test(other.postag)) continue; // AGDT left the token untagged
      const differs: string[] = POSITIONS.flatMap((name, p) => (same(p, ours.postag[p] ?? "-", other.postag[p] ?? "-") ? [] : [name]));
      if (!sameLemma(ours.lemma, other.lemma)) {
        differs.unshift("lemma");
        const pair = `lemma ${ours.lemma}/${other.lemma}`;
        pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
      }
      if (!differs.length) continue;
      for (const p of POSITIONS.keys()) {
        if (!same(p, ours.postag[p] ?? "-", other.postag[p] ?? "-")) {
          const pair = `${POSITIONS[p]} ${ours.postag[p]}/${other.postag[p]}`;
          pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
        }
      }
      rows.push([key, k, token.form, ours.lemma, ours.postag, other.lemma, other.postag, differs.join(", "),
        patches?.[k] ? "yes" : "", line.text, lines[i - 1]?.text ?? "", lines[i + 1]?.text ?? ""].join("\t"));
    }
  }
  await Bun.write(join(OUT, `${slug}.tsv`), rows.join("\n") + "\n");
  console.log(`${slug}: ${compared} tokens compared, ${rows.length - 1} in doubt; ${unmatched} printed words not matched in AGDT`);
}
console.log([...pairs].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([pair, n]) => `${pair}: ${n}`).join("\n"));
