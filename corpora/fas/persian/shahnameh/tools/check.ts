// Checks the hand annotation: `bun corpora/shahnameh/tools/check.ts [section…]` reads data/conllu/<section>.conllu (all
// sections by default) and stops on what the build would refuse: a couplet that is not Ganjoor's, a # vocalized that is
// not its text with signs added, a feature outside the inventory of data/ANNOTATION.md, features out of order. It then
// lists what deserves a second look: couplets without # vocalized, vocalized hemistichs that do not scan (with the
// reading nearest the metre), verbs without the features a verb needs, and lemmas Steingass has no entry for, by
// spelling or lib/aliases.ts (names are often among them, and may stay).
import { join } from "node:path";
import { Steingass } from "../../../../../packs/fas/build/steingass";
import { describeMorph } from "../../../../../packs/fas/morph";
import { CACHE, DATA } from "../fetch";
import { STEINGASS_ALIASES } from "../lib/aliases";
import { parseSection } from "../lib/conllu";
import { scanCouplet } from "../lib/meter";
import { coupletText, readCouplets } from "../lib/ganjoor";
import { DERIVED, SECTIONS } from "../sources";

const wanted = process.argv.slice(2);
const sections = wanted.length ? SECTIONS.filter((section) => wanted.includes(section)) : SECTIONS;
const couplets = await readCouplets(join(CACHE, DERIVED.ganjoor));
const steingass = new Steingass(join(CACHE, DERIVED.steingass));

const missing = new Map<string, number>();
const notes: string[] = [];
const unvocalized: string[] = [];
let words = 0;
let unmetrical = 0;
for (const section of sections) {
  const annotated = parseSection(await Bun.file(join(DATA, "conllu", `${section}.conllu`)).text(), section);
  const expected = couplets.filter((couplet) => couplet.section === section);
  if (annotated.length !== expected.length) throw new Error(`${section}: ${annotated.length} couplets annotated, Ganjoor has ${expected.length}`);
  annotated.forEach((couplet, i) => {
    const source = expected[i]!;
    if (couplet.n !== source.n || couplet.where !== `${section}.${source.k}` || couplet.text !== coupletText(source)) {
      throw new Error(`${section}: sentence ${couplet.n} (${couplet.where}) is not couplet ${source.n} (${section}.${source.k}) ${coupletText(source)}`);
    }
    if (couplet.vocalized === undefined) {
      unvocalized.push(couplet.where);
    } else {
      const failures = scanCouplet(couplet.vocalized);
      if (couplet.metre !== undefined) {
        if (!failures.length) notes.push(`${couplet.n} (${couplet.where}): scans, so its # metre should go`);
      } else {
        unmetrical += failures.length;
        for (const failure of failures) notes.push(`${couplet.n} (${couplet.where}): ${failure}`);
      }
    }
    for (const surface of couplet.surfaces) {
      for (const word of surface.words) {
        words++;
        const where = `${couplet.n} ${surface.form}${surface.words.length > 1 ? `/${word.form}` : ""}`;
        const names = word.feats ? word.feats.split("|").map((pair) => pair.split("=")[0]!) : [];
        if (names.join() !== [...names].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())).join()) throw new Error(`${where}: features out of order: ${word.feats}`);
        try {
          describeMorph(word.feats ? `${word.upos} ${word.feats}` : word.upos);
        } catch (error) {
          throw new Error(`${where}: ${(error as Error).message}`);
        }
        if ((word.upos === "VERB" || word.upos === "AUX") && !names.includes("VerbForm")) notes.push(`${where}: a verb without VerbForm`);
        const tenseless = word.feats.includes("Mood=Imp") || word.feats.includes("Mood=Opt");
        if (word.feats.includes("VerbForm=Fin") && !["Number", "Person", "Mood", ...tenseless ? [] : ["Tense"]].every((name) => names.includes(name))) {
          notes.push(`${where}: a finite verb lacks Number, Person, Mood or Tense (${word.feats})`);
        }
        if (/[\u064B-\u065F]/u.test(word.lemma)) notes.push(`${where}: lemma ${word.lemma} has a vowel mark`);
        if (!steingass.lookup(word.lemma).length && !Object.hasOwn(STEINGASS_ALIASES, word.lemma)) {
          missing.set(`${word.lemma} ${word.upos}`, (missing.get(`${word.lemma} ${word.upos}`) ?? 0) + 1);
        }
      }
    }
  });
}
for (const note of notes) console.log(note);
if (unvocalized.length) console.log(`couplets without # vocalized (${unvocalized.length}): ${unvocalized.join(", ")}`);
console.log(`hemistichs that do not scan: ${unmetrical}`);
const list = [...missing].sort((a, b) => b[1] - a[1]);
console.log(`${sections.length} sections, ${words} words; lemmas without a Steingass entry (${list.length}):`);
console.log(list.map(([lemma, n]) => `${lemma} ×${n}`).join("\n"));
