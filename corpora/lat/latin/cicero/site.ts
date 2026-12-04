// Cicero: the four speeches In Catilinam and the dialogues De Senectute and De Amicitia in Latin (with
// LASLA's annotation) and English, one section per row; and the Pro Archia beside the reader's own English.
import type { Collection, WorkInfo } from "../../../../src/sites/types";

const GROUPS = ["In Catilinam", "Dialogues", "Pro Archia"] as const;

const speech = (n: number, english: string, summary: string): WorkInfo => ({
  slug: `in-catilinam-${n}`,
  abbr: `Cat. ${n}`,
  title: `In Catilinam ${n}`,
  english,
  summary,
  collection: "cicero",
  group: GROUPS[0],
  levels: [{ name: "Section" }],
  sources: {
    la: "A. C. Clark (1908); annotation LASLA (CC BY-NC-SA 4.0)",
    en: "C. D. Yonge (1856)",
  },
});

const dialogue = (slug: string, abbr: string, title: string, english: string, summary: string): WorkInfo => ({
  slug,
  abbr,
  title,
  english,
  summary,
  collection: "cicero",
  group: GROUPS[1],
  levels: [{ name: "Section" }],
  sources: {
    la: "W. A. Falconer (1923); annotation LASLA (CC BY-NC-SA 4.0)",
    en: "W. A. Falconer (1923)",
  },
});

export const cicero: Collection = {
  info: {
    id: "cicero", title: "Cicero", subtitle: "M. Tullius Cicero · Speeches and dialogues",
    notes: {
      credit: "Translator’s note (Falconer 1923, Yonge 1856, via the Perseus Digital Library; for the Pro Archia, the " +
        "reader’s own draft translation, AI-assisted and not yet reviewed).",
      introLabel: "Introduction",
    },
    group: "Prose",
  },
  credits: "Cicero: A. C. Clark’s Latin (1908, 1911), C. D. Yonge’s English (1856), and W. A. Falconer’s Latin and English " +
    "(1923); the English of the Pro Archia is the reader’s own AI-assisted draft, awaiting review.",
  groups: GROUPS,
  works: [
    speech(1, "First Speech against Catiline", "8 November 63 BC, in the Senate: Cicero confronts Catiline with " +
      "the conspiracy he has uncovered and urges him to leave Rome."),
    speech(2, "Second Speech against Catiline", "9 November, to the people: Catiline has gone to his army; Cicero " +
      "describes the conspirators he left behind and promises the city's safety."),
    speech(3, "Third Speech against Catiline", "3 December, to the people: the Allobroges' letters have exposed the " +
      "conspirators in Rome, who have confessed before the Senate."),
    speech(4, "Fourth Speech against Catiline", "5 December, in the Senate: on the punishment of the arrested " +
      "conspirators, between Silanus's proposal of death and Caesar's of life imprisonment."),
    dialogue("de-senectute", "Sen.", "Cato Maior de Senectute", "Cato the Elder on Old Age", "Cato, aged 84, tells " +
      "Scipio and Laelius why old age is not wretched: it need not end work, weaken the body past use, lose all " +
      "pleasure, or fear death."),
    dialogue("de-amicitia", "Amic.", "Laelius de Amicitia", "Laelius on Friendship", "Soon after the death of Scipio " +
      "in 129 BC, Laelius talks with his sons-in-law Fannius and Scaevola about friendship, which only good men can share."),
    {
      slug: "pro-archia",
      abbr: "Arch.",
      title: "Pro Archia",
      english: "In Defence of the Poet Archias",
      summary: "62 BC: Cicero defends the Roman citizenship of his old teacher, the Greek poet Archias, and turns the " +
        "case into a praise of literature, which refreshes the mind, keeps the examples of the past alive and gives " +
        "great men and their country lasting glory.",
      collection: "cicero",
      group: GROUPS[2],
      levels: [{ name: "Section" }],
      sources: {
        la: "A. C. Clark (1911); annotation LASLA (CC BY-NC-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
  ],
};
