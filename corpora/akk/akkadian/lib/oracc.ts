// Reads ORACC's JSON of a text (corpusjson/<id>.json) and keeps of each word what the reader shows: its transliteration,
// normalization, lemma, sense, the cuneiform of the signs on the clay and the logograms among them.

export interface GdlSign {
  utf8?: string;
  /** "missing" where the sign is restored, "damaged" where part of it is preserved. */
  break?: string;
  /** "logo" for a sign that writes a whole word. */
  role?: string;
  /** How a number is made up of signs, "1(geš₂) 1(u) 5(diš)". */
  sexified?: string;
  s?: string;
  delim?: string;
  /** Set for a determinative, which classes the word and is not read out. */
  det?: string;
  group?: GdlSign[];
  seq?: GdlSign[];
}

export interface OraccNode {
  node?: string;
  type?: string;
  label?: string;
  frag?: string;
  f?: { form?: string; norm?: string; cf?: string; gw?: string; sense?: string; pos?: string; gdl: GdlSign[] };
  cdl?: OraccNode[];
}

/** A word: transliteration, normalization, citation form, part of speech, guide word, sense, cuneiform, logograms. */
export type Word = [
  translit: string, norm: string, cf: string, pos: string, gw: string, sense: string, signs: string, logo: string,
];

/** A sentence of the edition: its words, with the label of each line that begins among them ("iii 18"). */
export interface Sentence {
  work: string;
  items: (string | Word)[];
}

/** The signs of a number as the clay has them: "1(geš₂) 1(u) 5(diš)" is 75. */
const NUMERALS: Readonly<Record<string, readonly string[]>> = {
  "diš": ["𒁹", "𒈫", "𒐈", "𒐉", "𒐊", "𒐋", "𒐌", "𒐍", "𒐎"],
  "u": ["𒌋", "𒌋𒌋", "𒌍", "𒐏", "𒐐", "𒐑", "𒐒", "𒐓", "𒐔"],
  "geš₂": ["𒐕", "𒐖", "𒐗", "𒐘", "𒐙", "𒐚", "𒐛", "𒐜", "𒐝"],
  "aš": ["𒀸", "𒀸𒀸", "𒀸𒀸𒀸", "𒀸𒀸𒀸𒀸", "𒐃", "𒐄", "𒐅", "𒐆", "𒐇"],
};

function numeral(sexified: string): string | undefined {
  let out = "";
  for (const part of sexified.split(" ")) {
    const m = /^(\d)\((.+)\)$/u.exec(part);
    const sign = m && NUMERALS[m[2]!]?.[Number(m[1]) - 1];
    if (!sign) return undefined;
    out += sign;
  }
  return out;
}

/** The cuneiform of what is on the clay: a restored sign has none, and an unread one ("x") is left out. */
export function cuneiform(signs: readonly GdlSign[]): string {
  let out = "";
  for (const sign of signs) {
    if (sign.break === "missing") continue;
    if (sign.group) out += cuneiform(sign.group);
    else if (sign.sexified) out += numeral(sign.sexified) ?? sign.utf8 ?? "";
    else if (sign.utf8) out += sign.utf8 === "x" ? "" : sign.utf8;
    else if (sign.seq) out += cuneiform(sign.seq);
  }
  return out;
}

/** The logograms of a word, its determinatives apart: "LUGAL", "EN.ZU". */
export function logograms(signs: readonly GdlSign[]): string {
  let out = "";
  let delim = "";
  const walk = (list: readonly GdlSign[]): void => {
    for (const sign of list) {
      if (sign.det) continue;
      if (sign.group) walk(sign.group);
      else if (sign.seq) walk(sign.seq);
      else if (sign.role === "logo" && sign.s) {
        out += (out ? delim || " " : "") + sign.s;
        delim = sign.delim ?? "";
      }
    }
  };
  walk(signs);
  return out;
}

function* walk(node: OraccNode): Generator<OraccNode> {
  for (const child of node.cdl ?? []) {
    yield child;
    yield* walk(child);
  }
}

/** The sentences of a text, up to the line `before` where only an excerpt is wanted. */
export function sentences(work: string, text: OraccNode, before?: string): Sentence[] {
  const out: Sentence[] = [];
  let current: Sentence | undefined;
  for (const node of walk(text)) {
    if (node.node === "c" && node.type === "sentence") out.push(current = { work, items: [] });
    else if (node.node === "d" && node.type === "line-start") {
      if (node.label === before) break;
      current?.items.push(node.label!);
    } else if (node.node === "l" && node.f) {
      if (!current) throw new Error(`${work}: a word before the first sentence`);
      const { form = "", norm = "", cf = "", pos = "", gw = "", sense = "", gdl } = node.f;
      current.items.push([node.frag ?? form, norm, cf, pos, gw, sense, cuneiform(gdl), logograms(gdl)]);
    }
  }
  return out.filter((sentence) => sentence.items.some((item) => typeof item !== "string"));
}
