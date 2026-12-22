// Builds Aeschylus for the Ancient Greek reader (corpora/grc/greek/build.ts) from GLAUx alone (lib/glaux-text.ts), each play
// beside the reader's own English (<work>.en.md), a speech, exchange or strophe per row, each turn under its speaker.
import { join } from "node:path";
import { buildGlauxText, glauxTextLemmas, type GlauxTextCollection } from "../lib/glaux-text";
import { HEADINGS } from "./headings";
import { aeschylus } from "./site";
import { glauxFile, type AeschylusWork } from "./sources";

const AESCHYLUS: GlauxTextCollection = {
  id: "aeschylus",
  noteKey: "tr",
  works: aeschylus.works.map((info) => ({
    info, glaux: glauxFile(info.slug as AeschylusWork), english: join(import.meta.dir, `${info.slug}.en.md`), verse: true,
    parts: HEADINGS[info.slug],
  })),
  // GLAUx's lemmas the dictionaries do not list, by the lemma they list (n-s---fg- is a tag in the lemma's place, Ag. 950;
  // κυπτός is Perseus's misprint of κρυπτός, Cho. 773).
  LEMMA_FIXES: {
    "ἵκταρ": "ἴκταρ",
    "βρεσβύς": "πρέσβυς",
    "περιόργως": "περιοργής",
    "νυμφότιμον": "νυμφότιμος",
    "προσβλώσκω": "προσμολεῖν",
    "n-s---fg-": "ξένος",
    "μελάγκερος": "μελάγκερως",
    "προσείδομαι": "προσέοικα",
    "πυρδαῆτις": "πυρδαής",
    "κυπτός": "κρυπτός",
    "ἐπαναθρῳσκω": "ἀναθρῴσκω",
    "νησιῶτις": "νησιώτης",
    "αὐθημερόν": "αὐθημερεί",
    "ἀσαφηνής": "ἀσαφής",
    "ᾉδοβάτης": "Ἁιδοβάτης",
    "οἰοῖ": "οἴ",
    "οἰοιοῖ": "οἴ",
  },
  NO_ENTRY: {
    "ἀτλησικάρδιος": "“of unenduring heart” (Ag. 430): the LSJ lists only τλησικάρδιος",
    "πρότονος": "“forestay” (Ag. 897): the LSJ names it only under ἐπίτονος",
    "παραμάω": "“heap up beside” (Ag. 986): a compound of ἀμάω neither dictionary lists",
    "ἐπεγχύδην": "“poured in, without stint” (Ag. 1137, ἐπεγχύδαν): neither dictionary lists it",
    "δυσφροίμιος": "“of ill prelude” (Ag. 1216): neither dictionary lists it",
    "πανάρκετος": "“all-sufficing” (Cho. 70, παναρκέτας): neither dictionary lists it",
    "χρυσόκμητος": "“wrought of gold” (Cho. 617): neither dictionary lists it",
    "ἐπεικότως": "“fittingly” (Cho. 628): an adverb from the perfect of ἐπέοικε, which neither dictionary lists",
    "θετοσκυθρωπός": "“with a put-on scowl” (Cho. 738): neither dictionary lists it",
    "ὀξυχρεκτός": "“shrill-struck” (Cho. 822, ὀξύκρεκτον): neither dictionary lists it",
    "ἀνεπίμομφος": "“blameless” (Cho. 830): the LSJ lists only ἐπίμομφος",
    "πύπαξ": "a cry of the Furies (Eum. 143): neither dictionary lists it",
    "ἐκματεύω": "“search out” (Eum. 247): a compound of ματεύω neither dictionary lists",
    "περεσκηνόω": "“wrapped as in a tent” (Eum. 634, περεσκήνωσεν): a compound of σκηνόω neither dictionary lists",
    "ματροκασιγνήτης": "“sisters by one mother” (Eum. 962): neither dictionary lists it",
    "τηλέπλαγκτος": "“far-wandering” (PV 577, τηλέπλαγκτοι): neither dictionary lists it",
    "εὐνήτειρα": "“bedfellow” (PV 896, εὐνάτειραν): neither dictionary lists it",
    "ἀμίστρης": "Amistres, a Persian commander (Pers. 21)",
    "ἀστασπης": "Astaspes, a Persian commander (Pers. 22)",
    "μασίστρης": "Masistres, a Persian commander (Pers. 30)",
    "πρωτόμοιρος": "“first to meet their fate” (Pers. 568, πρωτόμοιροι): neither dictionary lists it",
    "ποδουχέω": "“guide the steps” (Pers. 656, ποδούχει): neither dictionary lists it",
    "αἱματοσφαγής": "“of bloody slaughter” (Pers. 816): neither dictionary lists it",
  },
  // GLAUx writes one of the Chorus's cues unaccented (Eum. 140).
  SPEAKERS: { "Χορος": "Χορός" },
  // κἀθέων (Pers. 808), "and godless", tagged as a pronoun.
  TAG_FIXES: { "356.102370970": ["p-p---ng-", "a-p---ng-"] },
};

export const lemmas = (): Promise<Set<string>> => glauxTextLemmas(AESCHYLUS);
export const build = () => buildGlauxText(AESCHYLUS);
