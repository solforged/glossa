// The rows of a saga: the edition's paragraphs, respelled, with their words' analyses from the corpus's tags, and
// Dasent's translation set against them.

import { pronounMorph } from "../../../../packs/non/build/menota";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { formatMorph } from "../../../../src/lib/morph";
import { nameMorph } from "./names";
import { parseDasent, parseSagaXml, type DasentUnit, type SagaToken } from "./saga";
import { alignSpans, englishSpan, nameKey, reopen, type Span } from "./saga-align";
import { lemmaTag, oldSpelling, spellingTag } from "./saga-spelling";

/** What the reader's dictionaries and other texts know of Old Norse words. */
export interface SagaLexicon {
  /** Whether a dictionary lists the spelling. */
  isHeadword(word: string): boolean;
  /** The lemma as the reader's other texts and dictionaries write it ("Mǫrðr" for "Mörðr"). */
  spell(lemma: string): string;
  /** A verb's inflection class, where the annotated poems give one. */
  inflClass(lemma: string): string | undefined;
}

type Token = Exclude<SagaToken, string>;

const CASES: Readonly<Record<string, string>> = { n: "Nom", o: "Acc", "þ": "Dat", e: "Gen" };
const GENDERS: Readonly<Record<string, string>> = { k: "Masc", v: "Fem", h: "Neut" };
const NUMBERS: Readonly<Record<string, string>> = { e: "Sing", f: "Plur" };
const DEGREES: Readonly<Record<string, string>> = { f: "Pos", m: "Cmp", e: "Sup" };

/** The features of a nominal from the tag's letters for gender, number and case; an unmarked one is left out. */
function nominal(gender?: string, number?: string, kase?: string): Record<string, string[]> {
  const feats: Record<string, string[]> = {};
  if (gender && GENDERS[gender]) feats.Gender = [GENDERS[gender]!];
  if (number && NUMBERS[number]) feats.Number = [NUMBERS[number]!];
  if (kase && CASES[kase]) feats.Case = [CASES[kase]!];
  return feats;
}

/** The corpus's tag (Icelandic Frequency Dictionary) as a UD analysis, in the shapes the annotated poems use. */
function sagaMorph(tag: string, inflClass: string | undefined): string {
  const [pos, a, b, c] = tag;
  const morph = (upos: string, feats: Record<string, string[]> = {}) => formatMorph({ upos, feats });
  switch (pos) {
    case "n":
      return morph(/-[möse]$/.test(tag) ? "PROPN" : "NOUN", { ...nominal(a, b, c), Definite: [tag[4] === "g" ? "Def" : "Ind"] });
    case "l":
      return morph("ADJ", {
        ...nominal(a, b, c), Definite: [tag[4] === "v" ? "Def" : "Ind"], Degree: [DEGREES[tag[5]!] ?? "Pos"],
      });
    case "f": {
      // A personal pronoun's second letter is its gender or its person.
      const feats = nominal(b, c, tag[4]);
      if (a === "p" && (b === "1" || b === "2")) feats.Person = [b];
      return morph("PRON", feats);
    }
    case "g":
      return morph("PRON", nominal(a, b, c));
    case "t":
      return morph("NUM", { ...nominal(b, c, tag[4]), NumType: ["Card"] });
    case "s": {
      const feats: Record<string, string[]> = { Voice: [tag[2] === "m" ? "Mid" : "Act"] };
      if (inflClass) feats.InflClass = [inflClass];
      if (a === "n") return morph("VERB", { ...feats, VerbForm: ["Inf"], Tense: ["Pres"] });
      if (a === "s") {
        return morph("VERB", { ...feats, ...nominal("h", "e", "o"), VerbForm: ["Part"], Tense: ["Past"] });
      }
      if (a === "l") return morph("VERB", { ...feats, VerbForm: ["Part"], Tense: ["Pres"] });
      if (a === "þ") {
        return morph("VERB", {
          ...feats, ...nominal(tag[3], tag[4], tag[5]), Definite: ["Ind"], VerbForm: ["Part"], Tense: ["Past"],
        });
      }
      return morph("VERB", {
        ...feats, VerbForm: ["Fin"], Mood: [a === "b" ? "Imp" : a === "v" ? "Sub" : "Ind"], Person: [c!],
        Number: [NUMBERS[tag[4]!] ?? "Sing"], Tense: [tag[5] === "þ" ? "Past" : "Pres"],
      });
    }
    case "a": {
      if (a === "u") return morph("INTJ");
      const governed = a === "þ" ? "Dat" : a === "o" ? "Acc" : a === "e" ? "Gen" : undefined;
      if (governed) return morph("ADP", { Govern: [governed] });
      return morph("ADV", { Degree: [DEGREES[b ?? "f"] ?? "Pos"] });
    }
    case "c":
      if (a === "n") return morph("PART", { PartType: ["Inf"] });
      if (a === "t") return morph("PART", { PronType: ["Rel"] });
      return morph("CCONJ", { ConjType: ["Unsp"] });
    case "e":
      return morph("X", { Foreign: ["Yes"] });
    default:
      return morph("X");
  }
}

/** Pronouns the corpus lemmatizes otherwise than the annotated poems, by its lemma. */
const PRONOUN_LEMMAS: Readonly<Record<string, string>> = {
  "þenna": "sjá", "þessi": "sjá", enginn: "engi", hvorirtveggju: "hvárrtveggi", hvorttveggja: "hvárrtveggi",
  hvortveggi: "hvárrtveggi", yðrum: "yðvarr", yðra: "yðvarr", yðvars: "yðvarr", yðvart: "yðvarr", "okkað": "okkarr",
  vor: "várr", "yðvar": "yðvarr", hvorgi: "hvárgi",
};

/**
 * The lemma of a personal pronoun, which the corpus collects under the singular ("þeir" under "hann", "við" under
 * "ég") where the poems' annotation gives each its own.
 */
function personalLemma(form: string, tag: string): string | undefined {
  const [, , person, number] = tag;
  const plural = number === "f";
  if (person === "1") return !plural ? "ek" : /^(?:við|okkur|okkar)$/.test(form) ? "vit" : "vér";
  if (person === "2") return !plural ? "þú" : /^(?:þið|ykkur|ykkar)$/.test(form) ? "it" : "ér";
  if (/^(?:sér|sig|sín)$/.test(form)) return "sik";
  if (plural || /^(?:það|þess|því)$/.test(form)) return "sá";
  return /^(?:hún|henni|hana|hennar)$/.test(form) ? "hon" : "hann";
}

/** Lemmas the corpus's tagger gets wrong, or gives in a form Old Norse does not have. */
const LEMMAS: Readonly<Record<string, string>> = {
  atgeiur: "atgeir", gerja: "gera", orusta: "orrusta", skorargeir: "skorargeirr", vilji: "vili", "þriðji": "þriði",
  "annaður": "annar", "bóndur": "bóndi", "fólga": "fela", gervja: "gera", "gjörla": "gerla", "hljópa": "hlaupa",
  "höggja": "höggva", "snemmt": "snemma", "þykja": "þykkja", "öxi": "öx", Dali: "Dalir", Ey: "Eyjar", Eyja: "Eyjar",
  Eyri: "Eyrar", Geiri: "Geir", "Hlaða": "Hlaðir", "Kár": "Kári", "Kormlaða": "Kormlöð", "Njálssona": "Njálsson",
  "Sigfússona": "Sigfússon", "Tófur": "Tófi", "Þingskálaþingur": "Þingskálaþing",
};

/** Words the tagger takes for names; the corpus capitalizes a title or the first word of a sentence alike. */
const COMMON_NOUNS: Readonly<Record<string, true>> = { Austmaður: true, "Bóndi": true, Jarl: true };

/** Names the tagger reads as common words ("Lambi" as a lamb), by that word, with their gender. */
const HIDDEN_NAMES: Readonly<Record<string, readonly [name: string, gender: "k" | "v"]>> = {
  "ástríða": ["Ástríður", "v"], "börkur": ["Börkur", "k"], "bróðir": ["Bróðir", "k"], flosa: ["Flosi", "k"],
  flosi: ["Flosi", "k"], gilli: ["Gilli", "k"], hafur: ["Hafur", "k"], hlenni: ["Hlenni", "k"], hrappa: ["Hrappur", "k"],
  hrappur: ["Hrappur", "k"], "hrútur": ["Hrútur", "k"], "járngríma": ["Járngrímur", "k"], "kári": ["Kári", "k"],
  ketill: ["Ketill", "k"], lamb: ["Lambi", "k"], "loði": ["Loðinn", "k"], "ósvífur": ["Ósvífur", "k"],
  ragur: ["Ragi", "k"], "skjöldur": ["Skjöldur", "k"], svartur: ["Svartur", "k"], "þrándur": ["Þrándur", "k"],
};

/** Other words read as names where they open a sentence, by lemma and form. */
const MISREAD: Readonly<Record<string, readonly [lemma: string, tag: string]>> = {
  "Far Far": ["fara", "sbg2en"], "Gangur Göngum": ["ganga", "svg1fn"], "Geri Gera": ["gera", "sng"],
  "Mikill Mikill": ["mikill", "lkensf"], "Veita Veita": ["veita", "sng"], "Hvortgur hvortgi": ["hvorgi", "fohen"],
};

/** The token with the tagger's mistakes put right. `opens` says that it opens a sentence or a speech. */
function corrected(token: Token, opens: boolean): Token {
  const { form, lemma, tag } = token;
  // "Bróðir hans hét …" is a brother; further on it is Brodir the Viking.
  if (Object.hasOwn(HIDDEN_NAMES, lemma) && /^\p{Lu}/u.test(form) && !(lemma === "bróðir" && opens)) {
    const [name, gender] = HIDDEN_NAMES[lemma]!;
    const kase = form === name ? "n" : tag.startsWith("n") ? tag[3]! : "o";
    return { form, lemma: name, tag: `n${gender}e${kase}-m` };
  }
  const misread = MISREAD[`${lemma} ${form}`];
  if (misread) return { form, lemma: misread[0], tag: misread[1] };
  if (COMMON_NOUNS[lemma]) return { form, lemma: lemma.toLowerCase(), tag: tag.replace(/-[möse]$/, "") };
  return Object.hasOwn(LEMMAS, lemma) ? { form, lemma: LEMMAS[lemma]!, tag } : token;
}

/** One token's printed form and reading. */
function reading(token: Token, lexicon: SagaLexicon): { form: string; lemma: string; morph: string } {
  const { form, lemma, tag } = token;
  const lower = form.toLowerCase();
  const tagged = spellingTag(tag);
  let old = oldSpelling(form, tagged, lemma, lexicon.isHeadword);
  if (tag.startsWith("fp") && (lower === "við" || lower === "þið")) {
    const dual = lower === "við" ? "vit" : "it";
    old = form === lower ? dual : dual[0]!.toUpperCase() + dual.slice(1);
  }
  const own = lemma.toLowerCase();
  const pronoun = tag.startsWith("fp") ? personalLemma(lower, tag)
    : tag.startsWith("g") ? "inn"
      : tag.startsWith("f") ? PRONOUN_LEMMAS[own] : undefined;
  const headword = pronoun ?? lexicon.spell(oldSpelling(lemma, lemmaTag(tag, lemma), lemma, lexicon.isHeadword));
  return { form: old, lemma: headword, morph: sagaMorph(tag, tag.startsWith("s") ? lexicon.inflClass(headword) : undefined) };
}

/** Marks that stand against the word before them, and after them. */
const CLOSING = /^[,.;:!?»)\]]/;
const OPENING = /[«(\[]$/;

/** A paragraph's sentences as one line of pieces. */
function line(sentences: SagaToken[][], table: AnalysisTable, lexicon: SagaLexicon): Piece[] {
  const pieces: Piece[] = [];
  let text = "";
  let opened = true;
  for (const sentence of sentences) {
    let opens = true;
    for (const token of sentence) {
      const mark = typeof token === "string";
      if (!opened && !(mark && CLOSING.test(token))) text += " ";
      opened = mark && OPENING.test(token);
      if (mark) {
        text += token;
        opens ||= token === "«" || token === ":";
        continue;
      }
      const { form, lemma, morph } = reading(corrected(token, opens), lexicon);
      opens = false;
      if (text) pieces.push(text);
      text = "";
      pieces.push([form, [table.add([lemma, morph, "e"])]]);
    }
  }
  if (text) pieces.push(text);
  return pieces;
}

/** A row's English: its prose as paragraphs, Dasent's stanzas between them, and the footnotes they refer to. */
function translationUnits(key: string, units: readonly DasentUnit[], footnotes: ReadonlyMap<string, string>,
  notes: Record<string, string>): TextUnit[] {
  const out: TextUnit[] = [];
  let prose: TextUnit | undefined;
  for (const unit of units) {
    const marked: string[] = [];
    const lines = unit.lines.map((text) => text.replace(/\[(\d+)\]/g, (_, n: string) => {
      const note = footnotes.get(n);
      if (note === undefined) throw new Error(`Dasent: no footnote ${n}`);
      notes[n] = note;
      marked.push(n);
      return "";
    }));
    let into: TextUnit;
    if (unit.verse) {
      prose = undefined;
      into = { key: `${key}.${out.length + 1}`, kind: "stanza", lines };
      out.push(into);
    } else if (!prose) {
      into = prose = { key: `${key}.${out.length + 1}`, kind: "prose", lines };
      out.push(into);
    } else {
      into = prose;
      if (unit.opens) prose.lines.push(lines[0]!);
      else prose.lines[prose.lines.length - 1] += ` ${lines[0]!}`;
    }
    if (marked.length) (into.notes ??= []).push(...marked);
  }
  return out;
}

export function sagaWork(
  slug: string, xml: string, translation: string, headings: readonly string[], lexicon: SagaLexicon,
  opens: Readonly<Record<string, string>>,
): Work {
  const chapters = parseSagaXml(xml);
  if (chapters.length !== headings.length) throw new Error(`${slug}: ${chapters.length} chapters, ${headings.length} headings`);
  const { units, footnotes } = parseDasent(translation);

  const paragraphs = chapters.flatMap((chapter) => chapter.paragraphs.map((sentences, i) => ({
    chapter: chapter.n, n: i + 1, sentences,
  })));
  const spans: (Span & { paragraph: number })[] = paragraphs.flatMap(({ sentences }, paragraph) => sentences.map((tokens, i) => {
    const words = tokens.filter((token): token is Token => typeof token !== "string");
    return {
      paragraph,
      opens: i === 0,
      length: words.reduce((sum, word) => sum + word.form.length + 1, 0),
      names: words.filter((word) => /^\p{Lu}/u.test(word.lemma)).map((word) => nameKey(word.lemma)),
    };
  }));

  // Stanzas have nothing to be set against (the edition leaves them out), so each follows the sentence before it.
  const stanzasAfter = new Map<DasentUnit, DasentUnit[]>();
  const sentences: DasentUnit[] = [];
  for (const unit of units) {
    if (!unit.verse) sentences.push(unit);
    else {
      const before = sentences.at(-1)!;
      stanzasAfter.set(before, [...stanzasAfter.get(before) ?? [], unit]);
    }
  }
  const translated: DasentUnit[][] = paragraphs.map(() => []);
  const english = sentences.map(englishSpan);
  for (const bead of alignSpans(spans, english)) {
    // A bead across a paragraph break goes to the paragraph whose names it has, else to the one with most of its text.
    const named = new Set(english.slice(...bead.en).flatMap((span) => span.names));
    const weight = new Map<number, number>();
    for (const span of spans.slice(...bead.on)) {
      const shared = span.names.filter((name) => named.has(name)).length;
      weight.set(span.paragraph, (weight.get(span.paragraph) ?? 0) + 1000 * shared + span.length);
    }
    let best: number | undefined;
    for (const [paragraph, score] of weight) if (best === undefined || score > weight.get(best)!) best = paragraph;
    // A sentence of the translation with none of the saga's set against it joins the paragraph before.
    best ??= spans[Math.max(0, bead.on[0] - 1)]!.paragraph;
    for (const unit of sentences.slice(...bead.en)) translated[best]!.push(unit, ...stanzasAfter.get(unit) ?? []);
  }

  const table = new AnalysisTable({ morph: (lemma, morph) => pronounMorph(lemma, nameMorph(lemma, morph)) });
  const notes: Record<string, string> = {};
  const ids = paragraphs.map(({ chapter, n }) => `${chapter}.${n}`);
  const cut = reopen(translated, ids, opens);
  const rows: Row[] = paragraphs.map(({ chapter, n, sentences: text }, i) => {
    const id = ids[i]!;
    const source: SourceUnit = { key: id, kind: "prose", lines: [line(text, table, lexicon)] };
    const en = translationUnits(id, cut[i]!, footnotes, notes);
    if (n === 1) en.unshift({ key: `h${chapter}`, kind: "head", lines: [headings[chapter - 1]!] });
    return { id, sides: { non: [source], en } };
  });
  const outline = headings.map((text, i) => ({ cite: `${i + 1}.1`, num: String(i + 1), text }));
  return { slug, rows, analyses: table.list, notes, outline };
}
