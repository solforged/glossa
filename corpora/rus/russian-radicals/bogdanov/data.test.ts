import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { pack } from "../../../../packs/rus";
import { UDPIPE } from "../../../../packs/rus/build/udpipe";
import { parseConlluUnit } from "../../../../scripts/core/conllu";
import { hasReadable, readText } from "../../../../scripts/core/pins";
import { CONLLU_SHA } from "./sources";

const CONLLU_DIR = join(import.meta.dir, "data", "conllu");
const HAS_CONLLU = Object.keys(CONLLU_SHA).some((unit) => hasReadable(join(CONLLU_DIR, `${unit}.conllu`)));

describe("Bogdanov vendored CoNLL-U units", () => {
  test.skipIf(!HAS_CONLLU)("parse strictly and emit only labelled Russian UD morphologies", async () => {
    const dir = CONLLU_DIR;
    let totalTokens = 0;
    for (const unit of Object.keys(CONLLU_SHA)) {
      const text = await readText(join(dir, `${unit}.conllu`));
      const pars = parseConlluUnit(text, unit, UDPIPE);
      expect(pars.length).toBeGreaterThan(0);
      for (const par of pars) {
        for (const sent of par.sentences) {
          for (const surf of sent.surfaces) {
            for (const w of surf.words) {
              totalTokens++;
              const label = pack.describeMorph(w.morph);
              expect(label.pos.length).toBeGreaterThan(0);
            }
          }
        }
      }
    }
    expect(totalTokens).toBeGreaterThan(3000);
  });
});
