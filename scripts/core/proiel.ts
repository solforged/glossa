// Reads treebanks in PROIEL XML (schema 2.1), as Syntacticus publishes them: ISWOC's Old English, PROIEL's Gothic
// Bible and Codex Marianus. A text is divisions of sentences of tokens. A token has its form as printed, lemma, part
// of speech, ten-character morphology, dependency relation, what is printed before and after it (presentation-before,
// presentation-after; a sentence's presentation-after follows its last token), its citation, and the id of the token it translates in the aligned text (the Greek New
// Testament for the Gothic and Old Church Slavonic Gospels). Tokens without a form are the treebank's empty (elided)
// elements and are dropped. The parser throws on anything it does not expect.
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import type { Piece } from "./types";

export interface ProielToken {
  id: string;
  form: string;
  lemma: string;
  /** PROIEL part-of-speech tag, e.g. "Nb". */
  pos: string;
  morphology: string;
  relation: string;
  /** What is printed before the token (a lacuna's "...", the hyphen of a Gothic clitic); null for nothing. */
  before: string | null;
  /** Punctuation and space after the token; null for nothing. */
  after: string | null;
  /** The token's citation-part: a chapter number in Apollonius ("12"), "MARK 4.17" in a Gospel. */
  citation: string;
  /** Id of the token in the aligned source that this one translates, when the treebank aligns it. */
  alignment?: string;
}

export interface ProielSentence {
  id: string;
  tokens: ProielToken[];
}

export interface ProielDivision {
  title: string;
  sentences: ProielSentence[];
}

export interface ProielText {
  id: string;
  /** ISO 639-3 code of the text's language, e.g. "chu". */
  language: string;
  title: string;
  license: string;
  licenseUrl: string;
  divisions: ProielDivision[];
  /** Ids of the tokens whose form began with a space, which is moved before the token (see parseProiel). */
  repairs: string[];
}

const children = (node: Node): Element[] =>
  (Array.from(node.childNodes as unknown as ArrayLike<Node>)).filter((child): child is Element => child.nodeType === 1);

function attribute(element: Element, name: string): string {
  const value = element.getAttribute(name);
  if (value === null || value === "") throw new Error(`PROIEL <${element.tagName}> lacks ${name}: ${element.toString().slice(0, 160)}`);
  return value;
}

const text = (element: Element, tag: string): string => {
  const found = children(element).filter((child) => child.tagName === tag);
  if (found.length !== 1) throw new Error(`PROIEL source has ${found.length} <${tag}> elements`);
  return (found[0]!.textContent ?? "").trim();
};

/**
 * Parses a PROIEL export whose sentences are all reviewed. A form that begins with a space the token before does not
 * print (ISWOC prints Mark 9.46 as "swylt" and " ne") has the space moved before it, and its id is listed in `repairs`;
 * any other space around a form throws.
 */
export function parseProiel(xml: string): ProielText {
  const doc = new DOMParser({
    onError: (level, message) => {
      throw new Error(`PROIEL XML ${level}: ${message}`);
    },
  }).parseFromString(xml, "text/xml");
  const root = doc.documentElement;
  if (!root || root.tagName !== "proiel" || root.getAttribute("schema-version") !== "2.1") {
    throw new Error("Not a PROIEL schema 2.1 export");
  }
  const sources = children(root).filter((child) => child.tagName === "source");
  if (sources.length !== 1) throw new Error(`Expected one <source>, found ${sources.length}`);
  const source = sources[0]!;
  const divisions: ProielDivision[] = [];
  const repairs: string[] = [];
  for (const div of children(source).filter((child) => child.tagName === "div")) {
    const sentences: ProielSentence[] = [];
    for (const sentence of children(div).filter((child) => child.tagName === "sentence")) {
      if (sentence.getAttribute("status") !== "reviewed") {
        throw new Error(`PROIEL sentence ${sentence.getAttribute("id")} is not reviewed`);
      }
      const tokens: ProielToken[] = [];
      for (const token of children(sentence).filter((child) => child.tagName === "token")) {
        if (token.getAttribute("empty-token-sort")) {
          if (token.getAttribute("form")) throw new Error(`Empty token ${token.getAttribute("id")} has a form`);
          continue;
        }
        const id = attribute(token, "id");
        let form = attribute(token, "form");
        let before = token.getAttribute("presentation-before");
        if (form !== form.trim()) {
          const previous = tokens.at(-1);
          if (form !== ` ${form.trim()}` || before !== null || previous?.after !== null) {
            throw new Error(`PROIEL token ${id} has the form "${form}" with surrounding space`);
          }
          repairs.push(id);
          before = " ";
          form = form.trim();
        }
        const alignment = token.getAttribute("alignment-id");
        tokens.push({
          id, form, lemma: attribute(token, "lemma"), pos: attribute(token, "part-of-speech"),
          morphology: attribute(token, "morphology"), relation: attribute(token, "relation"),
          before, after: token.getAttribute("presentation-after"), citation: attribute(token, "citation-part"),
          ...(alignment ? { alignment } : {}),
        });
      }
      // What the sentence prints after it (the space before the next) follows its last token.
      const after = sentence.getAttribute("presentation-after");
      const last = tokens.at(-1);
      if (after && last) last.after = (last.after ?? "") + after;
      sentences.push({ id: attribute(sentence, "id"), tokens });
    }
    divisions.push({ title: text(div, "title"), sentences });
  }
  return {
    id: attribute(source, "id"), language: attribute(source, "language"), title: text(source, "title"),
    license: text(source, "license"), licenseUrl: text(source, "license-url"), divisions, repairs,
  };
}

/**
 * Two tokens are one written word when nothing but a hyphen is printed between them: ne + wæs written næs in Old
 * English, sijai-þ-þan (wisan + -uh + þan) in the Gothic.
 */
const JOINS: ReadonlySet<string> = new Set(["", "-"]);

/**
 * The transcriptions' doubled commas and spaces and their spaces before a stop are not the text's; a lacuna's "..."
 * keeps its space.
 */
const tidy = (between: string): string =>
  between.replace(/,(?: *,)+/gu, ",").replace(/ +(?=[,;:]|\.(?!\.))/gu, "").replace(/ {2,}/gu, " ");

/**
 * A run of tokens as a line of pieces: each written word with one analysis per token (`analyze` gets the token's own
 * form as its segment when the written word holds several), and what is printed between words. Space at the line's
 * start and end is dropped, as lines are separated by the page. `joined` counts the written words of several tokens.
 */
export function proielPieces(tokens: readonly ProielToken[], analyze: (token: ProielToken, segment?: string) => number,
  counts?: { joined: number }): Piece[] {
  const out: Piece[] = [];
  const between = (i: number) => (tokens[i]?.after ?? "") + (tokens[i + 1]?.before ?? "");
  if (tokens[0]?.before) out.push(tokens[0].before);
  let i = 0;
  while (i < tokens.length) {
    const group = [tokens[i]!];
    let surface = tokens[i]!.form;
    while (i + 1 < tokens.length && JOINS.has(between(i))) {
      surface += between(i) + tokens[i + 1]!.form;
      group.push(tokens[++i]!);
    }
    if (group.length > 1 && counts) counts.joined++;
    out.push([surface, group.map((token) => analyze(token, group.length > 1 ? token.form : undefined))]);
    const after = tidy(i + 1 < tokens.length ? between(i) : (tokens[i]!.after ?? ""));
    if (after) out.push(after);
    i++;
  }
  const first = out[0];
  if (typeof first === "string") {
    if (first.trimStart()) out[0] = first.trimStart();
    else out.shift();
  }
  const last = out.at(-1);
  if (typeof last === "string") {
    if (last.trimEnd()) out[out.length - 1] = last.trimEnd();
    else out.pop();
  }
  return out;
}
