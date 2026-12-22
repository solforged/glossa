// Builds data for the Eddas and the sagas from the cached sources (`READER=edda bun run fetch` first) into generated/edda/
// (scripts/core/outputs.ts), plus .cache/raw/<slug>.json, the unaligned units used for alignment review.
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { SAGAS, WORKS, type WorkDef } from "./catalog";
import { Concordance, Outputs, ROOT, statsLine } from "../../../scripts/core/outputs";
import { buildGlossary, glossFor, readGlossaryJsonl } from "../../../scripts/core/glossary";
import LEMMA_ALIASES from "./lemma-aliases.json";
import { suffixEntry, zoegaFits, zoegaGrammarPattern } from "../../../packs/non/dictionaries";
import { fold } from "../../../packs/non/spelling";
import { describeMorph } from "../../../packs/non/morph";
import type { ArticleSection, DictEntry as PrintedEntry, DictHit } from "../../../src/lib/dict";
import { parseMorph } from "../../../src/lib/morph";
import type { NorseParadigm as Paradigm } from "../../../packs/non/paradigm";
import { glossArticle, plainArticle, zoegaArticle } from "../../../packs/non/build/articles";
import { FormIndex } from "../../../packs/non/build/forms";
import { pronounMorph } from "../../../packs/non/build/menota";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { parseBellows } from "./lib/bellows";
import { parseBugge } from "./lib/bugge";
import { corrected } from "./lib/corrections";
import { NameIndex, inflectedNameMorph, nameArticle, nameMorph, type NameGloss } from "./lib/names";
import { NAMES } from "./names";
import { sagaWork, type SagaLexicon } from "./lib/saga-work";
import { SAGA_NAMES } from "./saga-names";
import { identification, nameArticles } from "../../../scripts/core/names";
import { eaeUnits, headText, parseEae } from "./lib/eae";
import { ParadigmBuilder } from "../../../packs/non/build/paradigms";
import {
  dictionaryHeadword,
  indexDictionary,
  indexEae,
  indexWiktionary,
  looseDictionaryKey,
  sanitizeDef,
  type DictEntry,
  type WiktGloss,
} from "../../../packs/non/build/lexicon";
import { parseBrodeur, parseSnorra, splitParagraphs, type BrodeurPage } from "./lib/snorra";
import { sourceUnits, type TextUnit, type SourceUnit, type Row, type Work } from "../../../scripts/core/types";
import type { RawWork } from "./raw";
import { site } from "./site";
import { checkedSource } from "./sources";

const SRC = join(ROOT, ".cache", "sources");
const read = async (rel: string) => new TextDecoder().decode(checkedSource(rel, await Bun.file(join(SRC, rel)).bytes()));

console.time("total");
const index = new FormIndex();
const eae = parseEae(await read("eae/codex-regius.xml"), await read("eae/menota-entities.txt"));
indexEae(eae, index);
const wiktionary = await read("lex/wiktionary-non.jsonl");
const wiktGlosses = indexWiktionary(wiktionary, index);
console.log(`form index: ${index.size.toLocaleString()} spellings`);

const bellows = parseBellows(await read("bellows/bellows.html"));
const brodeur: Record<string, BrodeurPage> = {};
for (const s of ["prologue", "gylfaginning", "skaldskaparmal"]) brodeur[s] = parseBrodeur(await read(`brodeur/${s}.html`), s);

// Bellows's index of names glosses proper nouns and names unanalysed capitalized words in the prose.
const names = new NameIndex(
  await read("bellows/bellows.html"),
  new Map(WORKS.flatMap((w) => (w.bellows ? [[w.bellows, w.slug] as const] : []))),
);
/** Proper-noun lemmas seen so far; WORKS lists the poems (edition-annotated) before the prose. */
const knownNames = new Set<string>();
const nameFor = (surface: string) => names.lemmaFor(surface, knownNames);

// ---------------------------------------------------------------- raw works

function eaeSide(def: WorkDef, table: AnalysisTable): SourceUnit[] {
  const out: SourceUnit[] = [];
  def.eae!.forEach((entry, i) => {
    const spec = typeof entry === "string" ? { div: entry } : entry;
    const div = eae.get(spec.div);
    if (!div) throw new Error(`EAE div not found: ${spec.div}`);
    const prefix = def.eae!.length > 1 ? `d${i + 1}.` : "";
    let units = eaeUnits(div, table, prefix);
    // "p2@Guðrún sat" splits prose unit p2 before that phrase; the remainder becomes p2b.
    for (const marker of [spec.from, spec.until]) {
      const [key, phrase] = marker?.split("@") ?? [];
      if (!key || !phrase) continue;
      const k = units.findIndex((u) => u.key === prefix + key);
      const unit = units[k];
      if (!unit || unit.lines.length !== 1) throw new Error(`${def.slug}: cannot split ${key}`);
      const line = unit.lines[0]!;
      let offset = 0;
      const text = line.map((p) => (typeof p === "string" ? p : p[0])).join("");
      const target = text.indexOf(phrase);
      const cut = line.findIndex((p) => {
        const hit = offset === target;
        offset += (typeof p === "string" ? p : p[0]).length;
        return hit;
      });
      if (target < 0 || cut < 0) throw new Error(`${def.slug}: phrase "${phrase}" not at a word boundary in ${key}`);
      const before = line.slice(0, cut);
      if (typeof before.at(-1) === "string") before[before.length - 1] = (before.at(-1) as string).trimEnd();
      units.splice(k, 1, { ...unit, lines: [before] }, { ...unit, key: `${unit.key}b`, lines: [line.slice(cut)] });
    }
    const at = (marker: string) => {
      const [key, phrase] = marker.split("@");
      const want = phrase ? `${prefix}${key}b` : prefix + marker;
      const k = units.findIndex((u) => u.key === want || (u.kind === "head" && headText(u) === marker));
      if (k < 0) throw new Error(`${def.slug}: slice marker "${marker}" not found in ${spec.div}`);
      return k;
    };
    if (spec.until) units = units.slice(0, at(spec.until));
    if (spec.from) units = units.slice(at(spec.from));
    // Conventional stanza numbers (from the edition's xml:id) are the citation labels;
    // groups without one continue the previous stanza.
    for (const u of units) {
      if (u.kind === "stanza") u.label = u.ref;
      delete u.ref;
    }
    out.push(...units);
  });
  return out;
}

/** An analysis table drawing candidates from the form index; Bugge's diplomatic texts match more loosely. */
const analysisTable = (diplomatic: boolean) =>
  new AnalysisTable({
    lookup: (surface) => corrected(surface, () => index.get(surface, diplomatic)), names: nameFor,
    morph: (lemma, morph) => pronounMorph(lemma, nameMorph(lemma, morph)),
  });

async function rawWork(def: WorkDef): Promise<RawWork> {
  const diplomatic = !def.eae && !!def.bugge;
  const table = analysisTable(diplomatic);
  let on: SourceUnit[] = [];
  let en: TextUnit[] = [];
  let notes: Record<string, string> = {};
  let intro: string[] | undefined;

  if (def.eae) on = eaeSide(def, table);
  if (def.bugge) {
    const heads: Record<string, string> = { "svipdag1.html": "Grógaldr", "svipdag2.html": "Fjölsvinnsmál" };
    for (const [i, file] of def.bugge.entries()) {
      // Bugge supplies the end of Sigrdrífumál, lost in the Codex Regius lacuna.
      const lacunaTable = def.eae ? analysisTable(true) : table;
      const units = parseBugge(await read(`bugge/${file}`), lacunaTable, {
        keyPrefix: `b${i + 1}.`,
        fromStanza: def.eae ? 30 : undefined,
        head: heads[file],
      });
      if (def.eae) {
        // Re-home analyses into the work's table.
        for (const u of units)
          for (const line of u.lines)
            for (const p of line)
              if (typeof p !== "string") p[1] = p[1].map((id) => table.add(lacunaTable.list[id]!));
      }
      on.push(...units);
    }
  }
  if (def.snorra) on = parseSnorra(await read(`snorra/${def.snorra}.wiki`), table);

  if (def.bellows) {
    const b = bellows.get(def.bellows);
    if (!b) throw new Error(`Bellows chapter not found: ${def.bellows}`);
    en = b.units;
    notes = b.notes;
    intro = b.intro;
  }
  if (def.brodeur) {
    // Brodeur translates Gróttasöngr inside Skáldskaparmál XLII.
    const song = def.brodeur === "grottasongr";
    const page = brodeur[song ? "skaldskaparmal" : def.brodeur]!;
    const units = song ? page.units.filter((u) => u.key.startsWith("c42.") && u.kind === "stanza") : page.units;
    en = units;
    notes = Object.fromEntries(units.flatMap((u) => u.notes ?? []).map((key) => [key, page.notes[key]!]));
  }

  return { slug: def.slug, on, en, analyses: table.list, notes, intro };
}

// ---------------------------------------------------------------- alignment

interface AlignFile {
  /** "key@phrase" ends English paragraph `key` before `phrase`; the rest becomes `keyb`. */
  split?: string[];
  rows: { id?: string; on: string[]; en: string[] }[];
  omit?: { on?: string[]; en?: string[] };
}

/** Bucket units by stanza number (poems) or chapter (prose) when no curated alignment exists. */
function defaultRows(def: WorkDef, raw: RawWork): AlignFile["rows"] {
  const buckets = new Map<string, { on: string[]; en: string[] }>();
  const order: string[] = [];
  const put = (b: string, side: "on" | "en", key: string) => {
    if (!buckets.has(b)) {
      buckets.set(b, { on: [], en: [] });
      order.push(b);
    }
    buckets.get(b)![side].push(key);
  };
  if (def.collection === "prose" && def.slug !== "hattatal") {
    for (const u of raw.on) put(u.key.split(".")[0]!, "on", u.key);
    for (const u of raw.en) put(u.key.split(".")[0]!, "en", u.key);
    return order.map((b) => ({ id: b.replace(/^c/, ""), ...buckets.get(b)! }));
  }
  for (const side of ["on", "en"] as const) {
    let cur = "0";
    for (const u of raw[side]) {
      if (u.kind === "stanza" && u.label && /^\d+$/.test(u.label)) cur = u.label;
      else if (u.kind !== "stanza") cur = cur.replace(/p$/, "") + "p";
      put(cur, side, u.key);
    }
  }
  const num = (b: string) => parseInt(b, 10) + (b.endsWith("p") ? 0.5 : 0);
  return [...buckets.entries()]
    .sort((a, b) => num(a[0]) - num(b[0]))
    .map(([b, v]) => ({ id: b === "0p" ? "intro" : b, ...v }));
}

async function align(def: WorkDef, raw: RawWork): Promise<Row[]> {
  const file = Bun.file(join(import.meta.dir, "alignment", `${def.slug}.json`));
  const curated = (await file.exists()) ? ((await file.json()) as AlignFile) : undefined;
  const spec = curated?.rows ?? defaultRows(def, raw);
  const onBy = new Map(raw.on.map((u) => [u.key, u]));
  const english = splitParagraphs(raw.en, curated?.split ?? []);
  const enBy = new Map(english.map((u) => [u.key, u]));
  // Units deliberately left out (e.g. verses Brodeur quotes around Gróttasöngr that are not part of it).
  const used = new Set<string>([
    ...(curated?.omit?.on ?? []).map((k) => `on:${k}`),
    ...(curated?.omit?.en ?? []).map((k) => `en:${k}`),
  ]);
  const rows: Row[] = [];
  const ids = new Set<string>();
  for (const [i, r] of spec.entries()) {
    const on = r.on.map((k) => onBy.get(k) ?? missing(def, "on", k));
    const en = r.en.map((k) => enBy.get(k) ?? missing(def, "en", k));
    for (const k of [...r.on.map((k) => `on:${k}`), ...r.en.map((k) => `en:${k}`)]) {
      if (used.has(k)) throw new Error(`${def.slug}: unit ${k} aligned twice`);
      used.add(k);
    }
    const firstStanza = on.find((u) => u.kind === "stanza" && u.label) ?? en.find((u) => u.kind === "stanza" && u.label);
    let id = r.id ?? firstStanza?.label ?? `r${i + 1}`;
    while (ids.has(id)) id += "b";
    ids.add(id);
    rows.push({ id, sides: { non: on, en } });
  }
  const leftover = [
    ...raw.on.filter((u) => !used.has(`on:${u.key}`)).map((u) => `on:${u.key}`),
    ...english.filter((u) => !used.has(`en:${u.key}`)).map((u) => `en:${u.key}`),
  ];
  if (leftover.length) throw new Error(`${def.slug}: units missing from alignment: ${leftover.join(", ")}`);
  return rows;
}

function missing(def: WorkDef, side: string, key: string): never {
  throw new Error(`${def.slug}: alignment references unknown ${side} unit ${key}`);
}

// ---------------------------------------------------------------- outputs

await mkdir(join(ROOT, ".cache", "raw"), { recursive: true });

// `--raw <slug>...` only rewrites the unaligned units of those works (for alignment review).
const rawOnly = process.argv.includes("--raw") ? process.argv.slice(process.argv.indexOf("--raw") + 1) : undefined;
if (rawOnly) {
  for (const def of WORKS.filter((w) => rawOnly.includes(w.slug))) {
    await Bun.write(join(ROOT, ".cache", "raw", `${def.slug}.json`), JSON.stringify(await rawWork(def), null, 1));
    console.log(`raw: ${def.slug}`);
  }
  process.exit(0);
}

const outputs = new Outputs("edda");
await outputs.reset();

const concordance = new Concordance(site.sides);
const usedLemmas = new Set<string>();
const lemmaMorph = new Map<string, string>(); // a representative analysis, to rank dictionary homographs
const classMorphs = new Map<string, Map<string, string>>();
const editionClasses = new Map<string, Set<string>>();
const nameGenders = new Map<string, Set<string>>();
const stats: string[] = [];
const paradigms = new ParadigmBuilder();
const works: Work[] = [];

/** Collects a work's lemmas, their classes and the names among them. */
function record(work: Work): void {
  works.push(work);
  // Faults of the annotation and the tagger: a form or a variant spelling given as the lemma. A value ending in a word
  // class ("standa VERB") corrects that too; a key ending in one renames that class alone. Replaced in place, since the
  // rows' words point into this table.
  const aliases: Readonly<Record<string, string | undefined>> = LEMMA_ALIASES;
  for (const [i, [lemma, morph, ...rest]] of work.analyses.entries()) {
    const alias = aliases[`${lemma}\t${parseMorph(morph).upos}`] ?? aliases[lemma];
    if (!alias) continue;
    const [, to, upos] = /^(.*?)(?: ([A-Z]+))?$/u.exec(alias)!;
    work.analyses[i] = [to!, upos ?? morph, ...rest] as (typeof work.analyses)[number];
  }
  for (const a of work.analyses) {
    usedLemmas.add(a[0]);
    paradigms.use(a);
    if (!lemmaMorph.has(a[0]) || a[2] === "e") lemmaMorph.set(a[0], a[1]);
    const { upos, feats } = parseMorph(a[1]);
    if (upos === "PROPN" && feats.Gender) {
      const genders = nameGenders.get(a[0]) ?? new Set<string>();
      for (const gender of feats.Gender) genders.add(gender);
      nameGenders.set(a[0], genders);
    }
    let morphs = classMorphs.get(a[0]);
    if (!morphs) classMorphs.set(a[0], morphs = new Map());
    if (!morphs.has(upos) || a[2] === "e") morphs.set(upos, a[1]);
    if (a[2] === "e") {
      let classes = editionClasses.get(a[0]);
      if (!classes) editionClasses.set(a[0], classes = new Set());
      classes.add(upos);
    }
    if (upos === "PROPN" && a[2] !== "n") knownNames.add(a[0]);
  }
}

for (const def of WORKS) {
  const raw = await rawWork(def);
  await Bun.write(join(ROOT, ".cache", "raw", `${def.slug}.json`), JSON.stringify(raw, null, 1));
  const rows = await align(def, raw);
  record({ slug: def.slug, rows, analyses: raw.analyses, notes: raw.notes, intro: raw.intro });
  for (const row of rows) {
    for (const u of sourceUnits(row, "non")) {
      for (const line of u.lines) {
        for (const p of line) if (typeof p !== "string") paradigms.attest(p[0], p[1].map((id) => raw.analyses[id]!));
      }
    }
  }
}
const eddaWorks = [...works];
const eddaLemmas = new Set(usedLemmas);

// Dictionary shards: corpus lemmas, plus the headwords needed to explain compounds.
const zoegaEntries = JSON.parse(await read("lex/zoega.json")) as DictEntry[];
const cvEntries = JSON.parse(await read("lex/cleasby-vigfusson.json")) as DictEntry[];
const zoega = indexDictionary(zoegaEntries);
const cv = indexDictionary(cvEntries);
const looseZoega = indexDictionary(zoegaEntries, looseDictionaryKey);
const looseCv = indexDictionary(cvEntries, looseDictionaryKey);
/** Dictionary matches for a lemma while the build assembles them; structured into a DictHit when written. */
interface RawHit {
  /** Zoëga, best-fitting homograph first. */
  z?: PrintedEntry[];
  /** Cleasby–Vigfússon. */
  c?: PrintedEntry[];
  w?: WiktGloss[];
  /** Bellows's index of names, for proper nouns. */
  n?: NameGloss[];
  via?: string;
  parts?: string[];
}
// The sagas are tagged by machine in modern spelling; their words are written as the poems' annotation and the
// dictionaries write them.
const spellingKey = (lemma: string) => (/^\p{Lu}/u.test(lemma) ? "^" : "") + fold(lemma);
const spellings = new Map<string, string>();
for (const word of zoegaEntries.map((e) => dictionaryHeadword(e.word))) {
  if (!spellings.has(spellingKey(word))) spellings.set(spellingKey(word), word);
}
for (const lemma of editionClasses.keys()) spellings.set(spellingKey(lemma), lemma);
const lexicon: SagaLexicon = {
  isHeadword: (word) => zoega.has(fold(word)) || cv.has(fold(word)),
  // The dictionaries write pt where Icelandic and Guðni Jónsson have ft ("eptir", "lopt").
  spell: (lemma) => spellings.get(spellingKey(lemma)) ?? spellings.get(spellingKey(lemma.replace("ft", "pt"))) ?? lemma,
  inflClass: (lemma) => parseMorph(classMorphs.get(lemma)?.get("VERB") ?? "").feats.InflClass?.[0],
};
for (const def of SAGAS) {
  const { opens } = (await Bun.file(join(import.meta.dir, "alignment", `${def.slug}.json`)).json()) as
    { opens: Record<string, string> };
  const work = sagaWork(def.slug, await read(def.text), await read(def.translation), def.headings, lexicon, opens);
  await Bun.write(join(ROOT, ".cache", "raw", `${def.slug}.json`), JSON.stringify(work, null, 1));
  record(work);
}
const sagaWorks = works.slice(eddaWorks.length);

const shards = new Map<string, RawHit>(); // fold(lemma) → hit
const glosses = new Map<string, string>(); // `${lemma}\t${upos}` → gloss

function dictionaryHit(lemma: string, morph = ""): RawHit {
  const k = fold(lemma);
  const proper = /^\p{Lu}/u.test(lemma);
  const accepts = (e: DictEntry) => !proper || /^\p{Lu}/u.test(dictionaryHeadword(e.word));
  // CV's all-capital common headwords are typography, not evidence for a name spelling.
  const acceptsLoose = (e: DictEntry) => {
    if (!accepts(e) || (proper && !/\p{Ll}/u.test(dictionaryHeadword(e.word)))) return false;
    const head = e.definitions.join(" ").replace(/<[^>]+>/g, "").replace(/\badj\./g, "a.").slice(0, 80);
    const ranked = zoegaGrammarPattern(morph) !== undefined;
    const grammar = /(?:^|[\s,(;])(?:m|f|n|a|adv|prep|pron|v)\./.test(head);
    return !ranked || !grammar || zoegaFits(morph, head);
  };
  let ze = zoega.get(k)?.filter(accepts);
  let ce = cv.get(k)?.filter(accepts);
  const loose = looseDictionaryKey(lemma);
  if (!ze?.length) ze = looseZoega.get(loose)?.filter(acceptsLoose);
  if (!ce?.length) ce = looseCv.get(loose)?.filter(acceptsLoose);
  const z = ze?.length
    ? ze.map((e) => ({ w: e.word, d: e.definitions.map(sanitizeDef) }))
      .sort((a, b) => Number(zoegaFits(morph, b.d.join(" "))) - Number(zoegaFits(morph, a.d.join(" "))))
    : undefined;
  const c = ce?.length
    ? ce.map((e) => ({ w: e.word, d: e.definitions.map((d) => (d.length > 2400 ? `${d.slice(0, 2400)}…` : d)) }))
    : undefined;
  const w = wiktGlosses.get(k);
  const printed = z?.[0]?.w ?? c?.[0]?.w;
  const headword = printed ? dictionaryHeadword(printed) : undefined;
  const via = headword && fold(headword) !== k ? headword : undefined;
  return { z, c, w, via };
}

/** Match the panel's grammar test, stopping before senses when an article is unparsed. */
function sectionFits(section: ArticleSection, morph: string): boolean {
  const grammar = section.grammar || (section.text ?? "").split(/\b1\)|<i>/, 1)[0]!;
  return zoegaFits(morph, grammar.replace(/\([^)]*\)/g, ""));
}

const WIKTIONARY_POS: Record<string, string[]> = {
  NOUN: ["noun"], PROPN: ["name", "noun"], VERB: ["verb"], ADJ: ["adj"], ADV: ["adv"],
  PRON: ["pron", "det", "article"], DET: ["det", "article", "pron"], ADP: ["prep", "postp"],
  CCONJ: ["conj"], SCONJ: ["conj"], PART: ["particle"], NUM: ["num"], INTJ: ["intj"],
};

/** Prefer the first sense in the matching homograph, never a translation from its examples. */
function dictionaryGloss(hit: RawHit, morph: string, seen = new Set<string>()): string {
  const sections = hit.z?.flatMap((entry) => zoegaArticle(entry).sections) ?? [];
  const upos = parseMorph(morph).upos;
  const matching = sections.filter((section) => sectionFits(section, morph));
  const sameClass = sections.filter((section) => sectionFits(section, upos));
  const only = sections.length === 1 ? sections[0] : undefined;
  const grammar = (only?.grammar ?? only?.text ?? "").split(/\b1\)|<i>/, 1)[0]!;
  const marked = /\b(?:[mfn]|a|adj|adv|prep|pron|v|conj|interj|num|art)\./.test(grammar);
  const section = matching[0] ?? sameClass[0] ?? (!marked || !zoegaGrammarPattern(morph) ? only : undefined);
  const raw = section?.text ?? "";
  const preface = section?.grammar ?? raw.split(/\b1\)/, 1)[0]!;
  const reference = /(?:\bsee\s+|=\s*)([\p{L}ǫǿœø-]+)/u.exec(preface);
  if (reference && !seen.has(reference[1]!)) {
    seen.add(reference[1]!);
    const gloss = dictionaryGloss(dictionaryHit(reference[1]!, morph), morph, seen);
    if (gloss) return gloss;
  }
  // A gloss before numbered usage notes takes precedence (sinn: "his, her, its, their").
  const introductory = [...preface.matchAll(/<i>([^<]+)<\/i>/g)].find((match) => match[1]!.length > 1)?.[1];
  const unmarked = /(?:^|[,.]\s*)(?:[mfn]|a|adv|pron|prep|v)\.\s+([a-z]+(?:[ ,/-]+[a-z]+)*)[;(]/.exec(preface)?.[1];
  const sense = section?.senses?.[0]?.gloss ?? raw.replace(/^[^]*?\b1\)\s*/, "");
  const italic = /<i>([^<]+)<\/i>/.exec(sense);
  // Some first senses are unitalicized before a parenthesized example (hvat: "what (h. sýnist …)").
  const plain = sense.slice(0, italic?.index ?? sense.length).split("(", 1)[0]!.trim();
  const unitalicized = /^[a-z]+(?:[ ,/-]+[a-z]+)*[?!]?$/.test(plain)
    && sense.slice(plain.length, italic?.index).includes("(");
  const positions = WIKTIONARY_POS[upos] ?? [];
  // Without a known word class there is no POS filter (e.g. skaltu's Wiktionary contraction gloss).
  const fallback = hit.w?.find((gloss) => positions.includes(gloss.pos) || !upos || morph === "X")?.glosses[0];
  return (introductory ?? unmarked ?? (unitalicized ? plain : italic?.[1]) ?? fallback ?? "").replace(/[;,.:\s]+$/, "");
}

/** Keep nominal names and functionally interchangeable tags together. */
function lexemeClass(morph: string): string {
  const upos = parseMorph(morph).upos;
  return upos === "PROPN" ? "NOUN" : upos === "DET" ? "PRON" : upos === "SCONJ" ? "CCONJ" : upos;
}

const splitClasses = new Map<string, Map<string, string>>();
for (const [lemma, classes] of editionClasses) {
  const morphs = classMorphs.get(lemma)!;
  const groups = new Map([...classes].map((upos) => [lexemeClass(morphs.get(upos)!), morphs.get(upos)!]));
  if (groups.size < 2) continue;
  const sections = dictionaryHit(lemma).z?.flatMap((entry) => zoegaArticle(entry).sections) ?? [];
  const keys = [...groups.keys()];
  const parents = new Map(keys.map((key) => [key, key]));
  const root = (key: string): string => parents.get(key) === key ? key : root(parents.get(key)!);
  for (let i = 0; i < keys.length; i++) {
    for (let j = i + 1; j < keys.length; j++) {
      const a = keys[i]!, b = keys[j]!;
      const clear = ["NOUN", "PRON", "VERB"].includes(a) && ["NOUN", "PRON", "VERB"].includes(b);
      const separate = sections.some((s) => sectionFits(s, groups.get(a)!) && !sectionFits(s, groups.get(b)!))
        && sections.some((s) => sectionFits(s, groups.get(b)!) && !sectionFits(s, groups.get(a)!));
      // Adjectival nouns, adverbs and particles split only with separate dictionary homographs.
      if (!clear && !separate) parents.set(root(b), root(a));
    }
  }
  if (new Set(keys.map(root)).size > 1) splitClasses.set(lemma, new Map(keys.map((key) => [key, root(key)])));
}

/** The shard record: entries structured under the pack's dictionary ids (packs/non/dictionaries.ts). */
function shardRecord(hit: RawHit): DictHit {
  const entries: DictHit["entries"] = {};
  if (hit.n?.length) entries.bellows = hit.n.map(nameArticle);
  if (hit.z?.length) entries.zoega = hit.z.map(zoegaArticle);
  if (hit.w?.length) entries.wiktionary = hit.w.map(glossArticle);
  if (hit.c?.length) entries.cleasby = hit.c.map(plainArticle);
  return { entries, ...(hit.via ? { via: hit.via } : {}), ...(hit.parts ? { parts: hit.parts } : {}) };
}

const NOUN_GRAMMAR = /(?:^|[\s,(;])[mfn]\./;
const ADJECTIVE_GRAMMAR = /(?:^|[\s,(;])(?:a|adj)\./;
const ADVERB_GRAMMAR = /(?:^|[\s,(;])adv\./;
type PartRole = "noun" | "adjective" | "first";
interface CompoundPart {
  word: string;
  hit: RawHit;
  gloss: string;
  ambiguous: boolean;
}

const headwords = new Map<string, string>();
const prefixes = new Map<string, string>();
for (const entries of [zoegaEntries, cvEntries]) {
  for (const e of entries) {
    let word = dictionaryHeadword(e.word);
    // Lowercase compounds should not be decomposed into personal or place names.
    if (/^\p{Lu}/u.test(word) && /\p{Ll}/u.test(word)) continue;
    word = word.toLowerCase();
    const k = fold(word);
    if (entries === zoegaEntries && /[-‑]$/.test(e.word) && /\bprefix(?:ed)?\b|\bcompds?\b/.test(e.definitions.join(" "))) {
      prefixes.set(k, `${word}-`);
    }
    if (k && !headwords.has(k)) headwords.set(k, word);
  }
}

function compoundPart(word: string, role: PartRole): CompoundPart | undefined {
  if (role === "first" && !zoega.has(fold(word))) return undefined;
  const hit = dictionaryHit(word, role === "noun" ? "NOUN" : role === "adjective" ? "ADJ" : "");
  const prefix = word.endsWith("-");
  // The first element needs Zoëga evidence; a second element may use CV when Zoëga lacks it.
  const entries = (hit.z ?? (role === "first" ? undefined : hit.c)) ?? [];
  for (const entry of entries) {
    if (prefix && !/[-‑]$/.test(entry.w)) continue;
    const sections = entry.d.join(" ").split(/<strong>[IVX]+\)<\/strong>/).filter((s) => s.trim());
    const section = sections.find((s) => {
      if (prefix) return true;
      const lead = s.split("<i>", 1)[0]!.replace(/<[^>]+>/g, "");
      if (role === "noun") return NOUN_GRAMMAR.test(lead);
      if (role === "adjective") return ADJECTIVE_GRAMMAR.test(lead);
      return NOUN_GRAMMAR.test(lead) || ADJECTIVE_GRAMMAR.test(lead) || ADVERB_GRAMMAR.test(lead);
    });
    if (!section) continue;
    const italic = section.match(/<i>([^<]+)<\/i>/)?.[1];
    const gloss = (italic ?? hit.w?.[0]?.glosses[0] ?? "").replace(/[;,.:\s]+$/, "");
    if (!gloss) continue;
    return { word, hit, gloss, ambiguous: sections.length > 1 || entries.length > 1 };
  }
  return undefined;
}

function compoundParts(lemma: string, morph: string): [CompoundPart, CompoundPart] | undefined {
  if (!/^\p{Ll}/u.test(lemma)) return undefined;
  const { upos, feats } = parseMorph(morph);
  const role = upos === "NOUN" ? "noun" : upos === "ADJ" && !feats.NumType ? "adjective" : undefined;
  if (!role) return undefined;
  const k = fold(lemma);
  if (/(?:andi|inn|aðr)$/.test(k)) return undefined;
  // Earliest boundary gives the longest second headword with matching grammar.
  for (let at = 1; at <= k.length - 3; at++) {
    const secondWord = headwords.get(k.slice(at));
    const second = secondWord ? compoundPart(secondWord, role) : undefined;
    if (!second) continue;
    const prefix = k.slice(0, at);
    const firstKeys = [prefix];
    for (const ending of ["s", "a", "ar", "u", "i"]) {
      if (prefix.endsWith(ending)) firstKeys.push(prefix.slice(0, -ending.length));
    }
    for (const key of firstKeys) {
      const firstWord = prefixes.get(key) ?? (key.length >= 2 ? headwords.get(key) : undefined);
      const first = firstWord ? compoundPart(firstWord, "first") : undefined;
      if (first) return [first, second];
    }
  }
  return undefined;
}

function writeHit(lemma: string, hit: RawHit, overwrite = false) {
  const k = fold(lemma);
  const old = shards.get(k);
  if (!old) shards.set(k, hit);
  else if (overwrite) {
    // fold() lowercases, so a proper noun and a common noun (Askr, askr) share one record: merge, don't replace.
    const merged: RawHit = { ...old };
    for (const [key, value] of Object.entries(hit)) if (value !== undefined) Object.assign(merged, { [key]: value });
    shards.set(k, merged);
  }
}

const withGloss = new Set<string>();
for (const lemma of usedLemmas) {
  if (!fold(lemma)) continue;
  for (const morph of classMorphs.get(lemma)?.values() ?? []) {
    const hit = dictionaryHit(lemma, morph);
    const suffix = suffixEntry(lemma)?.entries.zoega?.[0]?.sections[0]?.senses?.[0]?.gloss;
    let gloss = suffix ? suffix.replace(/<[^>]+>/g, "") : dictionaryGloss(hit, morph);
    const proper = parseMorph(morph).upos === "PROPN";
    // A name described in names.ts or saga-names.ts needs no identification from Bellows, whose index is of the Eddas.
    const lines = !proper ? [] : [
      ...(eddaLemmas.has(lemma) && Object.hasOwn(NAMES, lemma) ? [NAMES[lemma]!] : []),
      ...(Object.hasOwn(SAGA_NAMES, lemma) ? [SAGA_NAMES[lemma]!] : []),
    ];
    const n = proper && !lines.length && eddaLemmas.has(lemma) ? names.glosses(lemma) : [];
    if (n.length) {
      hit.n = n;
      // A proper noun's own identification beats a gloss of the common word it shares a spelling with.
      gloss = [...new Set(n.map((e) => e.desc))].slice(0, 2).join("; ");
    }
    if (lines.length) gloss = [...new Set(lines.map(identification))].join("; ");
    if (!hit.z && !hit.c && !hit.w && !hit.n && !lines.length) {
      const parts = compoundParts(lemma, morph);
      if (!parts) continue;
      hit.parts = parts.map((part) => part.word);
      // Do not turn an ambiguous homograph into an asserted compound translation.
      gloss = parts.some((part) => part.ambiguous) ? "" : parts.map((part) => part.gloss).join(" + ");
      for (const part of parts) writeHit(part.word, part.hit);
    }
    withGloss.add(lemma);
    if (gloss) glosses.set(`${lemma}\t${parseMorph(morph).upos}`, gloss);
    writeHit(lemma, hit, true);
  }
}
const records = new Map([...shards].map(([k, hit]) => [k, shardRecord(hit)]));
// The words the dictionaries leave without a meaning for their class, or lack.
const glossary = buildGlossary(readGlossaryJsonl(join(import.meta.dir, "glossary.jsonl")), fold, "edda glossary");
for (const [k, { article }] of glossary) {
  records.set(k, { ...records.get(k), entries: { glossary: [article], ...records.get(k)?.entries } });
}
const nameEntries = nameArticles(NAMES, eddaWorks, "non", fold);
for (const [k, articles] of nameArticles(SAGA_NAMES, sagaWorks, "non", fold)) {
  nameEntries.set(k, [...nameEntries.get(k) ?? [], ...articles]);
}
for (const [k, articles] of nameEntries) {
  records.set(k, { ...records.get(k), entries: { names: articles, ...records.get(k)?.entries } });
}
await outputs.writeShards("lex", records);

const tables = new Map<string, Paradigm[]>();
for (const paradigm of paradigms.build(wiktionary, (lemma) => dictionaryHit(lemma, lemmaMorph.get(lemma)).z)) {
  const k = fold(paradigm.lemma);
  tables.set(k, [...(tables.get(k) ?? []), paradigm]);
}
await outputs.writeShards("para", tables);

// Name candidates need the completed tables; infer each written form before deduplicating its reading.
const labelled = new Set<string>();
for (const work of works) {
  const readings = new AnalysisTable();
  for (const row of work.rows) for (const unit of sourceUnits(row, "non")) for (const line of unit.lines) for (const piece of line) {
    if (typeof piece === "string") continue;
    piece[1] = piece[1].map((id) => {
      const analysis = work.analyses[id]!;
      if (analysis[2] !== "n" && analysis[2] !== "w") return readings.add(analysis);
      const paradigm = tables.get(fold(analysis[0]))?.find((table) => table.kind === "noun" && table.lemma === analysis[0]);
      if (!paradigm) return readings.add(analysis);
      const morph = inflectedNameMorph(analysis[3] ?? piece[0], analysis[1], paradigm, nameGenders.get(analysis[0]));
      if (morph === analysis[1]) return readings.add(analysis);
      return readings.add(analysis[3] === undefined
        ? [analysis[0], morph, analysis[2]] : [analysis[0], morph, analysis[2], analysis[3]]);
    });
  }
  work.analyses = readings.list;
  for (const [lemma, morph] of work.analyses) {
    if (labelled.has(morph)) continue;
    if (!morph) throw new Error(`${work.slug}: missing Old Norse word class for ${lemma}`);
    describeMorph(morph); // Validate the final readings, including cases inferred from a name's table.
    labelled.add(morph);
  }
  await outputs.writeWork(work);
  stats.push(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
}

await concordance.write(
  outputs,
  (lemma, morph) => {
    const upos = parseMorph(morph).upos;
    const own = glossary.get(fold(lemma));
    if (own) return glossFor(own, upos);
    const suffix = suffixEntry(lemma)?.entries.zoega?.[0]?.sections[0]?.senses?.[0]?.gloss;
    return upos === "PROPN" || suffix ? glosses.get(`${lemma}\t${upos}`) ?? ""
      : dictionaryGloss(dictionaryHit(lemma, morph), morph) || glosses.get(`${lemma}\t${upos}`) || "";
  },
  (lemma, morph) => splitClasses.has(lemma) ? splitClasses.get(lemma)!.get(lexemeClass(morph)) : "",
);

console.log(stats.join("\n"));
console.log(`labelled morphologies: ${labelled.size}`);
console.log(`lemmas in corpus: ${usedLemmas.size}, with a dictionary entry: ${withGloss.size}; concordance lemmas: ${concordance.size}`);
console.log(`separate homographs: ${splitClasses.size} lemmas (${[...splitClasses.keys()].sort().join(", ")})`);
console.timeEnd("total");
