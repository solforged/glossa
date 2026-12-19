import { describe, expect, test } from "bun:test";
import { parseTranslation } from "./translation";

describe("parseTranslation", () => {
  test("rejects emphasis in the English, which the page prints as plain text", () => {
    expect(() => parseTranslation("## 1\n\nThey clash their *framea*s.", "test")).toThrow("row 1 marks emphasis");
  });

  test("keeps emphasis in notes and the introduction, a speaker's cue, and a lacuna's asterisks", () => {
    const { intro, rows } = parseTranslation(
      "On *primordia*.\n\n## 1\n\n**Creon.** Lost … * * * here.\n\n> The *framea* is a spear.",
      "test",
    );
    expect(intro).toEqual(["On <i>primordia</i>."]);
    expect(rows).toEqual([{ id: "1", paragraphs: [{ text: "Lost … * * * here.", speaker: "Creon" }], notes: ["The <i>framea</i> is a spear."] }]);
  });

  test("rejects duplicate row IDs", () => {
    expect(() => parseTranslation("## 1.1\n\nFirst line.\n\n## 1.1\n\nSecond line.", "work")).toThrow(
      "work: row 1.1 twice",
    );
  });

  test("rejects a note before the first row", () => {
    expect(() => parseTranslation("> Unattached note.\n\n## 1\n\nFirst line.", "work")).toThrow(
      "work: a note before the first row",
    );
  });

  test("rejects rows with no English paragraphs, including note-only rows", () => {
    expect(() => parseTranslation("## 1\n\n## 2\n\nSome English.", "work")).toThrow("work: row 1 has no English");
    expect(() => parseTranslation("## 1\n\n> Note without prose.", "work")).toThrow("work: row 1 has no English");
  });

  test("strips HTML comments, escapes HTML in intro and notes, and joins multiline notes and paragraphs", () => {
    const md = [
      "<!-- markdownlint-disable -->",
      "Intro with A & B < C and *italic*.",
      "",
      "## 2.1",
      "Wrapped first",
      "line of prose.",
      "",
      "> First note line with x < y & z",
      "> continued with *gloss*.",
    ].join("\n");
    const { intro, rows } = parseTranslation(md, "work");
    expect(intro).toEqual(["Intro with A &amp; B &lt; C and <i>italic</i>."]);
    expect(rows).toEqual([
      {
        id: "2.1",
        paragraphs: [{ text: "Wrapped first line of prose." }],
        notes: ["First note line with x &lt; y &amp; z continued with <i>gloss</i>."],
      },
    ]);
  });

  test("rejects malformed headings and empty note lines outside comments", () => {
    expect(() => parseTranslation("# Title\n\n## 1\n\nBody.", "work")).toThrow('work:1: malformed heading "# Title"');
    expect(() => parseTranslation("## 1\n\nBody.\n\n### Subheading", "work")).toThrow('work:5: malformed heading "### Subheading"');
    expect(() => parseTranslation("## 1\n\nBody.\n\n## 2 extra", "work")).toThrow('work:5: malformed heading "## 2 extra"');
    expect(() => parseTranslation("## 1\n\nBody.\n\n>", "work")).toThrow("work:5: empty note line");
    const commented = parseTranslation("<!-- # Title\n>\n-->\n\n## 1\n\nBody.", "work");
    expect(commented.rows).toEqual([{ id: "1", paragraphs: [{ text: "Body." }], notes: [] }]);
  });
});
