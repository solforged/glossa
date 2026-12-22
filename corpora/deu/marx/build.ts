// Builds the Marx reader into generated/marx/. Run `READER=marx bun run fetch` first.
//
// Reads the pinned German texts against the vendored UDPipe 2 CoNLL-U (lib/works.ts), and looks up every lemma in
// Wiktionary's German extract and the corpus glossary (lib/glossary.ts).
import { GERMAN } from "../../../packs/deu/build/reader";
import { germanLookupKeys } from "../../../packs/deu/build/wiktionary";
import { buildUdpipeReader } from "../../../scripts/core/udpipe-reader";
import { GLOSSARY } from "./lib/glossary";
import { normalizeLemma } from "./lib/lemmas";
import { marxWorks } from "./lib/works";
import { site } from "./site";

await buildUdpipeReader({
  site,
  language: GERMAN,
  glossary: GLOSSARY,
  minCoverage: 0.97,
  repair: ({ lemma, morph }) => ({ lemma: normalizeLemma(lemma), morph }),
  lookupKeys: await germanLookupKeys(),
  works: marxWorks,
});
