import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseMorph } from "../../src/lib/morph";
import { Concordance, type Outputs } from "./outputs";
import type { Analysis, LemmaStat } from "./types";

test("the class a spelling's unmarked entry stands for does not move when another class overtakes it", async () => {
  const dir = await mkdtemp(join(tmpdir(), "concordance-"));
  const outputs = { data: dir, pins: join(dir, "unmarked.tsv"), glosses: async () => ({}) } as unknown as Outputs;
  const analyses: Analysis[] = [["之", "PRON", "e"], ["之", "SCONJ", "e"]];
  /** The entries of a corpus that reads 之 `pronouns` times as a pronoun and `particles` times as a particle. */
  const built = async (pronouns: number, particles: number) => {
    const concordance = new Concordance([{ id: "lzh", role: "source", label: "Chinese" }]);
    const line = [...Array<number>(pronouns).fill(0), ...Array<number>(particles).fill(1)].map((id): [string, number[]] => ["之", [id]]);
    concordance.addWork("w", [{ id: "1", sides: { lzh: [{ key: "s", kind: "prose", lines: [line] }] } }], analyses);
    await concordance.write(outputs, () => "", (_lemma, morph) => parseMorph(morph).upos.toLowerCase());
    const lexicon = await Bun.file(join(dir, "lexicon.json")).json() as LemmaStat[];
    return lexicon.map(({ homograph = "", classes, count }) => ({ homograph, classes, count }));
  };
  try {
    expect(await built(2, 1)).toEqual([
      { homograph: "", classes: ["PRON"], count: 2 },
      { homograph: "sconj", classes: ["SCONJ"], count: 1 },
    ]);
    expect(await built(2, 5)).toEqual([
      { homograph: "sconj", classes: ["SCONJ"], count: 5 },
      { homograph: "", classes: ["PRON"], count: 2 },
    ]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
