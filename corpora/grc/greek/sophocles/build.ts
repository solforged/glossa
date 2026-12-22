// Builds Sophocles for the Ancient Greek reader (corpora/grc/greek/build.ts) from GLAUx alone (lib/glaux-text.ts), each play
// beside the reader's own English (<work>.en.md), a speech, exchange or strophe per row, each turn under its speaker.
import { join } from "node:path";
import { buildGlauxText, glauxTextLemmas, type GlauxTextCollection } from "../lib/glaux-text";
import { HEADINGS } from "./headings";
import { sophocles } from "./site";
import { glauxFile, type SophoclesWork } from "./sources";

const SOPHOCLES: GlauxTextCollection = {
  id: "sophocles",
  noteKey: "tr",
  works: sophocles.works.map((info) => ({
    info, glaux: glauxFile(info.slug as SophoclesWork), english: join(import.meta.dir, `${info.slug}.en.md`), verse: true,
    parts: HEADINGS[info.slug],
  })),
  // An adverb GLAUx lemmatizes as its own word, a deponent in the active, a Doric form (OT 151) and a particle the
  // dictionaries list under τοιγάρ (OT 1519). In the Oedipus at Colonus, GLAUx's garbled lemmas of crasis, elided
  // and Doric forms, and of Perseus's misprints τείθων (797) and διάζετον (1619) for πείθων and διάξετον. In the
  // Philoctetes, GLAUx's garbled lemmas of crasis (οὑκείνου 625, ἐμοὔστι 812), of contracted and Doric forms, of a
  // drawn-out cry (746) and of two words it takes for verbs (εἰσοπίσω 1103, πέργαμα 1334; see TAG_FIXES). In the
  // Women of Trachis, a feminine the dictionaries list under its masculine, a compound of βλώσκω and a middle.
  LEMMA_FIXES: {
    "Οὐταῖος": "Οἰταῖος",
    "οἷον": "οἷος", "συμφράζω": "συμφράζομαι", "ἁδυεπής": "ἡδυεπής", "τοιγαροῦν": "τοιγάρ",
    "προσταλάω": "προστέλλω", "συνθάω": "σύνθημα", "ε͂νδος": "ὅδε", "εῖνδος": "ὅδε", "ποτόν": "ποτός",
    "νήλιπος": "νηλίπους", "ἐξεφίστημι": "ἐξεπίσταμαι", "διασκεδάω": "διασκεδάννυμι", "ἐπινίζω": "ἐπινίσσομαι",
    "τηλικόσς": "τηλικόσδε", "τήλικαισδος": "τηλικόσδε", "τοσήνς": "τοσόσδε", "τείθημι": "πείθω",
    "ἐξανασχάω": "ἐξανέχω", "χά̓ς": "ἕτερος", "χᾶ̓ς": "ἕτερος", "σχέθω%": "ἔχω", "διάζω": "διάγω",
    "ἐξαφοράω": "ἐξοράω", "προσβλώσκω": "βλώσκω", "πάγχρυσος": "παγχρύσεος",
    "προυσσω": "προέχω", "προυφανάω": "προφαίνω", "προυφαίνω": "προφαίνω", "τοσῷς": "τοσόσδε", "περισέω": "πέρθω",
    "ὁΰκεινος": "ἐκεῖνος", "ἔμοοι": "ἐγώ", "ταῦτος": "οὗτος", "παπαππαπαππαπαππαπαῖ": "παπαῖ", "εἰσοπίζω": "εἰσοπίσω",
    "περιγαμέω": "Πέργαμον", "νησιῶτις": "νησιώτης", "ἐπιβλώσκω": "βλώσκω", "ἐκμαίνομαι": "ἐκμαίνω",
  },
  NO_ENTRY: {
    "διαπωτάομαι": "“flies abroad” (OT 1310): a compound of πωτάομαι neither dictionary lists",
    "αὐτόπετρος": "“of natural rock” (OC 192): neither dictionary lists it",
    "ἡλιοστεγής": "“shading from the sun” (OC 313): neither dictionary lists it",
    "ἐρίβοια": "Eriboea, Ajax’s mother (Aj. 569): the dictionaries list her only under the adjective",
    "ἀᾶ": "“ah, ah!”, a cry of pain (Phil. 732, 737)",
  },
  // εἰσοπίσω, "hereafter" (Phil. 1103), and πέργαμα, Troy's citadel (Phil. 1334), tagged as verbs.
  TAG_FIXES: { "692.100848768": ["v1sfia---", "d--------"], "849.100850349": ["v1saia---", "n-p---na-"] },
  // GLAUx accents Athena's name on the first syllable.
  SPEAKERS: { "Ἀθήνα": "Ἀθηνᾶ" },
};

export const lemmas = (): Promise<Set<string>> => glauxTextLemmas(SOPHOCLES);
export const build = () => buildGlauxText(SOPHOCLES);
