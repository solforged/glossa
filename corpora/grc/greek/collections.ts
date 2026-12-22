// The build side of the Ancient Greek reader's collections, in reading order: each one's cache directory, pinned
// sources, lemmas (for the Wiktionary extract) and build. corpora/grc/greek/site.ts lists the same collections' works.
import * as aeschylus from "./aeschylus/build";
import { SOURCES as AESCHYLUS } from "./aeschylus/sources";
import * as anna from "./anna/build";
import { SOURCES as ANNA } from "./anna/sources";
import * as aristophanes from "./aristophanes/build";
import { SOURCES as ARISTOPHANES } from "./aristophanes/sources";
import * as aristotle from "./aristotle/build";
import { SOURCES as ARISTOTLE } from "./aristotle/sources";
import * as arrian from "./arrian/build";
import { SOURCES as ARRIAN } from "./arrian/sources";
import type { CollectionBuild } from "./common";
import * as diodorus from "./diodorus/build";
import { SOURCES as DIODORUS } from "./diodorus/sources";
import * as epictetus from "./epictetus/build";
import { SOURCES as EPICTETUS } from "./epictetus/sources";
import * as euripides from "./euripides/build";
import { SOURCES as EURIPIDES } from "./euripides/sources";
import * as herodotus from "./herodotus/build";
import { SOURCES as HERODOTUS } from "./herodotus/sources";
import * as hesiod from "./hesiod/build";
import { SOURCES as HESIOD } from "./hesiod/sources";
import * as homer from "./homer/build";
import { SOURCES as HOMER } from "./homer/sources";
import * as hymns from "./hymns/build";
import { SOURCES as HYMNS } from "./hymns/sources";
import * as josephus from "./josephus/build";
import { SOURCES as JOSEPHUS } from "./josephus/sources";
import * as longinus from "./longinus/build";
import * as lysias from "./lysias/build";
import { SOURCES as LONGINUS } from "./longinus/sources";
import { SOURCES as LYSIAS } from "./lysias/sources";
import * as lucian from "./lucian/build";
import { SOURCES as LUCIAN } from "./lucian/sources";
import * as marcus from "./marcus/build";
import { SOURCES as MARCUS } from "./marcus/sources";
import * as philo from "./philo/build";
import { SOURCES as PHILO } from "./philo/sources";
import * as pindar from "./pindar/build";
import { SOURCES as PINDAR } from "./pindar/sources";
import * as plato from "./plato/build";
import { SOURCES as PLATO } from "./plato/sources";
import * as theocritus from "./theocritus/build";
import { SOURCES as THEOCRITUS } from "./theocritus/sources";
import * as polybius from "./polybius/build";
import { SOURCES as POLYBIUS } from "./polybius/sources";
import * as plutarch from "./plutarch/build";
import { SOURCES as PLUTARCH } from "./plutarch/sources";
import * as sophocles from "./sophocles/build";
import { SOURCES as SOPHOCLES } from "./sophocles/sources";
import * as strabo from "./strabo/build";
import { SOURCES as STRABO } from "./strabo/sources";
import * as thucydides from "./thucydides/build";
import { SOURCES as THUCYDIDES } from "./thucydides/sources";
import * as xenophon from "./xenophon/build";
import { SOURCES as XENOPHON } from "./xenophon/sources";

export interface CollectionSource {
  /** The collection's id, and its directory under corpora/grc/greek/ and the cache. */
  id: string;
  /** Cache path → [URL, SHA-256]. */
  sources: Readonly<Record<string, readonly [string, string]>>;
  /** The lemmas of its annotation, with the build's repairs. */
  lemmas: () => Promise<Set<string>>;
  build: () => Promise<CollectionBuild>;
}

export const COLLECTIONS: readonly CollectionSource[] = [
  { id: "homer", sources: HOMER, lemmas: homer.lemmas, build: homer.build },
  { id: "hesiod", sources: HESIOD, lemmas: hesiod.lemmas, build: hesiod.build },
  { id: "hymns", sources: HYMNS, lemmas: hymns.lemmas, build: hymns.build },
  { id: "pindar", sources: PINDAR, lemmas: pindar.lemmas, build: pindar.build },
  { id: "aeschylus", sources: AESCHYLUS, lemmas: aeschylus.lemmas, build: aeschylus.build },
  { id: "sophocles", sources: SOPHOCLES, lemmas: sophocles.lemmas, build: sophocles.build },
  { id: "euripides", sources: EURIPIDES, lemmas: euripides.lemmas, build: euripides.build },
  { id: "aristophanes", sources: ARISTOPHANES, lemmas: aristophanes.lemmas, build: aristophanes.build },
  { id: "herodotus", sources: HERODOTUS, lemmas: herodotus.lemmas, build: herodotus.build },
  { id: "thucydides", sources: THUCYDIDES, lemmas: thucydides.lemmas, build: thucydides.build },
  { id: "xenophon", sources: XENOPHON, lemmas: xenophon.lemmas, build: xenophon.build },
  { id: "lysias", sources: LYSIAS, lemmas: lysias.lemmas, build: lysias.build },
  { id: "plato", sources: PLATO, lemmas: plato.lemmas, build: plato.build },
  { id: "aristotle", sources: ARISTOTLE, lemmas: aristotle.lemmas, build: aristotle.build },
  { id: "theocritus", sources: THEOCRITUS, lemmas: theocritus.lemmas, build: theocritus.build },
  { id: "polybius", sources: POLYBIUS, lemmas: polybius.lemmas, build: polybius.build },
  { id: "diodorus", sources: DIODORUS, lemmas: diodorus.lemmas, build: diodorus.build },
  { id: "strabo", sources: STRABO, lemmas: strabo.lemmas, build: strabo.build },
  { id: "philo", sources: PHILO, lemmas: philo.lemmas, build: philo.build },
  { id: "josephus", sources: JOSEPHUS, lemmas: josephus.lemmas, build: josephus.build },
  { id: "plutarch", sources: PLUTARCH, lemmas: plutarch.lemmas, build: plutarch.build },
  { id: "epictetus", sources: EPICTETUS, lemmas: epictetus.lemmas, build: epictetus.build },
  { id: "arrian", sources: ARRIAN, lemmas: arrian.lemmas, build: arrian.build },
  { id: "marcus", sources: MARCUS, lemmas: marcus.lemmas, build: marcus.build },
  { id: "longinus", sources: LONGINUS, lemmas: longinus.lemmas, build: longinus.build },
  { id: "lucian", sources: LUCIAN, lemmas: lucian.lemmas, build: lucian.build },
  { id: "anna", sources: ANNA, lemmas: anna.lemmas, build: anna.build },
];
