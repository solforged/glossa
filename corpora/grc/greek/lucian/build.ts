// Builds Lucian for the Ancient Greek reader (corpora/grc/greek/build.ts) from GLAUx alone (lib/glaux-text.ts): the two
// books of the True Histories beside the reader's own English (<work>.en.md), a section per row. GLAUx's file holds
// both books; each work takes its own.
import { join } from "node:path";
import { buildGlauxText, glauxTextLemmas, type GlauxTextCollection } from "../lib/glaux-text";
import { HEADINGS } from "./headings";
import { lucian } from "./site";
import { glauxFile } from "./sources";

const LUCIAN: GlauxTextCollection = {
  id: "lucian",
  noteKey: "tr",
  works: lucian.works.map((info) => ({
    info, glaux: glauxFile, english: join(import.meta.dir, `${info.slug}.en.md`), parts: HEADINGS[info.slug],
    select: (token) => token.book === info.slug.replace("true-histories-", ""),
  })),
  // GLAUx's lemmas the dictionaries do not list, by the lemma they list (ἀπoβρέχω has a Latin o; πηρεληλύθειμνυμι is
  // GLAUx's garbling of παρεληλύθειμεν, VH 2.29).
  LEMMA_FIXES: {
    "γυμνάσιος": "γυμνάσιον",
    "οἷον": "οἷος",
    "ἐνεσθίω": "ἐσθίω",
    "αὐθημερόν": "αὐθήμερος",
    "ποτόν": "ποτός",
    "ἀπoβρέχω": "ἀποβρέχω",
    "μεσόγαια": "μεσόγαιος",
    "μεσονύκτιον": "μεσονύκτιος",
    "πηρεληλύθειμνυμι": "παρέρχομαι",
    "’πολέμιος": "πολέμιος",
    "’προχειρίζω": "προχειρίζω",
  },
  NO_ENTRY: {
    "γαστροκνημία": "“calf of the leg”, where the Moon-men carry their unborn: a word neither dictionary lists",
    "ἐλλεβορίζω": "“dose with hellebore” (VH 2.18): neither dictionary lists it; see ἑλλέβορος",
  },
};

export const lemmas = (): Promise<Set<string>> => glauxTextLemmas(LUCIAN);
export const build = () => buildGlauxText(LUCIAN);
