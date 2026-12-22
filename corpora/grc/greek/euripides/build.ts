// Builds Euripides for the Ancient Greek reader (corpora/grc/greek/build.ts) from GLAUx alone (lib/glaux-text.ts), each play
// beside the reader's own English (<work>.en.md), a speech, exchange or strophe per row, each turn under its speaker.
import { join } from "node:path";
import { buildGlauxText, glauxTextLemmas, type GlauxTextCollection } from "../lib/glaux-text";
import { HEADINGS } from "./headings";
import { euripides } from "./site";
import { glauxFile, type EuripidesWork } from "./sources";

const EURIPIDES: GlauxTextCollection = {
  id: "euripides",
  noteKey: "tr",
  works: euripides.works.map((info) => ({
    info, glaux: glauxFile(info.slug as EuripidesWork), english: join(import.meta.dir, `${info.slug}.en.md`), verse: true,
    parts: HEADINGS[info.slug],
  })),
  // GLAUx's lemmas the dictionaries do not list, by the lemma they list (in the Bacchae, a cry, an epic accusative,
  // an aorist of ἀνίημι, a mistyped compound, a short adjective and an epic aorist of κατακτείνω).
  LEMMA_FIXES: {
    "αὐδάομαι": "αὐδάω",
    "παραμφιΐσχω": "παραμπέχω",
    "προδέω": "προδίδωμι",
    "παρηΐδα": "παρηίς",
    "εἶ’": "εἶα",
    "εὐοἵς": "εὐοῖ",
    "γέλων": "γέλως",
    "ἀνέζομαι": "ἀνίημι",
    "συνΒακχεύω": "συμβακχεύω",
    "σωφρώ": "σώφρων",
    "κατακτ́ω": "κατακτείνω",
    // The Hippolytus: a capitalized interrogative (1182), crasis (666, 1197), Doric and epic forms (770, 1093, 1289),
    // a verbal adjective (114), and middle and poetic forms under their dictionary verbs.
    "Τί": "τίς",
    "μιμέω": "μιμέομαι",
    "ἀμφιίσχω": "ἀμπέχω",
    "προνοοῦμαι": "προνοέω",
    "κἀκείνης": "ἐκεῖνος",
    "δείρα": "δειρή",
    "θίχω": "θιγγάνω",
    "συγκυνάγω": "συγκυνηγέω",
    "κἀπιδαυρία": "Ἐπιδαύριος",
    "σχέθω%": "ἔχω",
    // The Trojan Women: crasis (362, 620), Doric and contracted forms, cries (326, 1287, 1294), Πέργαμα parsed as a
    // verb (598b), a perfect stem (350) and a noun read as neuter plural (1307).
    "ἐξιέω": "ἐξίημι",
    "μετανίζω": "μετανίσσομαι",
    "θάζω": "θάσσω",
    "ταῦτος": "οὗτος",
    "εὐἅν": "εὐάν",
    "σωφρονηκάννυμι": "σωφρονέω",
    "χά̔τερος": "ἕτερος",
    "χά̓ς": "ἕτερος",
    "οὐρεΐα": "ὄρειος",
    "περιγαμέω": "Πέργαμος",
    "τοσασδός": "τοσόσδε",
    "διαζυγέω": "διαζεύγνυμαι",
    "ὀτῖ": "ὀτοτοῖ",
    "διάδοχα": "διάδοχος",
  },
  NO_ENTRY: {
    "παιδολέτειρα": "“child-slayer” (Med. 849): the LSJ names it only under παιδολέτις",
    "φρενοβαρής": "“heavy of heart” (Med. 1265): a compound neither dictionary lists",
    "προβάκχε": "“leader of the Bacchants” (Ba. 413, πρόβακχε): neither dictionary lists it",
    "θηραγρευτᾶς": "“hunter of beasts” (Ba. 1020): neither dictionary lists it",
    "εὐρεῖτος": "“fair-flowing” (Tro. 810, εὐρείτᾳ): neither dictionary lists it",
    "κατακνάπτω": "“mangled” (Tro. 1253, κατέκναψε): neither dictionary lists the compound of κνάπτω",
  },
  // A stray mark in GLAUx's transcription after Med. 679, which Murray does not print.
  SLIPS: { "376.100495475": "G?" },
  // GLAUx writes the second child's cue at Med. 1272 in lower case and unaccented, and one of Dionysus' unaccented,
  // brackets a supplied cue, and accents Athena's name on the first syllable.
  SPEAKERS: { "παις β": "Παῖς β", "<Παῖς>": "Παῖς", "Διονυσος": "Διόνυσος", "Ἀθήνα": "Ἀθηνᾶ" },
};

export const lemmas = (): Promise<Set<string>> => glauxTextLemmas(EURIPIDES);
export const build = () => buildGlauxText(EURIPIDES);
