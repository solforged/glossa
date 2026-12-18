import { describe, expect, test } from "bun:test";
import { cleanParagraphText, parseFb2Chapter, parseFb2Essay } from "./fb2";

describe("Bogdanov FB2 parser", () => {
  test("cleans editorial asterisks, missing ellipsis spacing and non-breaking hyphens", () => {
    expect(cleanParagraphText("эмпириокритицизм* в Эрнсте Махе*")).toBe("эмпириокритицизм в Эрнсте Махе");
    expect(cleanParagraphText("эмоциональные…Собственно")).toBe("эмоциональные… Собственно");
    expect(cleanParagraphText("каких\u2011то")).toBe("каких-то");
  });

  test("extracts essay subtitle, sections, paragraphs, and stripped footnote links", () => {
    const xml = `<?xml version="1.0" encoding="utf-8"?>
<FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0" xmlns:l="http://www.w3.org/1999/xlink">
  <body>
    <section>
      <title><p>Книга первая</p></title>
      <section>
        <title><p>Идеал познания</p></title>
        <subtitle>(Эмпириомонизм физического и психического)</subtitle>
        <p>Наш век есть век критики.</p>
        <subtitle>I</subtitle>
        <p>Эмпириокритицизм* — форма позитивизма.<a l:href="#n_1" type="note">[1]</a></p>
      </section>
    </section>
  </body>
  <body name="notes">
    <section id="n_1"><p>Термин принадлежит Авенариусу.</p></section>
  </body>
</FictionBook>`;
    const essay = parseFb2Essay(xml, "Идеал познания");
    expect(essay.subtitle).toBe("Эмпириомонизм физического и психического");
    expect(essay.sections.map((s) => s.key)).toEqual(["intro", "1"]);
    expect(essay.sections[0]!.paragraphs).toEqual([{ n: 1, text: "Наш век есть век критики.", noteIds: [] }]);
    expect(essay.sections[1]!.heading).toBe("I");
    expect(essay.sections[1]!.paragraphs).toEqual([
      { n: 2, text: "Эмпириокритицизм — форма позитивизма.", noteIds: ["n_1"] },
    ]);
    expect(essay.notes.get("n_1")).toBe("Термин принадлежит Авенариусу.");
  });

  const book = (essay: string) => `<?xml version="1.0" encoding="utf-8"?>
<FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0" xmlns:l="http://www.w3.org/1999/xlink">
  <body><section><title><p>Книга вторая</p></title><section><title><p>Подбор</p></title>${essay}</section></section></body>
</FictionBook>`;

  test("numbers paragraphs through an essay's parts, each part's title opening its first section", () => {
    const essay = parseFb2Essay(book(`
      <section><subtitle>(Эмпириомонизм в учении о психике)</subtitle></section>
      <section><title><p>А. Основы метода</p></title>
        <section><title><p>1. Схема</p></title><subtitle>I</subtitle><p>Первый.</p><subtitle>XI</subtitle><p>Второй.</p></section>
      </section>
      <section><title><p>В. Применения</p></title><p>Третий.</p>
        <cite><p>«Zitat.»</p><p>Fortsetzung.</p></cite><subtitle>* * *</subtitle><p>Шестой.</p></section>`), "Подбор");
    expect(essay.subtitle).toBe("Эмпириомонизм в учении о психике");
    expect(essay.sections.map((s) => [s.key, s.parts, s.heading, s.paragraphs.map((p) => p.n)])).toEqual([
      ["a1-1", ["А. Основы метода", "1. Схема"], "I", [1]],
      ["a1-11", [], "XI", [2]],
      ["b-intro", ["В. Применения"], undefined, [3, 4, 5]],
      ["b-end", [], "* * *", [6]],
    ]);
  });

  test("refuses an essay, part or numeral without text, and elements it cannot show", () => {
    expect(() => parseFb2Essay(book("<section><title><p>А. Пусто</p></title></section>"), "Подбор")).toThrow("part titles without text");
    expect(() => parseFb2Essay(book("<p>Текст.</p><subtitle>II</subtitle>"), "Подбор")).toThrow("section 2 has no text");
    expect(() => parseFb2Essay(book("<p>Текст.</p><poem><stanza><v>Стих</v></stanza></poem>"), "Подбор")).toThrow("unsupported <poem>");
    expect(() => parseFb2Essay(book("<section><title><p>Без метки</p></title><p>Текст.</p></section>"), "Подбор")).toThrow("has no mark");
  });

  const tektology = (inner: string, title ="<p>Глава 3. Основные</p><p>механизмы</p>") => `<?xml version="1.0" encoding="utf-8"?>
<FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0" xmlns:l="http://www.w3.org/1999/xlink">
  <body>
    <section><title><p>Том 1</p></title>
      <section><title>${title}</title>${inner}</section>
    </section>
  </body>
  <body name="notes">
    <section id="n_5"><title><p>5</p></title><p>Примечание автора<a l:href="#c_2"><sup>{2}</sup></a>.</p></section>
  </body>
  <binary id="img_0.png" content-type="image/png">iVBO
  Rw==</binary>
</FictionBook>`;

  test("cuts a chapter at its innermost sections, numbering paragraphs through the chapter", () => {
    const chapter = parseFb2Chapter(tektology(`
      <section><title><p>А. Механизм формирующий</p></title>
        <section><title><p>§ 1. Конъюгация</p></title>
          <p>Первый.<a l:href="#n_5" type="note">[5]</a></p>
          <subtitle>1.</subtitle><empty-line/>
          <p>Второй<a l:href="#c_1"><sup>{1}</sup></a>.</p>
        </section>
        <section><title><p>§ 2. Цепная связь</p></title><p>Третий.</p></section>
      </section>`), "Глава 3.");
    expect(chapter.title).toEqual(["Глава 3. Основные", "механизмы"]);
    expect(chapter.parts).toEqual([
      [
        { kind: "head", text: "А. Механизм формирующий" },
        { kind: "head", text: "§ 1. Конъюгация" },
        { kind: "par", n: 1, text: "Первый.", noteIds: ["n_5"] },
        { kind: "head", text: "1." },
        { kind: "par", n: 2, text: "Второй.", noteIds: ["c_1"] },
      ],
      [{ kind: "head", text: "§ 2. Цепная связь" }, { kind: "par", n: 3, text: "Третий.", noteIds: [] }],
    ]);
    expect(chapter.notes.get("n_5")).toBe("Примечание автора.");
  });

  test("links a note on the title from the first paragraph, ahead of its own notes", () => {
    const chapter = parseFb2Chapter(
      tektology(`<p>Первый.<a l:href="#n_6">[6]</a></p><p>Второй.</p>`, `<p>1. Труд<a l:href="#n_5" type="note">[5]</a></p>`),
      "1. Труд",
    );
    expect(chapter.title).toEqual(["1. Труд"]);
    expect(chapter.parts).toEqual([[
      { kind: "par", n: 1, text: "Первый.", noteIds: ["n_5", "n_6"] },
      { kind: "par", n: 2, text: "Второй.", noteIds: [] },
    ]]);
  });

  test("starts a part at each § subtitle and reads a poem as one paragraph", () => {
    const chapter = parseFb2Chapter(tektology(`
      <subtitle>§ 1. Закон</subtitle><p>Формула Гете:</p>
      <poem><stanza><v>«Нелепым разумное стало, </v><v>И благо во зло обратилось».<a l:href="#n_5">[5]</a></v></stanza></poem>
      <subtitle>§ 2. Далее</subtitle><p>Текст.</p>`), "Глава 3.");
    expect(chapter.parts).toEqual([
      [
        { kind: "head", text: "§ 1. Закон" },
        { kind: "par", n: 1, text: "Формула Гете:", noteIds: [] },
        { kind: "par", n: 2, text: "«Нелепым разумное стало, / И благо во зло обратилось».", noteIds: ["n_5"] },
      ],
      [{ kind: "head", text: "§ 2. Далее" }, { kind: "par", n: 3, text: "Текст.", noteIds: [] }],
    ]);
  });

  test("reads an image, alone in a paragraph, as a figure with its binary as a data URI", () => {
    const chapter = parseFb2Chapter(tektology(`<p>Вид:</p><p><image l:href="#img_0.png"/></p><p>Далее.</p>`), "Глава 3.");
    expect(chapter.parts).toEqual([[
      { kind: "par", n: 1, text: "Вид:", noteIds: [] },
      { kind: "figure", src: "data:image/png;base64,iVBORw==" },
      { kind: "par", n: 2, text: "Далее.", noteIds: [] },
    ]]);
  });

  test("refuses what the reader cannot show yet", () => {
    expect(() => parseFb2Chapter(tektology("<p>Текст.</p><table><tr><td>1</td></tr></table>"), "Глава 3."))
      .toThrow("unsupported <table>");
  });
});
