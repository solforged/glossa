import { describe, expect, test } from "bun:test";
import { booksOf, citeOfShared, sharedPlace } from "./versification";

/** The citation in `to` of a verse of `from`. */
const across = (from: string, cite: string, to: string): string | null => {
  const place = sharedPlace(from, cite);
  return place && citeOfShared(to, place);
};

describe("versification", () => {
  test.each([
    // The Lord is my shepherd; the Greek and Latin join Psalms 9 and 10, and 114 and 115, and divide 116 and 147.
    ["tanakh/psalms", "23.1", "vulgate/psalms", "22.1"],
    ["tanakh/psalms", "10.1", "greek-bible/psalms", "9.22"],
    ["tanakh/psalms", "116.10", "vulgate/psalms", "115.1"],
    ["tanakh/psalms", "147.12", "greek-bible/psalms", "147.1"],
    ["tanakh/psalms", "150.6", "vulgate/psalms", "150.6"],
    // Chapters that begin a few verses apart.
    ["tanakh/genesis", "32.1", "vulgate/genesis", "31.55"],
    ["tanakh/joel", "3.1", "vulgate/joel", "2.28"],
    ["tanakh/joel", "4.10", "vulgate/joel", "3.10"],
    ["tanakh/malachi", "3.23", "vulgate/malachi", "4.5"],
    ["vulgate/mark", "8.39", "greek-bible/mark", "9.1"],
    ["gothic/mark", "9.2", "vulgate/mark", "9.1"],
    // The oracles on the nations stand elsewhere in the Greek Jeremiah, and two vineyard chapters change places in Kings.
    ["tanakh/jeremiah", "31.31", "greek-bible/jeremiah", "38.31"],
    ["tanakh/jeremiah", "49.7", "greek-bible/jeremiah", "30.1"],
    ["tanakh/1-kings", "21.1", "greek-bible/3-kingdoms", "20.1"],
    // Books bound or named otherwise.
    ["tanakh/nehemiah", "1.1", "greek-bible/2-esdras", "11.1"],
    ["greek-bible/2-esdras", "10.1", "vulgate/ezra", "10.1"],
    ["vulgate/daniel", "13.1", "greek-bible/susanna-theodotion", "1.1"],
    ["vulgate/daniel", "14.2", "greek-bible/bel-theodotion", "1.3"],
    ["vulgate/daniel", "3.52", "greek-bible/daniel-theodotion", "3.52"],
    ["greek-bible/revelation", "13.1", "vulgate/apocalypse", "12.18"],
  ])("%s %s is %s %s, and back", (from, cite, to, expected) => {
    expect(across(from, cite, to)).toBe(expected);
    expect(across(to, expected, from)).toBe(cite);
  });

  test("a verse that holds two of another edition's answers for both", () => {
    expect(across("greek-bible/mark", "4.40", "vulgate/mark")).toBe("4.40");
    expect(across("greek-bible/mark", "4.41", "vulgate/mark")).toBe("4.40");
    expect(across("greek-bible/matthew", "17.15", "vulgate/matthew")).toBe("17.14");
    expect(across("greek-bible/matthew", "17.16", "vulgate/matthew")).toBe("17.15");
  });

  test("verses only one edition has lead nowhere, and a rewritten book only to the chapter", () => {
    expect(across("greek-bible/psalms", "151.1", "tanakh/psalms")).toBeNull();
    expect(across("vulgate/daniel", "3.52", "tanakh/daniel")).toBeNull();
    expect(across("greek-bible/esther", "1.1a", "tanakh/esther")).toBeNull();
    expect(across("tanakh/mark", "1.1", "vulgate/luke")).toBeNull();
    expect(across("greek-bible/judith", "13.8", "vulgate/judith")).toBe("13");
  });
});
