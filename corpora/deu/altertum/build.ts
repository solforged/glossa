// Builds German Scholarship on Antiquity into generated/altertum/. Run `READER=altertum bun run fetch`
// first.
//
// Reads the German source TSVs against their UDPipe 2 CoNLL-U and the English (lib/works.ts), and looks up every lemma
// in Wiktionary's German extract, in the authors' spelling or the modern one, and the reader's glossary
// (data/glossary.jsonl).
import { join } from "node:path";
import { GERMAN } from "../../../packs/deu/build/reader";
import { germanLookupKeys } from "../../../packs/deu/build/wiktionary";
import { readGlossaryJsonl } from "../../../scripts/core/glossary";
import { buildUdpipeReader } from "../../../scripts/core/udpipe-reader";
import { DATA } from "./fetch";
import { normalizeLemma } from "./lib/lemmas";
import { altertumWorks } from "./lib/works";
import { NAMES } from "./names";
import { site } from "./site";

await buildUdpipeReader({
  site,
  language: GERMAN,
  glossary: readGlossaryJsonl(join(DATA, "glossary.jsonl")),
  names: NAMES,
  minCoverage: 0.94,
  repair: ({ lemma, form, morph }) => {
    // GSD interprets die/der Hyksos as a feminine singular. Keep genuine singulars (des Hyksos).
    if (form === "Hyksos") morph = morph.replace("Gender=Fem|Number=Sing", "Number=Plur");
    if (form === "hinwiese") morph = morph.replace("Mood=Ind", "Mood=Sub");
    // The preterite "that" (did) left as the noun That (deed).
    if (lemma === "That" && morph.startsWith("VERB")) lemma = "thun";
    return { lemma: normalizeLemma(lemma, form), morph };
  },
  // Function → Funktion, Theil → Teil, except for names and Latin (capitales ↛ Kapitales).
  lookupKeys: await germanLookupKeys(),
  works: altertumWorks,
});
