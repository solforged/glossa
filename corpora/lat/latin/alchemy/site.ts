import type { Collection } from "../../../../src/sites/types";

const group = "Hermes and his commentator";
const geber = "Pseudo-Geber";
const bacon = "Pseudo-Bacon";
const egypt = "Egypt as a temple: Hermes and Augustine";
const causes = "Causes and creation";
const rupescissa = "John of Rupescissa";
const collection = "alchemy";
const english = "The Mirror of Alchimy (London, 1597); textual differences noted";

export const alchemy: Collection = {
  info: {
    id: collection, title: "The Alchemist’s Bookshelf", subtitle: "From the Emerald Tablet to John of Rupescissa’s quintessence", group: "Late Antique & Medieval",
    intro: "Read the <i>Emerald Tablet</i> with Hortulanus, watch a metal melt with Pseudo-Geber, or follow the stone through its colours in the <i>Mirror of Alchemy</i>. In the <i>Asclepius</i>, Hermes calls Egypt the temple of the whole world. Search for <i>mundi totius est templum</i> to find the same words in Augustine, who welcomes the change that Hermes mourns. Read the <i>Liber de causis</i> on being and life (Lib. caus. 1.5) beside Boethius’s hymn (Cons. 3.m9.1). John of Rupescissa asks what the spirit of wine could do for a mortal body. Search for <i>caelum humanum</i> to see why he calls it a heaven.",
    notes: { credit: "Glossa · edition note", introLabel: "About this edition" },
  },
  groups: [group, geber, bacon, egypt, causes, rupescissa],
  works: [
    {
      slug: "emerald-tablet", abbr: "Tab. smar.", title: "Tabula smaragdina", english: "The Emerald Tablet", collection, group,
      summary: "The discovery of the tablet attributed to Hermes Trismegistus, followed by its sayings. The prefatory frame is cited as pr; the numbered sayings are editorial divisions.",
      levels: [{ name: "Saying" }], sources: { la: "De alchemia (Nuremberg, 1541), p. 363", en: english },
    },
    {
      slug: "hortulanus-ii", abbr: "Hort.", title: "Hortulanus, Commentarius", english: "Commentary on the Emerald Tablet, chapters II and XI", collection, group,
      summary: "Hortulanus quotes the Tablet in pieces, explaining each before he quotes the next. In chapter II the stone must be divided into two parts; in chapter XI the work imitates the creation of the world. Both chapters are complete; their passage numbers are editorial.",
      levels: [{ name: "Chapter" }, { name: "Passage" }], sources: { la: "De alchemia (Nuremberg, 1541), pp. 365–366 and 371", en: english },
    },
    {
      slug: "pseudo-geber-de-fusione", abbr: "Ps.-Geb.", title: "Summa perfectionis: De fusione", english: "On Melting", collection, group: geber,
      summary: "Pseudo-Geber distinguishes three glows before a metal melts: dark, bright red and brilliant white. In his account it is the red glow, not the white, that belongs to the “perfect” metals, gold and silver. Chapter 93 is complete; the six passages are editorial divisions.",
      levels: [{ name: "Chapter" }, { name: "Passage" }], sources: { la: "De alchemia (Nuremberg, 1541), book II, part III, ch. XCIII, pp. 196–197", en: "Glossa’s AI-assisted translation from the 1541 Latin (draft)" },
    },
    {
      slug: "speculum-alchemiae", abbr: "Spec. alch.", title: "Speculum alchemiae", english: "The Mirror of Alchemy", collection, group: bacon,
      summary: "The 1541 printing and the 1597 English both give the Mirror to Roger Bacon; modern scholars doubt the attribution. Chapter VI follows the colours the stone passes through as it cooks: black, a false red, green, the peacock’s many colours, white, ash-grey and at last the true red. The chapter is complete; its passage numbers are editorial.",
      levels: [{ name: "Chapter" }, { name: "Passage" }], sources: { la: "De alchemia (Nuremberg, 1541), ch. VI, pp. 267–269", en: english },
    },
    {
      slug: "asclepius-23-24", abbr: "Ascl.", title: "Asclepius", english: "The gods people make and the lament for Egypt", collection, group: egypt,
      summary: "What does it mean to make a god? Asclepius asks whether Hermes means statues. Hermes answers that the statues live, then mourns the day when only inscriptions will tell of their worship. Sections 23 and 24 are complete. Search for “mundi totius est templum” to find Ascl. 24.3 quoted at Civ. 8.23.1.",
      levels: [{ name: "Section" }, { name: "Passage" }], sources: { la: "Paul Thomas (Teubner, 1908), §§23–24, pp. 59–62; Notre Dame transcription", en: "Glossa’s AI-assisted translation from Thomas’s Latin (draft)" },
    },
    {
      slug: "augustine-civ-8-23", abbr: "Civ.", title: "Augustinus, De civitate Dei VIII.23", english: "Augustine reads the prophecy", collection, group: egypt,
      summary: "This excerpt begins with Augustine quoting Hermes. At Civ. 8.23.3 Augustine takes up the argument himself: what Hermes laments, Augustine sees as release from gods made by human hands.",
      levels: [{ name: "Book" }, { name: "Chapter" }, { name: "Passage" }], sources: { la: "Emanuel Hoffmann (CSEL 40.1, 1899), VIII.23, excerpt, pp. 393–394; Leipzig transcription", en: "Glossa’s AI-assisted translation from Hoffmann’s Latin (draft)" },
    },
    {
      slug: "liber-de-causis", abbr: "Lib. caus.", title: "Liber de causis", english: "The Book of Causes, proposition I", collection, group: causes,
      summary: "A primary cause does more for its effect than a secondary cause does. The example begins at Lib. caus. 1.5: take away reason and a living thing remains; take away life and there is still something that exists. Compare Boethius’s hymn at Cons. 3.m9.1. Proposition I is complete; the sixteen passages are editorial divisions.",
      levels: [{ name: "Proposition" }, { name: "Passage" }], sources: { la: "Otto Bardenhewer (Herder, 1882), §1, pp. 163–164", en: "Glossa’s AI-assisted translation from Bardenhewer’s Latin (draft)" },
    },
    {
      slug: "rupescissa-quinta-essentia", abbr: "Rup.", title: "De consideratione quintae essentiae", english: "On the Quintessence", collection, group: rupescissa,
      summary: "John of Rupescissa hopes to restore strength in old age but denies that any art can give immortality. Why does he call the spirit of wine a “human heaven”? Read book I, canons I and II, complete in the Basel print. Search for “caelum humanum” to find the answer.",
      levels: [{ name: "Book" }, { name: "Canon" }, { name: "Passage" }], sources: { la: "Basel, 1561, book I, canons I–II, pp. 14–21; EMLAP v0.5, checked against the print", en: "Glossa’s AI-assisted translation from the 1561 Latin (draft)" },
    },
  ],
  credits: 'The Tablet, Hortulanus, Pseudo-Geber and the <i>Speculum alchemiae</i>: Latin from <a href="https://www.digitale-sammlungen.de/en/view/bsb10982143">Petreius’s 1541 printing</a>, via Hedesan, Huber, Ředinová, Kříž, Kubíčková, Kaše and Pavlas, <a href="https://zenodo.org/records/14765511">EMLAP v0.5</a>. Glossa’s corrected and orthographically normalized Latin, alignment and contextual annotation for these works are available under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. English for the Tablet, Hortulanus and the <i>Speculum</i> from the anonymous translation in <a href="https://www.gutenberg.org/ebooks/58393">The Mirror of Alchimy</a> (1597), public domain; edition notes and supplementary renderings by Glossa. The medieval Latin <i>Summa perfectionis</i> is by Pseudo-Geber, not Jābir ibn Ḥayyān. Its facing English is Glossa’s own AI-assisted draft from the 1541 printing. ' +
    'John of Rupescissa: Latin from <a href="https://archive.org/details/hin-wel-all-00002921-001/page/n20/mode/2up">the Basel edition (1561), pp. 14–21</a>, via the same <a href="https://zenodo.org/records/14765511">EMLAP v0.5</a> corpus. Glossa corrected and normalized the text, divided it into passages, annotated the Latin and translated it into English (AI-assisted draft); this adaptation is <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. ' +
    '<i>Liber de causis</i>: Glossa’s transcription of proposition I from <a href="https://archive.org/details/diepseudoaristo01bardgoog/page/n190/mode/2up">Otto Bardenhewer’s 1882 edition, pp. 163–164</a> (public domain), with normalized spelling and punctuation, contextual word analyses and a new AI-assisted draft translation. ' +
    '<i>Asclepius</i>: Paul Thomas’s 1908 text, transcribed by Kaitlin Stephan and Stephen Bothwell under Hildegund Müller, <a href="https://github.com/Mythologos/Notre-Dame-Digitized-Latin-Collection/tree/977a0ba28582eb32b3c83c8933d97efb689fb0b6/data/stoa0030p/stoa001">University of Notre Dame</a>, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>. Augustine: Hoffmann’s CSEL edition, digitized by Jouve for the <a href="https://github.com/OpenGreekAndLatin/csel-dev/tree/2813e3a52b4206df0324299e5110e5bd0d95cee4/data/stoa0040/stoa003">University of Leipzig</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Glossa divided the passages, normalized the Latin, added contextual word analyses and prepared new draft English translations. Each adaptation retains its source’s license.',
};
