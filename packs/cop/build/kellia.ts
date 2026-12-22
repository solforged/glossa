// The Comprehensive Coptic Lexicon (KELLIA): the BBAW lexicon of Egyptian Coptic and the DDGLC lexicon of its Greek
// loanwords, in TEI. An entry has its spellings by dialect, a part of speech, senses in German, English and French, and
// for a loanword the Greek it comes from; the English senses make the article.
import { DOMParser, type Element } from "@xmldom/xmldom";
import type { Article, Sense } from "../../../src/lib/dict";
import { esc } from "../../../scripts/core/html";
import { fold } from "../spelling";

/** Word classes of the lexicon: the label shown and the UD classes of the readings it describes. */
const CLASSES: Readonly<Record<string, readonly [label: string, upos: readonly string[]]>> = {
  "Subst.": ["noun", ["NOUN", "PROPN"]],
  "Vb.": ["verb", ["VERB", "AUX"]],
  "Adj.": ["adjective", ["ADJ", "NOUN"]],
  "Adv.": ["adverb", ["ADV", "PART"]],
  "Präp.": ["preposition", ["ADP"]],
  "Konj.": ["conjunction", ["CCONJ", "SCONJ"]],
  "Partikel": ["particle", ["PART", "CCONJ", "SCONJ", "ADV", "INTJ"]],
  "Satzkonverter": ["converter", ["SCONJ", "PART"]],
  "Verbalpräfix": ["verbal prefix", ["AUX", "SCONJ", "PART"]],
  "Nominalpräfix": ["nominal prefix", ["NOUN"]],
  "Zahlzeichen": ["numeral sign", ["NUM"]],
  "Zahlwort": ["numeral", ["NUM"]],
  "Selbst. Pers. Pron.": ["independent pronoun", ["PRON"]],
  "Suffixpronomen": ["suffix pronoun", ["PRON"]],
  "Präfixpronomen (Präsens I)": ["subject pronoun", ["PRON"]],
  "Pron.": ["pronoun", ["PRON", "DET", "NOUN"]],
  "Dem. Pron.": ["demonstrative", ["PRON", "DET"]],
  "Poss. Pron.": ["possessive pronoun", ["PRON", "DET"]],
  "Interr. Pron.": ["interrogative pronoun", ["PRON"]],
  "Possessivartikel": ["possessive article", ["DET", "PRON"]],
  "Possessivpräfix": ["possessive prefix", ["DET", "PRON"]],
  "bestimmter Artikel": ["definite article", ["DET"]],
  "unbestimmter Artikel": ["indefinite article", ["DET"]],
  "Interjektion": ["interjection", ["INTJ", "PART"]],
  "unpersönlicher Ausdruck": ["impersonal expression", ["VERB"]],
};
const GENDERS: Readonly<Record<string, string>> = { "m.": "masculine", "f.": "feminine", "n.": "neuter" };

export interface KelliaEntry {
  article: Article;
  /** UD classes the entry describes; empty when the lexicon gives no part of speech. */
  upos: readonly string[];
  /** Dialects its spellings are given in (S Sahidic, B Bohairic, L Lycopolitan …), for the spelling found. */
  dialects: ReadonlySet<string>;
  /** Whether the spelling found is the entry's headword. */
  headword: boolean;
}

const children = (element: Element, name: string): Element[] =>
  Array.from(element.childNodes as unknown as ArrayLike<Element>).filter((c) => c.nodeType === 1 && c.localName === name);
const text = (element: Element): string => (element.textContent ?? "").replace(/\s+/gu, " ").trim();

/**
 * A spelling as a lemma: without the case marks and particles a compound entry adds in parentheses, and without the
 * hyphen or ⸗ that marks a form before its object.
 */
const bare = (orth: string): string => fold(orth.replace(/\([^)]*\)/gu, "").replace(/[-⸗=†*]+$/u, "").trim());

/** A loanword's Greek, linked to the Greek readers' glossary. */
const greekLink = (word: string): string =>
  `<a href="#/greek-bible/glossary?q=${encodeURIComponent(word)}"><span lang="grc">${esc(word)}</span></a>`;

function greekOf(entry: Element): string {
  for (const etym of children(entry, "etym")) {
    for (const ref of children(etym, "ref")) {
      const lang = ref.getAttribute("xml:lang");
      if (lang === "grc" || ref.getAttribute("type") === "greek_lemma::grl_lemma") return text(ref);
    }
  }
  return "";
}

export interface Kellia {
  /** The entries by folded spelling: every spelling of every entry. */
  spellings: ReadonlyMap<string, readonly KelliaEntry[]>;
  /** Entries by their Thesaurus id ("C6032"). */
  ids: ReadonlyMap<string, KelliaEntry>;
  /** The ids of the entries of a lemma spelled as only the Bohairic texts spell it, by folded spelling. */
  bohairic: ReadonlyMap<string, readonly string[]>;
}

/**
 * The lexicon and its table of Bohairic lemmas (supplemental_entries.tab: id, word, tag, lemma, …, the entries' ids in the
 * seventh column), since the lexicon itself spells many words only in Sahidic.
 */
export function parseKellia(xml: string, supplement: string): Kellia {
  const document = new DOMParser().parseFromString(xml, "text/xml");
  const out = new Map<string, KelliaEntry[]>();
  const ids = new Map<string, KelliaEntry>();
  for (const entry of Array.from(document.getElementsByTagName("entry") as unknown as ArrayLike<Element>)) {
    const senses: Sense[] = [];
    for (const sense of Array.from(entry.getElementsByTagName("sense") as unknown as ArrayLike<Element>)) {
      for (const quote of Array.from(sense.getElementsByTagName("quote") as unknown as ArrayLike<Element>)) {
        if (quote.getAttribute("xml:lang") !== "en") continue;
        const gloss = esc(text(quote));
        if (gloss && !senses.some((s) => s.gloss === gloss)) senses.push({ gloss });
      }
    }
    if (!senses.length) continue;
    const forms = children(entry, "form");
    const gram = [entry, ...forms].flatMap((e) => children(e, "gramGrp"))[0];
    const pos = gram ? children(gram, "pos").map(text)[0] ?? "" : "";
    const known = CLASSES[pos.replace(/\?$/u, "")];
    const gender = gram ? children(gram, "gen").map(text)[0] ?? "" : "";
    const greek = greekOf(entry);
    const grammar = [known?.[0], GENDERS[gender], greek ? `from Greek ${greekLink(greek)}` : ""].filter(Boolean).join(", ");
    /** Spelling → its dialects and whether it is the headword. */
    const spellings = new Map<string, { dialects: Set<string>; headword: boolean }>();
    let head = "";
    for (const form of forms) {
      const headword = form.getAttribute("type") === "lemma";
      for (const orth of children(form, "orth")) {
        if (headword) head ||= text(orth);
        const key = bare(text(orth));
        if (!key) continue;
        const held = spellings.get(key) ?? { dialects: new Set<string>(), headword: false };
        spellings.set(key, held);
        held.headword ||= headword;
        for (const usg of children(form, "usg")) held.dialects.add(text(usg));
      }
    }
    head ||= text(children(forms[0]!, "orth")[0]!);
    const article: Article = { head, sections: [{ ...(grammar ? { grammar } : {}), senses, ...(known ? { classes: [...known[1]] } : {}) }] };
    const found = (dialects: ReadonlySet<string>, headword: boolean): KelliaEntry =>
      ({ article, upos: known?.[1] ?? [], dialects, headword });
    ids.set(entry.getAttribute("xml:id")!, found(new Set(["B"]), true));
    for (const [key, { dialects, headword }] of spellings) out.set(key, [...out.get(key) ?? [], found(dialects, headword)]);
  }
  const bohairic = new Map<string, string[]>();
  for (const line of supplement.split("\n").slice(1)) {
    const columns = line.split("\t");
    const [lemma, id] = [columns[3], columns[6]];
    if (!lemma || !id) continue;
    const key = fold(lemma);
    const known = id.split(",").filter((i) => ids.has(i));
    bohairic.set(key, [...new Set([...bohairic.get(key) ?? [], ...known])]);
  }
  return { spellings: out, ids, bohairic };
}

/** At most this many of a spelling's entries are shown. */
const MOST = 3;

/**
 * Bohairic makes a verb of a Greek infinitive with ⲉⲣ- ("ⲉⲣⲉⲡⲓⲧⲓⲙⲁⲛ"), which the lexicon files under its own form of
 * the verb ("ⲉⲡⲓⲧⲓⲙⲁ"): the ending of the one and of the other.
 */
const GREEK_VERB = /^ⲉⲣ(.+?)(ⲍⲓⲛ|ⲉⲥⲑⲉ|ⲓⲛ|ⲁⲛ)$/u;
const GREEK_ENDINGS: Readonly<Record<string, string>> = { ⲍⲓⲛ: "ⲍⲉ", ⲉⲥⲑⲉ: "ⲉ", ⲓⲛ: "ⲉⲓ", ⲁⲛ: "ⲁ" };

/**
 * The entries for a lemma used with the classes `upos` in the dialects `dialects`: those of one of its classes, first the
 * ones whose headword it is, then those that spell it so in its dialect, in the lexicon's order.
 */
export function kelliaArticles(
  lexicon: Kellia, lemma: string, upos: ReadonlySet<string>, dialects: ReadonlySet<string>,
): Article[] {
  const key = fold(lemma);
  const mapped = dialects.has("B") ? (lexicon.bohairic.get(key) ?? []).map((id) => lexicon.ids.get(id)!) : [];
  const all = [...mapped, ...(lexicon.spellings.get(key) ?? []).filter((e) => !mapped.some((m) => m.article === e.article))];
  let fits = all.filter((e) => !e.upos.length || e.upos.some((c) => upos.has(c)));
  const greek = !fits.length && dialects.has("B") ? GREEK_VERB.exec(key) : null;
  if (greek) {
    fits = (lexicon.spellings.get(greek[1]! + GREEK_ENDINGS[greek[2]!]!) ?? []).filter((e) => e.upos.some((c) => upos.has(c)));
  }
  const rank = (e: KelliaEntry): number =>
    (e.headword ? 0 : 2) + ([...dialects].some((d) => e.dialects.has(d)) ? 0 : 1);
  return [...fits].sort((a, b) => rank(a) - rank(b)).slice(0, MOST).map((e) => e.article);
}
