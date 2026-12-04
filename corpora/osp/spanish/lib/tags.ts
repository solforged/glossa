// Reads data/tags.tsv, a language model's lemma and grammar for every word of the Cantar (data/ANNOTATION.md): a line
// per verse or paragraph of prose, its key (lib/pidal.ts keyed) and then a field per word. A field is
// "lemma modern UPOS feats": the Old Spanish lemma, the modern Spanish one, a UD word class and UD features ("_" for
// none). A word that joins several (dél, nol, dixol) has a part per word joined by " + ", each "form:lemma modern UPOS
// feats".

export interface TagPart {
  /** The part's form, for a word that joins several. */
  form?: string;
  lemma: string;
  modern: string;
  /** UD morphology as src/lib/morph.ts writes it: "VERB Mood=Ind|Number=Sing", or the UPOS alone. */
  morph: string;
}

const UPOS = new Set(["ADJ", "ADP", "ADV", "AUX", "CCONJ", "DET", "INTJ", "NOUN", "NUM", "PART", "PRON", "PROPN", "SCONJ", "VERB"]);

export function parseTagField(field: string): TagPart[] {
  const parts = field.split(" + ");
  return parts.map((part) => {
    const fields = part.split(" ");
    if (fields.length !== 4 || !UPOS.has(fields[2]!) || !/^(_|\w+=\w+(\|\w+=\w+)*)$/u.test(fields[3]!)) {
      throw new Error(`tags.tsv: malformed analysis "${part}"`);
    }
    let [lemma, modern, upos, feats] = fields as [string, string, string, string];
    let form: string | undefined;
    if (parts.length > 1) {
      const colon = lemma.lastIndexOf(":");
      if (colon <= 0) throw new Error(`tags.tsv: part without its form "${part}"`);
      form = lemma.slice(0, colon);
      lemma = lemma.slice(colon + 1);
    }
    return { ...form === undefined ? {} : { form }, lemma, modern, morph: feats === "_" ? upos : `${upos} ${feats}` };
  });
}

/** Key → the analyses of its words in order. */
export function parseTags(text: string): Map<string, TagPart[][]> {
  const out = new Map<string, TagPart[][]>();
  for (const line of text.split("\n")) {
    if (!line) continue;
    const [key, ...fields] = line.split("\t");
    if (out.has(key!)) throw new Error(`tags.tsv: ${key} twice`);
    out.set(key!, fields.map(parseTagField));
  }
  return out;
}
