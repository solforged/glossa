// Persian: Ferdowsi's Shahnameh (Rostam and Sohrab) and the Persian House of Wisdom readings (Bayhaqī, Ibn Sīnā, and
// al-Bīrūnī's bilingual Tafhīm).
import type { ReaderSite } from "../../../src/sites/types";
import { site as shahnameh } from "./shahnameh/site";
import { site as wisdom } from "./wisdom/site";

export const site: ReaderSite = {
  id: "persian",
  name: "Persian",
  shortName: "Persian",
  eyebrow: "Ferdowsi · Bayhaqī · Ibn Sīnā · al-Bīrūnī",
  lede: `${shahnameh.lede} Also includes the <i>House of Wisdom</i> selections (Bayhaqī on Ḥasanak, Ibn Sīnā’s ` +
    "<i>Dāneshnāma</i> logic, and al-Bīrūnī’s bilingual <i>Tafhīm</i>).",
  credits: `${shahnameh.credits} ${wisdom.credits}`,
  corpus: "the Persian texts",
  searchHint: shahnameh.searchHint,
  searchPlaceholder: shahnameh.searchPlaceholder,
  countNote: `${shahnameh.countNote} In the House of Wisdom selections, counts include only forms annotated in the reading glossary.`,
  sides: wisdom.sides,
  collections: [
    {
      ...shahnameh.collections[0]!,
      sourceNotes: shahnameh.sourceNotes,
      notes: shahnameh.notes,
    },
    {
      ...wisdom.collections[0]!,
      title: "House of Wisdom",
      subtitle: "Bayhaqī · Ibn Sīnā · al-Bīrūnī",
      intro: wisdom.lede,
      notes: wisdom.notes,
    },
  ],
  groups: [...shahnameh.groups, ...wisdom.groups],
  works: [...shahnameh.works, ...wisdom.works],
  sourceNotes: {},
};
