import { wisdomSite } from "../../../wisdom/site";

export const site = wisdomSite("Arabic",
  "Ḥunayn explains how he repaired his translation of Galen. The Medina pact sets out who owes whom aid. Al-Kindī asks what a philosopher owes to those who found only part of the truth. Al-Ṭabarī preserves the Kūfans’ letters inviting al-Ḥusayn before Karbalāʾ.",
  "e.g. جالينوس, يثرب, الكوفة, ransom", [
    { slug: "hunayn", abbr: "Ḥun.", title: "رسالة حنين بن إسحاق", english: "Ḥunayn on translating Galen",
      summary: "Ḥunayn ibn Isḥāq’s letter to ʿAlī ibn Yaḥyā: the preface (0) and the complete entry on Galen’s On Sects (3). Entries 1 and 2 are not reproduced.",
      levels: [{ name: "Entry", list: true, opening: true }, { name: "Passage" }], edition: "Ḥunayn’s Risāla, ed. G. Bergsträsser (1925)" },
    { slug: "medina", abbr: "Med.", title: "صحيفة المدينة", english: "The Medina pact in Ibn Hishām’s Sīra",
      summary: "Ibn Isḥāq introduces the written agreement; the pact then names the parties and their obligations. Part 1 is the narrative frame; part 2 is the pact. Clause divisions are editorial.",
      levels: [{ name: "Part", list: true, opening: true }, { name: "Reading unit" }], edition: "Ibn Isḥāq’s Sīra as transmitted by Ibn Hishām" },
    { slug: "kindi", abbr: "Kind.", title: "في الفلسفة الأولى", english: "Al-Kindī: On First Philosophy",
      summary: "The complete opening address to al-Muʿtaṣim: the four questions of inquiry, a debt to thinkers who spoke other languages, and why even an opponent of philosophy must give reasons. Cite by printed page and reading unit.",
      levels: [{ name: "Page", list: true, opening: true }, { name: "Passage" }], edition: "Al-Kindī, ed. Abū Rīda, vol. I (1950), pp. 97–105" },
    { slug: "tabari", abbr: "Ṭab.", title: "مراسلة الكوفيين الحسين", english: "Al-Ṭabarī: the Kūfans’ letters to al-Ḥusayn",
      summary: "Year 60 AH, Abū Mikhnaf’s fuller account: Ibn Muṭīʿ’s warning against Kūfa, three waves of Kūfan letters, al-Ḥusayn’s reply, the Basra report, Muslim ibn ʿAqīl’s desert letters, and the assembly in Kūfa. Quoted letters appear on separate labeled rows; cite by printed page and passage.",
      levels: [{ name: "Page", list: true, opening: true }, { name: "Passage" }], edition: "Al-Ṭabarī, Tārīkh, ed. Muḥammad Abū l-Faḍl Ibrāhīm, vol. V (1967), pp. 351–355" },
  ]);
