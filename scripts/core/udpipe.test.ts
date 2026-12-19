import { afterEach, describe, expect, test } from "bun:test";
import { UDPIPE } from "../../packs/deu/build/udpipe";
import { UDPIPE as FRA } from "../../packs/fra/build/udpipe";
import { parseConlluUnit } from "./conllu";
import { tagParagraphs } from "./udpipe";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const HEADER = "# generator = UDPipe 2, https://lindat.mff.cuni.cz/services/udpipe\n# udpipe_model = german-gsd-ud-2.17-251125";
const row = (id: number, form: string, lemma: string, upos: string, misc = "_") =>
  [id, form, lemma, upos, "_", "_", "_", "_", "_", misc].join("\t");

/** A service that answers every request with `result`, recording what it was sent. */
function serve(result: string): string[] {
  const sent: string[] = [];
  globalThis.fetch = (async (_url: unknown, init: { body: URLSearchParams }) => {
    sent.push(init.body.get("data")!);
    return Response.json({ result });
  }) as unknown as typeof fetch;
  return sent;
}

describe("tagParagraphs", () => {
  test("tags typographic quotes as ASCII and restores them in the text, forms and lemmas", async () => {
    const sent = serve([
      HEADER,
      '# text = Er sagt "ja".',
      row(1, "Er", "er", "PRON"),
      row(2, "sagt", "sagen", "VERB"),
      row(3, '"', '"', "PUNCT", "SpaceAfter=No"),
      row(4, "ja", "ja", "INTJ", "SpaceAfter=No"),
      row(5, '"', '"', "PUNCT", "SpaceAfter=No"),
      row(6, ".", ".", "PUNCT", "SpacesAfter=\\n"),
      "",
    ].join("\n"));
    const { conllu, sentences } = await tagParagraphs("u", [{ n: 7, text: "Er sagt „ja“." }], UDPIPE);
    expect(sent).toEqual(['Er sagt "ja".']);
    expect(sentences).toBe(1);
    expect(conllu.split("\n").slice(0, 6)).toEqual([
      "# generator = UDPipe 2, https://lindat.mff.cuni.cz/services/udpipe",
      "# udpipe_model = german-gsd-ud-2.17-251125",
      "# unit = u",
      "# par = 7",
      "# sent_id = u-p7-s1",
      "# text = Er sagt „ja“.",
    ]);
    expect(conllu).toContain("3\t„\t„\tPUNCT");
    expect(conllu).toContain("5\t“\t“\tPUNCT");
    expect(parseConlluUnit(conllu, "u", UDPIPE)[0]!.text).toBe("Er sagt „ja“.");
  });

  test("preserves a straight closing mark paired with a German opening quote", async () => {
    serve([
      HEADER,
      '# text = "Gerichtshof"',
      row(1, '"', '"', "PUNCT", "SpaceAfter=No"),
      row(2, "Gerichtshof", "Gerichtshof", "NOUN", "SpaceAfter=No"),
      row(3, '"', '"', "PUNCT"),
    ].join("\n"));
    const { conllu } = await tagParagraphs("u", [{ n: 1, text: '„Gerichtshof"' }], UDPIPE);
    expect(conllu).toContain('3\t"\t"\tPUNCT');
  });

  test("joins a sentence the service split without whitespace into the one before it", async () => {
    serve([
      "# text = Das (usw.)",
      row(1, "Das", "der", "PRON"),
      row(2, "(", "(", "PUNCT", "SpaceAfter=No"),
      row(3, "usw.", "usw.", "ADV", "SpaceAfter=No"),
      row(4, ")", ")", "PUNCT", "SpaceAfter=No"),
      "",
      "# text = .",
      row(1, ".", ".", "PUNCT"),
      "",
    ].join("\n"));
    const { conllu, sentences } = await tagParagraphs("u", [{ n: 1, text: "Das (usw.)." }], UDPIPE);
    expect(sentences).toBe(1);
    expect(conllu.split("\n").filter((line) => line && !line.startsWith("#")).map((line) => line.split("\t")[0]))
      .toEqual(["1", "2", "3", "4", "5"]);
  });

  test("tags French typographic apostrophes and quotes as ASCII and restores them in text and forms", async () => {
    const sent = serve([
      "# generator = UDPipe 2, https://lindat.mff.cuni.cz/services/udpipe",
      "# udpipe_model = french-gsd-ud-2.17-251125",
      "# text = \"L'homme d'aujourd'hui du foyer.\"",
      row(1, '"', '"', "PUNCT", "SpaceAfter=No"),
      row(2, "L'", "le", "DET", "SpaceAfter=No"),
      row(3, "homme", "homme", "NOUN"),
      row(4, "d'", "de", "ADP", "SpaceAfter=No"),
      row(5, "aujourd'hui", "aujourd'hui", "ADV"),
      "6-7\tdu\t_\t_\t_\t_\t_\t_\t_\t_",
      row(6, "de", "de", "ADP"),
      row(7, "le", "le", "DET"),
      row(8, "foyer", "foyer", "NOUN", "SpaceAfter=No"),
      row(9, ".", ".", "PUNCT", "SpaceAfter=No"),
      row(10, '"', '"', "PUNCT", "SpacesAfter=\\n"),
      "",
    ].join("\n"));
    const { conllu } = await tagParagraphs("u", [{ n: 1, text: "«L’homme d’aujourd’hui du foyer.»" }], FRA);
    expect(sent).toEqual(['"L\'homme d\'aujourd\'hui du foyer."']);
    expect(conllu).toContain("# text = «L’homme d’aujourd’hui du foyer.»");
    expect(conllu).toContain("2\tL’\tle\tDET");
    expect(conllu).toContain("5\taujourd’hui\taujourd'hui\tADV");
    const parsed = parseConlluUnit(conllu, "u", FRA);
    expect(parsed[0]!.text).toBe("«L’homme d’aujourd’hui du foyer.»");
    expect(parsed[0]!.sentences[0]!.surfaces[5]!.words.map((w) => [w.form, w.lemma])).toEqual([["de", "de"], ["le", "le"]]);
  });

  test("stops when the tagged text does not rebuild the paragraph", async () => {
    serve(["# text = Er geht.", row(1, "Er", "er", "PRON"), row(2, "geht", "gehen", "VERB", "SpaceAfter=No"), row(3, ".", ".", "PUNCT"), ""].join("\n"));
    await expect(tagParagraphs("u", [{ n: 1, text: "Er ging." }], UDPIPE)).rejects.toThrow(/differs from source/);
  });
});
