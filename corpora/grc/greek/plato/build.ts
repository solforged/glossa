// Plato: the reader's drafts or Perseus's Loeb English, facing Burnet's Greek by Stephanus section.
import { join } from "node:path";
import type { Translation } from "../../../../scripts/core/translation";
import { cached } from "../common";
import { buildGlauxText, glauxTextLemmas, type GlauxTextCollection } from "../lib/glaux-text";
import { LEMMA_FIXES, NO_ENTRY } from "./annotation";
import { HEADINGS } from "./headings";
import { parseLoeb } from "./loeb";
import { plato } from "./site";
import { SOURCES } from "./sources";

function collection(): GlauxTextCollection {
  const read = cached("plato");
  let translations = new Map<string, Translation>();
  return {
    id: "plato",
    noteKey: "tr",
    works: plato.works.map((info) => {
      const { slug } = info;
      const book = /^(republic|laws)-(\d+)$/u.exec(slug);
      const work = book?.[1] ?? slug;
      const glaux = `${work}.xml`;
      const loeb = `${work}.en.xml`;
      const parts = HEADINGS[slug];
      if (!(loeb in SOURCES)) return { info, glaux, parts, english: join(import.meta.dir, `${slug}.en.md`) };
      return {
        info, glaux, parts,
        select: book ? (token) => token.book === book[2] : undefined,
        english: async (tokens) => {
          if (!translations.has(slug)) translations = parseLoeb(await read(loeb), work);
          const translation = translations.get(slug);
          if (!translation) throw new Error(`${slug}: missing Loeb book`);
          // Unlike Markdown headings, the Loeb milestones must account for every section, in order.
          let index = 0;
          let last: string | undefined;
          for (const { line } of tokens) {
            if (line === last) continue;
            const id = translation.rows[index++]?.id;
            if (id !== line) throw new Error(`${slug}: Greek ${line} faces English ${id}`);
            last = line;
          }
          if (index < translation.rows.length) throw new Error(`${slug}: no Greek for ${translation.rows[index]!.id}`);
          return translation;
        },
      };
    }),
    LEMMA_FIXES, NO_ENTRY,
    // GLAUx inserts a lone gamma between speakers at Phd. 57a, 58a and 59b, absent from the Perseus Greek.
    SLIPS: {
      "2.101694013": "γ", "9.101694103": "γ", "37.101694608": "γ",
      // A comma GLAUx sets before the question mark or comma of Burnet's text.
      "91.101809868": ",", "573.101986986": ",", "1462.101787628": ",",
    },
    repairText(file, tokens) {
      if (file === "philebus.xml") {
        // At 18d the conjunction has been joined to the name; give each word its own analysis.
        const i = tokens.findIndex((t) => t.at === "161.101829329");
        const name = tokens[i]!;
        if (name.form !== "καὶΠρώταρχος") throw new Error("Phlb. 18d: expected καὶΠρώταρχος");
        name.form = name.lemma = "Πρώταρχος";
        tokens.splice(i, 0, { ...name, at: `${name.at}.1`, form: "καὶ", lemma: "καί", postag: "c--------", relation: "COORD" });
      }
      for (const token of tokens) {
        switch (token.at) {
          case "508.101833900": token.form = "τοῦτο"; break; // Phlb. 30e, stray closing brace
          case "1020.102210870": // Laws 681e: the page marker in G?ἐπεὶ obscured the conjunction.
            token.lemma = "ἐπεί";
            token.postag = "c--------";
            break;
          case "34.102033423": token.form = "τρόπον"; break;
          case "2884.102096532": token.form = "χαλεπῶς"; break;
          case "3790.102110856": token.form = "νεουργὸν"; break;
          case "847.102180659": token.form = "τἀναίτια"; break;
          case "546.102331797": token.form = "ποτὲ"; break;
          case "648.102334652": token.form = "ἀντιλέγεται"; break;
          case "1225.101823305": case "421.101832677": token.lemma = "τις"; break;
        }
      }
    },
    TAG_FIXES: {
      "987.101712874": ["z--------", "a-s---mac"], // μείζω, Phd. 101b
      "508.101833900": ["z--------", "p-s---nn-"], // τοῦτο, Phlb. 30e
      "594.101728357": ["v2sfia---", "n-p---fn-"], // περιθειώσεις, Cra. 405b
      "747.101882544": ["v1siia---", "n-s---ma-"], // ἐπεξέλεγχον, Phdr. 267a
      "766.101731035": ["a-s---fa-", "n-s---fa-"], // ἑπεϊστήμην, Cra. 412a, 437a
      "1390.101741088": ["v1spom---", "n-s---fa-"],
      "196.102035743": ["v3spia---", "a-s---fd-"], // ’μῇ, Hp. Mi. 371c
      "847.102180659": ["v3spim---", "a-p---nn-"], // τἀναίτια, Ti. 88a
      // The verbal adjectives καταβατέον, ἀναθετέον and μεταθετέον, tagged as participles.
      "4220.102119092": ["v-sppann-", "a-s---nn-"],
      "3170.102262129": ["v-sppann-", "a-s---nn-"],
      "110.102044689": ["v-sppann-", "a-s---nn-"],
      "4591.102297933": ["v-sppann-", "a-s---nn-"],
      "3980.102283426": ["v-sppann-", "a-s---nn-"],
    },
    SPEAKERS: { "Εὐθύδημος #Διονυσόδωρος": "Εὐθύδημος καὶ Διονυσόδωρος" },
  };
}

export const lemmas = (): Promise<Set<string>> => glauxTextLemmas(collection());
export const build = () => buildGlauxText(collection());
