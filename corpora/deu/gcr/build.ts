// Builds the Conservative Revolution edition into generated/gcr/. Run `READER=gcr bun run fetch` first.
//
// Reads the pinned German opening texts against the vendored UDPipe 2 CoNLL-U (lib/works.ts), and looks up every lemma
// in Wiktionary's German extract and the corpus glossary (lib/glossary.ts).
import { GERMAN } from "../../../packs/deu/build/reader";
import { germanLookupKeys } from "../../../packs/deu/build/wiktionary";
import { buildUdpipeReader } from "../../../scripts/core/udpipe-reader";
import { GLOSSARY } from "./lib/glossary";
import { normalizeLemma } from "./lib/lemmas";
import { gcrWorks } from "./lib/works";
import { NAMES } from "./names";
import { site } from "./site";

await buildUdpipeReader({
  site,
  language: GERMAN,
  glossary: GLOSSARY,
  names: NAMES,
  minCoverage: 0.94,
  repair: ({ lemma, morph }) => ({ lemma: normalizeLemma(lemma), morph }),
  lookupKeys: await germanLookupKeys(),
  works: gcrWorks,
});
