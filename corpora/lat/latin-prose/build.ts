// Builds Latin Prose: Augustine's Confessions, Livy and Gregory of Tours, each row's words with the analyses of
// data/conllu/ (tools/tag.ts). Its dictionaries, glosses and lemma spellings are the classical reader's (packs/lat), so
// that a word here is the same word as in Vergil.
import { join } from "node:path";
import { pack as latin } from "../../../packs/lat";
import { LatinAnnotator } from "../../../packs/lat/build/annotate";
import { laslaWords, type LaslaWord } from "../../../packs/lat/build/lasla";
import { LatinLemmas } from "../../../packs/lat/build/lemma";
import { ParadigmBuilder } from "../../../packs/lat/build/paradigms";
import { readWiktionary } from "../../../packs/lat/build/wiktionary";
import type { LatinParadigm } from "../../../packs/lat/paradigm";
import { parseMorph } from "../../../src/lib/morph";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { buildGlossary, readGlossaryJsonl } from "../../../scripts/core/glossary";
import { identification, nameTally } from "../../../scripts/core/names";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import { readText } from "../../../scripts/core/pins";
import type { Analysis, Piece, Row, Work } from "../../../scripts/core/types";
import { Wiktionary } from "../../../scripts/core/wiktionary";
import { readConllu, type Token } from "../latin/lib/conllu";
import { cached } from "../latin/common";
import { AENEID_BOOKS, aeneidFile } from "../latin/sources";
import { WIKTIONARY } from "../vulgate/fetch";
import { DATA, texts } from "./edition";
import { OWN_WIKTIONARY } from "./fetch";
import { NAMES } from "./names";
import { printFault } from "./lib/passage";
import { site } from "./site";

/** Every name used this often has a line in names.ts. */
const MIN_NAME_TOKENS = 8;

/** Each row's tokens, from a work's data/conllu file, whose sentences rebuild the rows' Latin exactly. */
export async function annotation(slug: string): Promise<Map<string, { text: string; tokens: Token[] }>> {
  const source = new TextDecoder().decode(Bun.gunzipSync(await Bun.file(join(DATA, `${slug}.conllu.gz`)).bytes()));
  return new Map(readConllu(source).map((paragraph) => [paragraph[0]!.id, paragraph[0]!]));
}

export async function words(): Promise<LaslaWord[]> {
  const out: LaslaWord[] = [];
  for (const { slug } of site.works) {
    for (const { tokens } of (await annotation(slug)).values()) for (const token of tokens) out.push(...token.words);
  }
  return out;
}

if (import.meta.main) {
  const read = cached();
  const aeneid: LaslaWord[] = [];
  for (let book = 1; book <= AENEID_BOOKS; book++) aeneid.push(...laslaWords(await read(aeneidFile(book))));
  const lemmas = new Set((await words()).map((word) => word.lemma));
  // The shared extract, and this reader's entries for the lemmas it lacks.
  const extract = `${await readText(WIKTIONARY)}${await readText(OWN_WIKTIONARY)}`;
  const annotator = new LatinAnnotator({
    aeneid, corpus: [],
    lemmas: new LatinLemmas([...lemmas, ...aeneid.map(({ lemma }) => lemma)],
      { frieze: await read("frieze.xml"), lewisShort: await read("lewis-short.xml") }),
    wiktionary: new Wiktionary(extract, { fold: latin.fold, lemmasOnly: true }),
  });
  aeneid.length = 0;

  const outputs = new Outputs(site.id);
  await outputs.reset();
  const concordance = new Concordance(site.sides);
  const paradigms = new ParadigmBuilder();
  const names = nameTally("la");
  const worksOf = new Map<string, Set<string>>();
  const used: Analysis[] = [];
  const printedByKeys = new Map<string, number>();
  const works = await texts();
  if (works.length !== site.works.length || works.some((w, i) => w.slug !== site.works[i]!.slug)) {
    throw new Error("The site lists other works than the sources give");
  }
  const faults = works.flatMap(({ slug, passages }) => passages.flatMap((p) =>
    [p.la, ...p.en].flatMap((text) => {
      const at = printFault(text);
      return at === undefined ? [] : [`${slug} ${p.id}: «${at}»`];
    })));
  if (faults.length) throw new Error(`Print faults:\n${faults.join("\n")}`);
  for (const { slug, passages, outline } of works) {
    const annotated = await annotation(slug);
    if (annotated.size !== passages.length) throw new Error(`${slug}: data/conllu has other rows; run tools/tag.ts`);
    const analyses = new AnalysisTable();
    const notes: Record<string, string> = {};
    // Gregory's late spellings stay out of the inflection tables.
    const late = slug.startsWith("histories-");
    const rows: Row[] = passages.map((p) => {
      const sentence = annotated.get(p.id);
      if (sentence?.text !== p.la) throw new Error(`${slug} ${p.id}: data/conllu has other text; run tools/tag.ts`);
      const pieces: Piece[] = [];
      sentence.tokens.forEach((token, i) => {
        if (!token.words.length) pieces.push(token.form);
        else {
          const ids = annotator.wordIds({ surface: token.form, token, match: "same" }, analyses);
          pieces.push([token.form, ids]);
          const readings = ids.map((id) => analyses.list[id]!);
          const keys = readings.map((a) => latin.fold(a[0])).join("\t");
          printedByKeys.set(keys, (printedByKeys.get(keys) ?? 0) + 1);
          if (!late) paradigms.attest(token.form, readings);
        }
        if (token.spaceAfter && i < sentence.tokens.length - 1) pieces.push(" ");
      });
      if (p.note) notes[p.id] = p.note;
      return {
        id: p.id,
        ...(p.holds ? { holds: p.holds } : {}),
        ...(p.continues ? { continues: true as const } : {}),
        sides: {
          la: [{ key: p.id, kind: "prose", lines: [pieces] }],
          en: [{ key: p.id, kind: "prose", lines: p.en, ...(p.note ? { notes: [p.id] } : {}) }],
        },
      };
    });
    const work: Work = { slug, rows, analyses: analyses.list, notes, outline };
    used.push(...analyses.list);
    names.add(work);
    for (const analysis of analyses.list) {
      paradigms.use(analysis);
      worksOf.set(analysis[0], (worksOf.get(analysis[0]) ?? new Set()).add(slug));
    }
    await outputs.writeWork(work);
    console.log(statsLine(slug, rows.length, concordance.addWork(slug, rows, analyses.list)));
  }

  const records = annotator.records(used, worksOf);
  // Words the classical dictionaries lack or mislead on.
  const own = buildGlossary(readGlossaryJsonl(join(import.meta.dir, "glossary.jsonl")), latin.fold);
  for (const [lemma] of used) {
    const key = latin.fold(lemma);
    const item = own.get(key);
    const record = records.get(key);
    if (item && !record?.entries.glossary) records.set(key, { ...record, entries: { glossary: [item.article], ...record?.entries } });
  }
  // A lemma none of the classical dictionaries has takes its Wiktionary entry here.
  const wiktionary = new Wiktionary(extract, { fold: latin.fold, lemmasOnly: true });
  for (const [lemma, morph] of used) {
    const key = latin.fold(lemma);
    const record = records.get(key);
    if (record?.entries["lewis-short"] || record?.entries.frieze || record?.entries.wikt) continue;
    const article = wiktionary.article(key, parseMorph(morph).upos === "PROPN");
    if (article) records.set(key, { ...record, entries: { ...record?.entries, wikt: article } });
  }
  for (const [key, articles] of names.articles(NAMES, latin.fold, MIN_NAME_TOKENS)) {
    records.set(key, { ...records.get(key), entries: { names: articles, ...records.get(key)?.entries } });
  }
  let printed = 0;
  let entered = 0;
  for (const [keys, count] of printedByKeys) {
    printed += count;
    if (keys.split("\t").some((key) => records.has(key))) entered += count;
  }

  const tables = new Map<string, LatinParadigm[]>();
  for (const paradigm of paradigms.build(await readWiktionary(lemmas))) {
    const key = latin.fold(paradigm.lemma);
    const list = tables.get(key);
    if (list) list.push(paradigm);
    else tables.set(key, [paradigm]);
  }
  await outputs.writeShards("lex", records);
  await outputs.writeShards("para", tables);
  let unglossed = 0;
  await concordance.write(outputs, (lemma, morph) => {
    const gloss = (parseMorph(morph).upos === "PROPN" && Object.hasOwn(NAMES, lemma) ? identification(NAMES[lemma]!) : "") ||
      own.get(latin.fold(lemma))?.glosses[0] || annotator.glossFor(lemma, morph);
    if (!gloss) unglossed++;
    return gloss;
  });
  console.log(`words with a dictionary entry: ${(100 * entered / printed).toFixed(1)}% of ${printed}`);
  console.log(`lemmas: ${concordance.size}, without a gloss ${unglossed}`);
}
