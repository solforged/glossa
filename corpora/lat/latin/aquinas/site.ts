import type { Collection, WorkInfo } from "../../../../src/sites/types";

const THEOLOGY = "Summa Theologiae";
const GENTILES = "Summa contra Gentiles";
const SHORT = "Short works";
const collection = "aquinas";
const latin = "Latin transcription from the Dominican House of Studies mirror";
const candidateLatin = `${latin}; candidate analyses from the Index Thomisticus Treebank and LASLA`;

export const THEOLOGY_PARTS = [
  { code: "FP", first: 1, last: 119, slug: "summa-theologiae-i", abbr: "ST I", title: "Summa Theologiae I",
    english: "First Part", summary: "The prologue and all 119 questions: sacred doctrine, God and the Trinity, creation, angels, and human nature." },
  { code: "FS", first: 90, last: 108, slug: "summa-theologiae-law", abbr: "ST I-II", title: "Summa Theologiae I–II, qq. 90–108",
    english: "Treatise on Law", summary: "The nature and kinds of law: eternal, natural, human, and divine." },
] as const;

export const GENTILES_BOOKS = [
  { book: 1, files: ["1"], chapters: 102, english: "God", translator: "Anton C. Pegis" },
  { book: 2, files: ["2"], chapters: 101, english: "Creation", translator: "James F. Anderson" },
  { book: 3, files: ["3a", "3b"], chapters: 163, english: "Providence", translator: "Vernon J. Bourke" },
  { book: 4, files: ["4"], chapters: 97, english: "Salvation", translator: "Charles J. O’Neil" },
] as const;

export const SHORT_WORKS = [
  { file: "DeEnte&Essentia.htm", slug: "de-ente-et-essentia", abbr: "De ente", title: "De ente et essentia",
    english: "On Being and Essence", summary: "Essence in substances and accidents, and how essence differs from existence.",
    translator: "Joseph Bobik (1965), adapted by Joseph Kenny, O.P." },
  { file: "DePrincNaturae.htm", slug: "de-principiis-naturae", abbr: "De princ. nat.", title: "De principiis naturae",
    english: "On the Principles of Nature", summary: "Matter, form, privation, and the four causes of natural things.",
    translator: "R. A. Kocourek, edited by Joseph Kenny, O.P." },
] as const;

const paragraph = { name: "Paragraph" };
const chapter = { name: "Chapter", list: true, opening: true };

export const aquinas: Collection = {
  info: { id: collection, title: "Thomas Aquinas", subtitle: "Thomas de Aquino", group: "Late Antique & Medieval" },
  groups: [THEOLOGY, GENTILES, SHORT],
  credits: "Aquinas: texts chiefly from the Dominican House of Studies mirror; " +
    'Latin annotation from the Index Thomisticus Treebank (<a href="https://creativecommons.org/licenses/by-nc-sa/3.0/">CC BY-NC-SA 3.0</a>).',
  works: [
    ...THEOLOGY_PARTS.map(({ slug, abbr, title, english, summary }): WorkInfo => ({
      slug, abbr, title, english, summary, collection, group: THEOLOGY,
      levels: [{ name: "Question", list: true }, { name: "Article" }, paragraph],
      sources: { la: candidateLatin, en: "Fathers of the English Dominican Province (Benziger, 1947)" },
    })),
    ...GENTILES_BOOKS.map(({ book, english, translator }): WorkInfo => ({
      slug: `summa-contra-gentiles-${book}`, abbr: `SCG ${book}`, title: `Summa contra Gentiles, Book ${book}`,
      english, summary: `Book ${book} of the Summa contra Gentiles.`, collection, group: GENTILES,
      levels: [{ name: "Book" }, chapter, paragraph],
      sources: { la: `${latin}; annotation from the Index Thomisticus Treebank`, en: translator },
    })),
    ...SHORT_WORKS.map(({ slug, abbr, title, english, summary, translator }): WorkInfo => ({
      slug, abbr, title, english, summary, collection, group: SHORT,
      levels: [chapter, paragraph], sources: { la: candidateLatin, en: translator },
    })),
  ],
};
