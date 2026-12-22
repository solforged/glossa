// Marx and Engels in German beside English translations: the Communist Manifesto with its seven prefaces (Samuel
// Moore's English of 1888), the Theses on Feuerbach (Austin Lewis, 1903) and the section of Capital on the fetishism of
// commodities (Moore and Aveling, 1887).
import type { ReaderSite } from "../../../src/sites/types";

const BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
const BY_NC_SA = '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>';

const MORPH_NOTE = "Morphology: UDPipe 2 (german-gsd-ud-2.17-251125), machine-tagged.";
const MEW = "Karl Marx and Friedrich Engels, <i>Werke</i> (MEW; Berlin: Dietz)";
const DRAFTED = "A new paragraph-aligned English translation drafted for this reader directly from the German text. " +
  "It is not a published translation.";

const MANIFESTO_GROUP = "The Communist Manifesto";
const FURTHER_GROUP = "Theses and Capital";

export const site: ReaderSite = {
  id: "marx",
  name: "Marx and Engels",
  shortName: "Marx",
  eyebrow: "Karl Marx · Friedrich Engels",
  lede: "The <i>Manifesto of the Communist Party</i> in German, complete with its prefaces, beside Samuel Moore’s " +
    "English of 1888, with the <i>Theses on Feuerbach</i> and the section of <i>Capital</i> on the fetishism of " +
    "commodities. Click any German word for its lemma, grammar, and German Wiktionary entry; cite the Manifesto by " +
    "section and paragraph (<i>Manif. 1.18</i>).",
  credits: `German texts: ${MEW}, via <a href="http://www.zeno.org/">zeno.org</a>. English: the Manifesto tr. ` +
    "Samuel Moore, 1888; the Theses tr. Austin Lewis, 1903; Capital tr. Samuel Moore and Edward Aveling, 1887; the " +
    "prefaces other than 1888 drafted for this reader directly from the German, not published translations. Lemmas " +
    `and morphology: <a href="https://lindat.mff.cuni.cz/services/udpipe/">UDPipe 2</a> ` +
    `(<code>german-gsd-ud-2.17-251125</code>, ${BY_NC_SA}). Dictionary: Wiktionary’s German entries via ` +
    `<a href="https://kaikki.org/">kaikki.org</a> (${BY_SA} and GFDL), with a glossary of names and economic and ` +
    "political terms.",
  corpus: "the Marx and Engels texts",
  searchHint: "Umlauts, capitals, and <i>ß</i>/<i>ss</i> are optional: <i>klassenkampfe</i> finds " +
    "<i>Klassenkämpfe</i>, <i>dass</i> finds <i>daß</i>.",
  searchPlaceholder: "e.g. Gespenst, Bourgeoisie, Tauschwert, Fetischismus",
  countNote: "Counts use UDPipe 2’s German GSD lemmas. Preposition-article contractions (<i>im</i> = <i>in</i> + " +
    "<i>dem</i>) count once for each constituent word. Glosses come from the corpus glossary and Wiktionary’s German " +
    "entries.",
  sides: [
    { id: "de", role: "source", label: "German" },
    { id: "en", role: "translation", label: "English", lang: "en" },
  ],
  collections: [
    {
      id: "marx-engels",
      title: "Marx and Engels",
      subtitle: "Karl Marx (1818–1883) · Friedrich Engels (1820–1895)",
    },
  ],
  groups: [MANIFESTO_GROUP, FURTHER_GROUP],
  works: [
    {
      slug: "manifest",
      abbr: "Manif.",
      title: "Manifest der Kommunistischen Partei",
      english: "Manifesto of the Communist Party",
      summary: "The 1848 program of the Communist League, in full: the preamble and four sections, with Engels’s notes.",
      collection: "marx-engels",
      group: MANIFESTO_GROUP,
      levels: [{ name: "Section", list: true, opening: true }, { name: "Paragraph" }],
      paragraphMarks: true,
      sources: {
        de: `${MEW}, vol. 4 (1959), pp. 461–493, after the German edition of 1890. ${MORPH_NOTE}`,
        en: "Tr. Samuel Moore, 1888, authorized and edited by Engels (Chicago: Charles H. Kerr, 1910 printing).",
      },
    },
    {
      slug: "vorreden",
      abbr: "Manif. Pref.",
      title: "Vorreden zum Manifest",
      english: "Prefaces to the Manifesto",
      summary: "The seven prefaces Marx and Engels wrote for later editions, 1872–1893, each cited by its year.",
      collection: "marx-engels",
      group: MANIFESTO_GROUP,
      levels: [{ name: "Preface", list: true, example: "1872" }, { name: "Paragraph" }],
      paragraphMarks: true,
      sources: {
        de: `${MEW}, vols. 4, 18, 19, 21 and 22; the prefaces of 1888, written in English, and 1893, written in ` +
          `French, are in the German of that edition. ${MORPH_NOTE}`,
        en: `1888: Engels’s own English (Chicago: Charles H. Kerr, 1910 printing). The other six: ${DRAFTED}`,
      },
    },
    {
      slug: "thesen",
      abbr: "Thes.",
      title: "Thesen über Feuerbach",
      english: "Theses on Feuerbach",
      summary: "Marx’s eleven notes of 1845 on Feuerbach and materialism, in the text Engels printed in 1888.",
      collection: "marx-engels",
      group: FURTHER_GROUP,
      levels: [{ name: "Thesis", list: true, opening: true }],
      sources: {
        de: `${MEW}, vol. 3 (1958), Engels’s redaction of 1888. ${MORPH_NOTE}`,
        en: "Tr. Austin Lewis, in Engels, <i>Feuerbach: The Roots of the Socialist Philosophy</i> (Chicago: Charles " +
          "H. Kerr, 1903).",
      },
    },
    {
      slug: "warenfetischismus",
      abbr: "Cap. 1.4",
      title: "Der Fetischcharakter der Ware und sein Geheimnis",
      english: "The Fetishism of Commodities and the Secret Thereof",
      summary: "<i>Capital</i>, volume 1, chapter 1, section 4: why relations between people appear as relations " +
        "between things.",
      collection: "marx-engels",
      group: FURTHER_GROUP,
      levels: [{ name: "Paragraph" }],
      paragraphMarks: true,
      sources: {
        de: `${MEW}, vol. 23 (1962), pp. 85–99, after the fourth German edition of 1890. ${MORPH_NOTE}`,
        en: "Tr. Samuel Moore and Edward Aveling, 1887, edited by Engels " +
          '(via the <a href="https://www.marxists.org/">Marxists Internet Archive</a>).',
      },
    },
  ],
  sourceNotes: {},
  notes: {
    credit: "Footnote by Marx or Engels.",
    introLabel: "About this text",
  },
};
