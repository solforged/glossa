import { join } from "node:path";
import { readPinned } from "../../../../scripts/core/pins";
import { buildWisdom, loadEditions } from "../../../wisdom/build";
import type { Annotator } from "../muqaddimah/lib/annotate";
import { parseUnit } from "../muqaddimah/lib/conllu";
import { site } from "./site";
import { CONLLU_SHA, PINS } from "./sources";

export async function build(an: Annotator) {
  return buildWisdom(site, "ar", await loadEditions(import.meta.dir, PINS), async (slug) => {
    const name = `data/conllu/${slug}.conllu`;
    // A paragraph of the annotation is a source line of the edition.
    const paragraphs = parseUnit(await readPinned(join(import.meta.dir, name), CONLLU_SHA[slug]!, name), slug);
    an.begin(slug);
    return paragraphs.map(({ text, sentences }) => ({ text, pieces: (table) => an.pieces(sentences, table) }));
  });
}
