// Ancient Greek: one reader for every Greek text, each author a collection (corpora/grc/greek/<collection>/site.ts) with
// its own edition, annotation and translation. The collections share the dictionaries, the inflection tables, the
// lexicon and search (corpora/grc/greek/build.ts).
import type { Collection, ReaderSite } from "../../../src/sites/types";
import { aeschylus } from "./aeschylus/site";
import { anna } from "./anna/site";
import { aristophanes } from "./aristophanes/site";
import { aristotle } from "./aristotle/site";
import { arrian } from "./arrian/site";
import { diodorus } from "./diodorus/site";
import { epictetus } from "./epictetus/site";
import { euripides } from "./euripides/site";
import { herodotus } from "./herodotus/site";
import { hesiod } from "./hesiod/site";
import { homer } from "./homer/site";
import { hymns } from "./hymns/site";
import { josephus } from "./josephus/site";
import { longinus } from "./longinus/site";
import { lysias } from "./lysias/site";
import { lucian } from "./lucian/site";
import { marcus } from "./marcus/site";
import { philo } from "./philo/site";
import { pindar } from "./pindar/site";
import { plato } from "./plato/site";
import { plutarch } from "./plutarch/site";
import { polybius } from "./polybius/site";
import { theocritus } from "./theocritus/site";
import { sophocles } from "./sophocles/site";
import { strabo } from "./strabo/site";
import { thucydides } from "./thucydides/site";
import { xenophon } from "./xenophon/site";

const COLLECTIONS: readonly Collection[] = [homer, hesiod, hymns, pindar, aeschylus, sophocles, euripides, aristophanes, herodotus, thucydides, xenophon, lysias, plato, aristotle, theocritus, polybius, diodorus, strabo, philo, josephus, plutarch, epictetus, arrian, marcus, longinus, lucian, anna];
const CC_BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';

export const site: ReaderSite = {
  id: "greek",
  name: "Ancient Greek",
  shortName: "Ancient Greek",
  eyebrow: "Ὅμηρος · Ἡσίοδος · Ὁμηρικοὶ ὕμνοι · Πίνδαρος · Αἰσχύλος · Σοφοκλῆς · Εὐριπίδης · Ἀριστοφάνης · Ἡρόδοτος · Θουκυδίδης · Ξενοφῶν · Λυσίας · Πλάτων · Ἀριστοτέλης · Θεόκριτος · Πολύβιος · Διόδωρος · Στράβων · Φίλων · Ἰώσηπος · Πλούταρχος · Ἐπίκτητος · Ἀρριανός · Μάρκος Αὐρήλιος · Λογγῖνος · Λουκιανός · Ἄννα Κομνηνή",
  lede: "Greek poetry, drama, history, biography and philosophy with facing English: Homer’s Iliad and Odyssey, " +
    "Hesiod’s Works and Days and Theogony, the Homeric Hymns to Demeter, Hermes and Aphrodite, Pindar’s victory odes, Aeschylus’ Persians, Oresteia and Prometheus Bound, the seven plays of Sophocles, Euripides’ Medea, Hippolytus, Trojan Women and Bacchae, the eleven comedies of Aristophanes, the whole of Herodotus’s Histories and Thucydides’ " +
    "Peloponnesian War, Xenophon’s Hellenica and Anabasis, Lysias’s speech On the Murder of Eratosthenes, all thirty-six works of Plato in Thrasyllus’s nine tetralogies, from the Euthyphro to the Laws and the Letters, Aristotle’s Politics, Constitution of the Athenians, " +
    "Nicomachean and Eudemian Ethics, Metaphysics, Rhetoric, Poetics and Economics, Theocritus’ first Idyll, what survives of Polybius’s Histories, the fifteen books of Diodorus’s Library of History that are whole, Strabo’s description of Egypt in his Geography, Philo’s Against Flaccus, on the attack on the Jews of Alexandria, the first book of Josephus’s Against Apion, with the history of Egypt by Manetho that it quotes and answers, all of Plutarch’s Parallel Lives and his On Isis and Osiris, Epictetus’s Discourses and Enchiridion as Arrian recorded them, Arrian’s own Anabasis of Alexander and Indica, Marcus Aurelius’s Meditations, the treatise On the Sublime ascribed to Longinus, Lucian’s True Histories, and the prologue and first " +
    "twelve books of Anna Komnene’s Alexiad. Click any Greek word for its lemma, grammar and dictionary entries: " +
    "Autenrieth’s Homeric Dictionary for Homer’s words, the Middle Liddell and the LSJ. Homer, Hesiod and the Hymn to Demeter use " +
    "hand-annotated Perseus treebank data; Aeschylus, Sophocles, Euripides, Herodotus, Thucydides, Xenophon’s Hellenica, Lysias, Plato’s Euthyphro, Apology, Crito and Cleitophon, Aristotle’s Politics, Aristophanes’ Acharnians and Women at the Thesmophoria, Plutarch’s Lives and Lucian use partly " +
    "hand-checked GLAUx data; the Hymns to Hermes and Aphrodite, Pindar, Xenophon’s Anabasis, Aristotle’s other treatises, Plato’s other works, Theocritus, Polybius, Diodorus, Arrian, Strabo, Philo, Josephus, On Isis and Osiris, Epictetus, Marcus Aurelius and Longinus use automatic GLAUx " +
    "tagging, as are Aristophanes’ other comedies; and the Alexiad is tagged by UDPipe 2 and Morpheus, checked by hand only where doubtful. The English of the Hymns, Aeschylus, Sophocles, Euripides, Lysias, Plato’s Euthyphro, Apology, Crito and Ion, Theocritus, Longinus and Lucian is the reader’s own " +
    "AI-assisted draft, awaiting review; the rest of Plato is in the Loeb Classical Library translations of Fowler, Lamb, Shorey and Bury, via Perseus; Aristophanes is in public-domain translations of 1853 and 1912.",
  credits: `${COLLECTIONS.map((c) => c.credits).join(" ")} Perseus’s encodings are ${CC_BY_SA}. Dictionaries: ` +
    "Autenrieth’s <i>Homeric Dictionary</i> (1891), as Perseus publishes it; the Middle Liddell (1889) and Liddell, " +
    `Scott and Jones’s <i>Greek-English Lexicon</i> (1940), Perseus’s editions, ${CC_BY_SA}.`,
  corpus: "the Greek texts",
  searchHint: "Accents, breathings and capitals are optional: <i>μηνιν</i> finds <i>μῆνιν</i>, " +
    "<i>αχιλλευς</i> finds <i>Ἀχιλλεύς</i>.",
  searchPlaceholder: "e.g. μῆνιν, Ἀχιλλεύς, wrath",
  countNote: "Counts use the Perseus Ancient Greek Dependency Treebank in its GLAUx version for Homer and Hesiod, and the collections’ own annotations for the other works. " +
    "A written word that the annotation divides (<i>οὐδέ</i> as <i>οὐ</i> + <i>δέ</i>, a crasis as its two words) counts once for each of its words. Glosses come from Autenrieth’s Homeric Dictionary for Homer’s words, " +
    "then the Middle Liddell and the LSJ.",
  sides: [{ id: "grc", role: "source", label: "Greek" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: COLLECTIONS.map((c) => c.info),
  groups: COLLECTIONS.flatMap((c) => c.groups),
  works: COLLECTIONS.flatMap((c) => c.works),
  sourceNotes: {},
};
