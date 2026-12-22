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
  const unvocalized = arabic ? {} : { unvocalized: true as const };
  return {
    id: `wisdom-${language.toLowerCase()}`, name, shortName: name,
    eyebrow: "House of Wisdom · Arabic and Persian readings",
    lede: `${lede} In al-Bīrūnī’s <i>Tafhīm</i>, compare the Arabic and Persian versions of the same geometry questions. Read the <a href="#/${other.toLowerCase()}/house-of-wisdom">${other} selections</a> on the same shelf.`,
    credits: "New AI-assisted English drafts translated from the original texts. Open <i>About this edition</i> in each work for the source, reuse terms and editorial divisions.",
    corpus: `the ${language} readings`, searchPlaceholder,
    searchHint: `Search the ${language} originals with or without vowel marks. The facing text is English; the bilingual Tafhīm also shows the ${other}.`,
    countNote: "Counts use the annotation’s lemmas; a written word with clitics counts once for each of its words.",
    sides: [{ id: code, label: language, role: "source" }, { id: "en", label: "English", role: "translation", lang: "en" },
      { id: otherCode, label: other, role: "translation", lang: otherCode, dir: "rtl" }],
    collections: [{ id: "house-of-wisdom", title: name }], groups: [group],
    // Stanza gives the Persian readings no vowels, and their texts print hardly any.
    works: [...works.map(({ edition, ...work }) => ({ ...work, collection: "house-of-wisdom", group, ...unvocalized,
      sources: { [code]: edition, en: `Glossa’s AI-assisted draft translation from the ${language}` },
    })), {
      slug: "tafhim", abbr: `Taf. ${code}.`, title: arabic ? "كتاب التفهيم" : "التفهیم", english: "Al-Bīrūnī: the opening geometry questions",
      collection: "house-of-wisdom", group, levels: [{ name: "Question" }], ...unvocalized,
      summary: `Read each question with the ${language} original first, English from it, and the ${other} alongside. The note (n) on the ${other} gives English from that version and lets you switch the language of word lookup at the same question.`,
      sources: {
        ar: "Al-Bīrūnī, Kitāb al-Tafhīm, Arabic version", fa: "Al-Bīrūnī, Tafhīm, Persian version",
        en: `Glossa’s AI-assisted draft translation from the ${language}`,
      },
    }],
    notes: { credit: "Glossa · edition note", introLabel: "About this edition" }, sourceNotes: {},
  };
}
