// Builds the Homeric Hymns for the Ancient Greek reader (corpora/grc/greek/build.ts) from GLAUx alone (lib/glaux-text.ts),
// each hymn beside the reader's own English (<work>.en.md), an episode or speech per row. The editor's restorations of
// the papyrus-damaged lines print as supplied, and his lacuna as "…".
import { join } from "node:path";
import { buildGlauxText, glauxTextLemmas, type GlauxTextCollection } from "../lib/glaux-text";
import { HEADINGS } from "./headings";
import { hymns } from "./site";
import { glauxFile, type HymnWork } from "./sources";

const HYMNS: GlauxTextCollection = {
  id: "hymns",
  noteKey: "tr",
  works: hymns.works.map((info) => ({
    info, glaux: glauxFile(info.slug as HymnWork), english: join(import.meta.dir, `${info.slug}.en.md`), parts: HEADINGS[info.slug],
    verse: true, lacunae: true, restored: true,
  })),
  // Lemmas the dictionaries list under another headword.
  LEMMA_FIXES: {
    "ἀπρίατος": "ἀπριάτην", "ἡμέτερόνδε": "ἡμέτερος", "κατενήνοθε": "ἐνήνοθε", "τύνω": "ἐντύνω",
    "ἐγρεμάχη": "ἐγρεμάχης", "ἐφέστιον": "ἐφέστιος", "ἀπέργνυμι": "ἀπείργω", "ἐκγεγαίω": "ἐκγίγνομαι",
    "ταρβέσκω": "ταρβέω", "ὀνοταστός": "ὀνοστός", "ἀναφανάω": "ἀναφαίνω", "ἀναπηρόω": "ἀναπηρόομαι",
    "προβιβάω": "προβιβῶν", "καθάειμαν": "καταειμένος", "καταερίκνυμι": "κατείργω",
  },
  NO_ENTRY: {},
};

export const lemmas = (): Promise<Set<string>> => glauxTextLemmas(HYMNS);
export const build = () => buildGlauxText(HYMNS);
