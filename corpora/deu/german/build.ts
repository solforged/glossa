// Builds the German classics reader into generated/german/. Run `READER=german bun run fetch` first.
//
// Reads each collection's pinned upstream sources and pairs each aligned German text unit against its pinned UDPipe 2
// CoNLL-U (lib/works.ts), and looks up every lemma in Wiktionary's German extract and the corpus glossary
// (lib/glossary.ts), trying the older spellings' modern forms and the poetic ones' (lib/lemmas.ts).
import { GERMAN } from "../../../packs/deu/build/reader";
import { germanLookupKeys } from "../../../packs/deu/build/wiktionary";
import { buildUdpipeReader } from "../../../scripts/core/udpipe-reader";
import { GLOSSARY } from "./lib/glossary";
import { normalizeLemma, unsyncopated } from "./lib/lemmas";
import { faustWorks } from "./lib/works";
import { site } from "./site";

await buildUdpipeReader({
  site,
  language: GERMAN,
  glossary: GLOSSARY,
  minCoverage: 0.94,
  repair: ({ lemma, form, upos, morph }) => ({ lemma: normalizeLemma(lemma, form, upos), morph }),
  lookupKeys: await germanLookupKeys(unsyncopated),
  works: faustWorks,
});
