import { describe, expect, test } from "bun:test";
import { encodeTokenStream } from "../../src/lib/pack-codec";
import {
  encodeQuote,
  findOpening,
  findQuote,
  findSide,
  letterText,
  parseQuote,
  quoteAnchor,
  quoteHolds,
  rowOpening,
  translationText,
  type Anchor,
  type AnchorRow,
} from "./anchors";

function row(cite: string, srcText: string, words = /[\p{L}\p{M}]+/gu): AnchorRow {
  const tokens = [...srcText.matchAll(words)].map((m) => ({ start: m.index, length: m[0].length, analyses: [1], flags: 0 }));
  return { cite, text: srcText, tokBlob: encodeTokenStream(tokens) };
}
const word = (cite: string, tok: number): Anchor => ({ startCite: cite, startTok: tok, endCite: cite, endTok: tok });

const OLD = [
  row("1", "Once Mencius came before the king of Liang. The king said, Sir, you have come far."),
  row("2", "Mencius answered, Why must the king speak of profit? The king said nothing to this."),
  row("3", "On another day the king stood by a pond and looked at the geese and the deer."),
];
/** The same text under other numbers, with the second row cut in two. */
const NEW = [
  row("1.1", OLD[0]!.text),
  row("1.2", "Mencius answered, Why must the king speak of profit?"),
  row("1.3", "The king said nothing to this."),
  row("2.1", OLD[2]!.text),
];

describe("anchors", () => {
  test("a phrase saved across a half-line divider keeps its place where a text has a wide space there instead", () => {
    const old = [row("1", "De los sos ojos ... tan fuertemientre llorando"), row("2", "tornava la cabeça ... i estávalos catando")];
    const now = old.map((r) => row(r.cite, r.text.replace(" ... ", "\u2003")));
    const at: Anchor = { startCite: "1", startTok: 3, endCite: "2", endTok: 1 };
    const quote = quoteAnchor(old, at)!;
    expect(quote.exact).toBe("ojos ... tan fuertemientre llorando\ntornava la");
    expect(quoteHolds(now, at, quote)).toBe(true);
    expect(findQuote(letterText(now), quote)).toEqual(at);
  });
  test("a phrase is found again in a text cut into other rows, and holds only where it is", () => {
    const old: Anchor = { startCite: "2", startTok: 9, endCite: "2", endTok: 12 };
    const quote = quoteAnchor(OLD, old)!;
    expect(quote.exact).toBe("The king said nothing");
    expect(quoteHolds(OLD, old, quote)).toBe(true);
    expect(parseQuote(encodeQuote(quote))).toEqual(quote);
    const found = findQuote(letterText(NEW), quote);
    expect(found).toEqual({ startCite: "1.3", startTok: 0, endCite: "1.3", endTok: 3 });
    expect(quoteAnchor(NEW, found!)!.exact).toBe("The king said nothing");
  });

  test("a common word goes back to its own place, not to another where the same word stands", () => {
    // "king" is the sixth word of rows 1 and 2, so index and spelling alone would accept the wrong row.
    const quote = quoteAnchor(OLD, word("2", 5))!;
    expect(quote.exact).toBe("king");
    const renumbered = [row("2", OLD[0]!.text), row("3", OLD[1]!.text)];
    expect(quoteAnchor(renumbered, word("2", 5))!.exact).toBe("king");
    expect(quoteHolds(renumbered, word("2", 5), quote)).toBe(false);
    expect(findQuote(letterText(renumbered), quote)).toEqual(word("3", 5));
    expect(quoteHolds(renumbered, word("3", 5), quote)).toBe(true);
  });

  test("equal candidates and vanished words are left unplaced", () => {
    const refrain = [row("1", "sing goddess the wrath"), row("2", "sing goddess the wrath")];
    const quote = { before: "", exact: "goddess", after: "" };
    expect(findQuote(letterText(refrain), quote)).toBeNull();
    const gone = quoteAnchor(OLD, word("3", 6))!;
    expect(findQuote(letterText(OLD.slice(0, 2)), gone)).toBeNull();
  });

  test("a word whose spelling was corrected is found between what surrounds it", () => {
    const damaged = [row("1.1", "agnim īīḷe purohitaṃ yajñasya devam ṛtvijam")];
    const fixed = [row("1.1", "agnim īḷe purohitaṃ yajñasya devam ṛtvijam")];
    const quote = quoteAnchor([row("0", "atha prathamaṃ maṇḍalam"), ...damaged], word("1.1", 1))!;
    expect(findQuote(letterText([row("0", "atha prathamaṃ maṇḍalam"), ...fixed]), quote)).toEqual(word("1.1", 1));
  });

  test("a phrase on a translation counts words without note calls and follows them into other rows", () => {
    const side = (cite: string, stored: string): AnchorRow => ({ cite, text: translationText(stored) });
    const old = [side("1", "Sing the wrath¹ of Achilles, [2] goddess, | the ruinous wrath.")];
    const at: Anchor = { startCite: "1", startTok: 2, endCite: "1", endTok: 5 };
    const quote = quoteAnchor(old, at)!;
    expect(quote.exact).toBe("wrath of Achilles, goddess");
    const moved = [side("1.1", "An invocation."), side("1.2", "Sing the wrath of Achilles, goddess, the ruinous wrath.")];
    expect(quoteHolds(moved, at, quote)).toBe(false);
    expect(findQuote(letterText(moved), quote)).toEqual({ startCite: "1.2", startTok: 2, endCite: "1.2", endTok: 5 });
  });

  test("a phrase that lost its side is put back on the one translation that has its words", () => {
    const side = (id: string, ...stored: string[]) => {
      const rows: AnchorRow[] = stored.map((text, i) => ({ cite: `${i + 1}`, text: translationText(text) }));
      return { id, around: rows, whole: () => letterText(rows) };
    };
    const at: Anchor = { startCite: "1", startTok: 1, endCite: "1", endTok: 2 };
    const english = side("en", "The wrath sing, goddess.");
    const quote = quoteAnchor(english.around, at)!;
    const french = side("fr", "Chante, déesse, la colère.");
    expect(findSide([french, english], at, quote)).toEqual({ side: "en", at });
    // Moved to another row by a rebuild, it is still found; on two translations alike, it is not guessed.
    const moved = side("en", "An invocation.", "The wrath sing, goddess.");
    expect(findSide([french, moved], at, quote)).toEqual({ side: "en", at: { ...at, startCite: "2", endCite: "2" } });
    expect(findSide([english, side("en2", "The wrath sing, goddess.")], at, quote)).toBeNull();
  });

  test("letters outside the basic plane keep their token", () => {
    const old = [row("6:9", "𐌰𐍄𐍄𐌰 𐌿𐌽𐍃𐌰𐍂 𐌸𐌿 𐌹𐌽 𐌷𐌹𐌼𐌹𐌽𐌰𐌼")];
    const quote = quoteAnchor(old, word("6:9", 1))!;
    expect(findQuote(letterText([row("6:8", "𐌽𐌹 𐌲𐌰𐌻𐌴𐌹𐌺𐍉𐌸"), row("6:9a", "𐌰𐍄𐍄𐌰 𐌿𐌽𐍃𐌰𐍂 𐌸𐌿"), row("6:9b", "𐌹𐌽 𐌷𐌹𐌼𐌹𐌽𐌰𐌼")]), quote))
      .toEqual(word("6:9a", 1));
  });

  test("a bookmark follows the opening of its row, unless that opening is no longer unique", () => {
    expect(findOpening(letterText(NEW), rowOpening(OLD[2]!.text))?.cite).toBe("2.1");
    expect(findOpening(letterText([...NEW, row("9", OLD[2]!.text)]), rowOpening(OLD[2]!.text))).toBeNull();
  });
});
