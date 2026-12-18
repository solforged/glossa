import { wisdomSite } from "../../../wisdom/site";

export const site = wisdomSite("Persian",
  "Bayhaqī follows Ḥasanak from the Ghaznavid court to the scaffold. Ibn Sīnā asks what changes between understanding the word ‘peri’ and believing that a peri exists.",
  "e.g. حسنک, وزیر, vizier", [
    { slug: "hasanak", abbr: "Bayh.", title: "بر دار کردن حسنک", english: "The hanging of Ḥasanak",
      summary: "The story of Ḥasanak the vizier in book VI of Bayhaqī’s History. The first number identifies the Ganjoor section; the second is the reading unit within it.",
      levels: [{ name: "Section", list: true, opening: true }, { name: "Reading unit" }], edition: "Bayhaqī, Tārīkh, book VI (Ganjoor section numbering)" },
    { slug: "daneshnama", abbr: "Dān. Manṭ.", title: "منطق دانشنامهٔ علائی", english: "Ibn Sīnā: the opening of the Logic",
      summary: "The preface to the Dāneshnāma-ye ʿAlāʾī and the first discussion of logic. At 5.1–5.2 Ibn Sīnā distinguishes grasping a meaning from assenting to a claim. Citations give the printed page and reading unit.",
      levels: [{ name: "Page", list: true, opening: true }, { name: "Passage" }], edition: "Ibn Sīnā, Logic, ed. Moʿīn and Meškāt, Hamadan (1383 Š./2004), pp. 1–10" },
  ]);
