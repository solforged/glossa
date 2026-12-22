import { expect, test } from "bun:test";
import { loadLanguagePack } from "../../../app/src/packs";
import { pack } from "../../../packs/fra";
import { UDPIPE } from "../../../packs/fra/build/udpipe";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { parseConlluUnit } from "../../../scripts/core/conllu";
import { udpipeWords } from "../../../scripts/core/udpipe-reader";
import type { Piece } from "../../../scripts/core/types";
import { linePieces, taggerText } from "./words";

test("loads French by id and BCP 47 code and keeps search looser than lookup", async () => {
  expect(await loadLanguagePack("fra")).toBe(pack);
  expect(await loadLanguagePack("fr")).toBe(pack);
  expect(pack.code).toBe("fr");
  expect(pack.fold("S’APPROPRIER")).toBe("s'approprier");
  expect(pack.fold("CO\u0302TE")).toBe("côte");
  expect(pack.fold("côte")).not.toBe(pack.fold("cote"));
  expect(pack.searchKey("MŒURS D’ÉPOQUE")).toBe("moeurs d'epoque");
});

/** The tagger's answer for a line: its tokens as `form/lemma/UPOS`, a `+` before one joined to the token before it. */
function tagged(line: string, tokens: string) {
  const text = taggerText(line);
  const list = tokens.split(" ").map((token) => {
    const joined = token.startsWith("+");
    const [form, lemma, upos] = (joined ? token.slice(1) : token).split("/") as [string, string, string];
    return { form, lemma, upos, joined };
  });
  const rows = list.map(({ form, lemma, upos }, i) =>
    [i + 1, form, lemma, upos, "_", "_", "_", "_", "_", list[i + 1]?.joined ? "SpaceAfter=No" : "_"].join("\t"));
  const conllu = [`# unit = u`, `# par = 1`, `# sent_id = u-p1-s1`, `# text = ${text}`, ...rows].join("\n");
  return new Map(parseConlluUnit(conllu, "u", UDPIPE).map((p) => [p.text, p.sentences]));
}

const words = udpipeWords({ pack, letters: /[a-zàâäæçéèêëîïôöœùûüÿ]/iu });
const shown = (pieces: Piece[]) => pieces.map((piece) => typeof piece === "string" ? piece : `<${piece[0]}>`).join("");

test("shows the tagger's words over the line itself, leaving note calls and figures plain", () => {
  const line = "Les Galls[12] de 1814.—Iria, ὅρος[13].";
  const table = new AnalysisTable();
  const pieces = linePieces(line, tagged(line,
    "Les/le/DET Galls/Galls/PROPN de/de/ADP 1814/1814/NUM +./././PUNCT —/—/PUNCT Iria/Iria/PROPN +,/,/PUNCT ὅρος/ὅρος/NOUN +./././PUNCT"),
    words, table);
  // The tagger reads the line without its calls, with the dash spaced and in NFC: ὅρος is typed with the oxia ό here.
  expect(shown(pieces)).toBe("<Les> <Galls>[12] <de> 1814.—<Iria>, ὅρος[13].");
  expect(table.list.map(([lemma]) => lemma)).toEqual(["le", "Galls", "de", "Iria"]);
});

test("keeps the edition's letters where the tagger returns NFC, and leaves Roman numerals plain", () => {
  const line = "Charles V, au XIVe siècle : é\u1f79.";
  const pieces = linePieces(line, tagged(line,
    "Charles/Charles/PROPN V/V/PROPN +,/,/PUNCT au/à/ADP XIVe/XIVe/ADJ siècle/siècle/NOUN :/:/PUNCT é\u03cc/éo/NOUN +./././PUNCT"),
    words, new AnalysisTable());
  expect(shown(pieces)).toBe("<Charles> V, <au> XIVe <siècle> : <é\u1f79>.");
});

test("finds a word the tagger joined to the full stop beyond its note call", () => {
  const line = "dans l'exil[303].»";
  const table = new AnalysisTable();
  const pieces = linePieces(line, tagged(line, "dans/dans/ADP l'/le/DET +exil./exil./NOUN +»/»/PUNCT"), words, table);
  expect(shown(pieces)).toBe("<dans> <l'><exil>[303].»");
  expect(table.list.map(([lemma]) => lemma)).toEqual(["dans", "le", "exil"]);
});

test("adds a contextual note only to the word it was written for, and only where asked", () => {
  const line = "la presse de Juillet, la presse des étrangers : ils faisaient la presse";
  const map = tagged(line, "la/le/DET presse/presse/NOUN de/de/ADP Juillet/juillet/NOUN +,/,/PUNCT la/le/DET presse/presse/NOUN "
    + "des/de/ADP étrangers/étranger/NOUN :/:/PUNCT ils/il/PRON faisaient/faire/VERB la/le/DET presse/presse/NOUN");
  const notes = (annotated: boolean) => linePieces(line, map, words, new AnalysisTable(), annotated)
    .flatMap((piece) => typeof piece !== "string" && piece[3] ? [[piece[0], piece[3]]] : []);
  expect(notes(true)).toEqual([["presse", expect.stringContaining("by force")]]);
  expect(notes(false)).toEqual([]);
});

test("refuses a line the vendored tags do not cover", () => {
  expect(() => linePieces("Une autre ligne.", tagged("Une ligne.", "Une/un/DET ligne/ligne/NOUN +./././PUNCT"), words, new AnalysisTable()))
    .toThrow("Line not tagged");
});
