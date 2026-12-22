// Builds the Sanskrit reader into generated/sanskrit/. Run `READER=sanskrit bun run fetch` first.
//
// The Ṛgveda, the Upaniṣads and the Bhagavadgītā build their works (<collection>/build.ts), each under its own annotation
// and its own candidate analyses; this file builds the classical collections' works, then gives the reader one dictionary
// record for each lemma, one concordance and one lexicon (common.ts).
//
// A classical work is one DCS file: its sentences are the half-verses, cited by verse (sent_counter) and half
// (sent_subcounter), and their text lines are the text, each written word with DCS's analysis of the words it joins, or
// with readings.tsv's where DCS gives none or a wrong one. Each row runs from the verse its heading names in the reader's
// own English (<collection>/<work>.en.md) to the next heading's; a verse is a stanza of its half-verses, closed by | and ||.
import { join } from "node:path";
import { pack as sanskrit } from "../../../packs/san";
import { parseConllu, type DcsSourceSentence, type DcsToken, type DcsWord } from "../../../packs/san/build/conllu";
import { dcsMorph } from "../../../packs/san/build/morph";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import { identification } from "../../../scripts/core/names";
import { parseTranslation } from "../../../scripts/core/translation";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../scripts/core/types";
import { briefGlossFor } from "../../../src/lib/entry-html";
import { addGlossary } from "../../wisdom/glossary";
import { type CollectionBuild, countRows, type LemmaRows, lookUp, readDictionaries } from "./common";
import { NAMES } from "./names";
import { build as buildGita } from "./gita/build";
import { build as buildRigveda } from "./rigveda/build";
import { build as buildUpanishads } from "./upanishads/build";
import { CLASSICAL_WORKS, site } from "./site";
import { CACHE, DCS_FILES, dcsFile } from "./sources";

const dictionaries = await readDictionaries();
const dictionary = dictionaries.dcs;
const lemmaRows: LemmaRows = new Map();
const labelled = new Set<string>();
const counts = { words: 0, multiword: 0 };

/** A line's written tokens as pieces, each with DCS's analyses of its words. */
function pieces(tokens: readonly DcsToken[], table: AnalysisTable): Piece[] {
  const out: Piece[] = [];
  for (const token of tokens) {
    if (out.length) out.push(" ");
    const multiword = token.words.length > 1;
    if (multiword) counts.multiword++;
    const ids = token.words.map((word) => {
      counts.words++;
      const key = sanskrit.fold(word.lemma);
      const matches = word.misc.LemmaId ? [dictionary.byId.get(word.misc.LemmaId)] : dictionary.byWord.get(key) ?? [];
      if (word.misc.LemmaId && !matches[0]) throw new Error(`Unknown DCS LemmaId ${word.misc.LemmaId}`);
      countRows(lemmaRows, key, matches);
      const morph = dcsMorph(word.upos, word.features);
      if (!labelled.has(morph)) {
        sanskrit.describeMorph(morph); // Throws on any word class, feature or value without an English label.
        labelled.add(morph);
      }
      // The word as DCS segments it, when sandhi changes the written form or the token joins several words.
      const unsandhied = (word.misc.Unsandhied || word.form).normalize("NFC");
      return table.add(multiword || unsandhied !== token.form.normalize("NFC")
        ? [word.lemma, morph, "e", unsandhied]
        : [word.lemma, morph, "e"]);
    });
    out.push([token.form, ids]);
  }
  return out;
}

/**
 * The written form of a word DCS leaves without one ("_"), a member of a compound or of a token sandhi joins, by
 * "sentence:word": the written token contains it. Such a word's features may open with a stray "_|", which goes too.
 * Every entry must be used.
 */
const FORM_REPAIRS: Readonly<Record<string, string>> = {
  "387038:6": "muṣām", // kundakṣepānugamadhukaraśrīmuṣām, Megh. 1.51
  "387112:8": "bhāsam", // alpālpabhāsaṃ, Megh. 2.21
  "387152:11": "vipadām", // sulabhavipadāṃ, Megh. 2.41
  "573515:10": "niḥsīmānaḥ", // niḥsīmānaścaritravibhūtayaḥ, Nīti. 46
  "102859:5": "bibhrat", // bibhraccalatkuṇḍalaṃ, Amar. 3
  "102859:6": "calat",
  "102892:6": "cakṣuṣoḥ", // miśrībhavaccakṣuṣor
  "102950:5": "svedacchidaḥ", // karmavyagrakuṭumbinīkucataṭasvedacchidaḥ
  "103014:6": "muṣā", // dhṛtimuṣā
  "357730:7": "giri", // antargiri, Kir. 1.34
  "357742:9": "srajām", // rājaśiraḥsrajāṃ, Kir. 1.40
  "357745:4": "sampadām", // aparyāsitavīryasampadāṃ, Kir. 1.41
  "112268:7": "pūrvakam", // vidhipūrvakam, Rām. 1.1.74
  "485393:10": "ātmabhuvā", // ātmabhuvopadiṣṭam, Kum. 3.16
  "485439:2": "vadhūbhyas", // latāvadhūbhyas, Kum. 3.39
  "485130:2": "kaṇḍūḥ", // kapolakaṇḍūḥ, Kum. 1.9
  "485236:6": "śriyām", // parimlānamukhaśriyām, Kum. 2.2
  "485247:2": "bhājaḥ", // prasūtibhājaḥ, Kum. 2.7
  "485278:7": "tviṣā", // daṇḍenāstamitatviṣā, Kum. 2.23
  "485920:3": "bhujām", // yajñabhāgabhujāṃ, Kum. 6.72
  "486023:6": "bhājā", // tasyārdhaśarīrabhājā, Kum. 7.28
  "486220:4": "srajoḥ", // daṣṭatāmarasakesarasrajoḥ, Kum. 8.32
  "486278:5": "tviṣā", // pakvaphalinīphalatviṣā, Kum. 8.61
  "486314:4": "hriyoḥ", // viparivartitahriyor, Kum. 8.79
  "357850:4": "sampadām", // asamāpitakṛtyasampadāṃ, Kir. 2.48
  "357484:3": "balabhidaḥ", // dhanurbalabhido, ṚtuS 3.12
  "357521:3": "śālinīnām", // stanaśālinīnāṃ, ṚtuS 4.2
  "357594:6": "bhāsām", // śaśāṅkabhāsāṃ, ṚtuS 6.4
  "357626:4": "juṣām", // kāntāmukhadyutijuṣām, ṚtuS 6.20
  "194004:6": "upadiśo", // sopadiśo, MBh. 3.71.2
  "125622:6": "āyuṣā", // gatāyuṣā, Rām. 3.53.21
  "187544:8": "muṣaṃ", // yaśomuṣaṃ, MBh. 2.57.19
  "188140:3": "asmatto", // varayāsmatto, MBh. 2.63.33
  "131514:7": "arciṣām", // śubhārciṣām, Rām. 5.7.40
  "131517:6": "cetasaḥ", // nidrāpahṛtacetasaḥ, Rām. 5.7.41
  "131538:7": "arciṣām", // śubhārciṣām, Rām. 5.7.52
  "131561:7": "srajām", // bhūṣaṇāṅgāmbarasrajām, Rām. 5.7.63
  "132006:4": "saridbhiḥ", // saridbhiśca, Rām. 5.12.25
  "132251:7": "śirasaḥ", // nikhātaśiraso, Rām. 5.15.10
  "132694:7": "āyuṣā", // gatāyuṣā, Rām. 5.22.21
  "133905:8": "chidaḥ", // hṛdayacchidaḥ, Rām. 5.38.9
};
const repaired = new Set<string>();

/** The verse and half of the sentences DCS leaves without a citation, by sentence id. */
const CITATION_REPAIRS: Readonly<Record<string, readonly [verse: number, part: number]>> = {
  "209523_1": [22, 3], // saṃvatsareṇa kṣīṇāyur dehanyāsaṃ kariṣyati, MBh. 3.278.22
};

/** A verse number DCS passes over, by work slug: the text is all there, under the neighboring numbers. */
const SKIPPED_VERSES: Readonly<Record<string, number>> = { "mahabharata-3-70": 15 };

/**
 * Misprints in a sentence's text line, by sentence id: each gives way to the reading the sense and the meter require,
 * and readings.tsv analyses the words in it. Every entry must be used.
 */
const TEXT_REPAIRS: Readonly<Record<string, readonly [misprint: string, reading: string]>> = {
  "112262": ["nirāyamo", "nirāmayo"], // Rām. 1.1.71
  "112266": ["cāgrijaṃ", "cāgnijaṃ"], // Rām. 1.1.73
  "103054": ["yenāvaṃ", "yenaivaṃ"], // Amar. 100
  "125440": ["kaṣyeva", "kakṣyeva"], // Rām. 3.50.28
  "187827": ["asmikṛtaṃ", "asmin kṛtaṃ"], // MBh. 2.61.10
  "210815": ["āsīd asi", "āsīdasi"], // MBh. 3.296.25
  "125368": ["kharādhipaḥ", "khagādhipaḥ"], // Rām. 3.49.33
  "125423": ["vacanaṃ", "vadanaṃ"], // Rām. 3.50.20
  "351294": ["kanyāvajanitā", "kanyaiva janitā"], // Hit. 0.14
  "367488": ["cūtaṅkura", "cūtāṅkura"], // GītaG. 1.43
  "367489": ["dhyānavadhāna", "dhyānāvadhāna"],
  "387142": ["saṃvāhamānāṃ", "saṃvāhanānāṃ"], // Megh. 2.36
  "485781": ["ivābhyāṣye", "ivābhyāśe"], // Kum. 6.2
  "485856": ["vyajante", "vyajyante"], // Kum. 6.40
  "486192": ["āmbikā", "ambikā"], // Kum. 8.18
  "486226": ["gāḍhapaṅktam", "gāḍhapaṅkam"], // Kum. 8.35
  "568408": ["vigaladāśru", "vigaladaśru"], // Caur. 28
  "568415": ["divāṭṝhṛdayaṃ", "divā hṛdayaṃ"], // Caur. 32
  "568424": ["bhaja maṃ", "bhaja māṃ"], // Caur. 36
  "568430": ["didṛkṣayāṭṝvā", "didṛkṣayā vā"], // Caur. 39
  "568434": ["vyadhate", "vyathate"], // Caur. 41
  "568446": ["agāṃga", "aṅgāṃga"], // Caur. 47
  "568449": ["vidhināṭṝkṣaṇam", "vidhinā kṣaṇam"], // Caur. 49
  "573457": ["kṣārāmudher", "kṣārāmbudher"], // Nīti. 6
  "573592": ["camdrp volāsayati", "candro vikāsayati"], // Nīti. 74
  "573640": ["parīkṣam", "parokṣam"], // Nīti. 98
  "573645": ["topa", "tapo"], // Nīti. 100
  "573656": ["kipakṛśānu", "kopakṛśānu"], // Nīti. 106
};
const repairedLines = new Set<string>();

/** readings.tsv by "work verse.half place": the printed word, the words in it, and DCS's tokens they stand for. */
const readings = new Map((await Bun.file(join(import.meta.dir, "readings.tsv")).text())
  .split("\n").filter((line) => line && !line.startsWith("#")).map((line) => {
    const [slug, cite, place, form, parts, dcs] = line.split("\t") as [string, string, string, string, string, string?];
    const words = parts.split(" + ").map((part, i): DcsWord => {
      const [lemma, upos, features, unsandhied] = part.split(" ") as [string, string, string, string];
      return { id: i + 1, form: unsandhied, lemma, upos, features, misc: {} };
    });
    return [`${slug} ${cite} ${place}`, { form, words, dcs: dcs?.split(" ") ?? [] }];
  }));

/**
 * A sentence's written tokens, one for each word of its text line, so that the verse is whole: the words DCS's analysis
 * leaves out (dattavaraḥ, Rām. 5.1.129) or gets wrong take their places with readings.tsv's. `at` is "work verse.half".
 */
function written(at: string, sentence: DcsSourceSentence): DcsToken[] {
  const repair = TEXT_REPAIRS[sentence.id];
  if (repair && sentence.text.includes(repair[0])) repairedLines.add(sentence.id);
  const text = repair ? sentence.text.replace(...repair) : sentence.text;
  let next = 0;
  const out = text.trim().split(/\s+/u).map((form, place): DcsToken => {
    const reading = readings.get(`${at} ${place}`);
    if (reading) {
      if (reading.form !== form || reading.dcs.some((dcs, i) => sentence.tokens[next + i]?.form !== dcs)) {
        throw new Error(`${at}: readings.tsv's ${reading.form} does not fit ${form} (place ${place})`);
      }
      readings.delete(`${at} ${place}`);
      next += reading.dcs.length;
      return { form, words: reading.words };
    }
    const token = sentence.tokens[next++];
    if (token?.form !== form) {
      throw new Error(`${at}: DCS's words leave out ${form} (place ${place}), which readings.tsv does not analyse`);
    }
    return token;
  });
  if (next !== sentence.tokens.length) throw new Error(`DCS sentence ${sentence.id}: its tokens do not follow its text`);
  return out;
}

/** A DCS file with FORM_REPAIRS made. */
function repairForms(source: string): string {
  return source.split(/\n(?=# sent_id = |# text = )/u).map((block) => {
    const sentence = block.match(/^# sent_id = (\d+)$/mu)?.[1];
    return block.replace(/^(\d+)\t_\t([^\t]*\t[^\t]*\t[^\t]*\t)(?:_\|)?/gmu, (row, word: string, columns: string) => {
      const form = FORM_REPAIRS[`${sentence}:${word}`];
      if (!form) return row;
      repaired.add(`${sentence}:${word}`);
      return `${word}\t${form}\t${columns}`;
    });
  }).join("\n");
}

const works: Work[] = [];
const summaries: string[] = [];
for (const info of CLASSICAL_WORKS) {
  const source = DCS_FILES[info.slug];
  if (!source) throw new Error(`${info.slug}: no DCS file in sources.ts`);
  const idOf = (verse: number): string => (source.part ? `${source.part}.${verse}` : String(verse));
  // The verses in order, each its half-verses.
  const verses = new Map<number, DcsToken[][]>();
  // DCS leaves out the first half of a few verses (Kum. 6.38): a verse may open at a later half, but not skip one.
  const lastHalf = new Map<number, number>();
  for (const sentence of parseConllu(repairForms(await Bun.file(join(CACHE, dcsFile(info.slug))).text()))) {
    const [verse, part] = CITATION_REPAIRS[sentence.id] ?? [sentence.verse, sentence.part];
    if (verse === null || part === null) throw new Error(`${info.abbr}: DCS sentence ${sentence.id} cites no verse`);
    const halves = verses.get(verse) ?? [];
    const after = lastHalf.get(verse);
    if (after === undefined ? part < 1 : part !== after + 1) {
      throw new Error(`${info.abbr}: DCS sentence ${sentence.id} is half ${part} of verse ${verse}, after ${after ?? 0}`);
    }
    lastHalf.set(verse, part);
    halves.push(written(`${info.slug} ${verse}.${part}`, sentence));
    verses.set(verse, halves);
  }
  const order = [...verses.keys()];
  const skipped = SKIPPED_VERSES[info.slug] ?? Infinity;
  if (order.some((verse, i) => verse !== (i + 1 < skipped ? i + 1 : i + 2))) throw new Error(`${info.abbr}: DCS's verses do not run in order`);

  const english = parseTranslation(await Bun.file(join(import.meta.dir, info.collection, `${info.slug}.en.md`)).text(), `${info.abbr} (English)`);
  const starts = english.rows.map(({ id }) => {
    const verse = order.find((v) => idOf(v) === id);
    if (verse === undefined) throw new Error(`${info.abbr}: the English opens a row at ${id}, which DCS does not have`);
    return verse;
  });
  if (starts[0] !== 1 || starts.some((v, i) => i > 0 && v <= starts[i - 1]!)) throw new Error(`${info.abbr}: the English's rows do not run in order from the first verse`);
  const at = starts.map((verse) => order.indexOf(verse));

  const table = new AnalysisTable();
  const notes: Record<string, string> = {};
  const rows = english.rows.map(({ id, paragraphs, notes: rowNotes }, r): Row => {
    const sa: SourceUnit[] = [];
    for (const verse of order.slice(at[r], at[r + 1])) {
      const halves = verses.get(verse)!;
      sa.push({
        key: `dcs-${idOf(verse)}`, kind: "stanza", label: String(verse),
        lines: halves.map((tokens, h) => [...pieces(tokens, table), h === halves.length - 1 ? "\u00A0||" : "\u00A0|"]),
      });
    }
    const keys = rowNotes.map((note, k) => {
      const key = `tr-${id}-n${k + 1}`;
      notes[key] = note;
      return key;
    });
    const en = paragraphs.map(({ text, speaker }, p): TextUnit => ({
      key: `tr-${id}-${p}`, kind: "prose", lines: [text], ...(speaker ? { speaker } : {}),
      ...(p === paragraphs.length - 1 && keys.length ? { notes: keys } : {}),
    }));
    return { id, sides: { sa, en } };
  });
  works.push({ slug: info.slug, rows, analyses: table.list, notes, ...(english.intro.length ? { intro: english.intro } : {}) });
  summaries.push(`${info.abbr}: ${order.length} verses in ${rows.length} rows; translator's notes: ${Object.keys(notes).length}`);
}

const unrepaired = Object.keys(FORM_REPAIRS).filter((key) => !repaired.has(key));
if (unrepaired.length) throw new Error(`FORM_REPAIRS not used: ${unrepaired.join(", ")}`);
const unprinted = Object.keys(TEXT_REPAIRS).filter((key) => !repairedLines.has(key));
if (unprinted.length) throw new Error(`TEXT_REPAIRS not used: ${unprinted.join(", ")}`);
if (readings.size) throw new Error(`readings.tsv entries not used: ${[...readings.keys()].join(", ")}`);

const classical: CollectionBuild = {
  works,
  lemmaRows,
  summary: [
    ...summaries,
    `DCS: ${counts.words} grammatical words, ${counts.multiword} multiword tokens; labelled morphologies: ${labelled.size}`,
  ],
};
// The order a lemma's dictionary rows are taken in: the Vedic texts, the Bhagavadgītā, then the classical works.
const builds = [await buildRigveda(dictionaries), await buildUpanishads(dictionaries), await buildGita(dictionaries), classical];
// The works go to the outputs and the concordance in the site's order, which decides the grammar the lexicon lists first.
const order = new Map(site.works.map((work, i) => [work.slug, i]));
const all = builds.flatMap((build) => build.works).sort((a, b) => (order.get(a.slug) ?? Infinity) - (order.get(b.slug) ?? Infinity));
if (site.works.map((work) => work.slug).join() !== all.map((work) => work.slug).join()) throw new Error("The site lists other works than those built");
const { records, counts: found } = lookUp(dictionaries, builds);
const checked = addGlossary(join(import.meta.dir, "glossary.jsonl"), records, sanskrit.fold, all.flatMap((work) => work.analyses));

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
const stats: string[] = [];
for (const work of all) {
  await outputs.writeWork(work);
  stats.push(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
}
await outputs.writeShards("lex", records);
// A name in names.ts is identified by it; any other lemma has its gloss in glossary.jsonl, else the word panel's own gloss
// of its commonest word class, so the two cannot disagree.
await concordance.write(outputs, (lemma, morph) => Object.hasOwn(NAMES, lemma)
  ? identification(NAMES[lemma]!)
  : checked(lemma, morph) || briefGlossFor(sanskrit, records.get(sanskrit.fold(lemma)), { lemma, morph }));
for (const [id, build] of [["rigveda", builds[0]!], ["upanishads", builds[1]!], ["gita", builds[2]!], ["classical", classical]] as const) {
  for (const line of build.summary) console.log(`${id}: ${line}`);
}
console.log(stats.join("\n"));
console.log(`lemmas: ${new Set(builds.flatMap((build) => [...build.lemmaRows.keys()])).size}, with a dictionary entry: ${records.size} ` +
  `(Macdonell: ${found.macdonell}, VEI: ${found.vei}, names: ${found.names}); concordance lemmas: ${concordance.size}`);
