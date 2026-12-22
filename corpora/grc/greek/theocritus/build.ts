// Builds Theocritus for the Ancient Greek reader (corpora/grc/greek/build.ts) from GLAUx alone (lib/glaux-text.ts): the
// first Idyll beside the reader's own English (<work>.en.md), a speech or a stanza of the song per row, each turn under
// its speaker. GLAUx's file holds all thirty Idylls, cited "idyll.line"; each work takes its own.
import { join } from "node:path";
import { buildGlauxText, glauxTextLemmas, type GlauxTextCollection } from "../lib/glaux-text";
import { HEADINGS } from "./headings";
import { theocritus } from "./site";
import { glauxFile } from "./sources";

const THEOCRITUS: GlauxTextCollection = {
  id: "theocritus",
  noteKey: "tr",
  works: theocritus.works.map((info) => ({
    info, glaux: glauxFile, english: join(import.meta.dir, `${info.slug}.en.md`), parts: HEADINGS[info.slug], verse: true,
    select: (token) => token.line.startsWith(`${info.slug.replace("idyll-", "")}.`),
  })),
  // GLAUx's lemmas of Theocritus' Doric that the dictionaries do not list, by the lemma they list: crasis (ᾡπόλος,
  // χὡκ, χὥδωνις, ὥλαφος), Doric forms (ὡξ for ἐκ, ὁκά, ζατεῦσα, δεδοίκαμες, ᾁδεις) and garbled lemmas.
  LEMMA_FIXES: {
    "ὁκάς": "ὅκα",
    "ὡξ": "ἐκ",
    "χὡκ": "ἐκ",
    "ᾡπόλος": "αἰπόλος",
    "ὁͅπόλοςς": "ὁ", // ᾡπόλος (1.87), which GLAUx tags as a pronoun: its article
    "χὥδωνις": "Ἄδωνις",
    "ὥλαφος": "ἔλαφος",
    "ζατέρχομαι": "ζητέω",
    "τήνης": "τῆνος",
    "δεδοικάμω": "δείδω",
    "ἐκλελάθω": "ἐκλανθάνω",
    "σκιρτασέω": "σκιρτάω",
    "λυγίζομαι": "λυγίζω",
    "νεμεσσητός": "νεμεσητός",
    "ἀγαθος": "ἀγαθός",
    "μελίσσω": "μελίζω",
    "τοσσῆνον": "τοσσῆνος",
  },
  NO_ENTRY: {},
};

export const lemmas = (): Promise<Set<string>> => glauxTextLemmas(THEOCRITUS);
export const build = () => buildGlauxText(THEOCRITUS);
