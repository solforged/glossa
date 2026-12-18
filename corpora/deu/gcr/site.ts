// Conservative Revolution: opening texts from four German Conservative Revolution authors (Arthur Moeller
// van den Bruck, Ernst Jünger, Hans Freyer, and Oswald Spengler), one collection per author, in German beside new
// paragraph-aligned English translations.
import type { ReaderSite } from "../../../src/sites/types";

const BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
const BY_NC_SA = '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>';

const MORPH_NOTE = "Morphology: UDPipe 2 (german-gsd-ud-2.17-251125), machine-tagged.";
const ENGLISH_EDITION = "A new paragraph-aligned English translation drafted for this reader directly from the German " +
  "text. It is not a published translation.";

const MOELLER_GROUP = "Moeller van den Bruck";
const JUENGER_GROUP = "Ernst Jünger";
const FREYER_GROUP = "Hans Freyer";
const SPENGLER_GROUP = "Oswald Spengler";

export const site: ReaderSite = {
  id: "gcr",
  name: "Conservative Revolution",
  shortName: "Conservative Revolution",
  eyebrow: "Moeller van den Bruck · Jünger · Freyer · Spengler",
  lede: "Complete texts from four central figures of the German Conservative Revolution—Arthur Moeller van den Bruck, " +
    "Ernst Jünger, Hans Freyer, and Oswald Spengler—in their original 1922–1965 German orthography beside new " +
    "paragraph-aligned English translations. Click any German word for its lemma, grammar, German Wiktionary entry, " +
    "and conceptual notes.",
  credits: "German texts: OCR transcriptions verified against the original print editions of Moeller van den Bruck " +
    "(<i>Der preußische Stil</i>, 1922; <i>Das dritte Reich</i>, 3rd ed. 1931), Ernst Jünger (<i>Werke</i>, Bd. 7, " +
    "1961), Hans Freyer (<i>Soziologie als Wirklichkeitswissenschaft</i>, 1930), and Oswald Spengler " +
    "(<i>Urfragen</i>, ed. A. M. Koktanek, 1965). Lemmas and morphology: " +
    `<a href="https://lindat.mff.cuni.cz/services/udpipe/">UDPipe 2</a> (<code>german-gsd-ud-2.17-251125</code>, ${BY_NC_SA}). ` +
    `Dictionary: Wiktionary’s German entries via <a href="https://kaikki.org/">kaikki.org</a> (${BY_SA} and GFDL), ` +
    "supplemented by a corpus glossary of Weimar-era political, philosophical, and historical terms. English: new " +
    "translations drafted for this reader directly from the German; not published translations.",
  corpus: "the Conservative Revolution texts",
  searchHint: "Umlauts, capitals, and <i>ß</i>/<i>ss</i> are optional: <i>preussisch</i> finds <i>preußisch</i>, " +
    "<i>uber</i> finds <i>über</i>, <i>volker</i> finds <i>Völker</i>.",
  searchPlaceholder: "e.g. Preußentum, Wirklichkeit, Flamme, stereoskopisch",
  countNote: "Counts use UDPipe 2’s German GSD lemmas. Preposition-article contractions (<i>im</i> = <i>in</i> + " +
    "<i>dem</i>) count once for each constituent word. Glosses come from Wiktionary’s German entries and the corpus " +
    "glossary.",
  sides: [
    { id: "de", role: "source", label: "German" },
    { id: "en", role: "translation", label: "English", lang: "en" },
  ],
  collections: [
    {
      id: "moeller",
      title: "Moeller van den Bruck",
      subtitle: "Arthur Moeller van den Bruck (1876–1925)",
      intro: "Cultural historian and political essayist whose writings forged the vocabulary of the Weimar-era " +
        "<i>Jungkonservative</i>. Included here are both books in full: <i>Der preußische Stil</i> (2nd ed., 1922, " +
        "Chapters I–XIV, <i>Genesis</i> through <i>Das preußische Schicksal</i>) alongside <i>Das dritte Reich</i> " +
        "(3rd ed., 1931: the 1922 preface <i>Lieber Gleichen</i> and Chapters I–VIII, <i>Revolutionär</i> through " +
        "<i>Das dritte Reich</i>).",
    },
    {
      id: "juenger",
      title: "Ernst Jünger",
      subtitle: "Ernst Jünger (1895–1998)",
      intro: "Soldier, entomologist, and essayist of “magical realism” and technological modernity. Included here is " +
        "the complete Volume 7 (<i>Essays III</i>, 1961): the 1930 manifesto-essay <i>Sizilischer Brief an den Mann im " +
        "Mond</i>, the complete 1938 second edition of <i>Das abenteuerliche Herz</i> (<i>Figuren und Capriccios</i>, " +
        "Parts I–V, all sixty-three pieces), and the complete 1929 first edition (<i>Aufzeichnungen bei Tag und " +
        "Nacht</i>, Parts I–IV, epigraph and Entries 1–25).",
    },
    {
      id: "freyer",
      title: "Hans Freyer",
      subtitle: "Hans Freyer (1887–1969)",
      intro: "Philosopher and sociologist of the Leipzig school who sought to reclaim sociology from formal abstraction " +
        "as a historically saturated “science of reality” (<i>Wirklichkeitswissenschaft</i>). Included here is the " +
        "complete <i>Soziologie als Wirklichkeitswissenschaft</i> (1930): the Introduction (<i>Einleitung</i>), " +
        "Chapter I (§§ 1–9 and the <i>Anmerkung über das Problem der Ideologie</i>), Chapter II (§§ 1–9), and " +
        "Chapter III (§§ 1–9).",
    },
    {
      id: "spengler",
      title: "Oswald Spengler",
      subtitle: "Oswald Spengler (1880–1936)",
      intro: "Philosopher of world-historical morphology whose posthumous <i>Urfragen</i> (edited from his " +
        "<i>Nachlaß</i> by Anton Mirko Koktanek, 1965) gathers aphoristic drafts for his planned metaphysical treatise. " +
        "Included here are all twelve main-text chapters in full: I (<i>Flamme</i>, Fr. 1–111), II (<i>Erwachen — " +
        "Wachsein / Ich und Welt</i>, Fr. 1–68), III (<i>Wissen und Glauben / Sprechen und Denken</i>, Fr. 1–63), " +
        "IV (<i>Bewegung und Zeitgefühl / Zeitgefühl und Zeitbewußtsein</i>, Fr. 1–80), V (<i>Individuum und " +
        "Generation</i>, Fr. 1–103), VI (<i>Seele und Leib</i>, Fr. 1–78), VII (<i>Instinkt, Trieb, Wille</i>, " +
        "Fr. 1–70), VIII (<i>Pflanze und Tier</i>, Fr. 1–67), IX (<i>Leib und Organ</i>, Fr. 1–111), X " +
        "(<i>Sinnenwelt</i>, Fr. 1–74), XI (<i>Seelenleben</i>, Fr. 1–87), and XII (<i>Mensch und Schicksal</i>, " +
        "Fr. 1–44). Square brackets <code>[…]</code> mark Koktanek’s editorial completions of Spengler’s telegraphic " +
        "notes.",
    },
  ],
  groups: [MOELLER_GROUP, JUENGER_GROUP, FREYER_GROUP, SPENGLER_GROUP],
  works: [
    {
      slug: "preussischer-stil-1",
      abbr: "PrSt 1",
      title: "Der preußische Stil — I. Genesis",
      english: "The Prussian Style — I. Genesis",
      summary: "Prussia without myth, Prussia as principle: the colonization of the East, Cistercians and Teutonic " +
        "Knights, Protestantism, Michael Kohlhaas, Kleist, Kant, and Clausewitz as the genesis of a Prussian style.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Der preußische Stil (2nd ed., Munich: R. Piper, 1922), pp. 9–17. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "preussischer-stil-2",
      abbr: "PrSt 2",
      title: "Der preußische Stil — II. Vineta",
      english: "The Prussian Style — II. Vineta",
      summary: "Prehistory and colonization of the North German plain: Fenni, Germanic tribes, Wends, the sunken " +
        "trading city of Vineta, the Ostsiedlung under the Ottonians and Askanians, and the forging of the East " +
        "Elbian type.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Der preußische Stil (2nd ed., Munich: R. Piper, 1922), pp. 18–31. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "preussischer-stil-3",
      abbr: "PrSt 3",
      title: "Der preußische Stil — III. Brandenburg",
      english: "The Prussian Style — III. Brandenburg",
      summary: "How Prussianism grew out of Brandenburg: the Guelph ethos and the Hansa, Askanians and early " +
        "Hohenzollerns, Jerichow, Chorin, Lehnin, Neubrandenburg, Tangermünde, and the austere Brick Gothic of the " +
        "Mark.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Der preußische Stil (2nd ed., Munich: R. Piper, 1922), pp. 32–47. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "preussischer-stil-4",
      abbr: "PrSt 4",
      title: "Der preußische Stil — IV. Königsberg",
      english: "The Prussian Style — IV. Königsberg",
      summary: "From the Great Elector’s German baroque and Potsdam ruby glass to Frederick I’s 1701 coronation at " +
        "Königsberg: how Prussianism separated out as a distinct form within Germandom and culminated in Hamann, " +
        "Kant, and Schlüter’s statues.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Der preußische Stil (2nd ed., Munich: R. Piper, 1922), pp. 48–58. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "preussischer-stil-5",
      abbr: "PrSt 5",
      title: "Der preußische Stil — V. Schlüter",
      english: "The Prussian Style — V. Schlüter",
      summary: "Andreas Schlüter and Baroque Berlin under Frederick I: from Johann Arnold Nering’s austere civic " +
        "classicism to Schlüter’s equestrian Great Elector, the Royal Palace, the Zeughaus Dying Warriors, his " +
        "downfall over the Mint Tower, and Eosander von Göthe’s decorative aftermath.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Der preußische Stil (2nd ed., Munich: R. Piper, 1922), pp. 59–80. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "preussischer-stil-6",
      abbr: "PrSt 6",
      title: "Der preußische Stil — VI. Zopf",
      english: "The Prussian Style — VI. Pigtail Style",
      summary: "Frederick William I, the Soldier King, and the triumph of Prussian objectivity (Zopfstil): forging " +
        "the army, civil service, and practical Protestant ethos, stripping Baroque excess down to stark urban rows " +
        "and garrison churches, and laying out Berlin’s great squares.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Der preußische Stil (2nd ed., Munich: R. Piper, 1922), pp. 81–97. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "preussischer-stil-7",
      abbr: "PrSt 7",
      title: "Der preußische Stil — VII. Potsdam",
      english: "The Prussian Style — VII. Potsdam",
      summary: "Completing Part I: Frederick the Great’s Potsdam and the Prussian transformation of Rococo—from " +
        "Knobelsdorff’s Sanssouci, colonnades, and Berlin Opera to Nahl and Glume’s sculpture, the soldier-city’s " +
        "parade grounds, and the transition from Rococo toward Neoclassicism.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Der preußische Stil (2nd ed., Munich: R. Piper, 1922), pp. 98–136. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "preussischer-stil-8",
      abbr: "PrSt 8",
      title: "Der preußische Stil — VIII. Stil",
      english: "The Prussian Style — VIII. Style",
      summary: "Opening Part II: a terse philosophical manifesto defining style as spiritual art, conscious " +
        "necessity, and the Prussian leap from Baroque and Rococo directly to an authentic northern classicism.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Der preußische Stil (2nd ed., Munich: R. Piper, 1922), pp. 139–142. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "preussischer-stil-9",
      abbr: "PrSt 9",
      title: "Der preußische Stil — IX. Gilly",
      english: "The Prussian Style — IX. Gilly",
      summary: "Friedrich Gilly, the short-lived visionary flame of Prussian architecture: his austere Doric " +
        "monument for Frederick the Great, his mastery of pure cubical planes and light, and his decisive legacy " +
        "for Schinkel and Berlin classicism.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Der preußische Stil (2nd ed., Munich: R. Piper, 1922), pp. 143–164. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "preussischer-stil-10",
      abbr: "PrSt 10",
      title: "Der preußische Stil — X. Monumentalität",
      english: "The Prussian Style — X. Monumentality",
      summary: "Monumentality as masculine, hieratic, state-forming art versus Romantic looseness: how Prussia " +
        "replaced mythic excess with the austere monumentality of the real.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Der preußische Stil (2nd ed., Munich: R. Piper, 1922), pp. 165–167. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "preussischer-stil-11",
      abbr: "PrSt 11",
      title: "Der preußische Stil — XI. Berlin",
      english: "The Prussian Style — XI. Berlin",
      summary: "Karl Friedrich Schinkel, Gottfried Schadow, Christian Rauch, and Heinrich von Kleist: how Berlin " +
        "achieved Prussian classicism from Langhans’s Brandenburg Gate and Schinkel’s Neue Wache and Altes Museum " +
        "to Kleist’s Penthesilea.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Der preußische Stil (2nd ed., Munich: R. Piper, 1922), pp. 168–193. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "preussischer-stil-12",
      abbr: "PrSt 12",
      title: "Der preußische Stil — XII. Idylle",
      english: "The Prussian Style — XII. Idyll",
      summary: "Prussian culture in the intimate idyll of the Mark: the quiet Biedermeier parks, country roads, " +
        "Gilly’s Paretz, and Queen Luise’s unpretentious grace as the lyrical side of Prussian restraint.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Der preußische Stil (2nd ed., Munich: R. Piper, 1922), pp. 194–201. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "preussischer-stil-13",
      abbr: "PrSt 13",
      title: "Der preußische Stil — XIII. Deutschland",
      english: "The Prussian Style — XIII. Germany",
      summary: "How Romanticism, historicism, and Gründerzeit ostentation undid Prussian style from Friedrich " +
        "Wilhelm IV through the de-Prussianization of imperial Berlin, until Messel, Behrens, and Poelzig sought " +
        "to recover structural law.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Der preußische Stil (2nd ed., Munich: R. Piper, 1922), pp. 202–221. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "preussischer-stil-14",
      abbr: "PrSt 14",
      title: "Der preußische Stil — XIV. Das preußische Schicksal",
      english: "The Prussian Style — XIV. The Prussian Destiny",
      summary: "Concluding chapter: Bismarck’s legacy, the collapse of 1918, conservatism versus liberalism, and " +
        "Moeller’s closing creed—“Prussia must be”—binding Prussian state-will to Germany’s future.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Der preußische Stil (2nd ed., Munich: R. Piper, 1922), pp. 222–230. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "drittes-reich-vorwort",
      abbr: "DR Vorw.",
      title: "Das dritte Reich — Vorwort",
      english: "The Third Reich — Preface (To Heinrich von Gleichen)",
      summary: "Moeller’s December 1922 open letter to Heinrich von Gleichen attacking Weimar party parliamentarism, " +
        "distinguishing ideological illusion from political reality, and framing the post-Versailles crisis.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Arthur Moeller van den Bruck, Das dritte Reich (3rd ed., Hamburg: Hanseatische Verlagsanstalt, 1931), pp. VII–XI. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "drittes-reich-1",
      abbr: "DR 1",
      title: "Das dritte Reich — I. Revolutionär",
      english: "The Third Reich — I. Revolutionary",
      summary: "“We want to win the revolution!” Across six sections Moeller contrasts Bismarck’s Reich with the " +
        "collapse of 1918, attacks the literary “intellectuals” and Versailles fulfillment policy, and calls for " +
        "turning revolution into national renewal.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Arthur Moeller van den Bruck, Das dritte Reich (3rd ed., Hamburg: Hanseatische Verlagsanstalt, 1931), pp. 1–28. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "drittes-reich-2",
      abbr: "DR 2",
      title: "Das dritte Reich — II. Sozialistisch",
      english: "The Third Reich — II. Socialist",
      summary: "“Every people has its own socialism.” Across seven sections Moeller dismantles Marx’s historical " +
        "materialism and Weimar Social Democracy, frames Germany’s post-Versailles crisis as a demographic question " +
        "between nations rather than classes, and calls for a German socialism.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Arthur Moeller van den Bruck, Das dritte Reich (3rd ed., Hamburg: Hanseatische Verlagsanstalt, 1931), pp. 29–78. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "drittes-reich-3",
      abbr: "DR 3",
      title: "Das dritte Reich — III. Liberal",
      english: "The Third Reich — III. Liberal",
      summary: "“Peoples perish of liberalism.” Across eleven sections Moeller indicts Wilsonian ideology, " +
        "Freemasonry, Sophist relativism, Enlightenment utilitarianism, and the Western liberalisms of England, " +
        "France, and Weimar Germany, concluding that German youth recognizes its enemy in the liberal man.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Arthur Moeller van den Bruck, Das dritte Reich (3rd ed., Hamburg: Hanseatische Verlagsanstalt, 1931), pp. 79–129. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "drittes-reich-4",
      abbr: "DR 4",
      title: "Das dritte Reich — IV. Demokratisch",
      english: "The Third Reich — IV. Democratic",
      summary: "“Democracy is a people’s participation in its destiny.” Across seven sections Moeller separates " +
        "popular self-determination from Weimar parliamentarism, traces German corporative and estates traditions, " +
        "and argues for a national, led democracy beyond party rule.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Arthur Moeller van den Bruck, Das dritte Reich (3rd ed., Hamburg: Hanseatische Verlagsanstalt, 1931), pp. 130–154. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "drittes-reich-5",
      abbr: "DR 5",
      title: "Das dritte Reich — V. Proletarisch",
      english: "The Third Reich — V. Proletarian",
      summary: "“A proletarian is whoever wills to be a proletarian.” Across seven sections Moeller examines the " +
        "problem of the masses, Weimar’s Majority Socialists, Independents, and Communists, Marx’s surplus-value " +
        "doctrine, and the call to integrate the working class as an organic part of the nation.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Arthur Moeller van den Bruck, Das dritte Reich (3rd ed., Hamburg: Hanseatische Verlagsanstalt, 1931), pp. 155–213. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "drittes-reich-6",
      abbr: "DR 6",
      title: "Das dritte Reich — VI. Reaktionär",
      english: "The Third Reich — VI. Reactionary",
      summary: "“Politics can be undone, history cannot.” Across six sections Moeller draws his famous sharp line " +
        "between the reactionary who clings to vanished Wilhelmine forms and the conservative who accepts historical " +
        "rupture to create enduring new forms.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Arthur Moeller van den Bruck, Das dritte Reich (3rd ed., Hamburg: Hanseatische Verlagsanstalt, 1931), pp. 214–242. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "drittes-reich-7",
      abbr: "DR 7",
      title: "Das dritte Reich — VII. Konservativ",
      english: "The Third Reich — VII. Conservative",
      summary: "“Conservatism has eternity on its side.” Across eleven sections Moeller defines conservatism as " +
        "creating things worth preserving, critiques pre-1914 party conservatism and the Versailles settlement, and " +
        "frames the conservative counter-movement as the guardian of national continuity.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Arthur Moeller van den Bruck, Das dritte Reich (3rd ed., Hamburg: Hanseatische Verlagsanstalt, 1931), pp. 243–299. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "drittes-reich-8",
      abbr: "DR 8",
      title: "Das dritte Reich — VIII. Das dritte Reich",
      english: "The Third Reich — VIII. The Third Reich",
      summary: "Concluding chapter: “We must have the strength to live in opposites.” Across six sections Moeller " +
        "invokes the medieval Reich, critiques Bismarckian nationalism and Western civilization, and frames the " +
        "final vision of a third Reich.",
      collection: "moeller",
      group: MOELLER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Arthur Moeller van den Bruck, Das dritte Reich (3rd ed., Hamburg: Hanseatische Verlagsanstalt, 1931), pp. 300–322. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "sizilischer-brief",
      abbr: "SizBr",
      title: "Sizilischer Brief an den Mann im Mond",
      english: "Sicilian Letter to the Man in the Moon",
      summary: "Jünger’s complete eight-section 1930 essay moving from childhood lunar dread and Enlightenment " +
        "intoxication to an epiphany in the gorges of Monte Gallo, where astronomical topography and mythic depth " +
        "fuse in the stereoscopic gaze.",
      collection: "juenger",
      group: JUENGER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Ernst Jünger, Werke, Bd. 7: Essays III — Das abenteuerliche Herz (Stuttgart: Ernst Klett, 1961), pp. 9–23 (first printed 1930). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "abenteuerliches-herz-1",
      abbr: "AbH 1",
      title: "Das abenteuerliche Herz (2. Fassung) — Figuren und Capriccios (I)",
      english: "The Adventurous Heart (2nd ed.) — Figures and Capriccios (I)",
      summary: "Opening eighteen pieces (1938): from the tiger lily, flying fish, gravel pit, and crystallography " +
        "through dreams of terror, Tristram Shandy, lonely watchmen, and the black knight to the manifesto piece on " +
        "stereoscopic pleasure.",
      collection: "juenger",
      group: JUENGER_GROUP,
      levels: [{ name: "Piece", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Ernst Jünger, Werke, Bd. 7: Essays III — Das abenteuerliche Herz, Zweite Fassung (Stuttgart: Ernst Klett, 1961), pp. 179–200 (first published 1938). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "abenteuerliches-herz-2",
      abbr: "AbH 2",
      title: "Das abenteuerliche Herz (2. Fassung) — Figuren und Capriccios (II)",
      english: "The Adventurous Heart (2nd ed.) — Figures and Capriccios (II)",
      summary: "Pieces 19–33 (1938): Nigromontanus and the Loop, shops and peep-shows, the sinister dream of the " +
        "Chief Ranger (seed of On the Marble Cliffs), blind children in the Dahlem greenhouses, marine zoology in " +
        "Naples, the song of the machines, cruel books, and Love and Return.",
      collection: "juenger",
      group: JUENGER_GROUP,
      levels: [{ name: "Piece", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Ernst Jünger, Werke, Bd. 7: Essays III — Das abenteuerliche Herz, Zweite Fassung (Stuttgart: Ernst Klett, 1961), pp. 200–235 (first published 1938). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "abenteuerliches-herz-3",
      abbr: "AbH 3",
      title: "Das abenteuerliche Herz (2. Fassung) — Figuren und Capriccios (III)",
      english: "The Adventurous Heart (2nd ed.) — Figures and Capriccios (III)",
      summary: "Pieces 34–47 (1938): the color red, Goslar’s Abzucht canal, Fortuna’s weed, Dostoevsky’s Raskolnikov, " +
        "nightmare utility rooms, the phosphor fly, the zinnia, intuitive skepticism, scrupulants and trumpeters, " +
        "Helgoland guillemots, Désinvolture (“the innocence of power”), and The Forlorn Hope.",
      collection: "juenger",
      group: JUENGER_GROUP,
      levels: [{ name: "Piece", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Ernst Jünger, Werke, Bd. 7: Essays III — Das abenteuerliche Herz, Zweite Fassung (Stuttgart: Ernst Klett, 1961), pp. 235–270 (first published 1938). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "abenteuerliches-herz-4",
      abbr: "AbH 4",
      title: "Das abenteuerliche Herz (2. Fassung) — Figuren und Capriccios (IV)",
      english: "The Adventurous Heart (2nd ed.) — Figures and Capriccios (IV)",
      summary: "Pieces 48–55 (1938): Nigromontanus’s puzzle pictures, the green woodpecker, courage vs. hubris, " +
        "museums and tomb-cults, the customs station of dying, the dead redstart and mirror-estrangement, Balearic " +
        "scarabs, and the gothic dialogue tale of The Hippopotamus.",
      collection: "juenger",
      group: JUENGER_GROUP,
      levels: [{ name: "Piece", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Ernst Jünger, Werke, Bd. 7: Essays III — Das abenteuerliche Herz, Zweite Fassung (Stuttgart: Ernst Klett, 1961), pp. 271–310 (first published 1938). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "abenteuerliches-herz-5",
      abbr: "AbH 5",
      title: "Das abenteuerliche Herz (2. Fassung) — Figuren und Capriccios (V)",
      english: "The Adventurous Heart (2nd ed.) — Figures and Capriccios (V)",
      summary: "Concluding pieces 56–63 (1938): The Apricot (with three postscripts), Abundance, In the Shops (2), " +
        "The Color Blue, The Black Saithe in Bergen, Historia in nuce: The Wheel of Fortune, The Echo of Images in " +
        "Rio, and The Fishmonger of Ponta Delgada.",
      collection: "juenger",
      group: JUENGER_GROUP,
      levels: [{ name: "Piece", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Ernst Jünger, Werke, Bd. 7: Essays III — Das abenteuerliche Herz, Zweite Fassung (Stuttgart: Ernst Klett, 1961), pp. 310–337 (first published 1938). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "abenteuerliches-herz-1f-1",
      abbr: "AbH1f 1",
      title: "Das abenteuerliche Herz (1. Fassung) — Aufzeichnungen bei Tag und Nacht (I)",
      english: "The Adventurous Heart (1st ed.) — Notes by Day and Night (I)",
      summary: "Opening of the 1929 first edition (Hamann epigraph and Entries 1–7, Berlin and Leipzig): detached " +
        "self-observation, strange hobbies, night visions, childhood reading, dream-terror, the old town ramparts, " +
        "and the longing for Africa and the wonderful.",
      collection: "juenger",
      group: JUENGER_GROUP,
      levels: [{ name: "Entry", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Ernst Jünger, Werke, Bd. 7: Essays III — Das abenteuerliche Herz, Erste Fassung (Stuttgart: Ernst Klett, 1961), pp. 25–60 (first published 1929). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "abenteuerliches-herz-1f-2",
      abbr: "AbH1f 2",
      title: "Das abenteuerliche Herz (1. Fassung) — Aufzeichnungen bei Tag und Nacht (II)",
      english: "The Adventurous Heart (1st ed.) — Notes by Day and Night (II)",
      summary: "Entries 8–16 (1929, Berlin, Leipzig, and Leisnig): snake and cave dreams, night-side creation, " +
        "magical versus intellectual understanding, civilization and doubt, the terrifying dream of the nails, " +
        "synaesthesia and Baudelaire, and the island dream of the wondrous flower.",
      collection: "juenger",
      group: JUENGER_GROUP,
      levels: [{ name: "Entry", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Ernst Jünger, Werke, Bd. 7: Essays III — Das abenteuerliche Herz, Erste Fassung (Stuttgart: Ernst Klett, 1961), pp. 61–92 (first published 1929). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "abenteuerliches-herz-1f-3",
      abbr: "AbH1f 3",
      title: "Das abenteuerliche Herz (1. Fassung) — Aufzeichnungen bei Tag und Nacht (III)",
      english: "The Adventurous Heart (1st ed.) — Notes by Day and Night (III)",
      summary: "Entries 17–21 (1929, Naples, Zinnowitz, Paris, and Berlin): Loligo media at the Naples Aquarium, " +
        "stereoscopic Darwinism, butterflies and cruelty on the Baltic dunes, wartime France and the abyss of " +
        "dreams, the Cucujus beetle, and Germany’s reckoning with Europe.",
      collection: "juenger",
      group: JUENGER_GROUP,
      levels: [{ name: "Entry", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Ernst Jünger, Werke, Bd. 7: Essays III — Das abenteuerliche Herz, Erste Fassung (Stuttgart: Ernst Klett, 1961), pp. 93–134 (first published 1929). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "abenteuerliches-herz-1f-4",
      abbr: "AbH1f 4",
      title: "Das abenteuerliche Herz (1. Fassung) — Aufzeichnungen bei Tag und Nacht (IV)",
      english: "The Adventurous Heart (1st ed.) — Notes by Day and Night (IV)",
      summary: "Concluding Entries 22–25 (1929, Berlin and H…): the mask-carver and nightmares of the demonic, " +
        "intoxicants and anesthesia, Marquis de Sade and anarchism versus communism, literature and shame, Georges " +
        "Bernanos, and the closing tribute to the Unknown Soldier.",
      collection: "juenger",
      group: JUENGER_GROUP,
      levels: [{ name: "Entry", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Ernst Jünger, Werke, Bd. 7: Essays III — Das abenteuerliche Herz, Erste Fassung (Stuttgart: Ernst Klett, 1961), pp. 134–176 (first published 1929). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "wirklichkeitswissenschaft-einl",
      abbr: "SaW Einl.",
      title: "Soziologie als Wirklichkeitswissenschaft — Einleitung",
      english: "Sociology as a Science of Reality — Introduction",
      summary: "Why sociology needs philosophical grounding, why European sociology cannot simply copy American " +
        "empirical models, how Hegel and positivism shaped sociology as the self-consciousness of high-capitalist " +
        "class society, and why sociology must remain a bounded system rather than a substitute philosophy.",
      collection: "freyer",
      group: FREYER_GROUP,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: {
        de: `Hans Freyer, Soziologie als Wirklichkeitswissenschaft. Logische Grundlegung des Systems der Soziologie (Leipzig/Berlin: B. G. Teubner, 1930), pp. 1–12. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "wirklichkeitswissenschaft-1",
      abbr: "SaW 1",
      title: "Soziologie als Wirklichkeitswissenschaft — I. Kapitel (§§ 1–2)",
      english: "Sociology as a Science of Reality — Chapter I (§§ 1–2)",
      summary: "The phenomenological starting point (the two-sidedness of spiritual reality as objective meaning and " +
        "living process, engaging Simmel and Litt) and Logoswissenschaften (Dilthey’s human sciences and Hegel’s " +
        "historical world as a timeless realm of completed forms).",
      collection: "freyer",
      group: FREYER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Hans Freyer, Soziologie als Wirklichkeitswissenschaft. Logische Grundlegung des Systems der Soziologie (Leipzig/Berlin: B. G. Teubner, 1930), pp. 13–30. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "wirklichkeitswissenschaft-1b",
      abbr: "SaW 1b",
      title: "Soziologie als Wirklichkeitswissenschaft — I. Kapitel (§§ 3–5)",
      english: "Sociology as a Science of Reality — Chapter I (§§ 3–5)",
      summary: "Sociology as auxiliary method (§ 3, engaging Weber, Marx, and Spengler), Dilthey’s “sciences of the " +
        "external organization of humanity” (§ 4), and Georg Simmel’s formal sociology (§ 5)—showing how separating " +
        "timeless “forms” of sociation from historical content strips social reality of its temporal arrow.",
      collection: "freyer",
      group: FREYER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Hans Freyer, Soziologie als Wirklichkeitswissenschaft. Logische Grundlegung des Systems der Soziologie (Leipzig/Berlin: B. G. Teubner, 1930), pp. 30–57. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "wirklichkeitswissenschaft-1c",
      abbr: "SaW 1c",
      title: "Soziologie als Wirklichkeitswissenschaft — I. Kapitel (§§ 6–7)",
      english: "Sociology as a Science of Reality — Chapter I (§§ 6–7)",
      summary: "Leopold von Wiese’s formal sociology as a “science of relations” (§ 6) and Othmar Spann’s " +
        "universalism (§ 7)—completing Freyer’s critique of Logos-scientific sociology by exposing both " +
        "ahistorical formalism and static metaphysical emanationism.",
      collection: "freyer",
      group: FREYER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Hans Freyer, Soziologie als Wirklichkeitswissenschaft. Logische Grundlegung des Systems der Soziologie (Leipzig/Berlin: B. G. Teubner, 1930), pp. 57–79. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "wirklichkeitswissenschaft-1d",
      abbr: "SaW 1d",
      title: "Soziologie als Wirklichkeitswissenschaft — I. Kapitel (§§ 8–9 & Anmerkung)",
      english: "Sociology as a Science of Reality — Chapter I (§§ 8–9 & Note on Ideology)",
      summary: "Completing Chapter I: social reality as human, irreversibly temporal, and existential (§ 8), " +
        "historical materialism from Hegel through Lorenz von Stein to Marx’s real dialectic (§ 9), and the " +
        "concluding note on ideology and the sociology of knowledge.",
      collection: "freyer",
      group: FREYER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Hans Freyer, Soziologie als Wirklichkeitswissenschaft. Logische Grundlegung des Systems der Soziologie (Leipzig/Berlin: B. G. Teubner, 1930), pp. 79–113. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "wirklichkeitswissenschaft-2a",
      abbr: "SaW 2a",
      title: "Soziologie als Wirklichkeitswissenschaft — II. Kapitel (§§ 1–3)",
      english: "Sociology as a Science of Reality — Chapter II (§§ 1–3)",
      summary: "Opening Chapter II (Sociology’s twofold relation to history): sociology as heir to the philosophy " +
        "of history (§ 1), Franz Oppenheimer’s causal mechanics of the social process (§ 2), and Alfred Weber’s " +
        "three-sphere sociology of culture (§ 3).",
      collection: "freyer",
      group: FREYER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Hans Freyer, Soziologie als Wirklichkeitswissenschaft. Logische Grundlegung des Systems der Soziologie (Leipzig/Berlin: B. G. Teubner, 1930), pp. 114–145. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "wirklichkeitswissenschaft-2b",
      abbr: "SaW 2b",
      title: "Soziologie als Wirklichkeitswissenschaft — II. Kapitel (§§ 4–6)",
      english: "Sociology as a Science of Reality — Chapter II (§§ 4–6)",
      summary: "Max Weber’s ideal type and rationalization thesis (§ 4), Heinrich von Treitschke’s polemic and " +
        "sociology itself as a historical product of crisis (§ 5), and a renewed analysis of social formations as " +
        "living, voluntary, and interpretive realities (§ 6).",
      collection: "freyer",
      group: FREYER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Hans Freyer, Soziologie als Wirklichkeitswissenschaft. Logische Grundlegung des Systems der Soziologie (Leipzig/Berlin: B. G. Teubner, 1930), pp. 145–179. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "wirklichkeitswissenschaft-2c",
      abbr: "SaW 2c",
      title: "Soziologie als Wirklichkeitswissenschaft — II. Kapitel (§§ 7–9)",
      english: "Sociology as a Science of Reality — Chapter II (§§ 7–9)",
      summary: "Completing Chapter II: demarcating sociological structural concepts from psychology via Ferdinand " +
        "Tönnies and Alfred Vierkandt (§ 7), demarcating sociology from history and Rickert’s methodology (§ 8), " +
        "and ethical sciences, reality, and the limits of Weberian value-freedom (§ 9).",
      collection: "freyer",
      group: FREYER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Hans Freyer, Soziologie als Wirklichkeitswissenschaft. Logische Grundlegung des Systems der Soziologie (Leipzig/Berlin: B. G. Teubner, 1930), pp. 179–212. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "wirklichkeitswissenschaft-3a",
      abbr: "SaW 3a",
      title: "Soziologie als Wirklichkeitswissenschaft — III. Kapitel (§§ 1–3)",
      english: "Sociology as a Science of Reality — Chapter III (§§ 1–3)",
      summary: "Opening Chapter III (Foundations of the System): Hegel’s Philosophy of Right and the dual " +
        "stage-value and layer-value of social forms (§ 1), the schematism of sociological structural concepts " +
        "(§ 2), and society as a dialectical formation grounded in domination (§ 3).",
      collection: "freyer",
      group: FREYER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Hans Freyer, Soziologie als Wirklichkeitswissenschaft. Logische Grundlegung des Systems der Soziologie (Leipzig/Berlin: B. G. Teubner, 1930), pp. 213–240. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "wirklichkeitswissenschaft-3b",
      abbr: "SaW 3b",
      title: "Soziologie als Wirklichkeitswissenschaft — III. Kapitel (§§ 4–6)",
      english: "Sociology as a Science of Reality — Chapter III (§§ 4–6)",
      summary: "Community as shared space of destiny, authority, and organic layering (§ 4), the dialectic of " +
        "society, prestige, the “Man,” and Hegel’s corporation (§ 5), and estates as closed traditions of honor, " +
        "rule, and objective culture (§ 6).",
      collection: "freyer",
      group: FREYER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Hans Freyer, Soziologie als Wirklichkeitswissenschaft. Logische Grundlegung des Systems der Soziologie (Leipzig/Berlin: B. G. Teubner, 1930), pp. 240–275. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "wirklichkeitswissenschaft-3c",
      abbr: "SaW 3c",
      title: "Soziologie als Wirklichkeitswissenschaft — III. Kapitel (§§ 7–9)",
      english: "Sociology as a Science of Reality — Chapter III (§§ 7–9)",
      summary: "Concluding Chapter III and the book: class society as bottom-up dynamic transition (§ 7), state and " +
        "society from Lorenz von Stein and Marx to Saint-Simon and Lassalle (§ 8), and productive chaos, empiricism, " +
        "and Freyer’s closing thesis—“true willing grounds true knowledge” (§ 9).",
      collection: "freyer",
      group: FREYER_GROUP,
      levels: [{ name: "Section", list: true }, { name: "Paragraph" }],
      sources: {
        de: `Hans Freyer, Soziologie als Wirklichkeitswissenschaft. Logische Grundlegung des Systems der Soziologie (Leipzig/Berlin: B. G. Teubner, 1930), pp. 275–307. ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "urfragen-flamme",
      abbr: "Urf. 1",
      title: "Urfragen — I. Flamme",
      english: "Primordial Questions — I. Flame",
      summary: "Complete Chapter I (Fragments 1–111) across all ten thematic sequences: Life and Cosmos, Fire and " +
        "Ice, Flame and Life, Sun and World of Light, Eye and Sun, Movement and Tendency, Boundary and " +
        "Transformation, Form and Formation, Microcosm and Macrocosm, and Soul and Flame.",
      collection: "spengler",
      group: SPENGLER_GROUP,
      levels: [{ name: "Fragment", list: true, opening: true }],
      sources: {
        de: `Oswald Spengler, Urfragen. Fragmente aus dem Nachlaß, ed. Anton Mirko Koktanek (Munich: C. H. Beck, 1965), pp. 1–34 (Fragments 1–111; brackets […] denote editorial completions). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "urfragen-erwachen",
      abbr: "Urf. 2",
      title: "Urfragen — II. Erwachen — Wachsein / Ich und Welt",
      english: "Primordial Questions — II. Awakening — Waking-Being / I and World",
      summary: "Complete Chapter II (Fragments 1–68) across eleven thematic sequences: Awakening, Levels of " +
        "Waking-Being, Sense and World, Dream, Primordial Facts, Levels of Consciousness, Duality of the World, and " +
        "the World as Image, Identity, Reality, and Representation (with Koktanek’s six editorial notes).",
      collection: "spengler",
      group: SPENGLER_GROUP,
      levels: [{ name: "Fragment", list: true, opening: true }],
      sources: {
        de: `Oswald Spengler, Urfragen. Fragmente aus dem Nachlaß, ed. Anton Mirko Koktanek (Munich: C. H. Beck, 1965), pp. 35–60 (Fragments 1–68; brackets […] denote editorial completions). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "urfragen-wissen",
      abbr: "Urf. 3",
      title: "Urfragen — III. Wissen und Glauben / Sprechen und Denken",
      english: "Primordial Questions — III. Knowing and Believing / Speaking and Thinking",
      summary: "Complete Chapter III (Fragments 1–63) across fifteen thematic sequences: methods of thinking, " +
        "knowing vs. experiencing, physiognomics vs. systematics, questioning, faith and explaining, the dialogic " +
        "origin of language, vocabulary, naming, grammar as law, definition, and Umwelt vs. thought-world.",
      collection: "spengler",
      group: SPENGLER_GROUP,
      levels: [{ name: "Fragment", list: true, opening: true }],
      sources: {
        de: `Oswald Spengler, Urfragen. Fragmente aus dem Nachlaß, ed. Anton Mirko Koktanek (Munich: C. H. Beck, 1965), pp. 61–88 (Fragments 1–63; brackets […] denote editorial completions). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "urfragen-bewegung",
      abbr: "Urf. 4",
      title: "Urfragen — IV. Bewegung und Zeitgefühl / Zeitgefühl und Zeitbewußtsein",
      english: "Primordial Questions — IV. Movement and Sense of Time / Sense of Time and Consciousness of Time",
      summary: "Complete Chapter IV (Fragments 1–80) across eight thematic sequences: visual image and world-image, " +
        "space and time experience, the insoluble problem of movement, instinct vs. consciousness, lived time vs. " +
        "clock time, past and future, and cosmic tempo and duration (with Koktanek’s two editorial notes).",
      collection: "spengler",
      group: SPENGLER_GROUP,
      levels: [{ name: "Fragment", list: true, opening: true }],
      sources: {
        de: `Oswald Spengler, Urfragen. Fragmente aus dem Nachlaß, ed. Anton Mirko Koktanek (Munich: C. H. Beck, 1965), pp. 89–119 (Fragments 1–80; brackets […] denote editorial completions). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "urfragen-individuum",
      abbr: "Urf. 5",
      title: "Urfragen — V. Individuum und Generation",
      english: "Primordial Questions — V. Individual and Generation",
      summary: "Complete Chapter V (Fragments 1–103): species and chain of generations as primordial unities, " +
        "mass-soul and culture-soul, individuation, I-soul vs. We-soul, polarity of the sexes, eros and character, " +
        "consciousness of death, and heredity vs. landscape (with Koktanek’s five editorial notes).",
      collection: "spengler",
      group: SPENGLER_GROUP,
      levels: [{ name: "Fragment", list: true, opening: true }],
      sources: {
        de: `Oswald Spengler, Urfragen. Fragmente aus dem Nachlaß, ed. Anton Mirko Koktanek (Munich: C. H. Beck, 1965), pp. 120–155 (Fragments 1–103; brackets […] denote editorial completions). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "urfragen-seele",
      abbr: "Urf. 6",
      title: "Urfragen — VI. Seele und Leib",
      english: "Primordial Questions — VI. Soul and Body",
      summary: "Complete Chapter VI (Fragments 1–78): body as sensory resistance versus soul as spaceless living " +
        "form, aura and second sight, shell and core, world-dread and longing, sleep versus waking-being, and " +
        "instinct versus value-judgment (with Koktanek’s two editorial notes).",
      collection: "spengler",
      group: SPENGLER_GROUP,
      levels: [{ name: "Fragment", list: true, opening: true }],
      sources: {
        de: `Oswald Spengler, Urfragen. Fragmente aus dem Nachlaß, ed. Anton Mirko Koktanek (Munich: C. H. Beck, 1965), pp. 156–183 (Fragments 1–78; brackets […] denote editorial completions). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "urfragen-instinkt",
      abbr: "Urf. 7",
      title: "Urfragen — VII. Instinkt, Trieb, Wille",
      english: "Primordial Questions — VII. Instinct, Drive, Will",
      summary: "Complete Chapter VII (Fragments 1–70): instinct as We-soul and vital memory, physiognomic versus " +
        "systematic memory, animal freedom of choice, critique of Ludwig Klages on will and spirit, Uexküll’s " +
        "living genius, and historical versus systematic psychology (with eight footnotes).",
      collection: "spengler",
      group: SPENGLER_GROUP,
      levels: [{ name: "Fragment", list: true, opening: true }],
      sources: {
        de: `Oswald Spengler, Urfragen. Fragmente aus dem Nachlaß, ed. Anton Mirko Koktanek (Munich: C. H. Beck, 1965), pp. 184–214 (Fragments 1–70; brackets […] denote editorial completions). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "urfragen-pflanze",
      abbr: "Urf. 8",
      title: "Urfragen — VIII. Pflanze und Tier",
      english: "Primordial Questions — VIII. Plant and Animal",
      summary: "Complete Chapter VIII (Fragments 1–67): plant earth-boundedness versus animal freedom in space, " +
        "paleontological leaps, vertical sap versus circulating blood, predators and herd life, landscape and race, " +
        "and form as boundary (with four footnotes).",
      collection: "spengler",
      group: SPENGLER_GROUP,
      levels: [{ name: "Fragment", list: true, opening: true }],
      sources: {
        de: `Oswald Spengler, Urfragen. Fragmente aus dem Nachlaß, ed. Anton Mirko Koktanek (Munich: C. H. Beck, 1965), pp. 215–239 (Fragments 1–67; brackets […] denote editorial completions). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "urfragen-leib",
      abbr: "Urf. 9",
      title: "Urfragen — IX. Leib und Organ",
      english: "Primordial Questions — IX. Body and Organ",
      summary: "Complete Chapter IX (Fragments 1–111): core and shell, sensory and motor organs, blood versus sap, " +
        "critique of Darwinian utility, rhythm and periodicity, space-dimensions, Merkwelt and Wirkungswelt, and " +
        "the human hand, eye, tool, and cunning (with nine footnotes).",
      collection: "spengler",
      group: SPENGLER_GROUP,
      levels: [{ name: "Fragment", list: true, opening: true }],
      sources: {
        de: `Oswald Spengler, Urfragen. Fragmente aus dem Nachlaß, ed. Anton Mirko Koktanek (Munich: C. H. Beck, 1965), pp. 240–277 (Fragments 1–111; brackets […] denote editorial completions). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "urfragen-sinnenwelt",
      abbr: "Urf. 10",
      title: "Urfragen — X. Sinnenwelt",
      english: "Primordial Questions — X. Sensory World",
      summary: "Complete Chapter X (Fragments 1–74): number and technics vs. life, smell and disgust, intellect as " +
        "isolated radio on a sinking ship, cause and purpose, eye and word, the waking-dream of the senses, and " +
        "feeling as longing and dread (with two editorial notes).",
      collection: "spengler",
      group: SPENGLER_GROUP,
      levels: [{ name: "Fragment", list: true, opening: true }],
      sources: {
        de: `Oswald Spengler, Urfragen. Fragmente aus dem Nachlaß, ed. Anton Mirko Koktanek (Munich: C. H. Beck, 1965), pp. 278–304 (Fragments 1–74; brackets […] denote editorial completions). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "urfragen-seelenleben",
      abbr: "Urf. 11",
      title: "Urfragen — XI. Seelenleben",
      english: "Primordial Questions — XI. Soul-Life",
      summary: "Complete Chapter XI (Fragments 1–87): dread and longing, hatred and fear, jealousy versus envy, " +
        "vital versus moral valuations, Goethe’s critique of the senses, play, ethos versus morality, and cruelty, " +
        "pity, humor, and satire (with two editorial notes).",
      collection: "spengler",
      group: SPENGLER_GROUP,
      levels: [{ name: "Fragment", list: true, opening: true }],
      sources: {
        de: `Oswald Spengler, Urfragen. Fragmente aus dem Nachlaß, ed. Anton Mirko Koktanek (Munich: C. H. Beck, 1965), pp. 305–336 (Fragments 1–87; brackets […] denote editorial completions). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
    {
      slug: "urfragen-mensch",
      abbr: "Urf. 12",
      title: "Urfragen — XII. Mensch und Schicksal",
      english: "Primordial Questions — XII. Man and Destiny",
      summary: "Concluding Chapter XII (Fragments 1–44): man as rebel against All-Nature, primordial predator versus " +
        "Darwinian caricature, nobility and nomadism, blind chance in history, tragedy of the final primordial " +
        "question, and Culture as man’s brief world-historical task (with one editorial note).",
      collection: "spengler",
      group: SPENGLER_GROUP,
      levels: [{ name: "Fragment", list: true, opening: true }],
      sources: {
        de: `Oswald Spengler, Urfragen. Fragmente aus dem Nachlaß, ed. Anton Mirko Koktanek (Munich: C. H. Beck, 1965), pp. 337–350 (Fragments 1–44; brackets […] denote editorial completions). ${MORPH_NOTE}`,
        en: ENGLISH_EDITION,
      },
    },
  ],
  sourceNotes: {},
  notes: {
    credit: "Original author’s or editor’s footnote (rendered in English for this reader’s translation).",
    introLabel: "About this text",
  },
};
