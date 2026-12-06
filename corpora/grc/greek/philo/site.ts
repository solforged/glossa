// Philo: Against Flaccus, in Greek (Cohn and Reiter's text as First1KGreek gives it, with GLAUx's annotation of nearly
// the same words) and Yonge's English, one section per row. A collection of the Ancient Greek reader
// (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUP = "Against Flaccus";

export const philo: Collection = {
  info: {
    id: "philo",
    title: "Philo",
    subtitle: "Φίλων · Εἰς Φλάκκον · Against Flaccus",
    notes: { credit: "C. D. Yonge’s note to his translation (1855), via First1KGreek.", introLabel: "About this book" },
    sourceNotes: {
      e: `<span class="badge" title="Tagged automatically by GLAUx 2.1 and not checked word by word">machine-tagged</span>`,
    },
    group: "History & Biography",
  },
  groups: [GROUP],
  credits: "Philo: Leopold Cohn and Siegfried Reiter’s text (1915) and C. D. Yonge’s translation (1855), public domain, " +
    "via First1KGreek (Open Greek and Latin); annotation from GLAUx 2.1, " +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  works: [{
    slug: "against-flaccus",
    abbr: "Philo, Flacc.",
    title: "Against Flaccus",
    english: "Alexandria in 38 CE",
    summary: "Philo’s account of Aulus Avillius Flaccus, prefect of Egypt, and the attack on the Jews of Alexandria in " +
      "38 CE. His able first years, and his fall into the hands of the city’s demagogues after Tiberius died (1–24). King " +
      "Agrippa’s visit, mocked in the gymnasium with the madman Carabas dressed as a king (25–40). Images set up in the " +
      "synagogues, the Jews declared foreigners, crowded into one quarter, plundered, burnt and killed (41–72). The elders " +
      "of their council scourged in the theatre, and their houses searched for arms (73–96). Their decree honouring Gaius " +
      "withheld (97–103). Flaccus arrested at a dinner during the Feast of Tabernacles, the Jews’ thanksgiving, and his " +
      "accusers Isidorus and Lampo, once his allies (104–150). His exile to Andros, his laments, and his death there at " +
      "Gaius’s order (151–191).",
    collection: "philo",
    group: GROUP,
    levels: [{ name: "Section", list: true, opening: true }],
    sources: {
      grc: "Leopold Cohn and Siegfried Reiter, Philonis Alexandrini opera, vol. 6 (1915); annotation: GLAUx 2.1, automatic (CC BY-SA 4.0)",
      en: "C. D. Yonge (1855)",
    },
  }],
};
