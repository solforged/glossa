// Tkachev: P. N. Tkachev's articles in the Geneva journal «Набат» (1875–1876), in Russian beside a new English
// translation: the journal's programme and its first articles of 1876. A collection of the Russian Radical Thought
// reader (corpora/rus/russian-radicals/site.ts).
//
// Structure. Each article is one work ("Tk. Nabat" for the programme), cited by row; its part headings are heading
// rows. Paragraphs over 140 words are cut at sentence ends into rows, and `paragraphMarks` opens each of the edition's
// paragraphs with ¶.
import type { Collection, WorkInfo } from "../../../../src/sites/types";

const NABAT_1875 = "Nabat, 1875";
const NABAT_1876 = "Nabat, 1876";

const WORKS_1975 = "Сочинения в двух томах (Moscow, 1975–1976)";
const SELECTED_1934 = "Избранные сочинения на социально-политические темы, vol. 3 (Moscow, 1934)";
const russianEdition = (issue: string, edition: string): string =>
  `P. N. Tkachev, «Набат» (Geneva, ${issue}), text of ${edition} via Russian Wikisource (public domain), with ` +
  "transcription slips corrected. Morphology: UDPipe 2 (russian-syntagrus-ud-2.17-251125), machine-tagged.";
/** Work slug → the Russian edition its Wikisource page reprints. */
const RUSSIAN_EDITIONS: Readonly<Record<string, string>> = {
  "nabat-programme": russianEdition("1875", WORKS_1975),
  "our-illusions": russianEdition("nos. 2–3, 1876", SELECTED_1934),
  "people-and-revolution": russianEdition("no. 4, 1876", WORKS_1975),
  "revolutionaries-reactionaries": russianEdition("no. 5, 1876", SELECTED_1934),
};
const ENGLISH_EDITION = "A new English translation, AI-assisted and drafted for this reader from the Russian, with " +
  "Tkachev’s footnotes and brief translator’s notes. Long paragraphs are cut at sentence ends into rows (¶ marks the " +
  "edition’s paragraphs). It is not a published translation.";

const WORKS: readonly Pick<WorkInfo, "slug" | "abbr" | "title" | "english" | "summary" | "group">[] = [
  {
    slug: "nabat-programme",
    abbr: "Tk. Nabat",
    title: "«Набат» (Программа журнала)",
    english: "The Tocsin: The Journal’s Programme",
    group: NABAT_1875,
    summary: "The manifesto of Tkachev’s émigré journal (November 1875): sound the alarm now, before “economic " +
      "progress” breeds a Russian bourgeoisie and a state worth defending; seize state power by a disciplined " +
      "conspiracy rather than wait on propaganda; then let a revolutionary state, backed by a People’s Duma, remake " +
      "the commune, property, the family and education. Against Lavrov’s propagandists and Bakunin’s anarchists.",
  },
  {
    slug: "our-illusions",
    abbr: "Tk. Illusions",
    title: "Наши иллюзии",
    english: "Our Illusions",
    group: NABAT_1876,
    summary: "Nabat, January–February 1876. The revolutionaries must drop two illusions: that they are many, which " +
      "keeps them split into circles instead of one disciplined organization; and that the people is ready to rise. " +
      "The average peasant, schooled in centuries of patience, will revolt only when he feels safe from punishment, " +
      "so the minority must first shake and break the state.",
  },
  {
    slug: "people-and-revolution",
    abbr: "Tk. People",
    title: "Народ и революция",
    english: "The People and the Revolution",
    group: NABAT_1876,
    summary: "Nabat, March 1876, continuing Our Illusions. The peasant commune holds the seed of communism but left " +
      "to itself would never change; the people can destroy its landlords and officials but will build nothing new. " +
      "So a revolutionary minority must hold power and remake village life, and “liberation of the people by the " +
      "people” is a myth that serves its exploiters.",
  },
  {
    slug: "revolutionaries-reactionaries",
    abbr: "Tk. Rev.-React.",
    title: "Революционеры-реакционеры",
    english: "Revolutionaries-Reactionaries",
    group: NABAT_1876,
    summary: "Nabat, April 1876. Against the propagandists who, after the failed conspiracies of the 1860s, teach " +
      "that revolution must wait until the people is organized: in Russia such an organization could grow only as " +
      "bourgeois progress destroys the commune, so waiting means serving reaction.",
  },
];

export const tkachev: Collection = {
  info: {
    id: "tkachev",
    title: "Pyotr Tkachev",
    subtitle: "«Набат» (Женева, 1875–1876)",
    intro: "Pyotr Tkachev (1844–1886), the Jacobin of Russian Populism, argued that a disciplined revolutionary " +
      "minority must seize the state before capitalism took root in Russia. He founded <i>Nabat</i> (<i>The Tocsin</i>) " +
      "in Geneva in late 1875 after breaking with Pyotr Lavrov’s journal <i>Vpered!</i>. Its programme and articles make " +
      "the case for a seizure of power by a centralized party of revolutionaries, the position his opponents called " +
      "Russian Blanquism or Jacobinism. They have been quoted and excerpted in English, but never translated in full.",
    notes: {
      credit: "Tkachev’s footnote in English, or the translator’s note where marked.",
      introLabel: "About this article",
    },
  },
  groups: [NABAT_1875, NABAT_1876],
  works: WORKS.map((spec) => ({
    ...spec,
    collection: "tkachev",
    levels: [{ name: "Paragraph", list: true, opening: true }],
    sources: { ru: RUSSIAN_EDITIONS[spec.slug]!, en: ENGLISH_EDITION },
    paragraphMarks: true as const,
  })),
  credits: "Tkachev’s <i>Nabat</i>. Russian text: P. N. Tkachev, articles from <i>Набат</i> (Geneva, 1875–1876), in the " +
    "text of his <i>Избранные сочинения на социально-политические темы</i> (Moscow, 1932–1937) or <i>Сочинения в двух " +
    "томах</i> (Moscow, 1975–1976) via Russian Wikisource (public domain); transcription slips corrected for this " +
    "reader. English: a new translation drafted for this reader from the Russian; not a published translation.",
};
