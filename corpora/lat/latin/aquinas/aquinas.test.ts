import { expect, test } from "bun:test";
import { laslaMorph } from "../../../../packs/lat/build/morph";
import { describeMorph } from "../../../../packs/lat/morph";
import { morphCells } from "../../../../packs/lat/paradigm";
import { resolveCite } from "../../../../src/lib/cite";
import { gentilesChapters, theologyQuestion } from "./edition";
import { aquinas } from "./site";
import { attestedForms, matchGentiles, readTreebank } from "./treebank";

const table = (content: string) => `<table cellpadding="12">${content}</table>`;
const pair = (la: string, en: string) => `<tr><td>${la}</td><td>${en}</td></tr>`;

test("Summa question, article, and row anchors come from the paired edition", () => {
  const html = `<a name="FPQ2OUTP1"></a><h3>The existence of God</h3>${table(
    pair("Primo, utrum sit demonstrabile.", "Whether it is demonstrable?") +
    '<tr><td colspan="2">In treating of God there will be a threefold division.</td></tr>',
  )}<a name="FPQ2A1THEP1"></a><h3>Whether the existence of God is self-evident?</h3>${table(
    pair("Ad primum sic proceditur.", "Objection 1:") + pair("Sed contra.", "On the contrary,"),
  )}`;
  expect(theologyQuestion(html, "FP", 2)).toEqual([
    { id: "2.0.0", kind: "head", la: "Quaestio 2", en: "Q. 2: The existence of God", contents: { num: "2", text: "The existence of God" } },
    { id: "2.0.1", kind: "prose", la: "Primo, utrum sit demonstrabile.", en: "Whether it is demonstrable? In treating of God there will be a threefold division." },
    {
      id: "2.1.0", kind: "head", la: "Articulus 1: Utrum sit demonstrabile",
      en: "Q. 2, art. 1: Whether the existence of God is self-evident?",
      contents: { num: "1", text: "Whether the existence of God is self-evident?", depth: 1 },
    },
    { id: "2.1.1", kind: "prose", la: "Ad primum sic proceditur.", en: "Objection 1:", label: "Objection 1" },
    { id: "2.1.2", kind: "prose", la: "Sed contra.", en: "On the contrary,", label: "On the contrary" },
  ]);
  expect(() => theologyQuestion(html.replace("FPQ2A1THEP1", "FPQ2A2THEP1"), "FP", 2)).toThrow("Expected FPQ2A1THEP1");
});

test("Contra Gentiles keeps headings and restores a chapter embedded in a table", () => {
  const html = table(pair("Caput 51", "Chapter 51") + pair("Titulus", "Title") +
    pair("Deo intellectus.", "Understanding belongs to God.") +
    pair("Ex eisdem etiam apparet.", "[8] [Chapter 52] From the same arguments it appears."));
  expect(gentilesChapters(html, 1)).toEqual([
    { id: "1.51.0", kind: "head", la: "Titulus", en: "Title" },
    { id: "1.51.1", kind: "prose", la: "Deo intellectus.", en: "Understanding belongs to God." },
    { id: "1.52.0", kind: "head", la: "Caput 52", en: "Chapter 52" },
    { id: "1.52.1", kind: "prose", la: "Ex eisdem etiam apparet.", en: "[8] From the same arguments it appears." },
  ]);
});

test("catalogue citations resolve across the two Summae", () => {
  for (const [query, slug, cite] of [
    ["ST I 2.3", "summa-theologiae-i", "2.3"],
    ["ST I-II 94.2", "summa-theologiae-law", "94.2"],
    ["SCG 2.15", "summa-contra-gentiles-2", "2.15"],
    ["SCG 3.68.6", "summa-contra-gentiles-3", "3.68.6"],
    ["De ente 4", "de-ente-et-essentia", "4"],
  ]) {
    const hit = resolveCite(query!, aquinas.works);
    expect([hit?.work.slug, hit?.cite]).toEqual([slug, cite]);
  }
});

const word = (id: string, form: string, lemma: string, upos = "NOUN", feats = "_") =>
  `${id}\t${form}\t${lemma}\t${upos}\t_\t${feats}\t_\t_\t_\t_`;
const sentence = (n: number, ...lines: string[]) => [`# reference = ittb-scg-s${n}`, ...lines].join("\n");

test("ordered treebank references preserve enclitic groups and normalize candidate readings", () => {
  const noun = word("1", "deus", "deus", "NOUN", "Case=Nom|Proper=Yes");
  const range = word("1-2", "deusque", "_", "_");
  const clitic = word("2", "que", "que", "CCONJ");
  const treebank = readTreebank([sentence(2, range, noun, clitic), sentence(1, noun, word("2", ".", ".", "PUNCT"))]);
  expect(treebank.gentiles.map((t) => t.form)).toEqual(["deus", "deusque"]);
  expect(treebank.gentiles[1]?.words.map((w) => w.lemma)).toEqual(["deus", "que"]);
  expect(attestedForms(treebank.words)("Deus").map((w) => w.feats)).toEqual(["Case=Nom"]);
  expect(() => readTreebank([sentence(2, noun)])).toThrow("Missing ITTB SCG sentence 1");
});

test("gerunds and gerundives are written as LASLA writes them, and a participle in -urus stays one", () => {
  const tagged = (id: number, form: string, lemma: string, upos: string, mood: string, feats: string) =>
    `${id}\t${form}\t${lemma}\t${upos}\tL2|mod${mood}|grp1\tAspect=Prosp|${feats}\t_\t_\t_\t_`;
  const neuter = (inflection: string, rest: string) =>
    `${rest}|Gender=Neut|InflClass=${inflection}|InflClass[nominal]=IndEurO|Number=Sing|VerbForm=Part`;
  const { words } = readTreebank([sentence(1,
    tagged(1, "dicendum", "dico", "VERB", "O", `${neuter("LatX", "Case=Nom")}|Voice=Pass`),
    tagged(2, "essendi", "sum", "AUX", "E", neuter("LatAnom", "Case=Gen")),
    tagged(3, "loquendo", "loquor", "VERB", "N", `${neuter("LatX", "Case=Abl")}|Voice=Pass`),
    tagged(4, "futurum", "sum", "AUX", "D", neuter("LatAnom", "Case=Acc")),
  )]);
  expect(words.map((w) => w.feats)).toEqual([
    "Aspect=Prosp|Case=Nom|Degree=Pos|Gender=Neut|InflClass=LatX|InflClass[nominal]=IndEurO|Number=Sing|VerbForm=Gdv|Voice=Pass",
    "Aspect=Prosp|Case=Gen|Degree=Pos|InflClass=LatAnom|InflClass[nominal]=IndEurO|Number=Sing|VerbForm=Ger|Voice=Pass",
    "Aspect=Prosp|Case=Abl|Degree=Pos|InflClass=LatX|InflClass[nominal]=IndEurO|Number=Sing|VerbForm=Ger|Voice=Pass",
    "Aspect=Prosp|Case=Acc|Gender=Neut|InflClass=LatAnom|InflClass[nominal]=IndEurO|Number=Sing|VerbForm=Part",
  ]);
  const morphs = words.map((w) => laslaMorph(w.lemma, w.upos, w.feats));
  expect(morphs.map((morph) => describeMorph(morph).form)).toEqual([
    "gerundive, neuter nominative singular", "gerund, genitive singular", "gerund, ablative singular",
    "future participle, neuter accusative singular",
  ]);
  expect(morphs.map((morph) => morphCells(morph))).toEqual([["gdv|nsn"], ["ger|g"], ["ger|b"], ["pfut|asn"]]);
});

test("contextual alignment is monotone and skips words that lack matching context", () => {
  const tokens = ["quod", "in", "diuinis", "sunt", "tres", "personae", "ergo", "ita", "est"];
  const match = matchGentiles(tokens.map((form) => ({ form, words: [] })));
  expect(match(["quod", "in"]).filter(Boolean)).toHaveLength(0);
  expect(match(["Quod", "in", "divinis", "sunt", "tres", "personae", "et", "alia"]).map((t) => t?.form ?? "").slice(0, 6))
    .toEqual(tokens.slice(0, 6));
  expect(match(tokens).filter(Boolean)).toHaveLength(0);
});
