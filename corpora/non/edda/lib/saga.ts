// Njáls saga: the text of the Saga Corpus (Stofnun Árna Magnússonar) in its XML, and Sir George Dasent's translation
// of 1861 from Project Gutenberg.

/** A word as the corpus tags it (Icelandic Frequency Dictionary tagset), or a punctuation mark. */
export type SagaToken = { form: string; lemma: string; tag: string } | string;

export interface SagaChapter {
  n: number;
  /** Paragraphs of sentences of tokens. */
  paragraphs: SagaToken[][][];
}

const XML_ENTITY: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const unescapeXml = (s: string): string => s.replace(/&(\w+);/g, (m, name: string) => XML_ENTITY[name] ?? m);

/** The chapters of one saga's file. */
export function parseSagaXml(xml: string): SagaChapter[] {
  const chapters: SagaChapter[] = [];
  const element = /<div2 type="chapter" n="(\d+)">|<p n="\d+">|<s n="\d+">|<w lemma="([^"]*)" type="([^"]*)">([^<]*)<\/w>|<c type="[^"]*">([^<]*)<\/c>/g;
  for (const [match, chapter, lemma, tag, form, mark] of xml.matchAll(element)) {
    if (chapter) chapters.push({ n: Number(chapter), paragraphs: [] });
    else if (match.startsWith("<p ")) chapters.at(-1)!.paragraphs.push([]);
    else if (match.startsWith("<s ")) chapters.at(-1)!.paragraphs.at(-1)!.push([]);
    else {
      const sentence = chapters.at(-1)!.paragraphs.at(-1)!.at(-1)!;
      if (form !== undefined) sentence.push({ form: unescapeXml(form), lemma: unescapeXml(lemma!), tag: tag! });
      else if (mark!.trim()) sentence.push(unescapeXml(mark!));
    }
  }
  return chapters;
}

/** What the translation is aligned by: a sentence, or a whole stanza. */
export interface DasentUnit {
  /** The sentence, or the stanza's lines. */
  lines: string[];
  /** It opens a paragraph of the translation. */
  opens: boolean;
  /** A stanza, which Dasent prints as verse. */
  verse?: true;
}

export interface Dasent {
  units: DasentUnit[];
  /** Footnote texts by number. */
  footnotes: Map<string, string>;
}

/**
 * Where a unit ends: a stop with any closing quote and footnote mark, before a capital or a quote; or a semicolon,
 * Dasent's way of running the saga's short sentences together.
 */
const SENTENCE_END = /(?<=[.!?]["'”’]?(?:\[\d+\])?)\s+(?=["'“‘(]?\p{Lu})|(?<=;["'”’]?(?:\[\d+\])?)\s+/u;

/** Slips in the transcription of Dasent: [as it has them, as printed]. Each is found once. */
const DASENT_SLIPS: readonly (readonly [string | RegExp, string])[] = [
  ["patted their ships asunder", "parted their ships asunder"],
  ["had on a guilded", "had on a gilded"],
  ["Now Ingialld tuns for", "Now Ingialld turns for"],
  // A page of Mord's pleading is typed twice over, the first time breaking off in mid-sentence.
  [/(?<=declare his suit\nfirst\.)\n[\s\S]*?declare his suit first"\./, ""],
];

/** The translation's chapters as one run of sentences and stanzas, and its footnotes. */
export function parseDasent(text: string): Dasent {
  // The transcription types Dasent's dashes as two hyphens.
  const lines = DASENT_SLIPS.reduce((out, [typed, meant]) => {
    const repaired = out.replace(typed, meant);
    if (repaired === out) throw new Error(`Dasent: no "${typed}"; remove the repair`);
    return repaired;
  }, text.replace(/\r/g, "").replace(/--/g, "—")).split("\n");
  const start = lines.indexOf("CHAPTER I.");
  const notes = lines.indexOf("FOOTNOTES:");
  const end = lines.findIndex((line) => line.startsWith("*** END OF"));
  if (start < 0 || notes < start || end < notes) throw new Error("Dasent: the text's chapters or footnotes are missing");
  const units: DasentUnit[] = [];
  const chapters = lines.slice(start, notes).join("\n").split(/^CHAPTER [IVXLC]+\.$/m).slice(1);
  if (chapters.length !== 158) throw new Error(`Dasent: ${chapters.length} chapters`);
  // His chapters 96–101, the change of faith, come before Hoskuld's marriage and death (102–104); the Icelandic
  // edition tells them after.
  chapters.splice(98, 0, ...chapters.splice(95, 6));
  for (const chapter of chapters) {
    // The chapter's title stands first, in capitals.
    const [, ...blocks] = chapter.split(/\n\s*\n/).filter((block) => block.trim());
    for (const block of blocks) {
      if (/^ {2}/.test(block)) {
        units.push({ lines: block.split("\n").map((line) => line.trim()).filter(Boolean), opens: true, verse: true });
        continue;
      }
      const paragraph = block.replace(/\s+/g, " ").trim();
      units.push(...paragraph.split(SENTENCE_END).map((sentence, i) => ({ lines: [sentence], opens: i === 0 })));
    }
  }
  const footnotes = new Map<string, string>();
  const list = lines.slice(notes + 1, end).join("\n");
  for (const [, n, note] of list.matchAll(/\[Footnote (\d+):\s*([\s\S]*?)\]\s*(?=\[Footnote |$)/g)) {
    footnotes.set(n!, note!.replace(/\s+/g, " ").trim());
  }
  return { units, footnotes };
}
