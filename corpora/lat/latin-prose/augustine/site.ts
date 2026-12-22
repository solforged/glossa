// Augustine's Confessions in Knöll's Latin beside Pusey's English, one work per book. A collection of Latin Prose
// (corpora/lat/latin-prose/site.ts).
import type { Collection, WorkInfo } from "../../../../src/sites/types";

const GROUP = "Confessions";

const BOOKS: readonly (readonly [english: string, summary: string])[] = [
  ["Infancy and boyhood", "Augustine begins with praise and asks how to call on God, then recalls his infancy, how he learned to speak, the beatings of school, his love of Latin poetry and his dislike of Greek."],
  ["The sixteenth year", "A year of idleness at home, the lusts of youth, and the theft of pears that he did not even want to eat."],
  ["Carthage", "As a student he falls in love with love and with the theater, reads Cicero’s Hortensius and turns to wisdom, then joins the Manichees; his mother dreams that he will come to stand where she stands."],
  ["The years of teaching", "He teaches rhetoric, keeps a woman, consults astrologers, and is undone by the death of a friend; he writes on the beautiful and the fitting and reads Aristotle’s Categories alone."],
  ["Carthage, Rome, Milan", "Faustus the Manichee disappoints him; he deceives his mother and sails to Rome, then goes to Milan, where he hears Ambrose preach."],
  ["Milan at thirty", "His mother joins him; he watches Ambrose, weighs ambition and marriage with his friend Alypius, and his companion is sent back to Africa."],
  ["The search for truth", "He struggles to think of God and of the source of evil, gives up astrology, reads the books of the Platonists and then Paul."],
  ["The garden", "He hears how Victorinus confessed the faith and how two officials left the court, and in a garden at Milan hears a voice saying “take up, read”."],
  ["Baptism and Monica", "He leaves his chair of rhetoric, goes to Cassiciacum, is baptized with his son and Alypius; at Ostia he and his mother speak of eternal life, and she dies."],
  ["Memory and temptation", "What does he love when he loves God? He walks through the fields of memory, then examines the temptations that still hold him, sense by sense."],
  ["Time", "On the words “in the beginning God made heaven and earth”: what was God doing before, and what is time, which he knows until he is asked."],
  ["Heaven and earth", "The formless matter and the heaven of heaven; many true readings of the first verses of Genesis can stand together."],
  ["The days of creation", "He reads the days of creation as an account of the Church and of God’s goodness, and ends asking for the rest of the seventh day."],
];

const book = ([english, summary]: (typeof BOOKS)[number], i: number): WorkInfo => ({
  slug: `confessions-${i + 1}`,
  abbr: `August. Conf. ${i + 1}`,
  title: `Confessions, book ${i + 1}`,
  english,
  summary,
  collection: "augustine",
  group: GROUP,
  levels: [{ name: "Book" }, { name: "Chapter" }, { name: "Paragraph" }],
  paragraphMarks: true,
  sources: { la: "Pius Knöll (CSEL 33, 1896)", en: "E. B. Pusey" },
});

export const augustine: Collection = {
  info: {
    id: "augustine", title: "Augustine", subtitle: "Aurelius Augustinus · Confessiones", group: "Late Antiquity",
    notes: { credit: "Scripture and authors cited", introLabel: "Introduction" },
  },
  groups: [GROUP],
  works: BOOKS.map(book),
  credits: "Augustine: Pius Knöll’s Latin (CSEL 33, 1896), with its references to Scripture, as transcribed for the " +
    "<a href=\"https://github.com/OpenGreekAndLatin/csel-dev\">Open Greek and Latin CSEL</a>, " +
    "<a href=\"https://creativecommons.org/licenses/by-sa/4.0/\">CC BY-SA 4.0</a>, with misread letters corrected; E. B. " +
    "Pusey’s English, public domain, via <a href=\"https://www.gutenberg.org/ebooks/3296\">Project Gutenberg</a>.",
};
