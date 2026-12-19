// Builds German Scholarship on Antiquity into generated/altertum/. Run `READER=altertum bun run fetch`
// first.
//
// Reads the German source TSVs against their UDPipe 2 CoNLL-U and the English (lib/works.ts), and looks up every lemma
// in Wiktionary's German extract, in the authors' spelling and the modern one, and the reader's glossary
// (data/glossary.jsonl).
import { join } from "node:path";
import { GERMAN } from "../../../packs/deu/build/reader";
import { readGlossaryJsonl } from "../../../scripts/core/glossary";
import { buildUdpipeReader } from "../../../scripts/core/udpipe-reader";
import { DATA } from "./fetch";
import { modernKey, normalizeLemma } from "./lib/lemmas";
import { altertumWorks } from "./lib/works";
import { site } from "./site";

await buildUdpipeReader({
  site,
  language: GERMAN,
  glossary: readGlossaryJsonl(join(DATA, "glossary.jsonl")),
  minCoverage: 0.94,
  repair: ({ lemma, form, morph }) => {
    // GSD interprets die/der Hyksos as a feminine singular. Keep genuine singulars (des Hyksos).
    if (form === "Hyksos") morph = morph.replace("Gender=Fem|Number=Sing", "Number=Plur");
    if (form === "hinwiese") morph = morph.replace("Mood=Ind", "Mood=Sub");
    return { lemma: normalizeLemma(lemma, form), morph };
  },
  // The author's spelling first, then the modern one (Function → Funktion, Theil → Teil), except for names and Latin
  // (capitales ↛ Kapitales).
  lookupKeys: (key, native) => [key, ...(native ? [modernKey(key)] : [])].filter((k) => k !== undefined),
  works: altertumWorks,
});
