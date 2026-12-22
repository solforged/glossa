import { expect, test } from "bun:test";
import { Associations, englishWords, type Placed } from "./brenton";
import { redivide } from "./redivide";

/** Associations taught that each lemma goes with its word. */
function taught(pairs: Readonly<Record<string, string>>): Associations {
  const associations = new Associations();
  for (const [lemma, word] of Object.entries(pairs)) {
    for (let verse = 0; verse < 3; verse++) associations.learn(new Set([lemma]), englishWords(word));
  }
  return associations;
}

// Genesis 8:3–5, cut down: Brenton's verse 3 ends with what Rahlfs prints as verse 4, so his next two follow a verse late.
test("a clause of Brenton that belongs to the next verse moves to it", () => {
  const associations = taught({
    "ὕδωρ": "water", "κιβωτός": "ark", "ὄρος": "mountains", "μήν": "month", "κεφαλή": "heads",
  });
  const greek = [
    { lemmas: new Set(["ὕδωρ"]), length: 40 },
    { lemmas: new Set(["κιβωτός", "ὄρος"]), length: 45 },
    { lemmas: new Set(["ὕδωρ", "μήν", "κεφαλή", "ὄρος"]), length: 100 },
  ];
  const texts = [
    "And the water subsided from the earth, and the ark rested on the mountains of Ararat.",
    "And the water continued to decrease until the tenth month.",
    "And the heads of the mountains were seen.",
  ];
  const rows: Placed[] = [0, 1, 2].map((verse) => ({ greek: verse, id: `8.${verse + 3}`, english: [verse] }));
  expect(redivide(rows, (verse) => greek[verse]!, texts, associations).map((row) => row.map(({ text }) => text))).toEqual([
    ["And the water subsided from the earth,"],
    ["and the ark rested on the mountains of Ararat."],
    [texts[1]!, texts[2]!],
  ]);
});

test("a verse Brenton leaves out stays empty between verses that agree", () => {
  const associations = taught({ "ἵππος": "horses", "κάμηλος": "camels" });
  const greek = [
    { lemmas: new Set(["ἵππος"]), length: 40 },
    { lemmas: new Set(["ἡμίονος"]), length: 40 },
    { lemmas: new Set(["κάμηλος"]), length: 40 },
  ];
  const texts = ["Their horses, seven hundred and thirty-six.", "Their camels, four hundred and thirty-five."];
  const rows: Placed[] = [[0], [], [1]].map((english, verse) => ({ greek: verse, id: `2.${verse + 1}`, english }));
  expect(redivide(rows, (verse) => greek[verse]!, texts, associations).map((row) => row.map(({ text }) => text)))
    .toEqual([[texts[0]!], [], [texts[1]!]]);
});
