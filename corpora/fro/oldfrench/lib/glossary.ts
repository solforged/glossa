// The reader's glossary, one line per lemma of the treebank. data/words.tsv: the lemma, the Old French headword the
// reader shows (empty: the lemma without its homograph number) and what it means in this text. data/names.tsv: the
// name, its spelling in the poem, a short gloss and who or what it is there. data/spellings.tsv: the headword under
// which Wiktionary has the word, where it is not ours.

export interface Entry {
  /** The headword the reader shows. */
  head: string;
  gloss: string;
  /** Who or what a name is. */
  note?: string;
}

export interface Glossary {
  words: ReadonlyMap<string, Entry>;
  names: ReadonlyMap<string, Entry>;
  /** Treebank lemma → Wiktionary's spelling. */
  spellings: ReadonlyMap<string, string>;
}

function rows(source: string, fields: number, file: string): string[][] {
  return source.split("\n").filter(Boolean).map((line) => {
    const row = line.split("\t");
    if (row.length !== fields) throw new Error(`${file}: not ${fields} fields: ${line}`);
    return row;
  });
}

function unique(entries: readonly (readonly [string, Entry])[], file: string): Map<string, Entry> {
  const map = new Map(entries);
  if (map.size !== entries.length) throw new Error(`${file}: a lemma is listed twice`);
  return map;
}

export async function readGlossary(dir: string): Promise<Glossary> {
  const read = (file: string) => Bun.file(`${dir}/${file}`).text();
  return {
    words: unique(rows(await read("words.tsv"), 3, "words.tsv").map(([lemma, head, gloss]) =>
      [lemma!, { head: head || lemma!.replace(/\d+$/u, ""), gloss: gloss! }]), "words.tsv"),
    names: unique(rows(await read("names.tsv"), 4, "names.tsv").map(([lemma, head, gloss, note]) =>
      [lemma!, { head: head!, gloss: gloss!, note: note! }]), "names.tsv"),
    spellings: new Map(rows(await read("spellings.tsv"), 2, "spellings.tsv") as [string, string][]),
  };
}
