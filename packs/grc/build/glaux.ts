// Reads GLAUx (Keersmaekers, KU Leuven), the automatically annotated corpus of Ancient Greek, in its XML: AGDT's
// tagset and layout, one <word .../> per token in <sentence>s, each word citing its line ("2.76": poem 2, line 76) or,
// in prose, its section (div_section "1.12.3": book 1, chapter 12, section 3).
// The forms are in NFD; a word the editor supplied keeps its brackets in form_original ("<μέ>γας"), and one he deleted
// has an empty form. Ellipsis nodes (artificial="elliptic") stand for words the text does not print. Lemma "G" marks
// what is not a word: a lacuna ("…") and, where GLAUx's conversion kept Perseus's page breaks (Thucydides, Plutarch),
// a marker ("G", "G?", "G2") standing alone or fused with the word the break fell in ("τGῆς"), whose analysis is then
// of the marker.
import type { AgdtWord } from "./agdt";

export interface GlauxWord extends AgdtWord {
  /**
   * The line the word stands in, "poem.line", or its section, "book.chapter.section", Bekker page ("1252a") or
   * Stephanus page ("17a").
   */
  line: string;
  /** The book attribute (`div_book`), when GLAUx carries it separately from `line`. */
  book?: string;
  /** The editor supplied the word, or part of it (`form_original` "<μέ>γας"). */
  supplied?: true;
  /** Who speaks the word, in a drama (`speaker`, "Κρέων"). */
  speaker?: string;
}

const ENTITY: Readonly<Record<string, string>> = { "&amp;": "&", "&quot;": "\"", "&lt;": "<", "&gt;": ">", "&apos;": "'" };
const TOKEN = /<sentence\b([^>]*)>|<\/sentence>|<word\b([^>]*?)\/>/gu;
const ATTRIBUTE = /([\w:-]+)="([^"]*)"/gu;

const attributes = (text: string): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const [, name, value] of text.matchAll(ATTRIBUTE)) {
    out[name!] = value!.replace(/&(?:amp|quot|lt|gt|apos);/gu, (entity) => ENTITY[entity]!);
  }
  return out;
};

/**
 * Every printed token of the file in document order, punctuation included, in NFC; ellipsis nodes, deleted words and
 * page-break markers are left out, and a word a marker fell in keeps its letters but no lemma or tag. Where the
 * markers are the edition's lacunae (`lacunae`: "Longinus", whose lost leaves GLAUx marks "G_2F", "G?"), each is
 * printed as "…" instead, as is an empty word whose original is "<>", a lacuna the editor marks (Aesch. PV 550).
 * Where square brackets mark letters the editor restored (`restored`: the papyrus-damaged
 * lines of the Hymn to Demeter, "[τοῦτο]"), not letters he deleted, the word counts as supplied. Throws when a word
 * lies outside a sentence or lacks a form, tag or line.
 */
export function readGlaux(xml: string, { lacunae = false, restored = false }: { lacunae?: boolean; restored?: boolean } = {}): GlauxWord[] {
  const supplied = restored ? /[<[]/u : /</u;
  const words: GlauxWord[] = [];
  let sentence: string | undefined;
  let suppliedSpeaker: string | undefined;
  let seen = 0;
  for (const [token, sentenceAttributes, wordAttributes] of xml.matchAll(TOKEN)) {
    if (sentenceAttributes !== undefined) {
      const a = attributes(sentenceAttributes);
      if (sentence) throw new Error(`GLAUx sentence ${a.id} starts inside sentence ${sentence}`);
      if (!a.id) throw new Error(`GLAUx sentence without id: ${token}`);
      sentence = a.id;
    } else if (wordAttributes !== undefined) {
      seen++;
      if (!sentence) throw new Error(`GLAUx word outside a sentence: ${token}`);
      const a = attributes(wordAttributes);
      if (a.artificial) continue;
      if (a.form === "" && a.form_original?.startsWith("{")) continue; // deleted by the editor: "{καὶ}"
      // In supplied dialogue (Pl. Alc. 115e, 128a, 133c) a cue became a token, with no speaker or just ">"
      // on the following words. The next regular speaker attribute ends the supplement.
      if (a.form?.startsWith("SPEAKER=")) {
        suppliedSpeaker = a.form.slice("SPEAKER=".length);
        continue;
      }
      if (a.speaker && a.speaker !== ">") suppliedSpeaker = undefined;
      if (suppliedSpeaker) a.speaker = suppliedSpeaker;
      if (a.speaker === "NA") delete a.speaker;
      const line = a.line ?? a.div_stephanus_section ?? a.div_section ?? a.div_bekker_page ?? a.div_fragment ?? a.div_chapter;
      const book = a.div_book ? { book: a.div_book } : {};
      if (a.form === "" && a.form_original === "<>" && line) {
        words.push({ at: `${sentence}.${a.id}`, form: "…", lemma: "…", postag: "u--------", relation: "AuxX", line, ...book, ...(a.speaker ? { speaker: a.speaker.normalize("NFC") } : {}) });
        continue;
      }
      if (!a.form || a.postag === undefined || !line) throw new Error(`GLAUx word without form, postag or line: ${token}`);
      if (a.lemma === "G") { // a page break, or a lacuna
        const [before, after] = a.form.split(/G(?:_\d+F|[?\d]*)/u) as [string, string?];
        const at = `${sentence}.${a.id}`;
        const letters = (form: string): GlauxWord[] =>
          /\p{L}/u.test(form) ? [{ at, form: form.normalize("NFC"), lemma: "", postag: "---------", relation: a.relation ?? "", line, ...book }] : [];
        if (!lacunae) words.push(...letters(before + (after ?? "")));
        else words.push(...letters(before), { at, form: "…", lemma: "…", postag: "u--------", relation: "AuxX", line, ...book }, ...letters(after ?? ""));
        continue;
      }
      words.push({
        at: `${sentence}.${a.id}`, form: a.form.normalize("NFC"), lemma: (a.lemma ?? "").normalize("NFC"),
        postag: a.postag, relation: a.relation ?? "", line, ...book, ...(a.form_original && supplied.test(a.form_original) ? { supplied: true } : {}),
        ...(a.speaker ? { speaker: a.speaker.normalize("NFC") } : {}),
      });
    } else {
      sentence = undefined;
    }
  }
  const declared = xml.match(/<word\b/gu)?.length ?? 0;
  if (sentence || seen !== declared) throw new Error(`GLAUx: read ${seen} of ${declared} words`);
  return words;
}
