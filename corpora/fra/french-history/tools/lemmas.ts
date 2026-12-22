// Finds the lemmas UDPipe 2 made up for forms it did not know ("défir" for défit, "tuer1" for tuèrent, "giser" for
// gisait): a lemma that is no word of French Wiktionary, on a written form Wiktionary gives to one word. Writes them to
// data/lemmas.tsv (lemma, form, repaired lemma), which lemmas.ts applies. Run it after tools/tag.ts, with kaikki's French
// dump in the cache (`READER=french-history bun run fetch --kaikki`).
import { join } from "node:path";
import { pack } from "../../../../packs/fra";
import { FRENCH } from "../../../../packs/fra/build/reader";
import { kaikkiDump } from "../../../../scripts/core/fetch";
import { scanKaikki } from "../../../../scripts/core/kaikki";
import { readConllu } from "../../../../scripts/core/udpipe-reader";
import { modernKey as fustelModernKey, repairWord as fustelRepair } from "../../french-scholarship/fustel/lib/lemmas";
import { parseMorph } from "../../../../src/lib/morph";
import { CONLLU_SHA } from "../sources";
import { NUMERAL } from "../words";

/** Wiktionary's parts of speech for the word classes a lemma can be repaired in. */
const POS: Readonly<Record<string, string>> = {
  NOUN: "noun", VERB: "verb", AUX: "verb", ADJ: "adj", ADV: "adv", ADP: "prep", PRON: "pron", DET: "det",
  CCONJ: "conj", SCONJ: "conj",
};

interface RawEntry {
  word: string;
  pos: string;
  senses?: { glosses?: string[]; form_of?: { word: string }[]; alt_of?: { word: string }[] }[];
}

interface Sense {
  pos: string;
  /** The word this sense is a form or spelling of; none for a sense of its own. */
  of: string[];
}

// Every lemma and form that might need a repair.
const found = new Map<string, { lemma: string; form: string; pos: string }>();
for (const [unit, sha] of Object.entries(CONLLU_SHA)) {
  for (const par of await readConllu(FRENCH, unit, join(import.meta.dir, "..", "data", "conllu", `${unit}.conllu`), sha)) {
    for (const surface of par.sentences.flatMap((s) => s.surfaces)) {
      if (NUMERAL.test(surface.form)) continue;
      for (const word of surface.words) {
        const { lemma, morph } = fustelRepair(word);
        const pos = POS[parseMorph(morph).upos];
        if (!pos || !FRENCH.letters.test(lemma) || parseMorph(morph).feats.Foreign) continue;
        const form = pack.fold(word.form);
        found.set(`${lemma}\t${form}`, { lemma, form, pos });
      }
    }
  }
}

const dictionary = new Map<string, Sense[]>();
/** Reads the dump's entries for the keys not yet read. */
async function read(keys: ReadonlySet<string>): Promise<void> {
  const wanted = new Set([...keys].filter((key) => !dictionary.has(key)));
  if (!wanted.size) return;
  for (const key of wanted) dictionary.set(key, []);
  for await (const entry of scanKaikki<RawEntry>(kaikkiDump("French"), "French", pack.fold, wanted)) {
    for (const sense of entry.senses ?? []) {
      if (!sense.glosses?.length) continue;
      dictionary.get(pack.fold(entry.word))!.push({
        pos: entry.pos,
        of: [...sense.form_of ?? [], ...sense.alt_of ?? []].map((target) => pack.fold(target.word)),
      });
    }
  }
}

/** A form without the pronoun an inversion hyphenates to it, which the tagger does not always split off ("dis-je"). */
const stem = (form: string): string => form.replace(/-(?:je|tu|il|elle|on|nous|vous|ils|elles|ce)$/u, "");

const keysOf = (lemma: string): string[] => [pack.fold(lemma), fustelModernKey(pack.fold(lemma)) ?? pack.fold(lemma)];
await read(new Set([...found.values()].flatMap(({ lemma, form }) => [...keysOf(lemma), stem(form)])));
// An adjective the tagger left inflected counts as made up too: "enceinte", which only the noun has for its own.
const unknown = [...found.values()].filter(({ lemma, pos }) => {
  const senses = keysOf(lemma).flatMap((key) => dictionary.get(key)!);
  const adjectival = senses.filter((sense) => sense.pos === "adj");
  return !senses.length || (pos === "adj" && adjectival.length > 0 && adjectival.every((sense) => sense.of.length));
});
// A form may be a spelling of a form (sauroit, saurait, savoir): read two steps beyond the forms themselves.
let next = new Set(unknown.map((word) => stem(word.form)));
for (let step = 0; step < 2; step++) {
  next = new Set([...next].flatMap((key) => dictionary.get(key)!.flatMap((sense) => sense.of)));
  await read(next);
}

/** The words of their own (in `pos`) that a form leads to. */
function targets(form: string, pos: string, steps = 0): string[] {
  return (dictionary.get(form) ?? []).filter((sense) => sense.pos === pos).flatMap((sense) =>
    sense.of.length === 0 ? [form] : steps < 2 ? sense.of.flatMap((word) => targets(word, pos, steps + 1)) : []);
}

const rows: string[] = [];
for (const { lemma, form, pos } of unknown) {
  const bare = stem(form);
  const all = new Set(targets(bare, pos));
  // A form of another word is taken before the word it spells by chance, and among several the one the tagger was
  // nearest to (voir1 for virent).
  const others = [...all].filter((word) => word !== bare);
  const near = pack.fold(lemma.replace(/\d+$/u, ""));
  const to = others.includes(near) ? near : others.length === 1 ? others[0] : others.length === 0 && all.has(bare) ? bare : undefined;
  if (to) rows.push(`${lemma}\t${form}\t${to}`);
}
rows.sort();
await Bun.write(join(import.meta.dir, "..", "data", "lemmas.tsv"), `${rows.join("\n")}\n`);
console.log(`data/lemmas.tsv: ${rows.length} of ${unknown.length} unknown lemma and form pairs repaired`);
