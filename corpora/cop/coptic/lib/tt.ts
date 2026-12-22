// Coptic Scriptorium's TreeTagger files: an element's tag to a line, the written words (bound groups, orig_group) holding
// their parts (orig, norm), inside the verses and chapters they belong to. Morphological features come from the same
// document's CoNLL-U, whose words are the same, in the same order.

export interface Part {
  /** The part as written. */
  form: string;
  /** Its normalized lemma. */
  lemma: string;
  /** Coptic Scriptorium's part-of-speech tag, e.g. "APST". */
  tag: string;
}

export interface Group {
  /** Chapter (the saying, in Thomas) and verse; each as the file numbers them. */
  chapter: string;
  verse: string;
  /** The written word. */
  form: string;
  parts: Part[];
}

const unxml = (text: string): string =>
  text.replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/&quot;/gu, '"').replace(/&apos;/gu, "'").replace(/&amp;/gu, "&");

const attribute = (line: string, name: string): string => {
  const value = new RegExp(` ${name}="([^"]*)"`, "u").exec(line)?.[1];
  if (value === undefined) throw new Error(`No ${name} in ${line}`);
  // Thomas 57 ends a written word with a run of spaces; the letter the scribe inserted in 76 carries a stray Latin "b".
  return unxml(value).trim().replace("\\bⲉ/", "\\ⲉ/");
};

/** The written words of a file, in order. A file of one chapter may leave it unmarked: give it as `chapter`. */
export function parseTt(text: string, chapter = ""): Group[] {
  const groups: Group[] = [];
  let verse = "";
  let group: Group | undefined;
  let form = "";
  for (const line of text.split("\n")) {
    if (line.startsWith("<chapter_n ")) chapter = attribute(line, "chapter_n");
    else if (line.startsWith("<verse_n ")) verse = attribute(line, "verse_n");
    else if (line.startsWith("<orig_group ")) group = { chapter, verse, form: attribute(line, "orig_group"), parts: [] };
    else if (line.startsWith("<orig ")) form = attribute(line, "orig");
    else if (line.startsWith("<norm ")) {
      if (!group) throw new Error(`A word outside any group: ${line}`);
      group.parts.push({ form, lemma: attribute(line, "lemma"), tag: attribute(line, "pos") });
    } else if (line === "</orig_group>") {
      if (!group?.parts.length || !group.chapter || !group.verse) throw new Error(`An empty or unplaced group ${group?.form}`);
      groups.push(group);
      group = undefined;
    }
  }
  return groups;
}

export interface Features {
  lemma: string;
  upos: string;
  /** UD features, or "". */
  feats: string;
}

/** The words of a CoNLL-U file in order (the lines of the bound groups that hold them are left out). */
export function parseConllu(text: string): Features[] {
  const words: Features[] = [];
  for (const line of text.split("\n")) {
    const columns = line.split("\t");
    if (!/^\d+$/u.test(columns[0] ?? "")) continue;
    const [, , lemma, upos, , feats] = columns as [string, string, string, string, string, string];
    words.push({ lemma, upos, feats: feats === "_" ? "" : feats });
  }
  return words;
}
