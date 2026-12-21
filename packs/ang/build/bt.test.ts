import { expect, test } from "bun:test";
import { BtDictionary, btKey } from "./bt";

const sensesOf = (headword: string, body: string) => {
  const bt = new BtDictionary([{ id: "1", headword, body: `<entry add="1"><column name="body">${body}</column></entry>` }]);
  return bt.article(btKey(headword))!.articles[0]!.sections[0]!.senses!;
};

test("a sense whose meaning is running text beside its number keeps that text, with its citations after it", () => {
  // æþeling in Toller's Supplement: sense III is "used of Christ", written outside any <def>.
  const senses = sensesOf("æþeling",
    `<sense num="II"><snum>II.</snum><def>a prince, noble other than English</def></sense>` +
    `<sense num="III"><snum>III.</snum> used of Christ <examples><ex><oe>Ácende Maria þone heofonlican æðeling,</oe>` +
    `<references>Hml. Th. i. 356, 9.</references></ex></examples></sense>`);
  expect(senses.map((sense) => sense.marker)).toEqual(["II.", "III."]);
  expect(senses[1]!.gloss).toBe("used of Christ");
  expect(senses[1]!.examples).toContain("Ācende Maria");
});

test("running text beside a sense's number comes before its definition, and a sense of only citations stays empty", () => {
  const [lead, definition, cited] = sensesOf("þeód-cyning",
    `<sense num="I"><snum>I.</snum> the king of a whole nation <def>a monarch</def></sense>` +
    `<sense num="II"><snum>II.</snum><examples><ex><oe>Þeódcyning</oe><references>111, 7</references></ex></examples></sense>`);
  expect(lead).toEqual({ marker: "I.", gloss: "the king of a whole nation" });
  expect(definition!.gloss).toBe("a monarch");
  expect(cited!.gloss).toBe("");
  expect(cited!.examples).toContain("Þeōdcyning");
});
