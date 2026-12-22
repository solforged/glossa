// The reader's texts as rows, from the cached sources, in the order the site lists the works.
import { join } from "node:path";
import { ROOT } from "../../../scripts/core/outputs";
import { augustine } from "./augustine/text";
import { gregory } from "./gregory/text";
import type { WorkText } from "./lib/passage";
import { livy } from "./livy/text";

export const CACHE = join(ROOT, ".cache", "sources", "latin-prose");
/** The annotation of each work, <slug>.conllu.gz (tools/tag.ts). */
export const DATA = join(import.meta.dir, "data", "conllu");

let cached: Promise<WorkText[]> | undefined;

export const texts = (): Promise<WorkText[]> => cached ??= (async () => {
  const read = (rel: string) => Bun.file(join(CACHE, rel)).text();
  return [
    ...await augustine(await read("augustine/confessions.xml"), await read("augustine/pusey.txt")),
    ...await livy(await read("livy/latin.xml"), await read("livy/roberts.xml")),
    ...await gregory(await Bun.file(join(CACHE, "gregory/bsb00000747.zip")).bytes()),
  ];
})();
