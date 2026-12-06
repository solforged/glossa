// The Latin texts share one reader, dictionary and concordance.
import type { Collection, ReaderSite } from "../../../src/sites/types";
import { alchemy } from "./alchemy/site";
import { aquinas } from "./aquinas/site";
import { boethius } from "./boethius/site";
import { caesar } from "./caesar/site";
import { catullus } from "./catullus/site";
import { cicero } from "./cicero/site";
import { horace } from "./horace/site";
import { juvenal } from "./juvenal/site";
import { lucretius } from "./lucretius/site";
import { ovid } from "./ovid/site";
import { propertius } from "./propertius/site";
import { sallust } from "./sallust/site";
import { seneca } from "./seneca/site";
import { tacitus } from "./tacitus/site";
import { tibullus } from "./tibullus/site";
import { vergil } from "./vergil/site";

const COLLECTIONS: readonly Collection[] = [vergil, horace, tibullus, propertius, ovid, lucretius, catullus, cicero, caesar, sallust, seneca, tacitus, juvenal, boethius, aquinas, alchemy];
const CC_BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
const CC_BY_NC_SA = '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>';

export const site: ReaderSite = {
  id: "latin",
  name: "Latin",
  shortName: "Latin",
  eyebrow: "Vergilius · Horatius · Tibullus · Propertius · Ovidius · Lucretius · Catullus · Cicero · Caesar · Sallustius · Seneca · Tacitus · Iuvenalis · Boethius · Thomas de Aquino · Hermes · Hortulanus · Pseudo-Geber · Pseudo-Bacon · Augustinus · Ioannes de Rupescissa",
  lede: "Read Vergil’s Eclogues, the fourth book of his Georgics and the twelve books of his Aeneid, the four books of Horace’s Odes and his Ars Poetica, the three books of the Elegies of Tibullus (with the Sulpicia poems) and the first book of Propertius, the sixth, seventh, ninth, tenth, eleventh and fourteenth books of Ovid’s Metamorphoses, the first book of Lucretius’s " +
    "<i>On the Nature of Things</i>, the poems of Catullus, Cicero’s speeches against " +
    "Catiline and for the poet Archias and his dialogues <i>On Old Age</i> and <i>On Friendship</i>, the first book of Caesar’s <i>Gallic War</i>, Sallust’s <i>War with Catiline</i>, Seneca’s 124 letters to Lucilius, " +
    "Tacitus’s <i>Agricola</i>, <i>Germania</i> and <i>Dialogue on Orators</i>, Juvenal’s tenth Satire, Boethius’s <i>Consolation of Philosophy</i>, Aquinas’s <i>Summa contra Gentiles</i>, selections from the " +
    "<i>Summa Theologiae</i> and two short works. The Alchemist’s Bookshelf pairs the <i>Emerald Tablet</i> with Hortulanus, follows the colours of metals and stones in Pseudo-Geber and the <i>Mirror of Alchemy</i>, and sets the <i>Asclepius</i> beside Augustine’s reply. It also includes the first proposition of the <i>Liber de causis</i> and John of Rupescissa’s account of the quintessence of wine. Click a Latin word for available lemmas, grammar and dictionary entries. " +
    "The English of the Eclogues, the Georgics, the Ars Poetica, Tibullus, Propertius, Ovid, Lucretius, Catullus, the Pro Archia, Caesar, Sallust, Tacitus, Juvenal, Pseudo-Geber, the Asclepius, Augustine, the Liber de causis and Rupescissa is the reader’s own AI-assisted draft, awaiting review.",
  credits: COLLECTIONS.map((c) => c.credits).join(" ") +
    ` Perseus’s encodings and Wikisource’s transcriptions are ${CC_BY_SA}. Latin annotation of Vergil, ` +
    `Horace, Tibullus, Propertius, Ovid, Lucretius, Catullus, Cicero, Caesar, Sallust, Seneca, Tacitus and Juvenal: LASLA, Université de Liège, as converted by CIRCSE (LASLA v1.0.1), ${CC_BY_NC_SA}; of Boethius: UDPipe’s ` +
    `output, ${CC_BY_NC_SA}. Dictionaries: Frieze’s Aeneid vocabulary ` +
    `(1902), revised by Dickinson College Commentaries, and Lewis and Short (1879) via Perseus, both ${CC_BY_SA}.`,
  corpus: "the Latin texts",
  searchHint: "Macrons, case and the letters v and j are optional: <i>uirum</i> finds <i>virum</i>, " +
    "<i>iuppiter</i> finds <i>Iuppiter</i>.",
  searchPlaceholder: "e.g. arma virumque, carpe diem, friendship",
  countNote: "Counts use LASLA, the editions’ contextual analyses for Boethius and the Alchemist’s Bookshelf, and the Index Thomisticus Treebank for Aquinas. " +
    "Each part of an enclitic group (<i>virumque</i>) or a word broken across lines counts separately. A word " +
    "with only candidate readings counts as probable if they agree on one lemma. Glosses come from " +
    "Frieze’s Aeneid vocabulary (Dickinson College Commentaries, CC BY-SA 4.0), or else " +
    "from Lewis and Short.",
  sides: [{ id: "la", role: "source", label: "Latin" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: COLLECTIONS.map((c) => c.info),
  groups: COLLECTIONS.flatMap((c) => c.groups),
  works: COLLECTIONS.flatMap((c) => c.works),
  sourceNotes: {
    a: `<span class="badge" title="A reading attested for this written form elsewhere, not verified in this passage">candidate</span>`,
  },
};
