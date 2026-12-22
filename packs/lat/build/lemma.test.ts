import { expect, test } from "bun:test";
import { LatinLemmas } from "./lemma";
import { LEWIS_SHORT_ENTRIES } from "./lewis-short";

const frieze = (headwords: readonly (readonly [slug: string, headword: string])[]): string => headwords.map(([slug, headword]) =>
  `<item key="1"><field_fr_frieze_lemma><![CDATA[<a href="https://dcc.dickinson.edu/vergil/${slug}">${headword}</a>]]>` +
  "</field_fr_frieze_lemma><body><![CDATA[<p>x</p> ]]></body><field_fr_occurences>1</field_fr_occurences></item>").join("");

/** An entry whose article is `length` characters long, among enough unread ones to make up the file's count. */
function lewisShort(entries: readonly (readonly [key: string, head: string, length: number])[]): string {
  const read = entries.map(([key, head, length]) =>
    `<entryFree key="${key}"><orth>${head}</orth><sense n="I" level="1">${"x".repeat(length)}</sense></entryFree>`).join("");
  return read + "<entryFree key=\"zzz\"></entryFree>".repeat(LEWIS_SHORT_ENTRIES - entries.length);
}

const lemmas = new LatinLemmas(["liber", "dico", "occido", "praedico", "ueritas", "iustus"], {
  frieze: frieze([
    ["liber", "Līber, erī, m."], ["liber-0", "līber, era, erum"], ["liber-1", "liber, brī, m."],
    ["dico", "dicō, āvī, ātus, 1, a."], ["dico-0", "dīcō, dīxī, dictus, 3, a."],
    ["occido", "occidō, cidī, cāsus, 3, n."], ["occido-0", "occīdō, cīdī, cīsus, 3, a."],
    ["praedico", "praedīcō, dīxī, dictus, 3, a."],
  ]),
  lewisShort: lewisShort([
    ["dico1", "dĭco", 10], ["dico2", "dīco", 90], ["occido1", "occĭdo", 40], ["occido2", "occīdo", 30],
    ["praedico1", "praedĭco", 300], ["praedico2", "praedīco", 300], ["veritas", "vērĭtas", 10],
  ]),
});

test("a word the Aeneid vocabulary lacks does not take the quantities of the one it has", () => {
  expect(lemmas.spell("praedico", "VERB")).toBe("praedicō");
});

test("words that differ only in quantity keep their own spellings", () => {
  expect([lemmas.spell("liber", "NOUN"), lemmas.spell("liber", "ADJ"), lemmas.spell("Liber", "PROPN")])
    .toEqual(["liber", "līber", "Līber"]);
});

test("a reading without quantities takes the far commoner word, and neither of two comparable ones", () => {
  expect(lemmas.spell("dico", "VERB")).toBe("dīcō");
  expect(lemmas.spell("occido", "VERB")).toBe("occido");
});

test("the classical texts' u and the Vulgate's v and j give one spelling", () => {
  expect([lemmas.spell("ueritas", "NOUN"), lemmas.spell("veritas", "NOUN")]).toEqual(["veritas", "veritas"]);
  expect(lemmas.spell("justus", "ADJ")).toBe("iustus");
});
