import type { ReaderSite, WorkInfo } from "../../src/sites/types";

/** Two readers on the same shelf: each uses its own source language, search keys and lexicon. */
export function wisdomSite(language: "Arabic" | "Persian", lede: string, searchPlaceholder: string,
  works: (Pick<WorkInfo, "slug" | "abbr" | "title" | "english" | "summary" | "levels"> & { edition: string })[],
): ReaderSite {
  const arabic = language === "Arabic";
  const code = arabic ? "ar" : "fa";
  const name = `House of Wisdom: ${language}`;
  const other = arabic ? "Persian" : "Arabic";
  const otherCode = arabic ? "fa" : "ar";
  const group = `${language} readings`;
  return {
    id: `wisdom-${language.toLowerCase()}`, name, shortName: name,
    eyebrow: "House of Wisdom · Arabic and Persian readings",
    lede: `${lede} In al-Bīrūnī’s <i>Tafhīm</i>, compare the Arabic and Persian versions of the same geometry questions. Read the <a href="#/${other.toLowerCase()}/house-of-wisdom">${other} selections</a> on the same shelf.`,
    credits: "New AI-assisted English drafts translated from the original texts. Open <i>About this edition</i> in each work for the source, reuse terms and editorial divisions. Selected terms have a reading gloss and word class; the texts are not fully parsed.",
    corpus: `the ${language} readings`, searchPlaceholder,
    searchHint: `Search the ${language} originals with or without vowel marks. The facing text is English except in the bilingual Tafhīm.`,
    countNote: "Counts include only the written forms annotated in the reading glossary, not every occurrence of a dictionary headword.",
    sides: [{ id: code, label: language, role: "source" }, { id: "en", label: "English", role: "translation", lang: "en" },
      { id: otherCode, label: other, role: "translation", lang: otherCode, dir: "rtl" }],
    collections: [{ id: "house-of-wisdom", title: name }], groups: [group],
    works: [...works.map(({ edition, ...work }) => ({ ...work, collection: "house-of-wisdom", group,
      sources: { [code]: edition, en: `Glossa’s AI-assisted draft translation from the ${language}` },
    })), {
      slug: "tafhim", abbr: `Taf. ${code}.`, title: arabic ? "كتاب التفهيم" : "التفهیم", english: "Al-Bīrūnī: the opening geometry questions",
      collection: "house-of-wisdom", group, levels: [{ name: "Question" }],
      summary: `Read each question with the ${language} original first and the ${other} alongside it. The note (n) gives English from each version and lets you switch the language of word lookup at the same question.`,
      sources: { ar: "Al-Bīrūnī, Kitāb al-Tafhīm, Arabic version", fa: "Al-Bīrūnī, Tafhīm, Persian version" },
    }],
    notes: { credit: "Glossa · edition note", introLabel: "About this edition" }, sourceNotes: {},
  };
}
