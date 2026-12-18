// Arabic: Ibn Khaldūn's Muqaddimah, ʿAbd al-Laṭīf's Ifāda, Ibn ʿAbd al-Ḥakam's Futūḥ Miṣr, and the Arabic House of
// Wisdom readings (including al-Bīrūnī's bilingual Tafhīm).
import type { ReaderSite } from "../../../src/sites/types";
import { site as muqaddimah } from "./muqaddimah/site";
import { site as wisdom } from "./wisdom/site";

export const site: ReaderSite = {
  id: "arabic",
  name: "Arabic",
  shortName: "Arabic",
  eyebrow: "Ibn Khaldūn · ʿAbd al-Laṭīf · Ibn ʿAbd al-Ḥakam · House of Wisdom",
  lede: `${muqaddimah.lede} Also includes the <i>House of Wisdom</i> selections (Ḥunayn on Galen, the Medina pact, ` +
    "al-Kindī’s <i>On First Philosophy</i>, al-Ṭabarī’s Kūfans’ letters, and al-Bīrūnī’s bilingual <i>Tafhīm</i>).",
  credits: `${muqaddimah.credits} ${wisdom.credits}`,
  corpus: "the Arabic texts",
  searchHint: muqaddimah.searchHint,
  searchPlaceholder: muqaddimah.searchPlaceholder,
  countNote: `${muqaddimah.countNote} In the House of Wisdom selections, counts include only forms annotated in the reading glossary.`,
  sides: wisdom.sides,
  collections: [
    ...muqaddimah.collections,
    {
      ...wisdom.collections[0]!,
      title: "House of Wisdom",
      subtitle: "Ḥunayn · Medina pact · al-Kindī · al-Ṭabarī · al-Bīrūnī",
      intro: wisdom.lede,
      notes: wisdom.notes,
    },
  ],
  groups: [...muqaddimah.groups, ...wisdom.groups],
  works: [...muqaddimah.works, ...wisdom.works],
  sourceNotes: {},
  notes: muqaddimah.notes,
};
