// Mikhailovsky: N. K. Mikhailovsky's «Герои и толпа» (Heroes and the Crowd, 1882), all ten sections (I–X),
// in Russian beside a new paragraph-aligned English translation. A collection of the Russian Radical Thought reader
// (corpora/rus/russian-radicals/site.ts).
//
// Structure. Each of Mikhailovsky's ten Roman-numeral sections (I–X) is one work ("geroi-i-tolpa-1" .. "-10"),
// cited Section.Row ("Mik. HT 1.1" .. "Mik. HT 10.13"). Long paragraphs (>140 Russian words) are split at sentence
// boundaries into balanced rows; `paragraphMarks` opens each original paragraph with ¶ while continuation rows carry on
// without one.
import type { Collection, WorkInfo } from "../../../../src/sites/types";

const ESSAYS_1882 = "Heroes and the Crowd (1882)";

const RUSSIAN_EDITION = "N. K. Mikhailovsky, Герои и толпа (Отечественные записки, 1882, Nos. 1, 2, 5), text from " +
  "Russian Wikisource (rev. 5769211, public domain). Morphology: UDPipe 2 (russian-syntagrus-ud-2.17-251125), machine-tagged.";
const ENGLISH_EDITION = "A new parallel English translation drafted for this reader directly from the Russian text, " +
  "with brief historical notes. Long paragraphs are split at sentence ends into readable rows (original paragraph starts " +
  "marked ¶). It is not a published translation.";

const SECTION_SPECS: readonly Pick<WorkInfo, "slug" | "abbr" | "title" | "english" | "summary">[] = [
  {
    slug: "geroi-i-tolpa-1",
    abbr: "Mik. HT 1",
    title: "Герои и толпа — I",
    english: "I. The Hero as Ice-Breaker",
    summary: "From the 1771 Moscow Plague Riot, Blanche of Castile, and Tolstoy’s murder of Vereshchagin, Mikhailovsky " +
      "defines the “hero” not as a moral paragon but as whoever first breaks the ice for a keyed-up crowd—and indicts " +
      "the fragmented social sciences for ignoring the mechanics of mass movements.",
  },
  {
    slug: "geroi-i-tolpa-2",
    abbr: "Mik. HT 2",
    title: "Герои и толпа — II",
    english: "II. Crime, Suicide, and Imitative Contagion",
    summary: "Tracing unconscious imitation from everyday yawns and the 1831 military-settler revolt to copycat " +
      "executions, suicide epidemics from Miletus to Napoleon’s army, and accounts of maternal impressions, Mikhailovsky " +
      "shows how isolated sciences cataloged the contagion of example without explaining its mechanics.",
  },
  {
    slug: "geroi-i-tolpa-3",
    abbr: "Mik. HT 3",
    title: "Герои и толпа — III",
    english: "III. Animal Mimicry and Visual Impressions",
    summary: "Surveying Bates, Wallace, Pouchet, and Grant Allen on protective coloration and insect mimicry, " +
      "Mikhailovsky argues that slow natural selection alone cannot explain how imitative resemblances first arise " +
      "without an internal, reflex response to visual impressions.",
  },
  {
    slug: "geroi-i-tolpa-4",
    abbr: "Mik. HT 4",
    title: "Герои и толпа — IV",
    english: "IV. Moral Epidemics and Imitative Mania",
    summary: "Surveying klikushas, the Jansenist Convulsionnaires, medieval dancing manias, the Crusades, the " +
      "Camisards, and Siberian chorea imitatoria (meryachenie), Mikhailovsky isolates a uniform current of unconscious " +
      "imitation running through mass movements alongside their broader historical causes.",
  },
  {
    slug: "geroi-i-tolpa-5",
    abbr: "Mik. HT 5",
    title: "Герои и толпа — V",
    english: "V. From Stigmatics to Crowd Contagion",
    summary: "Bridging animal mimicry and human crowd contagion through Louise Lateau’s stigmata, psychosomatic " +
      "reflexes, George Whitefield’s revivalist preaching, and Alfred Espinas’s wasp and orator models, Mikhailovsky " +
      "traces involuntary imitation to vivid mental images triggering automatic bodily and emotional echoes.",
  },
  {
    slug: "geroi-i-tolpa-6",
    abbr: "Mik. HT 6",
    title: "Герои и толпа — VI",
    english: "VI. Sympathy, Intellect, and Blind Imitation",
    summary: "Testing Adam Smith’s moral sympathy and Herbert Spencer’s intellectualist explanation of imitation against " +
      "psychiatric studies by Pelikan, Balinsky, and Kandinsky, Mikhailovsky shows that crowd contagion reflects the " +
      "suppression of consciousness and will—yet still lacks a single unifying cause.",
  },
  {
    slug: "geroi-i-tolpa-7",
    abbr: "Mik. HT 7",
    title: "Герои и толпа — VII",
    english: "VII. Hypnotism, Ecstasy, and Impoverished Impressions",
    summary: "Turning to Hansen’s hypnotic demonstrations alongside Heidenhain’s physiology, Schneider’s psychology, and " +
      "religious ecstasy from the Inquisition stake to St. Francis’s stigmata, Mikhailovsky identifies the double key to " +
      "crowd formation: either a single overpowering impression or a chronic poverty and monotony of impressions.",
  },
  {
    slug: "geroi-i-tolpa-8",
    abbr: "Mik. HT 8",
    title: "Герои и толпа — VIII",
    english: "VIII. Monotony, Military Drill, and Seduction",
    summary: "Tracing hypnotic suggestibility from Siberian meryachenie and northern folk maladies to Russian Guardsmen " +
      "on parade and Richard of Gloucester’s wooing of Lady Anne, Mikhailovsky argues that monotonous impressions and " +
      "narrow, unswerving persistence—not physical weakness or personal greatness—turn soldiers and individuals into " +
      "tractable automata.",
  },
  {
    slug: "geroi-i-tolpa-9",
    abbr: "Mik. HT 9",
    title: "Герои и толпа — IX",
    english: "IX. Guilds, Monotony, and Medieval Submission",
    summary: "Tracing medieval society from papal interdicts through the rise, ossification, and fragmentation of " +
      "guilds, craft guilds, and journeymen’s brotherhoods, Mikhailovsky shows how rigid compartmentalization bred a " +
      "hypnotic monotony of impressions and a self-sustaining craving for submission.",
  },
  {
    slug: "geroi-i-tolpa-10",
    abbr: "Mik. HT 10",
    title: "Герои и толпа — X",
    english: "X. Revolt, Imitation, and Divided Labor",
    summary: "Turning from the 1358 Jacquerie to the magnetizer’s double-edged sway, Mikhailovsky concludes that the " +
      "medieval mass was an “ideal crowd” ready to follow any passer-by—and uses guild history to show how ever-sharper " +
      "division of labor transforms human sympathy into blind, exclusionary imitation.",
  },
];

export const mikhailovsky: Collection = {
  info: {
    id: "mikhailovsky",
    title: "Nikolay Mikhailovsky",
    subtitle: "Герои и толпа (1882)",
    intro: "First serialized in <i>Otechestvennye zapiski</i> in 1882, Nikolay Mikhailovsky’s ten-section treatise " +
      "<i>Heroes and the Crowd</i> anticipated Gustave Le Bon and Gabriel Tarde with a trenchant socio-psychological " +
      "theory of charismatic contagion, unconscious imitation, hypnosis, and the division of labor—yet has remained " +
      "virtually untranslated into English.",
    notes: {
      credit: "Translator’s historical and contextual note.",
      introLabel: "About this section",
    },
  },
  groups: [ESSAYS_1882],
  works: SECTION_SPECS.map((spec) => ({
    ...spec,
    collection: "mikhailovsky",
    group: ESSAYS_1882,
    levels: [{ name: "Paragraph", list: true, opening: true }],
    sources: { ru: RUSSIAN_EDITION, en: ENGLISH_EDITION },
    paragraphMarks: true as const,
  })),
  credits: "Mikhailovsky’s <i>Heroes and the Crowd</i>. Russian text: N. K. Mikhailovsky, <i>Герои и толпа</i> (1882), via " +
    "Russian Wikisource (rev. 5769211, public domain; KOI8-R accented-letter mojibake and one stray capital repaired). " +
    "English: a new translation drafted for this reader directly from the Russian; not a published translation.",
};
