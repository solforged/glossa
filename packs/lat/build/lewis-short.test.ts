import { expect, test } from "bun:test";
import { parseLewisShort } from "./lewis-short";

const glossOf = (key: string, body: string): string => {
  const { entries } = parseLewisShort(`<div><entryFree id="${key}" key="${key}" type="main">${body}</entryFree></div>`, () => true);
  return entries[0]!.gloss;
};

test("the lexicon gloss of a Lewis & Short entry is its first translation, not the forms printed in italics before it", () => {
  // deus: the sense opens with the forms of the vocative and the plural.
  expect(glossOf("deus", `<orth extent="full" lang="la">dĕus</orth>, <itype>i</itype>, <gen>m.</gen> <sense id="n1" n="I" level="1">` +
    `<hi rend="ital">voc. sing.</hi> deus, Vulg. Psa. 22, 3 al.; <hi rend="ital">nom. plur.</hi> is di and dei: <hi rend="ital">a god, a deity</hi>, Cic.</sense>`))
    .toBe("a god, a deity");
  // fero: the translations are the italics after the perfect tenses.
  expect(glossOf("fero", `<orth extent="full" lang="la">fĕro</orth>, <itype>ferre</itype>, <pos>v. a.</pos> <sense id="n1" n="I" level="1">` +
    `<hi rend="ital">tempp. perff.</hi>: tetuli, Plaut. Am. 2, 2, 84; <hi rend="ital">Supine</hi>, <hi rend="ital">to bear</hi>, <hi rend="ital">carry</hi></sense>`))
    .toBe("to bear, carry");
  // audācia: a Latin word divides the two italic phrases of the translation.
  expect(glossOf("audacia", `<orth extent="full" lang="la">audācĭa</orth>, <itype>ae</itype>, <gen>f.</gen> <sense id="n1" n="I" level="1">` +
    `<hi rend="ital">the quality of being</hi> audax, <hi rend="ital">boldness</hi>, in a good, but oftener in a bad sense</sense>`))
    .toBe("the quality of being audax, boldness");
});

test("an entry that only sends the reader elsewhere has no lexicon gloss, and a later sense can supply one", () => {
  expect(glossOf("fio", `<orth extent="full" lang="la">fīo</orth>, <itype>fĭĕri</itype>, <sense id="n1" n="I" level="1">v. facio <hi rend="ital">init.</hi></sense>`)).toBe("");
  expect(glossOf("facio", `<orth extent="full" lang="la">făcĭo</orth>, <itype>fēci</itype>, <pos>v. a.</pos> ` +
    `<sense id="n1" n="I" level="1"><hi rend="ital">pass.</hi>: fīo, factus; <hi rend="ital">imper.</hi> fac</sense>` +
    `<sense id="n2" n="A" level="3"><hi rend="ital">to make</hi>, <hi rend="ital">do</hi>: ut faber facit</sense>`)).toBe("to make, do");
});
