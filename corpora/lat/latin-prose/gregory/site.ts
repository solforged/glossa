// Gregory of Tours's Histories, books II to IV, Krusch and Levison's Latin beside Dalton's English, one work per book.
// A collection of Latin Prose (corpora/lat/latin-prose/site.ts).
import type { Collection, WorkInfo } from "../../../../src/sites/types";

const GROUP = "Histories";

const BOOKS: readonly (readonly [n: number, english: string, summary: string])[] = [
  [2, "Clovis", "From the death of Martin to the death of Clovis: the Vandals and the Huns, the first Frankish kings, Clovis’s marriage to Clotild, the battle in which he called on her God, his baptism, the vase of Soissons, the war with Alaric and the murder of his kinsmen."],
  [3, "The sons of Clovis", "Theuderic, Chlodomer, Childebert and Lothar share the kingdom: war in Thuringia and Burgundy, the murder of Chlodomer’s sons, the sack of Auvergne, the escape of Attalus, and the reign of Theudebert."],
  [4, "Lothar and his sons", "Lothar becomes sole king and burns his rebel son Chramn; after his death Charibert, Guntram, Sigibert and Chilperic divide the realm, the Lombards raid Gaul, and Sigibert is murdered."],
];

const book = ([n, english, summary]: (typeof BOOKS)[number]): WorkInfo => ({
  slug: `histories-${n}`,
  abbr: `Greg. Tur. Hist. ${n}`,
  title: `Histories, book ${n}`,
  english,
  summary,
  collection: "gregory",
  group: GROUP,
  levels: [{ name: "Book" }, { name: "Chapter", example: "pr" }, { name: "Passage" }],
  paragraphMarks: true,
  sources: { la: "Bruno Krusch and Wilhelm Levison (MGH, 1951)", en: "O. M. Dalton (1927)" },
});

export const gregory: Collection = {
  info: { id: "gregory", title: "Gregory of Tours", subtitle: "Gregorius Turonensis · Decem libri historiarum", group: "Late Antiquity" },
  groups: [GROUP],
  works: BOOKS.map(book),
  credits: "Gregory of Tours: the Latin of Bruno Krusch and Wilhelm Levison (MGH, SS rer. Merov. 1,1) from " +
    "<a href=\"https://www.mgh.de/en/digital-mgh/openmgh\">openMGH</a> (Monumenta Germaniae Historica and Bayerische " +
    "Staatsbibliothek), <a href=\"https://creativecommons.org/licenses/by/4.0/\">CC BY 4.0</a>; O. M. Dalton’s English " +
    "(Oxford, 1927), public domain, from the Internet Archive’s scan.",
};
