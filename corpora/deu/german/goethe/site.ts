// Goethe collection for the German classics reader: Faust, Part One (Der Tragödie erster Teil), in the Hamburger
// Ausgabe text (via TextGrid and GerDraCor) beside Bayard Taylor's metrical English translation (1870–1871).
import type { Collection } from "../../../../src/sites/types";

const BY_3 = '<a href="https://creativecommons.org/licenses/by/3.0/de/">CC BY 3.0 DE</a>';
const CC0 = '<a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>';

export const goethe: Collection = {
  info: {
    id: "goethe",
    title: "Johann Wolfgang von Goethe",
    subtitle: "Johann Wolfgang von Goethe (1749–1832)",
    intro: "Poet, dramatist, and statesman of Weimar Classicism. <i>Faust. Der Tragödie erster Teil</i> (1808) opens " +
      "with three prologues—the poet’s <i>Zueignung</i>, the theatre director’s argument on stage, and the wager " +
      "between the Lord and Mephistopheles in Heaven—before following Faust from his Gothic study through the pact, " +
      "Auerbach’s Cellar, the Witches’ Kitchen, the tragedy of Gretchen, and Walpurgis Night to the dungeon.",
  },
  groups: ["Drama"],
  works: [{
    slug: "faust-1",
    abbr: "Faust I",
    title: "Faust. Der Tragödie erster Teil",
    english: "Faust: The First Part of the Tragedy",
    summary: "Despairing of book learning, Faust makes a wager with Mephistopheles: if he ever asks a passing moment " +
      "to linger, his soul is forfeit. From the study and Auerbach’s Cellar to Gretchen’s room, Walpurgis Night, and " +
      "the dungeon, all 4,612 verse lines and the prose scene <i>Trüber Tag. Feld.</i> stand beside Bayard Taylor’s " +
      "translation in the original metres.",
    collection: "goethe",
    group: "Drama",
    levels: [{ name: "Line" }],
    sources: {
      de: "Hamburger Ausgabe, Bd. III (ed. Erich Trunz, 1959), via TextGrid (CC BY 3.0 DE) and GerDraCor (CC0 1.0); " +
        "standard Weimar line numbering (1–4612). Morphology: UDPipe 2 (german-gsd-ud-2.17-251125), machine-tagged.",
      en: "Bayard Taylor, translated in the original metres (1870–1871), public domain (Project Gutenberg #14591).",
    },
  }],
  credits: `Goethe’s <i>Faust I</i>: German text after Erich Trunz’s Hamburger Ausgabe, Bd. III (1959), via ` +
    `<a href="https://textgridrep.org/browse/11g5q.0">TextGrid Repository</a> (${BY_3}) and ` +
    `<a href="https://dracor.org/ger/goethe-faust-eine-tragoedie">GerDraCor</a> (${CC0}), with canonical Weimar line ` +
    `numbers (1–4612). English: Bayard Taylor, <i>Faust</i>, translated in the original metres (1870–1871), public ` +
    `domain, via <a href="https://www.gutenberg.org/ebooks/14591">Project Gutenberg #14591</a>.`,
};
