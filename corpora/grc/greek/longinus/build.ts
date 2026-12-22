// Builds "Longinus" for the Ancient Greek reader (corpora/grc/greek/build.ts) from GLAUx alone (lib/glaux-text.ts), On the
// Sublime beside the reader's own English (<work>.en.md), a chapter or part of one per row. The manuscript's lost
// leaves, which GLAUx marks, are printed as "…".
import { join } from "node:path";
import { buildGlauxText, glauxTextLemmas, type GlauxTextCollection } from "../lib/glaux-text";
import { HEADINGS } from "./headings";
import { longinus } from "./site";
import { glauxFile, type LonginusWork } from "./sources";

const LONGINUS: GlauxTextCollection = {
  id: "longinus",
  noteKey: "tr",
  works: longinus.works.map((info) => ({
    info, glaux: glauxFile(info.slug as LonginusWork), english: join(import.meta.dir, `${info.slug}.en.md`), parts: HEADINGS[info.slug], lacunae: true,
  })),
  // GLAUx's automatic lemmas the dictionaries do not know: Sappho's Aeolic forms (10.2), crasis (τἀχιλλέως, κἀκείνης),
  // Perseus's misprints (σκοπτῇ, νοῦτο, μεγολοφυΐας) and rare compounds, by the lemma the dictionaries list.
  LEMMA_FIXES: {
    "ἀναλανθάνω": "ἀναληθής",
    "μεγαλόφρον": "μεγαλόφρων",
    "σκοπτεύς": "σκοπιά",
    "ἐπεισόδιον": "ἐπεισόδιος",
    "γελαίω": "γελάω",
    "πτοάζω": "πτοέω",
    "ὑπαδοδρομάκω": "ὑποτρέχω",
    "ὀππάτεσμι": "ὄμμα",
    "ὅρημα": "ὁράω",
    "ἐπιρρόμβειμι": "ἐπιρρομβέω",
    "κακχέω": "καταχέω",
    "διαριστεύω": "διαριστεύομαι",
    "συνΒακχεύω": "συμβακχεύω",
    "τἀχιλλεύς": "Ἀχιλλεύς",
    "ἐναλήθω": "ἐναλήθης",
    "προσεκπίτνω": "προσεκπίπτω",
    "κατακιρνάω": "κατακίρνημι",
    "ἐμπνεύζομαι": "ἐμπνέω",
    "ῥητορική": "ῥητορικός",
    "παντοίως": "παντοῖος",
    "συγπληθύω": "συμπληθύνω",
    "ὑποστηρίγνυμαι": "ὑποστηρίζω",
    "νοῦτο̅": "οὗτος",
    "ἐπείτιδω": "ἐπεί",
    "ἐπείτοιγω": "ἐπεί",
    "ἐπείτοι": "ἐπεί",
    "κά̓κες": "ἐκεῖνος",
    "ἀντανοίγνυμι": "ἀντανοίγω",
    "μεγολοφυΐα": "μεγαλοφυΐα",
    "περαιτέρω": "πέρα",
    "προεκπίτνω": "προεκπίπτω",
    "κατάρυθμα": "κατάρρυθμος",
    "ὁμοειδία": "ὁμοείδεια",
    "πιστευτέος": "πιστεύω",
    "κρᾶον": "κράτιστος",
    "συμπτερόω": "συμπτερόομαι",
    "συναραιόω": "ἀραιόω",
    "ἀδιανέμητος": "διανέμω",
    "προσπεριορίζω": "περιορίζω",
  },
  NO_ENTRY: {
    "ἀποπλάσσω": "“mould, model after”: a compound of πλάσσω neither dictionary lists",
    "προσεπιθεωρητέον": "“one must consider besides”: a verbal adjective neither dictionary lists",
  },
  // Perseus prints σχήματος, ματος (16.2) where Roberts has σχήματος.
  SLIPS: { "277.117949620": "ματος" },
};

export const lemmas = (): Promise<Set<string>> => glauxTextLemmas(LONGINUS);
export const build = () => buildGlauxText(LONGINUS);
