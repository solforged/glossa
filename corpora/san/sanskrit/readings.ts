// The words of a DCS sentence's text line, for the works that print it: the classical ones (build.ts) and the Kaṭha
// Upaniṣad. The line is the text; each written word takes DCS's analysis, or readings.tsv's where DCS gives none or a
// wrong one, and a word neither reads stops the build.
import { join } from "node:path";
import type { DcsSourceSentence, DcsToken, DcsWord } from "../../../packs/san/build/conllu";

/**
 * Misprints in a sentence's text line, by sentence id: each gives way to the reading the sense and the meter require,
 * and readings.tsv analyses the words in it. Every entry must be used.
 */
const TEXT_REPAIRS: Readonly<Record<string, readonly [misprint: string, reading: string]>> = {
  "112262": ["nirāyamo", "nirāmayo"], // Rām. 1.1.71
  "112266": ["cāgrijaṃ", "cāgnijaṃ"], // Rām. 1.1.73
  "103054": ["yenāvaṃ", "yenaivaṃ"], // Amar. 100
  "125440": ["kaṣyeva", "kakṣyeva"], // Rām. 3.50.28
  "187827": ["asmikṛtaṃ", "asmin kṛtaṃ"], // MBh. 2.61.10
  "210815": ["āsīd asi", "āsīdasi"], // MBh. 3.296.25
  "125368": ["kharādhipaḥ", "khagādhipaḥ"], // Rām. 3.49.33
  "125423": ["vacanaṃ", "vadanaṃ"], // Rām. 3.50.20
  "351294": ["kanyāvajanitā", "kanyaiva janitā"], // Hit. 0.14
  "131865": ["tyakṣyanti", "tyakṣyati"], // Rām. 5.11.23
  "131875": ["tyakṣyanti", "tyakṣyati"], // Rām. 5.11.28
  "133476": ["vānaraḥ", "vānara"], // Rām. 5.34.19
  "367488": ["cūtaṅkura", "cūtāṅkura"], // GītaG. 1.43
  "367489": ["dhyānavadhāna", "dhyānāvadhāna"],
  "387142": ["saṃvāhamānāṃ", "saṃvāhanānāṃ"], // Megh. 2.36
  "485781": ["ivābhyāṣye", "ivābhyāśe"], // Kum. 6.2
  "485856": ["vyajante", "vyajyante"], // Kum. 6.40
  "486192": ["āmbikā", "ambikā"], // Kum. 8.18
  "486226": ["gāḍhapaṅktam", "gāḍhapaṅkam"], // Kum. 8.35
  "568408": ["vigaladāśru", "vigaladaśru"], // Caur. 28
  "568415": ["divāṭṝhṛdayaṃ", "divā hṛdayaṃ"], // Caur. 32
  "568424": ["bhaja maṃ", "bhaja māṃ"], // Caur. 36
  "568430": ["didṛkṣayāṭṝvā", "didṛkṣayā vā"], // Caur. 39
  "568434": ["vyadhate", "vyathate"], // Caur. 41
  "568446": ["agāṃga", "aṅgāṃga"], // Caur. 47
  "568449": ["vidhināṭṝkṣaṇam", "vidhinā kṣaṇam"], // Caur. 49
  "573457": ["kṣārāmudher", "kṣārāmbudher"], // Nīti. 6
  "573592": ["camdrp volāsayati", "candro vikāsayati"], // Nīti. 74
  "573640": ["parīkṣam", "parokṣam"], // Nīti. 98
  "573645": ["topa", "tapo"], // Nīti. 100
  "573656": ["kipakṛśānu", "kopakṛśānu"], // Nīti. 106
};
const repairedLines = new Set<string>();

/** readings.tsv by "work verse.half place": the printed word, the words in it, and DCS's tokens they stand for. */
const readings = new Map((await Bun.file(join(import.meta.dir, "readings.tsv")).text())
  .split("\n").filter((line) => line && !line.startsWith("#")).map((line) => {
    const [slug, cite, place, form, parts, dcs] = line.split("\t") as [string, string, string, string, string, string?];
    const words = parts.split(" + ").map((part, i): DcsWord => {
      const [lemma, upos, features, unsandhied] = part.split(" ") as [string, string, string, string];
      return { id: i + 1, form: unsandhied, lemma, upos, features, misc: {} };
    });
    return [`${slug} ${cite} ${place}`, { form, words, dcs: dcs?.split(" ") ?? [] }];
  }));

/**
 * A sentence's written tokens, one for each word of its text line, so that the verse is whole: the words DCS's analysis
 * leaves out (dattavaraḥ, Rām. 5.1.129) or gets wrong take their places with readings.tsv's. `at` is "work verse.half".
 */
export function written(at: string, sentence: DcsSourceSentence): DcsToken[] {
  const repair = TEXT_REPAIRS[sentence.id];
  if (repair && sentence.text.includes(repair[0])) repairedLines.add(sentence.id);
  const text = repair ? sentence.text.replace(...repair) : sentence.text;
  let next = 0;
  const out = text.trim().split(/\s+/u).map((form, place): DcsToken => {
    const reading = readings.get(`${at} ${place}`);
    if (reading) {
      if (reading.form !== form || reading.dcs.some((dcs, i) => sentence.tokens[next + i]?.form !== dcs)) {
        throw new Error(`${at}: readings.tsv's ${reading.form} does not fit ${form} (place ${place})`);
      }
      readings.delete(`${at} ${place}`);
      next += reading.dcs.length;
      return { form, words: reading.words };
    }
    const token = sentence.tokens[next++];
    if (token?.form !== form) {
      throw new Error(`${at}: DCS's words leave out ${form} (place ${place}), which readings.tsv does not analyse`);
    }
    return token;
  });
  if (next !== sentence.tokens.length) throw new Error(`DCS sentence ${sentence.id}: its tokens do not follow its text`);
  return out;
}

/** Throws on an entry of TEXT_REPAIRS or readings.tsv that no line has used. Call after every work is read. */
export function checkReadingsUsed(): void {
  const unprinted = Object.keys(TEXT_REPAIRS).filter((key) => !repairedLines.has(key));
  if (unprinted.length) throw new Error(`TEXT_REPAIRS not used: ${unprinted.join(", ")}`);
  if (readings.size) throw new Error(`readings.tsv entries not used: ${[...readings.keys()].join(", ")}`);
}
