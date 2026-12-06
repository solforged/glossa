// The Latin collections' pinned sources and builds, in the reader's order (site.ts).
import type { LatinAnnotator } from "../../../packs/lat/build/annotate";
import type { LaslaWord } from "../../../packs/lat/build/lasla";
import type { CollectionBuild } from "./common";
import * as vergil from "./vergil/build";
import { SOURCES as VERGIL } from "./vergil/sources";
import * as horace from "./horace/build";
import { SOURCES as HORACE } from "./horace/sources";
import * as ovid from "./ovid/build";
import { SOURCES as OVID } from "./ovid/sources";
import * as lucretius from "./lucretius/build";
import { SOURCES as LUCRETIUS } from "./lucretius/sources";
import * as caesar from "./caesar/build";
import { SOURCES as CAESAR } from "./caesar/sources";
import * as catullus from "./catullus/build";
import { SOURCES as CATULLUS } from "./catullus/sources";
import * as cicero from "./cicero/build";
import { SOURCES as CICERO } from "./cicero/sources";
import * as boethius from "./boethius/build";
import { SOURCES as BOETHIUS } from "./boethius/sources";
import * as sallust from "./sallust/build";
import { SOURCES as SALLUST } from "./sallust/sources";
import * as seneca from "./seneca/build";
import { SOURCES as SENECA } from "./seneca/sources";
import * as tacitus from "./tacitus/build";
import { SOURCES as TACITUS } from "./tacitus/sources";
import * as propertius from "./propertius/build";
import { SOURCES as PROPERTIUS } from "./propertius/sources";
import * as tibullus from "./tibullus/build";
import { SOURCES as TIBULLUS } from "./tibullus/sources";
import * as juvenal from "./juvenal/build";
import { SOURCES as JUVENAL } from "./juvenal/sources";
import * as aquinas from "./aquinas/build";
import { SOURCES as AQUINAS } from "./aquinas/sources";
import * as alchemy from "./alchemy/build";
import { SOURCES as ALCHEMY } from "./alchemy/sources";

export interface CollectionSource {
  /** Directory under the reader and under its cache. */
  id: string;
  /** Cache path → [URL, SHA-256]. */
  sources: Readonly<Record<string, readonly [string, string]>>;
  /** The collection's annotation, for candidate readings and the Wiktionary extract. */
  words: () => Promise<LaslaWord[]>;
  /** A collection with its own candidate index need not also contribute to the shared one. */
  shareCandidates?: false;
  build: (annotator: LatinAnnotator) => Promise<CollectionBuild>;
}

export const COLLECTIONS: readonly CollectionSource[] = [
  { id: "vergil", sources: VERGIL, words: vergil.words, build: vergil.build },
  { id: "horace", sources: HORACE, words: horace.words, build: horace.build },
  { id: "tibullus", sources: TIBULLUS, words: tibullus.words, build: tibullus.build },
  { id: "propertius", sources: PROPERTIUS, words: propertius.words, build: propertius.build },
  { id: "ovid", sources: OVID, words: ovid.words, build: ovid.build },
  { id: "lucretius", sources: LUCRETIUS, words: lucretius.words, build: lucretius.build },
  { id: "catullus", sources: CATULLUS, words: catullus.words, build: catullus.build },
  { id: "cicero", sources: CICERO, words: cicero.words, build: cicero.build },
  { id: "caesar", sources: CAESAR, words: caesar.words, build: caesar.build },
  { id: "sallust", sources: SALLUST, words: sallust.words, build: sallust.build },
  { id: "seneca", sources: SENECA, words: seneca.words, build: seneca.build },
  { id: "tacitus", sources: TACITUS, words: tacitus.words, build: tacitus.build },
  { id: "juvenal", sources: JUVENAL, words: juvenal.words, build: juvenal.build },
  { id: "boethius", sources: BOETHIUS, words: boethius.words, build: boethius.build },
  { id: "aquinas", sources: AQUINAS, words: aquinas.words, build: aquinas.build, shareCandidates: false },
  { id: "alchemy", sources: ALCHEMY, words: alchemy.words, build: alchemy.build, shareCandidates: false },
];
