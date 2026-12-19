// A reader of Russian prose from pinned Wikisource pages, one page per work: Klyuchevsky's lectures, whose corpus.ts
// gives this its works, pinned data and glossary, and whose fetch.ts, tools/tag.ts and build.ts call
// fetchWikisourceReader, tagWikisourceReader and buildWikisourceReader. A collection of a larger reader (Tkachev's
// articles in corpora/rus/russian-radicals) gives its corpus.ts the same works and pinned data without a glossary, and the
// reader's build.ts, fetch.ts and tools/tag.ts call wikisourceWorks, checkWikisource, wikisourceKeys and tagWikisourceReader.
//
// Per reader or collection, under its directory's data/:
//   conllu/<slug>.conllu  UDPipe 2 tagging of the work's paragraphs (tools/tag.ts), pinned in sources.ts
//   en/<slug>.tsv         the English: headings keyed h1, h2, … and rows keyed by their number in the work
//   notes.tsv             `<slug>:fn<k>`, the author's k-th footnote in the work, in English; `<slug>:<row>`, a
//                         translator's note on that row
// Paragraphs over 140 words are cut at sentence ends into rows (marked `continues`, see scripts/core/chunks.ts).
//
// To add a work: pin its page (`&oldid=…&action=raw`) in sources.ts and run fetch; list it in corpus.ts (with `fixes`
// for slips the text shows) and site.ts; run tools/tag.ts <slug> and pin the CoNLL-U; write en/<slug>.tsv and any
// notes; run `fetch.ts --kaikki` and pin the new extract (packs/rus/build/wiktionary.ts); then build. The build names
// whatever is missing.
import { join } from "node:path";
import type { ReaderSite } from "../../src/sites/types";
import { chunkSection } from "./chunks";
import { cacheDir, fetchPinned, fetchR2Conllu } from "./fetch";
import type { GlossaryItem } from "./glossary";
import { esc } from "./html";
import { readPinned } from "./pins";
import { parseTsvMap } from "./source-tsv";
import type { Row, SourceUnit, TextUnit, Work } from "./types";
import { AnalysisTable } from "./analyses";
import { tagToFile } from "./udpipe";
import { buildUdpipeReader, conlluKeys, readConllu, type UdpipeLanguage, type Words } from "./udpipe-reader";
import { paragraphsOf, parseWikisource, type WikiText } from "./wikisource";

export interface WikisourceWork {
  slug: string;
  /** Cache file of the pinned page (a key of `sources`). */
  source: string;
  /** Exact corrections of transcription slips, [wrong, right] (see parseWikisource). */
  fixes?: readonly (readonly [string, string])[];
}

/** A set of works from Wikisource pages: a whole reader, or a collection of one. */
export interface WikisourceCollection {
  /** The reader's id, and the works its site lists, which must include these. */
  site: Pick<ReaderSite, "id" | "works">;
  /** The collection's id when the reader has several: its pages are cached under <collection>/ . */
  collection?: string;
  language: UdpipeLanguage;
  /** The corpus directory of the reader or collection. */
  dir: string;
  works: readonly WikisourceWork[];
  /** Cache path → [URL, SHA-256]. */
  sources: Readonly<Record<string, readonly [string, string]>>;
  /** Work slug → SHA-256 of data/conllu/<slug>.conllu. */
  conllu: Readonly<Record<string, string>>;
  /** UDPipe lemma → the lemma meant, where the tagger lemmatizes a word wrongly. */
  lemmaAliases?: Readonly<Record<string, string>>;
  /** Notes HTML for the author's footnotes and the translator's, by kind. */
  noteHtml?: (en: string, kind: "author" | "translator") => string;
}

export interface WikisourceReader extends WikisourceCollection {
  site: ReaderSite;
  glossary: readonly GlossaryItem[];
  /** Minimum share of common words (not names or foreign words) with a dictionary entry. */
  minCoverage: number;
}

/** A work's page from the cache, checked against its pin and parsed. */
async function loadWork(reader: WikisourceCollection, work: WikisourceWork): Promise<WikiText> {
  const pin = reader.sources[work.source];
  if (!pin) throw new Error(`${work.slug}: no pinned source ${work.source}`);
  const raw = await readPinned(join(cacheDir(reader.site.id), reader.collection ?? "", work.source), pin[1], work.source);
  return parseWikisource(raw, work.fixes);
}

function loadConllu(reader: WikisourceCollection, slug: string) {
  const sha = reader.conllu[slug];
  if (!sha) throw new Error(`${slug}: no pinned CoNLL-U (tag it with tools/tag.ts)`);
  return readConllu(reader.language, slug, join(reader.dir, "data", "conllu", `${slug}.conllu`), sha);
}

/** The folded lemmas of the reader's works and of its lemma aliases: what it needs of Wiktionary. */
export async function wikisourceKeys(reader: WikisourceCollection): Promise<Set<string>> {
  const { fold } = reader.language.pack;
  const units = reader.works.map(({ slug }) => [slug, join(reader.dir, "data", "conllu", `${slug}.conllu`), reader.conllu[slug]] as const);
  const keys = await conlluKeys(reader.language, units, (w) => [fold(w.lemma)]);
  for (const lemma of Object.values(reader.lemmaAliases ?? {})) keys.add(fold(lemma));
  return keys;
}

/** Checks the cached pages and ensures each work's pinned CoNLL-U is present (fetching missing blobs from R2). */
export async function checkWikisource(reader: WikisourceCollection, force = false): Promise<void> {
  for (const work of reader.works) await loadWork(reader, work);
  const label = reader.collection ? `${reader.site.id}/${reader.collection}` : reader.site.id;
  await fetchR2Conllu(label, join(reader.dir, "data", "conllu"), reader.conllu, force);
}

/** fetch.ts: downloads the pinned pages and checks the vendored data; `--kaikki` rewrites the Wiktionary extract. */
export async function fetchWikisourceReader(reader: WikisourceReader, argv: readonly string[]): Promise<void> {
  const force = argv.includes("--force");
  await fetchPinned({ reader: reader.site.id, sources: reader.sources }, force);
  await checkWikisource(reader, force);
  await reader.language.keepExtract(argv.includes("--kaikki"), force);
}

/** tools/tag.ts: tags the named works (all, without names) and writes their CoNLL-U for pinning. */
export async function tagWikisourceReader(reader: WikisourceCollection, slugs: readonly string[]): Promise<void> {
  const chosen = slugs.length ? slugs : reader.works.map((w) => w.slug);
  for (const slug of chosen) {
    const work = reader.works.find((w) => w.slug === slug);
    if (!work) throw new Error(`unknown work "${slug}"; expected one of ${reader.works.map((w) => w.slug).join(", ")}`);
    const pars = paragraphsOf(await loadWork(reader, work));
    await tagToFile(join(reader.dir, "data", "conllu", `${slug}.conllu.zst`), slug, pars, reader.language.model);
  }
}

/** build.ts: writes generated/<id>/. */
export async function buildWikisourceReader(reader: WikisourceReader): Promise<void> {
  await buildUdpipeReader({
    site: reader.site,
    language: reader.language,
    glossary: reader.glossary,
    minCoverage: reader.minCoverage,
    works: (words) => wikisourceWorks(reader, words),
  });
}

/** The works, their words repaired by the reader's lemma aliases. */
export async function wikisourceWorks(reader: WikisourceCollection, allWords: Words): Promise<Work[]> {
  const aliases = reader.lemmaAliases ?? {};
  const words = allWords.repairing(({ lemma, morph }) => ({ lemma: aliases[lemma] ?? lemma, morph }));
  const data = join(reader.dir, "data");
  const noteHtml = reader.noteHtml ?? ((en: string) => `<p>${esc(en)}</p>`);
  const notes = parseTsvMap(await Bun.file(join(data, "notes.tsv")).text(), "data/notes.tsv");
  const usedNotes = new Set<string>();

  const works: Work[] = [];
  for (const plan of reader.works) {
    if (!reader.site.works.some((w) => w.slug === plan.slug)) throw new Error(`${plan.slug}: not in site.ts`);
    const text = await loadWork(reader, plan);
    const conllu = await loadConllu(reader, plan.slug);
    const pars = paragraphsOf(text);
    if (conllu.length !== pars.length) throw new Error(`${plan.slug}: CoNLL-U has ${conllu.length} paragraphs, the page ${pars.length}`);
    for (let i = 0; i < pars.length; i++) {
      if (conllu[i]!.par !== pars[i]!.n || conllu[i]!.text !== pars[i]!.text) {
        throw new Error(`${plan.slug} par ${pars[i]!.n}: CoNLL-U text differs from the page (retag it)`);
      }
    }
    const chunks = chunkSection(conllu);
    const enLabel = `data/en/${plan.slug}.tsv`;
    const en = parseTsvMap(await Bun.file(join(data, "en", `${plan.slug}.tsv`)).text(), enLabel);
    const expected = new Set<string>();
    const english = (key: string, what: string): string => {
      const value = en.get(key);
      if (!value) throw new Error(`${enLabel}: missing ${what} ${key}`);
      expected.add(key);
      return value;
    };

    const table = new AnalysisTable();
    const rows: Row[] = [];
    const workNotes: Record<string, string> = {};
    let heads = 0;
    let footnotes = 0;
    for (const block of text.blocks) {
      if (block.kind === "head") {
        const id = `h${++heads}`;
        rows.push({
          id,
          sides: {
            ru: [{ key: `ru-${id}`, kind: "head", lines: [[block.text]] } satisfies SourceUnit],
            en: [{ key: `en-${id}`, kind: "head", lines: [english(id, "heading")] } satisfies TextUnit],
          },
        });
        continue;
      }
      // The paragraph's rows, and where each starts in its text (sentences are joined by one space).
      const parRows = chunks.filter((c) => c.origPar === block.n);
      let start = 0;
      const spans = parRows.map((c) => {
        const span = { row: c, start, end: start + c.text.length };
        start = span.end + 1;
        return span;
      });
      if (start - 1 !== block.text.length) throw new Error(`${plan.slug} par ${block.n}: rows do not cover the paragraph`);
      for (const { row, start: from, end } of spans) {
        const noteKeys: string[] = [];
        for (const fn of block.notes) {
          if (fn.at < from || fn.at > end || (fn.at === from && from > 0)) continue;
          const key = `${plan.slug}:fn${++footnotes}`;
          const enNote = notes.get(key);
          if (!enNote) throw new Error(`data/notes.tsv: missing ${key}, the author's note “${fn.text.slice(0, 60)}…”`);
          usedNotes.add(key);
          const nid = `fn${footnotes}`;
          workNotes[nid] = noteHtml(enNote, "author");
          noteKeys.push(nid);
        }
        const trKey = `${plan.slug}:${row.id}`;
        const trNote = notes.get(trKey);
        if (trNote) {
          usedNotes.add(trKey);
          const nid = `n${row.id}`;
          workNotes[nid] = noteHtml(trNote, "translator");
          noteKeys.push(nid);
        }
        rows.push({
          id: row.id,
          ...(row.continues ? { continues: true as const } : {}),
          sides: {
            ru: [{ key: `ru-${row.id}`, kind: "prose", lines: [words.pieces(row.sentences, table)] } satisfies SourceUnit],
            en: [{
              key: `en-${row.id}`,
              kind: "prose",
              lines: [english(row.id, "row")],
              ...(noteKeys.length ? { notes: noteKeys } : {}),
            } satisfies TextUnit],
          },
        });
      }
    }
    const footnoteCount = text.blocks.reduce((n, b) => n + (b.kind === "par" ? b.notes.length : 0), 0);
    if (footnotes !== footnoteCount) throw new Error(`${plan.slug}: placed ${footnotes} of ${footnoteCount} footnotes`);
    const extra = [...en.keys()].filter((k) => !expected.has(k));
    if (extra.length) throw new Error(`${enLabel}: keys not in the work: ${extra.join(", ")}`);
    works.push({ slug: plan.slug, rows, analyses: table.list, notes: workNotes });
  }
  const unused = [...notes.keys()].filter((k) => !usedNotes.has(k));
  if (unused.length) throw new Error(`data/notes.tsv: notes for no row: ${unused.join(", ")}`);

  return works;
}
