// Fustel de Coulanges in French beside new English translations, with his footnotes in French and English: La Cité
// antique (1864), complete—Introduction and Books I–V (Croyances antiques, La Famille, La Cité, Les Révolutions, and
// Le Régime municipal disparaît)—and the Histoire des institutions politiques de l'ancienne France (1888–1892), from
// tome I, La Gaule romaine (data/TEXT-institutions.md).
import type { ReaderSite, WorkInfo } from "../../../../src/sites/types";

const BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
const BY_NC_SA = '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>';

const EDITION = "Numa Denis Fustel de Coulanges, La Cité antique. Étude sur le culte, le droit, les institutions de la " +
  "Grèce et de Rome (1st ed., Paris: Auguste Durand, 1864)";
const MORPH_NOTE = "Morphology: UDPipe 2 (french-gsd-ud-2.17-251125), machine-tagged.";
const ENGLISH_EDITION = "A new English translation drafted for this reader directly from the 1864 French text, with " +
  "Fustel de Coulanges’s footnotes in French and English. It is not a published translation.";

const INTRO_GROUP = "Introduction";
const BOOK_ONE_GROUP = "Livre I · Croyances antiques";
const BOOK_TWO_GROUP = "Livre II · La Famille";
const BOOK_THREE_GROUP = "Livre III · La Cité";
const BOOK_FOUR_GROUP = "Livre IV · Les Révolutions";
const BOOK_FIVE_GROUP = "Livre V · Le Régime municipal disparaît";

const INSTITUTIONS = "Numa Denis Fustel de Coulanges, Histoire des institutions politiques de l’ancienne France";
/** Each volume of the Histoire des institutions as printed, by its directory in the transcription sources. */
const VOLUMES = {
  v1: `${INSTITUTIONS}, [t. I:] La Gaule romaine, revue et complétée sur le manuscrit et d’après les notes de l’auteur ` +
    "par Camille Jullian (Paris: Hachette, 1891)",
  v2: `${INSTITUTIONS}, [t. II:] L’Invasion germanique et la fin de l’Empire, revue et complétée sur le manuscrit et ` +
    "d’après les notes de l’auteur par Camille Jullian (Paris: Hachette, 1891)",
  v3: `${INSTITUTIONS}, [t. III:] La Monarchie franque (Paris: Hachette, 1888)`,
  v4: `${INSTITUTIONS}, [t. IV:] L’Alleu et le domaine rural pendant l’époque mérovingienne (Paris: Hachette, 1889)`,
  v5: `${INSTITUTIONS}, [t. V:] Les Origines du système féodal: le bénéfice et le patronat pendant l’époque ` +
    "mérovingienne, revu et complété sur le manuscrit et d’après les notes de l’auteur par Camille Jullian " +
    "(Paris: Hachette, 1890)",
  v6: `${INSTITUTIONS}, [t. VI:] Les Transformations de la royauté pendant l’époque carolingienne, ouvrage revu et ` +
    "complété sur le manuscrit et d’après les notes de l’auteur par Camille Jullian (Paris: Hachette, 1892)",
} as const;
const INSTITUTIONS_ENGLISH = "A new English translation drafted for this reader directly from the French, with the " +
  "footnotes of Fustel de Coulanges and Camille Jullian in French and English. It is not a published translation.";
const GAULE_FRONT = "La Gaule romaine · Préface et introduction";
const GAULE_ONE = "La Gaule romaine · Livre I · La conquête romaine";
const GAULE_TWO = "La Gaule romaine · Livre II · L’Empire romain";
const INVASION_FRONT = "L’Invasion germanique · Préface et introduction";
const INVASION_ONE = "L’Invasion germanique · Livre I · La Gaule romaine à l’époque de l’invasion";
const INVASION_TWO = "L’Invasion germanique · Livre II · L’Invasion germanique";
const MONARCHIE_FRONT = "La Monarchie franque · Préface";
const MONARCHIE = "La Monarchie franque";
const ALLEU_FRONT = "L’Alleu et le domaine rural · Avertissement et introduction";
const ALLEU = "L’Alleu et le domaine rural";
const FEODAL_FRONT = "Les Origines du système féodal · Préface et introduction";
const FEODAL = "Les Origines du système féodal";
const ROYAUTE_FRONT = "Les Transformations de la royauté · Préface";
const ROYAUTE_ONE = "Les Transformations de la royauté · Livre I · L’Affaiblissement de l’autorité publique";
const ROYAUTE_TWO = "Les Transformations de la royauté · Livre II · L’Avènement des Carolingiens";
const ROYAUTE_THREE = "Les Transformations de la royauté · Livre III · Les Institutions monarchiques";
const ROYAUTE_FOUR = "Les Transformations de la royauté · Livre IV · Le Triomphe de la féodalité";

const chapter = (
  work: Pick<WorkInfo, "slug" | "abbr" | "title" | "english" | "summary" | "group">,
  pages: string,
): WorkInfo => ({
  ...work,
  collection: "cite-antique",
  levels: [{ name: "Paragraph", list: true, opening: true }],
  sources: { fr: `${EDITION}, ${pages}. ${MORPH_NOTE}`, en: ENGLISH_EDITION },
});

/** A chapter of the Histoire des institutions: rows are cut at the printed page breaks and cited page.part (GR 9.2). */
const institutionsChapter = (
  volume: keyof typeof VOLUMES,
  work: Pick<WorkInfo, "slug" | "abbr" | "title" | "english" | "summary" | "group">,
  pages: string,
): WorkInfo => ({
  ...work,
  collection: "institutions",
  levels: [{ name: "Page" }, { name: "Part" }],
  paragraphMarks: true,
  sources: { fr: `${VOLUMES[volume]}, ${pages}. ${MORPH_NOTE}`, en: INSTITUTIONS_ENGLISH },
});

export const site: ReaderSite = {
  id: "fustel",
  name: "Fustel de Coulanges",
  shortName: "Fustel de Coulanges",
  eyebrow: "Numa Denis Fustel de Coulanges · La Cité antique · Histoire des institutions politiques",
  lede: "Numa Denis Fustel de Coulanges’s <i>La Cité antique</i> (1864), the landmark French study tracing Greek and " +
    "Roman family, property, law, and civic life back to the earliest cult of the dead and the sacred hearth-fire, in " +
    "the 1864 first edition beside a new English translation with Fustel’s footnotes. Complete across the Introduction " +
    "and Books I–V (<i>Croyances antiques</i>, <i>La Famille</i>, <i>La Cité</i>, <i>Les Révolutions</i>, and " +
    "<i>Le Régime municipal disparaît</i>). Beside it, the sequel that carries the same inquiry from Roman Gaul to " +
    "the Franks, the <i>Histoire des institutions politiques de l’ancienne France</i>: <i>La Gaule romaine</i>, " +
    "<i>L’Invasion germanique et la fin de l’Empire</i>, <i>La Monarchie franque</i>, <i>L’Alleu et le domaine " +
    "rural</i>, <i>Les Origines du système féodal</i> and <i>Les Transformations de la royauté pendant l’époque " +
    "carolingienne</i>. Click any French word " +
    "for its lemma, grammar, Wiktionary entry, and glossary notes.",
  credits: `French text: ${EDITION}, from the validated French Wikisource edition (` +
    `<a href="https://fr.wikisource.org/wiki/La_Cit%C3%A9_antique,_1864">La Cité antique, 1864</a>, proofread against ` +
    "the 1864 Durand page scans; public domain). Lemmas and morphology: " +
    `<a href="https://lindat.mff.cuni.cz/services/udpipe/">UDPipe 2</a> (<code>french-gsd-ud-2.17-251125</code>, ${BY_NC_SA}). ` +
    `Dictionary: Wiktionary’s French entries via <a href="https://kaikki.org/">kaikki.org</a> (${BY_SA} and GFDL), ` +
    "supplemented by a glossary of Fustel’s religious, legal, and institutional terms. English: a new translation " +
    "drafted for this reader directly from the French; not a published translation. " +
    `<i>La Gaule romaine</i>: ${VOLUMES.v1}, transcribed for this reader from the Internet Archive scans of the ` +
    `University of Toronto copy (<a href="https://archive.org/details/histoiredesinsti01fustuoft">` +
    "histoiredesinsti01fustuoft</a>) and checked against the New York Public Library copy (" +
    `<a href="https://archive.org/details/histoiredesinst13coulgoog">histoiredesinst13coulgoog</a>); ` +
    `<i>L’Invasion germanique</i>: ${VOLUMES.v2}, likewise from the University of Toronto copy (` +
    `<a href="https://archive.org/details/histoiredesinsti02fustuoft">histoiredesinsti02fustuoft</a>) and the New ` +
    `York Public Library copy (<a href="https://archive.org/details/histoiredesinst11coulgoog">` +
    "histoiredesinst11coulgoog</a>); " +
    `<i>La Monarchie franque</i>: ${VOLUMES.v3}, from the University of Toronto copy (` +
    `<a href="https://archive.org/details/histoiredesinsti03fustuoft">histoiredesinsti03fustuoft</a>) and the New ` +
    `York Public Library copy (<a href="https://archive.org/details/histoiredesinst12coulgoog">` +
    "histoiredesinst12coulgoog</a>); " +
    `<i>L’Alleu et le domaine rural</i>: ${VOLUMES.v4}, from the University of Toronto copy (` +
    `<a href="https://archive.org/details/histoiredesinst04fust">histoiredesinst04fust</a>) and the New York ` +
    `Public Library copy (<a href="https://archive.org/details/histoiredesinst04coulgoog">` +
    "histoiredesinst04coulgoog</a>); " +
    `<i>Les Origines du système féodal</i>: ${VOLUMES.v5}, from the University of Toronto copy (` +
    `<a href="https://archive.org/details/histoiredesinst05fust">histoiredesinst05fust</a>) and the New York ` +
    `Public Library copy (<a href="https://archive.org/details/histoiredesinst08coulgoog">` +
    "histoiredesinst08coulgoog</a>); " +
    `<i>Les Transformations de la royauté</i>: ${VOLUMES.v6}, from the University of Toronto copy (` +
    `<a href="https://archive.org/details/histoiredesinst06fust">histoiredesinst06fust</a>) and the New York ` +
    `Public Library copy (<a href="https://archive.org/details/histoiredesinst06coulgoog">` +
    "histoiredesinst06coulgoog</a>); public domain.",
  corpus: "Fustel de Coulanges",
  searchHint: "Accents, capitals, and ligatures are optional: <i>cite</i> finds <i>cité</i>, <i>ame</i> finds " +
    "<i>âme</i>, <i>moeurs</i> finds <i>mœurs</i>. The text keeps 1864 spellings (<i>complétement</i>, <i>privilége</i>, " +
    "<i>poëte</i>).",
  searchPlaceholder: "e.g. foyer, mânes, propriété, cité, liberté",
  countNote: "Counts use UDPipe 2’s French GSD lemmas, repaired for 1864 spellings and tagger slips. Contractions " +
    "(<i>du</i> = <i>de</i> + <i>le</i>, <i>aux</i> = <i>à</i> + <i>les</i>) count once for each word. Glosses come " +
    "from the corpus glossary and Wiktionary’s French entries.",
  sides: [
    { id: "fr", role: "source", label: "French" },
    { id: "en", role: "translation", label: "English", lang: "en" },
  ],
  collections: [{
    id: "cite-antique",
    title: "La Cité antique",
    subtitle: "Numa Denis Fustel de Coulanges (1830–1889)",
    intro: "First published in 1864 while Fustel de Coulanges was teaching at Strasbourg, <i>La Cité antique</i> " +
      "argued that modern readers chronically misread Greece and Rome by projecting modern politics onto them. " +
      "Working from Greek, Latin, and Vedic rites and formulas, Fustel reconstructs an archaic religion of dead " +
      "ancestors and the domestic hearth-fire, and derives from it the ancient family, private property, the city, " +
      "and the revolutions that dissolved them. Presented complete here in the 1864 Durand first edition, with an " +
      "introduction and 47 chapters across five books.",
    notes: {
      credit: "Fustel de Coulanges’s footnote, in his 1864 French and in English.",
      introLabel: "About this chapter",
    },
  }, {
    id: "institutions",
    title: "Histoire des institutions politiques de l’ancienne France",
    subtitle: "Numa Denis Fustel de Coulanges · Tomes I–VI (Hachette, 1888–1892)",
    intro: "Fustel’s life work, left unfinished at his death in 1889 and completed from his manuscript by Camille " +
      "Jullian: how the political institutions of France grew, without a break, out of Roman Gaul. The first " +
      "volume, <i>La Gaule romaine</i>, studies the Gauls before the conquest—no nation, weak States, powerful " +
      "clientage—and Gaul under the Early Empire: the monarchy, its administration, the provincial assemblies, " +
      "the cities, taxes, law and justice. The second, <i>L’Invasion germanique et la fin de l’Empire</i>, " +
      "shows Gaul under the later Empire and the Germans before and during their entry into it, and argues that " +
      "the invasion was no conquest of one race by another but a slow settlement that left Roman institutions " +
      "standing. The third, <i>La Monarchie franque</i>, the one volume Fustel saw through the press himself, " +
      "describes the Merovingian government: a monarchy without national assemblies or a Frankish nobility, " +
      "ruling through the Palace, counts, taxes, justice and the Church on Roman lines. The fourth, <i>L’Alleu et le " +
      "domaine rural</i>, published just after his death, follows landed property from the Roman villa to the " +
      "Merovingian estate: the allod, the great domain and its slaves, freedmen, coloni and tenures. The fifth, " +
      "<i>Les Origines du système féodal</i>, completed by Jullian, finds the roots of feudalism not in the " +
      "Germanic war band but in Roman and Merovingian private law: the precarium, the benefice, patronage and " +
      "commendation, and the immunity. The sixth and last, <i>Les Transformations de la royauté pendant l’époque " +
      "carolingienne</i>, follows the Merovingian kingship’s loss of its public powers, the Carolingians’ rise " +
      "through vassalage, the monarchy Charlemagne restored, and its dissolution into the feudal regime. Fustel’s " +
      "and Jullian’s footnotes are given in French and English; Jullian’s additions stand in square brackets.",
    notes: {
      credit: "Footnote of Fustel de Coulanges (Camille Jullian’s additions in square brackets), in the French of " +
        "the Hachette edition and in English.",
      introLabel: "About this chapter",
    },
  }],
  groups: [
    INTRO_GROUP, BOOK_ONE_GROUP, BOOK_TWO_GROUP, BOOK_THREE_GROUP, BOOK_FOUR_GROUP, BOOK_FIVE_GROUP,
    GAULE_FRONT, GAULE_ONE, GAULE_TWO, INVASION_FRONT, INVASION_ONE, INVASION_TWO,
    MONARCHIE_FRONT, MONARCHIE, ALLEU_FRONT, ALLEU, FEODAL_FRONT, FEODAL,
    ROYAUTE_FRONT, ROYAUTE_ONE, ROYAUTE_TWO, ROYAUTE_THREE, ROYAUTE_FOUR,
  ],
  works: [
    chapter({
      slug: "introduction",
      abbr: "CA Intro.",
      title: "Introduction",
      english: "Introduction — Why We Must Study the Earliest Beliefs",
      group: INTRO_GROUP,
      summary: "Why Greece and Rome are radically unlike modern societies, why mistaking ancient liberty for modern " +
        "liberty has endangered modern politics, and how myths, word-roots, and fossilized rites let us recover the " +
        "oldest beliefs that shaped ancient law and civic life.",
    }, "pp. 1–6"),
    chapter({
      slug: "book1-ch1",
      abbr: "CA 1.1",
      title: "Livre I, Chapitre I — Croyances sur l’âme et sur la mort",
      english: "Book I, Chapter I — Beliefs Concerning the Soul and Death",
      group: BOOK_ONE_GROUP,
      summary: "The earliest Greco-Italian view of death: the soul did not depart to heaven or transmigrate, but lived " +
        "on beside the body inside the tomb. Hence the absolute necessity of burial rites, the terror of wandering " +
        "ghosts, and the funeral meals brought to feed the dead beneath the earth.",
    }, "pp. 7–15"),
    chapter({
      slug: "book1-ch2",
      abbr: "CA 1.2",
      title: "Livre I, Chapitre II — Le culte des morts",
      english: "Book I, Chapter II — The Worship of the Dead",
      group: BOOK_ONE_GROUP,
      summary: "Every dead person became a sacred subterranean god—daimon, hero, or Manes—whose tomb was a temple. " +
        "Comparing Greek and Roman offerings with the Hindu śrāddha in the Laws of Manu, Fustel argues that the " +
        "worship of the dead was the oldest religion of the Indo-European peoples.",
    }, "pp. 15–21"),
    chapter({
      slug: "book1-ch3",
      abbr: "CA 1.3",
      title: "Livre I, Chapitre III — Le feu sacré",
      english: "Book I, Chapter III — The Sacred Fire",
      group: BOOK_ONE_GROUP,
      summary: "The undying hearth-fire inside every Greek, Roman, and Brahmin house: kept pure, fed with sacred woods " +
        "and first-fruits at every meal, invoked before Zeus or Brahma as Hestia, Vesta, and Agni, and bound up from " +
        "the beginning with the souls of the dead and the domestic Lares and Penates.",
    }, "pp. 21–33"),
    chapter({
      slug: "book1-ch4",
      abbr: "CA 1.4",
      title: "Livre I, Chapitre IV — La religion domestique",
      english: "Book I, Chapter IV — The Domestic Religion",
      group: BOOK_ONE_GROUP,
      summary: "Unlike universal monotheism, primitive religion belonged strictly to a single family: only blood " +
        "descendants could approach the tomb or hearth, every house kept its own secret rites with the father as sole " +
        "priest, and worship passed solely from male to male.",
    }, "pp. 33–40"),
    chapter({
      slug: "book2-ch1",
      abbr: "CA 2.1",
      title: "Livre II, Chapitre I — La religion a été le principe constitutif de la famille ancienne",
      english: "Book II, Chapter I — Religion as the Constituent Principle of the Ancient Family",
      group: BOOK_TWO_GROUP,
      summary: "Neither biological generation nor natural affection alone founded the ancient family: what bound its " +
        "members together was the shared cult of the hearth and the dead—a religious association even before it was " +
        "a natural one.",
    }, "pp. 41–44"),
    chapter({
      slug: "book2-ch2",
      abbr: "CA 2.2",
      title: "Livre II, Chapitre II — Le mariage",
      english: "Book II, Chapter II — Marriage",
      group: BOOK_TWO_GROUP,
      summary: "Ancient Greek, Roman, and Vedic marriage as a solemn initiation into a new domestic religion: the " +
        "bride’s release from her father’s hearth, the veiled procession, carrying her over the threshold, and the " +
        "shared sacred cake (confarreatio) that united husband and wife in one worship.",
    }, "pp. 44–52"),
    chapter({
      slug: "book2-ch3",
      abbr: "CA 2.3",
      title: "Livre II, Chapitre III — De la continuité de la famille",
      english: "Book II, Chapter III — Continuity of the Family",
      group: BOOK_TWO_GROUP,
      summary: "Because the dead depended on descendants for their cult, celibacy was penalized as impiety, sterility " +
        "required divorce or levirate substitution, and the son’s duty to perpetuate the hearth created the legal " +
        "inequality between son and daughter.",
    }, "pp. 52–59"),
    chapter({
      slug: "book2-ch4",
      abbr: "CA 2.4",
      title: "Livre II, Chapitre IV — De l’adoption et de l’émancipation",
      english: "Book II, Chapter IV — Adoption and Emancipation",
      group: BOOK_TWO_GROUP,
      summary: "Adoption as the religious remedy against a dying hearth—initiating a new son into the family’s gods " +
        "while severing him from his father’s cult—and emancipation as the symmetrical rite breaking a son’s bond to " +
        "his paternal worship.",
    }, "pp. 59–62"),
    chapter({
      slug: "book2-ch5",
      abbr: "CA 2.5",
      title: "Livre II, Chapitre V — De la parenté. De ce que les Romains appelaient agnation",
      english: "Book II, Chapter V — Kinship and Roman Agnation",
      group: BOOK_TWO_GROUP,
      summary: "Why ancient law recognized kinship only through males (agnation), illustrated by five generations of " +
        "the Scipios: two men were kin not merely by blood, but because they shared the same domestic cult, ancestors, " +
        "and hearth.",
    }, "pp. 62–67"),
    chapter({
      slug: "book2-ch6",
      abbr: "CA 2.6",
      title: "Livre II, Chapitre VI — Le droit de propriété",
      english: "Book II, Chapter VI — The Right of Property",
      group: BOOK_TWO_GROUP,
      summary: "Private landed property grew out of religion, not labor or civil legislation: the fixed hearth, the " +
        "family tomb in the field, and the sacred boundary-stones (Termini) bound a plot of earth permanently and " +
        "inalienably to one family.",
    }, "pp. 67–84"),
    chapter({
      slug: "book2-ch7",
      abbr: "CA 2.7",
      title: "Livre II, Chapitre VII — Le droit de succession",
      english: "Book II, Chapter VII — The Right of Succession",
      group: BOOK_TWO_GROUP,
      summary: "Inheritance followed worship: the son inherited the estate along with the hearth and tombs, daughters " +
        "were excluded or married to agnates (epikleroi), wills were originally unknown, and primogeniture preserved " +
        "the undivided patrimony.",
    }, "pp. 83–101"),
    chapter({
      slug: "book2-ch8",
      abbr: "CA 2.8",
      title: "Livre II, Chapitre VIII — L’autorité dans la famille",
      english: "Book II, Chapter VIII — Authority in the Family",
      group: BOOK_TWO_GROUP,
      summary: "The paterfamilias as priest, judge, and sole proprietor of the household: why Roman patria potestas " +
        "and Greek household rule rested on religious headship rather than brute force, and what rights over wife, " +
        "children, and property flowed from it.",
    }, "pp. 101–113"),
    chapter({
      slug: "book2-ch9",
      abbr: "CA 2.9",
      title: "Livre II, Chapitre IX — La morale de la famille",
      english: "Book II, Chapter IX — Family Morality",
      group: BOOK_TWO_GROUP,
      summary: "The austere ethics bred by domestic religion: intense devotion to hearth, marriage, chastity, and " +
        "filial piety within the household, paired with narrow indifference toward outsiders until wider associations " +
        "and hospitality enlarged human duty.",
    }, "pp. 113–121"),
    chapter({
      slug: "book2-ch10",
      abbr: "CA 2.10",
      title: "Livre II, Chapitre X — La gens à Rome et en Grèce",
      english: "Book II, Chapter X — The Gens at Rome and in Greece",
      group: BOOK_TWO_GROUP,
      summary: "Evaluating rival theories of the Roman gens and Greek genos, Fustel argues that the gens was the " +
        "primitive extended family holding its common name, ancestor, cult, clients, and judicial unity—the original " +
        "self-governing society before the city existed.",
    }, "pp. 121–142"),
    chapter({
      slug: "book3-ch1",
      abbr: "CA 3.1",
      title: "Livre III, Chapitre I — La phratrie et la curie ; la tribu",
      english: "Book III, Chapter I — The Phratry and the Curia; the Tribe",
      group: BOOK_THREE_GROUP,
      summary: "How independent families first united into phratries (curiae at Rome) and tribes: each wider group " +
        "mirrored the family, adopting a higher shared god, a common altar, sacred banquets, and its own priest-chief " +
        "while leaving every domestic cult intact.",
    }, "pp. 143–148"),
    chapter({
      slug: "book3-ch2",
      abbr: "CA 3.2",
      title: "Livre III, Chapitre II — Nouvelles croyances religieuses",
      english: "Book III, Chapter II — New Religious Beliefs",
      group: BOOK_THREE_GROUP,
      summary: "Alongside the domestic gods, men deified the great forces of physical nature—sky, sun, earth, sea—" +
        "and because these wider gods could be worshiped by many families together, they made larger human societies " +
        "possible.",
    }, "pp. 147–156"),
    chapter({
      slug: "book3-ch3",
      abbr: "CA 3.3",
      title: "Livre III, Chapitre III — La cité se forme",
      english: "Book III, Chapter III — The City Is Formed",
      group: BOOK_THREE_GROUP,
      summary: "How tribes confederated into the city (polis / civitas): a compact of autonomous religious groups " +
        "around a new common hearth—the Greek prytaneum and Roman public Vesta—leaving the cults of tribe, phratry, " +
        "and family nested inside it.",
    }, "pp. 156–166"),
    chapter({
      slug: "book3-ch4",
      abbr: "CA 3.4",
      title: "Livre III, Chapitre IV — La ville",
      english: "Book III, Chapter IV — The Town",
      group: BOOK_THREE_GROUP,
      summary: "Distinguishing the city (the religious-political association) from the town (its physical sanctuary): " +
        "the sacred founding ritual of Rome—auspices, mundus, bronze plowshare, sacred furrow, and inviolable " +
        "pomerium—marking the town as a temple.",
    }, "pp. 166–177"),
    chapter({
      slug: "book3-ch5",
      abbr: "CA 3.5",
      title: "Livre III, Chapitre V — Le culte du fondateur ; la légende d’Énée",
      english: "Book III, Chapter V — Worship of the Founder; the Legend of Aeneas",
      group: BOOK_THREE_GROUP,
      summary: "Every city revered its founder as a hero and tutelary god beneath its hearth, and Vergil’s Aeneid " +
        "is read as the supreme sacred poem of city-founding—not a romance of passion, but the priestly transport of " +
        "Troy’s Penates to Italy.",
    }, "pp. 177–182"),
    chapter({
      slug: "book3-ch6",
      abbr: "CA 3.6",
      title: "Livre III, Chapitre VI — Les dieux de la cité",
      english: "Book III, Chapter VI — The Gods of the City",
      group: BOOK_THREE_GROUP,
      summary: "Even Olympic gods became fiercely local, jealously protecting one city alone: Athena of Athens, Juno " +
        "of Veii, the secret tutelary name of Rome, the fear of evocatio, and the exclusion of strangers from civic " +
        "temples.",
    }, "pp. 182–193"),
    chapter({
      slug: "book3-ch7",
      abbr: "CA 3.7",
      title: "Livre III, Chapitre VII — La religion de la cité",
      english: "Book III, Chapter VII — The Religion of the City",
      group: BOOK_THREE_GROUP,
      summary: "Every act of civic life was a religious rite: the public meals in the prytaneum, the sacred calendar " +
        "of festivals, the purificatory census and lustrum, and the auspices governing assembly, Senate, law-court, " +
        "army, and triumph.",
    }, "pp. 194–210"),
    chapter({
      slug: "book3-ch8",
      abbr: "CA 3.8",
      title: "Livre III, Chapitre VIII — Les rituels et les annales",
      english: "Book III, Chapter VIII — The Rituals and the Annals",
      group: BOOK_THREE_GROUP,
      summary: "Why ancient religion was a religion of exact formulas rather than creeds: the priestly ritual books, " +
        "the fear of a single slip in prayer, and how the pontiffs’ liturgical records grew into the earliest annals " +
        "of Rome and Greece.",
    }, "pp. 210–219"),
    chapter({
      slug: "book3-ch9",
      abbr: "CA 3.9",
      title: "Livre III, Chapitre IX — Gouvernement de la cité. Le roi",
      english: "Book III, Chapter IX — Government of the City: The King",
      group: BOOK_THREE_GROUP,
      summary: "The earliest king was first and foremost the high priest of the public hearth—inheriting the sacral " +
        "character of the paterfamilias—and drew his military command and judicial power from his priesthood.",
    }, "pp. 219–227"),
    chapter({
      slug: "book3-ch10",
      abbr: "CA 3.10",
      title: "Livre III, Chapitre X — Le magistrat",
      english: "Book III, Chapter X — The Magistrate",
      group: BOOK_THREE_GROUP,
      summary: "When republics replaced kings, the magistrate remained half-priest: chosen under auspices or by sacred " +
        "lot, invested with imperium by religious ceremony, and crowned with wreaths as the custodian of the city’s " +
        "worship.",
    }, "pp. 228–236"),
    chapter({
      slug: "book3-ch11",
      abbr: "CA 3.11",
      title: "Livre III, Chapitre XI — La loi",
      english: "Book III, Chapter XI — The Law",
      group: BOOK_THREE_GROUP,
      summary: "Ancient law was not voted by human majorities but revealed as part of religion: chanted in sacred " +
        "verse, carved in immutable formulas, binding only on fellow worshipers, and guarded by priests and the " +
        "early patriciate.",
    }, "pp. 236–246"),
    chapter({
      slug: "book3-ch12",
      abbr: "CA 3.12",
      title: "Livre III, Chapitre XII — Le citoyen et l’étranger",
      english: "Book III, Chapter XII — The Citizen and the Stranger",
      group: BOOK_THREE_GROUP,
      summary: "Citizenship was defined by participation in the city’s sacrifices: the outsider (hostis / xenos), " +
        "barred from the civic gods, had no legal marriage, no right to own land, no standing in court, and no " +
        "protection unless represented by a patron.",
    }, "pp. 246–251"),
    chapter({
      slug: "book3-ch13",
      abbr: "CA 3.13",
      title: "Livre III, Chapitre XIII — Le patriotisme. L’exil",
      english: "Book III, Chapter XIII — Patriotism and Exile",
      group: BOOK_THREE_GROUP,
      summary: "Why ancient patriotism was a burning religious devotion to the sacred soil of hearths and tombs, and " +
        "why exile—interdiction of fire and water—was equivalent to excommunication and civic death.",
    }, "pp. 251–255"),
    chapter({
      slug: "book3-ch14",
      abbr: "CA 3.14",
      title: "Livre III, Chapitre XIV — De l’esprit municipal",
      english: "Book III, Chapter XIV — The Municipal Spirit",
      group: BOOK_THREE_GROUP,
      summary: "Because every city had its own exclusive gods, calendar, weights, and laws, two cities could never " +
        "merge into a single state, and Greek and Italian antiquity remained fiercely splintered into independent " +
        "municipalities.",
    }, "pp. 255–261"),
    chapter({
      slug: "book3-ch15",
      abbr: "CA 3.15",
      title: "Livre III, Chapitre XV — Le droit des gens ; la guerre ; le traité de paix ; l’alliance des dieux",
      english: "Book III, Chapter XV — Relations Between Cities; War; Peace; Alliance of the Gods",
      group: BOOK_THREE_GROUP,
      summary: "Why ancient warfare was a pitiless war of rival gods conducted under fetial rites, how treaties " +
        "required religious libations and shared sacrifices, and how amphictyonies and leagues were built as sacred " +
        "associations.",
    }, "pp. 261–268"),
    chapter({
      slug: "book3-ch16",
      abbr: "CA 3.16",
      title: "Livre III, Chapitre XVI — Le Romain ; l’Athénien",
      english: "Book III, Chapter XVI — The Roman and the Athenian",
      group: BOOK_THREE_GROUP,
      summary: "Portraits of Roman gravitas and Athenian religiosity: how ritual scruple permeated Roman politics, " +
        "war, and law, and how even the lively, skeptical Athens of Pericles remained saturated with ancestral rites " +
        "and impiety trials.",
    }, "pp. 269–281"),
    chapter({
      slug: "book3-ch17",
      abbr: "CA 3.17",
      title: "Livre III, Chapitre XVII — Les anciens ignoraient la liberté",
      english: "Book III, Chapter XVII — The Ancients Knew Nothing of Individual Liberty",
      group: BOOK_THREE_GROUP,
      summary: "Fustel’s celebrated climax of Book III: in the ancient city, the State was absolute master of body, " +
        "property, education, dress, and conscience—having political rights in the assembly was never individual " +
        "liberty as moderns understand it.",
    }, "pp. 281–287"),
    chapter({
      slug: "book4-ch1",
      abbr: "CA 4.1",
      title: "Livre IV, Chapitre I — Patriciens et clients",
      english: "Book IV, Chapter I — Patricians and Clients",
      group: BOOK_FOUR_GROUP,
      summary: "How the earliest city was a confederation of patrician gentes, with hereditary clients attached to " +
        "each noble house in a bond of religious dependence, protection, and servitude.",
    }, "pp. 291–297"),
    chapter({
      slug: "book4-ch2",
      abbr: "CA 4.2",
      title: "Livre IV, Chapitre II — Les plébéiens",
      english: "Book IV, Chapter II — The Plebeians",
      group: BOOK_FOUR_GROUP,
      summary: "Distinguishing the plebs from the clients: the growing urban mass of newcomers, refugees, and " +
        "conquered neighbors living outside the sacred walls with neither hearth, gens, marriage rites, nor civic law.",
    }, "pp. 297–304"),
    chapter({
      slug: "book4-ch3",
      abbr: "CA 4.3",
      title: "Livre IV, Chapitre III — Première révolution",
      english: "Book IV, Chapter III — First Revolution",
      group: BOOK_FOUR_GROUP,
      summary: "The first political revolution across Greece and Italy: how the patrician aristocracy stripped kings " +
        "of political power while leaving them their priestly title—traced in turn at Sparta, Athens, and Rome.",
    }, "pp. 304–320"),
    chapter({
      slug: "book4-ch4",
      abbr: "CA 4.4",
      title: "Livre IV, Chapitre IV — L’aristocratie gouverne les cités",
      english: "Book IV, Chapter IV — The Aristocracy Governs the Cities",
      group: BOOK_FOUR_GROUP,
      summary: "With royalty reduced to a priesthood, the hereditary eupatrids and patricians ruled unchallenged, " +
        "resting their monopoly of magistracy, law, and citizenship on birth and custody of the sacred rites.",
    }, "pp. 320–325"),
    chapter({
      slug: "book4-ch5",
      abbr: "CA 4.5",
      title: "Livre IV, Chapitre V — Changements dans la constitution de la famille",
      english: "Book IV, Chapter V — Changes in the Constitution of the Family",
      group: BOOK_FOUR_GROUP,
      summary: "The second revolution begins inside the household: primogeniture fades, younger branches claim " +
        "equal inheritance and their own hearths, and the ancient indivisible gens breaks apart.",
    }, "pp. 325–331"),
    chapter({
      slug: "book4-ch6",
      abbr: "CA 4.6",
      title: "Livre IV, Chapitre VI — Les clients s’affranchissent",
      english: "Book IV, Chapter VI — The Clients Free Themselves",
      group: BOOK_FOUR_GROUP,
      summary: "How hereditary clients broke free from patrician tutelage and won ownership of the soil they " +
        "tilled—abruptly at Athens through Solon’s seisachtheia, and gradually at Rome as clients merged into the plebs.",
    }, "pp. 331–349"),
    chapter({
      slug: "book4-ch7",
      abbr: "CA 4.7",
      title: "Livre IV, Chapitre VII — La plèbe entre dans la cité",
      english: "Book IV, Chapter VII — The Plebs Enters the City",
      group: BOOK_FOUR_GROUP,
      summary: "The third great revolution: how the excluded plebs won admission to civic worship, tribes, " +
        "magistracies, and marriage—through the tyrants and Cleisthenes at Athens, and from Servius Tullius and the " +
        "tribunes of the plebs to full equality at Rome.",
    }, "pp. 349–399"),
    chapter({
      slug: "book4-ch8",
      abbr: "CA 4.8",
      title: "Livre IV, Chapitre VIII — Changements dans le droit privé",
      english: "Book IV, Chapter VIII — Changes in Private Law: Twelve Tables and Solon",
      group: BOOK_FOUR_GROUP,
      summary: "As the plebs entered the city, secret religious custom gave way to published codes: the Twelve " +
        "Tables at Rome and the laws of Solon at Athens softened patria potestas, opened wills and sale of land, and " +
        "grounded law in equity.",
    }, "pp. 399–413"),
    chapter({
      slug: "book4-ch9",
      abbr: "CA 4.9",
      title: "Livre IV, Chapitre IX — Nouveau principe de gouvernement",
      english: "Book IV, Chapter IX — A New Principle of Government: Public Interest and Suffrage",
      group: BOOK_FOUR_GROUP,
      summary: "Once hereditary religion ceased to rule the city, public interest and the vote of the majority " +
        "replaced sacred tradition—turning law from an immutable revelation into a human creation open to debate.",
    }, "pp. 413–420"),
    chapter({
      slug: "book4-ch10",
      abbr: "CA 4.10",
      title: "Livre IV, Chapitre X — Une aristocratie de richesse ; établissement de la démocratie",
      english: "Book IV, Chapter X — Aristocracy of Wealth and Rise of Democracy",
      group: BOOK_FOUR_GROUP,
      summary: "How an oligarchy of wealth briefly replaced the old aristocracy of birth, and how commerce, " +
        "movable property, and the poor’s claim to equal political rights pushed the cities toward democracy.",
    }, "pp. 420–429"),
    chapter({
      slug: "book4-ch11",
      abbr: "CA 4.11",
      title: "Livre IV, Chapitre XI — Règles du gouvernement démocratique",
      english: "Book IV, Chapter XI — Rules of Democratic Government: Athens",
      group: BOOK_FOUR_GROUP,
      summary: "The demanding machinery of Athenian democracy—magistrates audited daily, assembly, council, courts, " +
        "and pay for civic attendance—requiring citizens to devote their whole lives to public affairs.",
    }, "pp. 429–439"),
    chapter({
      slug: "book4-ch12",
      abbr: "CA 4.12",
      title: "Livre IV, Chapitre XII — Riches et pauvres ; la démocratie périt",
      english: "Book IV, Chapter XII — Rich and Poor; Democracy Perishes; Popular Tyrants",
      group: BOOK_FOUR_GROUP,
      summary: "With the old religious restraint gone, Greek cities tore themselves apart in class war between rich " +
        "and poor—debt cancellations, confiscations, proscriptions, and the rise of demagogic tyrants.",
    }, "pp. 439–449"),
    chapter({
      slug: "book4-ch13",
      abbr: "CA 4.13",
      title: "Livre IV, Chapitre XIII — Révolutions de Sparte",
      english: "Book IV, Chapter XIII — Revolutions of Sparta",
      group: BOOK_FOUR_GROUP,
      summary: "How even conservative Sparta passed through the same social breakdown—shrinking to a tiny oligarchy " +
        "of rich citizens amid disfranchised equals and helots, culminating in the desperate revolutions of Agis, " +
        "Cleomenes, and Nabis.",
    }, "pp. 449–460"),
    chapter({
      slug: "book5-ch1",
      abbr: "CA 5.1",
      title: "Livre V, Chapitre I — Nouvelles croyances ; la philosophie change les règles de la politique",
      english: "Book V, Chapter I — New Beliefs: Philosophy Changes the Rules of Politics",
      group: BOOK_FIVE_GROUP,
      summary: "How Greek philosophy—from Anaxagoras and the Sophists through Socrates, Plato, Aristotle, and the " +
        "Stoics—undermined local civic religion, replacing the narrow city-gods with universal reason, human " +
        "fellowship, and a duty above the city.",
    }, "pp. 461–473"),
    chapter({
      slug: "book5-ch2",
      abbr: "CA 5.2",
      title: "Livre V, Chapitre II — La conquête romaine",
      english: "Book V, Chapter II — The Roman Conquest",
      group: BOOK_FIVE_GROUP,
      summary: "How Rome—itself born from a fusion of peoples and skilled at absorbing aristocracies across Italy " +
        "and Greece—built a Mediterranean empire, extinguished the old municipal sovereignty everywhere, and " +
        "gradually extended Roman citizenship to the whole world.",
    }, "pp. 473–511"),
    chapter({
      slug: "book5-ch3",
      abbr: "CA 5.3",
      title: "Livre V, Chapitre III — Le christianisme change les conditions du gouvernement",
      english: "Book V, Chapter III — Christianity Changes the Conditions of Government",
      group: BOOK_FIVE_GROUP,
      summary: "Fustel’s closing synthesis: by preaching one universal God and rendering unto Caesar only what is " +
        "Caesar’s, Christianity severed religion from the State, ended the ancient omnipotence of the city, and " +
        "opened the era of individual conscience and modern liberty.",
    }, "pp. 512–522"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-preface",
      abbr: "GR Préf.",
      title: "Préface",
      english: "Preface",
      group: GAULE_FRONT,
      summary: "Jullian’s preface to the posthumous first volume explains that the chapters are Fustel’s own, " +
        "unaltered, and that only the conclusion and some bracketed notes are added. The chapters on " +
        "property, persons, and social condition are held over for the next volume, and Jullian declines to " +
        "voice his disagreements.",
    }, "pp. V–IX"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-introduction",
      abbr: "GR Intr.",
      title: "Introduction",
      english: "Introduction",
      group: GAULE_FRONT,
      summary: "Fustel states his method: he neither praises nor condemns the old institutions but describes them. " +
        "They seem violent and lawless only because they are foreign to us; in fact they grew slowly out of " +
        "customs and interests, so one must study long periods, beginning with the Roman conquest of Gaul.",
    }, "pp. XI–XIV"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-1-1",
      abbr: "GR 1.1",
      title: "Livre I, Chapitre I — Qu’il n’existait pas d’unité nationale chez les Gaulois",
      english: "Book One, Chapter I — That There Was No National Unity among the Gauls",
      group: GAULE_ONE,
      summary: "The sources for Gallic institutions are almost wholly Caesar’s book, so our knowledge is incomplete. " +
        "Before the conquest Gaul formed no nation: no unity of race, religion, or politics. Gatherings of " +
        "chiefs were congresses or Roman-style assemblies convened by Caesar, never a regular federal " +
        "council; the peoples acted as sovereign States.",
    }, "pp. 1–8"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-1-2",
      abbr: "GR 1.2",
      title: "Livre I, Chapitre II — Du régime politique des Gaulois",
      english: "Book One, Chapter II — The Political Regime of the Gauls",
      group: GAULE_ONE,
      summary: "Before the conquest Gaul consisted of about ninety sovereign States, each a large, organized people " +
        "with pagi, towns, and villages, governed by elective kings or aristocratic senates and annual " +
        "magistrates, with written laws, taxes, and military service. Druid jurisdiction was voluntary, not " +
        "exclusive; public justice existed but inspired little confidence.",
    }, "pp. 8–21"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-1-3",
      abbr: "GR 1.3",
      title: "Livre I, Chapitre III — Des diverses classes de personnes chez les Gaulois",
      english: "Book One, Chapter III — The Various Classes of Persons among the Gauls",
      group: GAULE_ONE,
      summary: "Gallic society was strongly aristocratic: slaves and debtors at the bottom, a hereditary warrior " +
        "nobility holding power, and a closely organized druidic clergy of great prestige. Fustel argues that " +
        "Caesar’s two chapters on the druids overstate their political role, and that the despised common " +
        "people and the scanty urban class counted for little.",
    }, "pp. 22–34"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-1-4",
      abbr: "GR 1.4",
      title: "Livre I, Chapitre IV — De la clientèle chez les Gaulois",
      english: "Book One, Chapter IV — On Clientage among the Gauls",
      group: GAULE_ONE,
      summary: "Beside its regular institutions Gallic society had a hostile order of personal ties: the weak gave " +
        "themselves to powerful men as clients, and warriors bound themselves to a chief by a sacred oath to " +
        "live and die with him. Such followings made great men stronger than laws, magistrates, and senates, " +
        "and led to civil war or monarchy.",
    }, "pp. 35–40"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-1-5",
      abbr: "GR 1.5",
      title: "Livre I, Chapitre V — D’un parti démocratique chez les Gaulois",
      english: "Book One, Chapter V — On a Democratic Party among the Gauls",
      group: GAULE_ONE,
      summary: "Caesar’s narrative shows that the Gallic common people, though excluded by his general theory, " +
        "mattered politically: they were courted by ambitious men, backed chiefs, and carried them to " +
        "kingship or popular dictatorship. Beneath the aristocratic republic, clientage and a democratic " +
        "party kept Gaul in turmoil, and democracy was the question that most divided it.",
    }, "pp. 40–44"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-1-6",
      abbr: "GR 1.6",
      title: "Livre I, Chapitre VI — Comment la Gaule fut conquise par César",
      english: "Book One, Chapter VI — How Gaul Was Conquered by Caesar",
      group: GAULE_ONE,
      summary: "Caesar’s conquest of Gaul took only five real campaigns and few Roman resources, because Gaul was " +
        "divided. Its sixty peoples had no national unity; upper-class republicans sided with Rome, popular " +
        "and monarchical parties with the Germans. Vercingetorix’s monarchy could not heal these divisions, " +
        "and after his fall Gaul submitted and even served Caesar.",
    }, "pp. 44–64"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-1-7",
      abbr: "GR 1.7",
      title: "Livre I, Chapitre VII — Des premiers effets de la domination romaine",
      english: "Book One, Chapter VII — The First Effects of Roman Domination",
      group: GAULE_ONE,
      summary: "Rome neither enslaved nor dispossessed the Gauls and left their cities their institutions. Having " +
        "never been a nation, they felt little loss of nationality, and welcomed a peace that ended local " +
        "rivalries and, above all, abolished clientage and the druids’ judicial power that had weighed on " +
        "daily life.",
    }, "pp. 65–71"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-1-8",
      abbr: "GR 1.8",
      title: "Livre I, Chapitre VIII — Si la Gaule a cherché à s’affranchir",
      english: "Book One, Chapter VIII — Whether Gaul Sought to Free Itself",
      group: GAULE_ONE,
      summary: "Gaul did not seek to free itself from Rome. The revolts of Florus and Sacrovir, Vindex, Maric and " +
        "Civilis were military, personal or Germanic affairs, not national risings; and when the Gauls met at " +
        "Reims to choose between independence and Roman rule, they chose Rome, fearing disunion and the " +
        "Germans.",
    }, "pp. 71–84"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-1-9",
      abbr: "GR 1.9",
      title: "Livre I, Chapitre IX — Que les Gaulois devinrent citoyens romains",
      english: "Book One, Chapter IX — That the Gauls Became Roman Citizens",
      group: GAULE_ONE,
      summary: "Conquest left the Gauls foreigners (peregrini) without Roman rights, yet Rome did not pursue " +
        "assimilation; the Gauls themselves sought citizenship, and obtained it by service, wealth, office, " +
        "and imperial favor. By Caracalla’s decree all were Romans, and for five centuries Gallic patriotism " +
        "was love of Rome.",
    }, "pp. 85–96"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-1-10",
      abbr: "GR 1.10",
      title: "Livre I, Chapitre X — De la transformation de la Gaule sous les Romains",
      english: "Book One, Chapter X — The Transformation of Gaul under the Romans",
      group: GAULE_ONE,
      summary: "Under Roman rule the Gauls gave up their names, druidism, law, language, and habits, though Gaul " +
        "received little Latin blood and Rome never planned the change. Becoming Roman citizens, they took " +
        "Roman names and law; they freely adopted Latin, schools, and the arts, because civilization suited " +
        "their own race.",
    }, "pp. 96–139"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-2-intro",
      abbr: "GR 2 Intr.",
      title: "Livre II, Introduction — Les documents",
      english: "Book Two, Introduction — The Documents",
      group: GAULE_TWO,
      summary: "The sources for Gaul under the Empire are of three kinds: literary works, juridical and legislative " +
        "texts, and inscriptions. Together they permit close study of five centuries, yet great gaps remain: " +
        "the imperial archives, land surveys, tax registers, private charters and court records have all " +
        "perished, so on many essential points we know almost nothing.",
    }, "pp. 141–146"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-2-1",
      abbr: "GR 2.1",
      title: "Livre II, Chapitre I — La monarchie romaine",
      english: "Book Two, Chapter I — The Roman Monarchy",
      group: GAULE_TWO,
      summary: "Rome’s political education of Gaul rested on the absolute sovereignty of the State, which delegated " +
        "its power, by renewed law, first to kings, then to consuls, then to emperors. The emperor held every " +
        "power, made sacred as Augustus, yet remained the State’s delegate; despotism was lawful and regular.",
    }, "pp. 147–168"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-2-2",
      abbr: "GR 2.2",
      title: "Livre II, Chapitre II — Comment le régime impérial fut envisagé par les populations",
      english: "Book Two, Chapter II — How the Imperial Regime Was Regarded by the Populations",
      group: GAULE_TWO,
      summary: "Fustel argues that the Roman Empire was not imposed on hostile populations but willingly accepted: " +
        "writers, inscriptions and the absence of revolt show real attachment, born of weariness with " +
        "republican strife. This devotion took the form of a spontaneous worship of the emperors, with " +
        "temples, elected priests and Gallic priesthoods, which he explains as a religious conception of the " +
        "State.",
    }, "pp. 168–192"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-2-3",
      abbr: "GR 2.3",
      title: "Livre II, Chapitre III — De l’administration romaine et de la centralisation administrative",
      english: "Book Two, Chapter III — On Roman Administration and Administrative Centralization",
      group: GAULE_TWO,
      summary: "Roman rule made Gaul a subject province under governors holding absolute power, but the Empire " +
        "turned those governors into agents of the prince. Through the palace bureaus, fixed salaries, short " +
        "terms, and a ban on venal office, this centralization restrained abuses, and the peoples welcomed it " +
        "and later regretted its loss.",
    }, "pp. 193–209"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-2-4",
      abbr: "GR 2.4",
      title: "Livre II, Chapitre IV — De quelques libertés provinciales sous l’Empire romain ; les assemblées et les députations",
      english: "Book Two, Chapter IV — Some Provincial Liberties under the Roman Empire; Assemblies and Deputations",
      group: GAULE_TWO,
      summary: "Under the Empire the provinces were not defenseless. At each province’s temple of Augustus, elected " +
        "delegates of its cities met every year, chose a high priest, sent deputations to Rome, and praised " +
        "or accused governors. Though no parliament, this regular, lawful channel for wishes and grievances " +
        "served imperial government for five centuries.",
    }, "pp. 210–224"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-2-5",
      abbr: "GR 2.5",
      title: "Livre II, Chapitre V — La cité gauloise sous l’Empire romain",
      english: "Book Two, Chapter V — The Gallic City under the Roman Empire",
      group: GAULE_TWO,
      summary: "Roman Gaul had about as many cities as independent Gaul had peoples, and they were the same bodies " +
        "under the same names. Apart from the colonies, which received Roman charters, the Gallic cities kept " +
        "their own senates, magistrates, finances, worship, and local police, with no imperial agent among " +
        "them: no longer free, but still States.",
    }, "pp. 224–246"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-2-6",
      abbr: "GR 2.6",
      title: "Livre II, Chapitre VI — De quelques règles de ce régime municipal",
      english: "Book Two, Chapter VI — On Some Rules of This Municipal Regime",
      group: GAULE_TWO,
      summary: "The municipal regime worked for three centuries thanks to its rules. The popular assemblies counted " +
        "for little; the senate was composed of the wealthy, and the magistracies were costly, risky, and " +
        "unpaid. Privileges so laden with burdens were shunned, and from the third century the law compelled " +
        "landowners to serve.",
    }, "pp. 247–260"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-2-7",
      abbr: "GR 2.7",
      title: "Livre II, Chapitre VII — De la surveillance exercée sur les cités",
      english: "Book Two, Chapter VII — On the Supervision Exercised over the Cities",
      group: GAULE_TWO,
      summary: "The cities were not wholly independent: from Trajan’s time the Empire audited their finances and " +
        "approved their buildings, because they were badly managed. It sent them curators, outsiders from the " +
        "imperial career, to guard their property. This was vigilance, not despotism, and Fustel finds no " +
        "conflict between the cities and the emperors.",
    }, "pp. 260–273"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-2-8",
      abbr: "GR 2.8",
      title: "Livre II, Chapitre VIII — Les charges de la population ; les impôts",
      english: "Book Two, Chapter VIII — The Burdens upon the Population; Taxes",
      group: GAULE_TWO,
      summary: "Gaul paid first the land tax of a conquered subject, then, as its people became Roman citizens, the " +
        "Roman duties on inheritances, manumissions, sales and customs, farmed out to companies, along with " +
        "requisitions and forced labor. The land tax, assessed on a careful register, was now owed as a " +
        "citizen’s share. No document shows it was excessive, and Gaul prospered.",
    }, "pp. 273–282"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-2-9",
      abbr: "GR 2.9",
      title: "Livre II, Chapitre IX — Les charges de la population ; le service militaire",
      english: "Book Two, Chapter IX — The Burdens of the Population; Military Service",
      group: GAULE_TWO,
      summary: "Under the Empire military service ceased to be a duty of every citizen. Augustus created a paid, " +
        "permanent army of about 400,000 men, recruited chiefly from volunteers, then by levies with " +
        "substitution, by freed slaves, and later by a tax on landowners paid in men or gold, and by " +
        "veterans’ sons and barbarians, which spared the civilian population.",
    }, "pp. 283–295"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-2-10",
      abbr: "GR 2.10",
      title: "Livre II, Chapitre X — De la législation romaine",
      english: "Book Two, Chapter X — On Roman Legislation",
      group: GAULE_TWO,
      summary: "Roman law replaced the patriarchal custom and druidic religious law of the Gauls with a secular law " +
        "made by the public authority in the common interest. Under the emperors it separated law from " +
        "religion and protected individual rights and the weak. The Gauls adopted it without complaint, and " +
        "later generations strove to keep it and then to revive it.",
    }, "pp. 296–305"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-2-11",
      abbr: "GR 2.11",
      title: "Livre II, Chapitre XI — De la justice",
      english: "Book Two, Chapter XI — On Justice",
      group: GAULE_TWO,
      summary: "Under Rome the power to judge belonged to the State alone, no longer to the druids: the governor " +
        "held all judicial authority, delegating it to legates and judges and sitting with a council at his " +
        "conventus. Appeal, born of centralization, rose to the emperor; this justice had its vices, but it " +
        "was the State’s and equal for all.",
    }, "pp. 305–324"),
    institutionsChapter("v1", {
      slug: "gaule-romaine-conclusion",
      abbr: "GR Concl.",
      title: "[Conclusion]",
      english: "[Conclusion]",
      group: GAULE_TWO,
      summary: "Summarizing the volume, the conclusion contrasts independent Gaul, with weak public authority, " +
        "powerful aristocracies and clientage, and no national unity, with Roman Gaul, which gained unity " +
        "through provincial assemblies, an absolute monarchy, centralized officials, self-governing cities, " +
        "and fairer burdens. The old aristocracy was repressed but survived.",
    }, "pp. 325–329"),
    institutionsChapter("v2", {
      slug: "invasion-preface",
      abbr: "IG Préf.",
      title: "Préface",
      english: "Preface",
      group: INVASION_FRONT,
      summary: "Jullian explains how he assembled this volume from Fustel’s finished chapters, older lectures, and " +
        "manuscript notes, marking his own additions in brackets. Its two books, on Roman Gaul and on the " +
        "invasions, form one picture: the Empire would have fallen even without invasion, and a similar " +
        "regime would have followed.",
    }, "pp. V–IX"),
    institutionsChapter("v2", {
      slug: "invasion-introduction",
      abbr: "IG Intr.",
      title: "Introduction",
      english: "Introduction",
      group: INVASION_FRONT,
      summary: "Fustel admits that his study of the Germanic invasion boldly overturns fashionable doctrines. The " +
        "sources show not one conquest of a race over a race but a composite of diverse events, with landed " +
        "property, administration, and social distinctions continuing, and an aristocracy that was not " +
        "exclusively German.",
    }, "pp. XI–XII"),
    institutionsChapter("v2", {
      slug: "invasion-1-intro",
      abbr: "IG 1 Intr.",
      title: "Livre I — La Gaule romaine à l’époque de l’invasion",
      english: "Book One — Roman Gaul at the Time of the Invasion",
      group: INVASION_ONE,
      summary: "The third century transformed the Empire’s administration, taxation, and religion. Book One asks " +
        "what Gaul became under the last emperors in the fourth and fifth centuries, whether the new " +
        "framework brought new principles of government, and what social habits and traditions of private " +
        "life foreshadowed a new order.",
    }, "pp. 1–2"),
    institutionsChapter("v2", {
      slug: "invasion-1-1",
      abbr: "IG 1.1",
      title: "Livre I, Chapitre I — De l’État et de la puissance publique au commencement du Ve siècle",
      english: "Book One, Chapter I — Of the State and the Public Power at the Beginning of the Fifth Century",
      group: INVASION_ONE,
      summary: "At the start of the fifth century Gaul belonged to a single Roman State, whose emperors held " +
        "absolute, quasi-divine authority that no one contested. Fustel describes the imperial Palace, the " +
        "praetorian prefectures, and a hierarchy of appointed, salaried, short-term officials whose rules " +
        "kept the whole structure centralized and dependent on the prince.",
    }, "pp. 2–26"),
    institutionsChapter("v2", {
      slug: "invasion-1-2",
      abbr: "IG 1.2",
      title: "Livre I, Chapitre II — [Que les libertés provinciales et municipales ont persisté jusqu’aux derniers temps de l’Empire.]",
      english: "Book One, Chapter II — [That Provincial and Municipal Liberties Persisted to the Last Days of the Empire]",
      group: INVASION_ONE,
      summary: "Fustel argues that provincial assemblies and municipal government survived to the end of the Empire: " +
        "provinces petitioned the emperor freely, and cities kept curiae and elected defensores. The " +
        "municipal regime declined chiefly because the Christian Church clashed with its pagan rites, not " +
        "through imperial tyranny, and it lived on feebly into the Middle Ages.",
    }, "pp. 26–43"),
    institutionsChapter("v2", {
      slug: "invasion-1-3",
      abbr: "IG 1.3",
      title: "Livre I, Chapitre III — Les charges de la population",
      english: "Book One, Chapter III — The Burdens of the Population",
      group: INVASION_ONE,
      summary: "Fustel surveys the Roman tax system in Gaul and argues that the Empire’s taxes, though often " +
        "denounced, were probably not crushing: they were proportional, carefully assessed, and costly mainly " +
        "because of the Roman plebs. Its real faults were collection by the taxpayers themselves, payments in " +
        "kind, and the indulgentia.",
    }, "pp. 44–60"),
    institutionsChapter("v2", {
      slug: "invasion-1-4",
      abbr: "IG 1.4",
      title: "Livre I, Chapitre IV — L’Église chrétienne dans ses rapports avec l’autorité impériale",
      english: "Book One, Chapter IV — The Christian Church in Its Relations with the Imperial Authority",
      group: INVASION_ONE,
      summary: "Fustel argues that the Christian Church, guided from its birth by the separation of Caesar from God, " +
        "kept its independence under the pagan and the Christian Empire, above all in dogma. Yet once allied " +
        "with the State it took on the Empire’s authoritarian, hierarchical spirit and handed it on to later " +
        "ages.",
    }, "pp. 60–72"),
    institutionsChapter("v2", {
      slug: "invasion-1-5",
      abbr: "IG 1.5",
      title: "Livre I, Chapitre V — [Que les empereurs n’ont cessé d’affermir le droit de propriété.]",
      english: "Book One, Chapter V — [That the Emperors Never Ceased to Strengthen the Right of Property]",
      group: INVASION_ONE,
      summary: "Although old Roman law made provincial soil the property of the State, Fustel shows that private " +
        "ownership survived and grew under the Empire: Augustus’s census of Gaul confirmed it, laws and codes " +
        "protected it, and colonies, with their religious rites of surveying, turned public land into private " +
        "property.",
    }, "pp. 72–81"),
    institutionsChapter("v2", {
      slug: "invasion-1-6",
      abbr: "IG 1.6",
      title: "Livre I, Chapitre VI — Les différentes classes de la société dans l’Empire romain. — Les esclaves",
      english: "Book One, Chapter VI — The Different Classes of Society in the Roman Empire — The Slaves",
      group: INVASION_ONE,
      summary: "In the fourth-century Empire the slave was property, not a person: he had no civil or family rights, " +
        "and held only a peculium at his master’s will. Imperial laws softened his lot, and on the great " +
        "rural estates custom, then law, bound slaves to the land as serfs of the soil.",
    }, "pp. 81–95"),
    institutionsChapter("v2", {
      slug: "invasion-1-7",
      abbr: "IG 1.7",
      title: "Livre I, Chapitre VII — Les affranchis",
      english: "Book One, Chapter VII — The Freedmen",
      group: INVASION_ONE,
      summary: "A slave could be freed only by his master, by modes that gave either full Roman citizenship or a " +
        "lesser “Latin” status. Yet the freedman remained bound to his patron by deference, stipulated labor, " +
        "and the patron’s claims on his estate, and in practice his condition became hereditary, surviving " +
        "the Empire into the Middle Ages.",
    }, "pp. 95–138"),
    institutionsChapter("v2", {
      slug: "invasion-1-8",
      abbr: "IG 1.8",
      title: "Livre I, Chapitre VIII — Les colons",
      english: "Book One, Chapter VIII — The Coloni",
      group: INVASION_ONE,
      summary: "The great estates of the fourth century were worked partly by slaves and partly by coloni—freedmen, " +
        "inquilini, old tenants, or captive barbarians. Free and possessed of civil rights, the coloni could " +
        "neither leave the land nor be driven from it; they paid a fixed rent and were personally subject to " +
        "their master.",
    }, "pp. 138–146"),
    institutionsChapter("v2", {
      slug: "invasion-1-9",
      abbr: "IG 1.9",
      title: "Livre I, Chapitre IX — Les classes moyennes",
      english: "Book One, Chapter IX — The Middle Classes",
      group: INVASION_ONE,
      summary: "Free citizens were ranked by wealth, as at Rome under the Republic. Below the landowners stood the " +
        "plebs, whose laboring part formed self-governing corporations. The decisive line ran between those " +
        "who owned land and those who did not: the city was a territory, and its true members, the curiales, " +
        "were rural proprietors graded by the census.",
    }, "pp. 146–152"),
    institutionsChapter("v2", {
      slug: "invasion-1-10",
      abbr: "IG 1.10",
      title: "Livre I, Chapitre X — La noblesse dans l’Empire romain",
      english: "Book One, Chapter X — The Nobility in the Roman Empire",
      group: INVASION_ONE,
      summary: "Rome destroyed the Gallic priestly and warlike nobilities but never abolished aristocracy: it kept " +
        "ranks and titles hereditary by custom. Fustel distinguishes an aristocracy of officials and " +
        "courtiers, drawn from the emperor and not inherited, from a wealthy hereditary senatorial nobility, " +
        "spread through Gaul and every province, which would outlive the Empire.",
    }, "pp. 153–183"),
    institutionsChapter("v2", {
      slug: "invasion-1-11",
      abbr: "IG 1.11",
      title: "Livre I, Chapitre XI — De la prépondérance de l’aristocratie foncière dans l’Empire romain",
      english: "Book One, Chapter XI — On the Preponderance of the Landed Aristocracy in the Roman Empire",
      group: INVASION_ONE,
      summary: "In the Later Empire the landed aristocracy rose to supremacy while the middle classes sank. Curiales " +
        "left their curiae for the senatorial order despite the emperors’ efforts, and Rome’s contempt for " +
        "movable wealth, with no capital to support the poor, delivered small landowners to the great " +
        "proprietors, preparing a society of lords, coloni, and slaves.",
    }, "pp. 184–202"),
    institutionsChapter("v2", {
      slug: "invasion-1-12",
      abbr: "IG 1.12",
      title: "Livre I, Chapitre XII — De l’affaiblissement de l’autorité publique",
      english: "Book One, Chapter XII — On the Weakening of Public Authority",
      group: INVASION_ONE,
      summary: "As the aristocracy grew powerful, imperial authority weakened. Beneath the official phraseology, the " +
        "Codes show officials less obedient and taxes harder to collect: a passive, deferential resistance, " +
        "not revolt, by a class stronger than the State. With patronage rising, the State dwindled into a " +
        "shadow, and feudalism became possible.",
    }, "pp. 202–206"),
    institutionsChapter("v2", {
      slug: "invasion-1-13",
      abbr: "IG 1.13",
      title: "Livre I, Chapitre XIII — De l’état moral des populations de la Gaule sous l’Empire romain",
      english: "Book One, Chapter XIII — On the Moral State of the Populations of Gaul under the Roman Empire",
      group: INVASION_ONE,
      summary: "Rome made the Gauls hardworking and prosperous, and the Empire’s society was not rotten with vice. " +
        "Its fault was enfeebled will: the free middle class dwindled, the aristocracy despised soldiering, " +
        "and religion absorbed the energy once given to political life. Such a society could not long " +
        "withstand the barbarians.",
    }, "pp. 206–224"),
    institutionsChapter("v2", {
      slug: "invasion-2-intro",
      abbr: "IG 2 Intr.",
      title: "Livre II — L’Invasion germanique",
      english: "Book Two — The Germanic Invasion",
      group: INVASION_TWO,
      summary: "Between Roman Gaul and France lies the Germanic invasion, which must be studied to learn whether it " +
        "changed Gaul’s institutions, ideas, society, and morals. Seen broadly, it looks like one conquering " +
        "migration that remade the country; analyzed in detail, it was slow, varied, and gradual, with no " +
        "recorded mass spoliation and no sudden new order.",
    }, "p. 225"),
    institutionsChapter("v2", {
      slug: "invasion-2-1",
      abbr: "IG 2.1",
      title: "Livre II, Chapitre I — Les anciens Germains",
      english: "Book Two, Chapter I — The Ancient Germans",
      group: INVASION_TWO,
      summary: "With no Germanic document surviving from before the invasions, Fustel argues that the ancient " +
        "Germans are known only through Roman writers, chiefly Tacitus. Their society had slaves, freedmen, " +
        "free men, and a hereditary nobility; kings and assemblies were checked by priests and chiefs. It was " +
        "neither tribal nor democratic but marked by subordination, family strength, and a weak State.",
    }, "pp. 226–290"),
    institutionsChapter("v2", {
      slug: "invasion-2-2",
      abbr: "IG 2.2",
      title: "Livre II, Chapitre II — Les Germains au Ve siècle",
      english: "Book Two, Chapter II — The Germans in the Fifth Century",
      group: INVASION_TWO,
      summary: "Fustel argues that the Germans who entered the Empire were not a young, vigorous people but the " +
        "weakened remnants of an older Germany. Three centuries of Roman corruption, civil strife, and " +
        "warrior bands that left the country had destroyed their nobility, priesthood, assemblies, and " +
        "population, leaving only bands such as the Franks, Alamans, and Saxons.",
    }, "pp. 291–302"),
    institutionsChapter("v2", {
      slug: "invasion-2-3",
      abbr: "IG 2.3",
      title: "Livre II, Chapitre III — Des causes des invasions germaniques",
      english: "Book Two, Chapter III — The Causes of the Germanic Invasions",
      group: INVASION_TWO,
      summary: "Fustel argues that the Germans never acted in concert against Rome: they warred among themselves, " +
        "and many served the Empire loyally, without hatred of its civilization or institutions. Nor did " +
        "overpopulation or greed drive them. The true cause was the collapse of Germanic society, whose " +
        "warrior bands, expelled by internal revolutions, turned on the Empire.",
    }, "pp. 303–326"),
    institutionsChapter("v2", {
      slug: "invasion-2-4",
      abbr: "IG 2.4",
      title: "Livre II, Chapitre IV — Les vraies invasions germaniques",
      english: "Book Two, Chapter IV — The True Germanic Invasions",
      group: INVASION_TWO,
      summary: "Fustel argues that the Germans entered the Empire in five different ways, not in one migration. " +
        "Reviewing the hostile invasions from Caesar to Attila, he shows that they were plundering bands, " +
        "never migrating nations; each was destroyed or withdrew, so none brought Germanic blood or " +
        "institutions into Gaul.",
    }, "pp. 327–364"),
    institutionsChapter("v2", {
      slug: "invasion-2-5",
      abbr: "IG 2.5",
      title: "Livre II, Chapitre V — Des Germains qui sont entrés dans l’Empire à titre de sujets",
      english: "Book Two, Chapter V — Of the Germans Who Entered the Empire as Subjects",
      group: INVASION_TWO,
      summary: "The Germans bore no hatred toward Rome; most were fugitives seeking peace and fertile land, and many " +
        "were admitted as subjects. From the Batavians to the Franks and Vandals, the sources show peoples " +
        "entering the Empire by submission, bound to obey and to serve, not as conquerors.",
    }, "pp. 365–371"),
    institutionsChapter("v2", {
      slug: "invasion-2-6",
      abbr: "IG 2.6",
      title: "Livre II, Chapitre VI — Des Germains qui sont entrés dans l’Empire comme esclaves ou comme colons",
      english: "Book Two, Chapter VI — Of the Germans Who Entered the Empire as Slaves or as Coloni",
      group: INVASION_TWO,
      summary: "Roman victories brought home many German captives, and the trade in slaves brought more; the Empire " +
        "made them coloni, not owners, bound to the soil. Agriculture lacked hands, so the Germans were " +
        "welcomed as tillers. Far from taking the land, they were seized by it.",
    }, "pp. 372–380"),
    institutionsChapter("v2", {
      slug: "invasion-2-7",
      abbr: "IG 2.7",
      title: "Livre II, Chapitre VII — Des Germains qui sont entrés à titre de soldats de l’Empire",
      english: "Book Two, Chapter VII — On the Germans Who Entered as Soldiers of the Empire",
      group: INVASION_TWO,
      summary: "German soldiers entered the Empire either by free treaty, as federates, or by force, as dediticii " +
        "and laeti settled in hereditary military colonies. Fustel finds the reasons for enlisting them in " +
        "tactics, finance, and politics, not in weakness; Romans, knowing no racial antipathy, saw it as " +
        "conquest of Germany.",
    }, "pp. 381–401"),
    institutionsChapter("v2", {
      slug: "invasion-2-8",
      abbr: "IG 2.8",
      title: "Livre II, Chapitre VIII — Comment les Wisigoths sont entrés en Gaule",
      english: "Book Two, Chapter VIII — How the Visigoths Entered Gaul",
      group: INVASION_TWO,
      summary: "The Visigoths did not enter Gaul as conquerors or as a migrating nation. Fleeing the Huns, they were " +
        "admitted into the Empire as subjects, then served it as federate soldiers under Alaric, Ataulf, and " +
        "Wallia. Settled in Aquitania by imperial grant and treaty, they became independent only under Euric: " +
        "an army, not a people.",
    }, "pp. 401–439"),
    institutionsChapter("v2", {
      slug: "invasion-2-9",
      abbr: "IG 2.9",
      title: "Livre II, Chapitre IX — Comment les Burgondes sont entrés en Gaule",
      english: "Book Two, Chapter IX — How the Burgundians Entered Gaul",
      group: INVASION_TWO,
      summary: "The Burgundians’ history is thinly documented, and no source records a conquest of Gaul. Beaten by " +
        "Aetius and the Huns, a remnant received Sabaudia in 443; later Burgundian chiefs, Gundioc and " +
        "Chilperic, appear in Viennensis and Lugdunensis as Roman generals, and their kings professed " +
        "themselves servants of the Empire.",
    }, "pp. 439–459"),
    institutionsChapter("v2", {
      slug: "invasion-2-10",
      abbr: "IG 2.10",
      title: "Livre II, Chapitre X — Comment les Francs sont entrés en Gaule",
      english: "Book Two, Chapter X — How the Franks Entered Gaul",
      group: INVASION_TWO,
      summary: "The name Franks covers several small peoples serving the Empire; they did not enter Gaul as one " +
        "conquering nation. Clovis took the north and the Visigothic lands from rival chiefs, not from Rome " +
        "or the Gauls, and ruled as a Roman dignitary holding Anastasius’s consular diploma. His successors " +
        "acknowledged Constantinople until about 539.",
    }, "pp. 460–514"),
    institutionsChapter("v2", {
      slug: "invasion-2-11",
      abbr: "IG 2.11",
      title: "Livre II, Chapitre XI — Comment l’autorité impériale disparut",
      english: "Book Two, Chapter XI — How Imperial Authority Disappeared",
      group: INVASION_TWO,
      summary: "Fustel argues that the Germans who survived were those who served Rome, and that they never meant to " +
        "overthrow the Empire. Separating military from civil power, they gradually absorbed the civil " +
        "offices as delegates of the emperor; after 476 the Empire survived in name, revered but without " +
        "force or obedience.",
    }, "pp. 514–520"),
    institutionsChapter("v2", {
      slug: "invasion-2-12",
      abbr: "IG 2.12",
      title: "Livre II, Chapitre XII — Relations des Germains avec la population gauloise",
      english: "Book Two, Chapter XII — Relations of the Germans with the Gallic Population",
      group: INVASION_TWO,
      summary: "Fustel argues that the Germans entered Gaul as federate soldiers under the Empire’s own rules of " +
        "billeting and requisition, receiving hospitality from landowners rather than their land. The Gauls, " +
        "brave and loyal to Rome, did not resist; their suffering was real, but it was not conquest, and its " +
        "consequences would differ.",
    }, "pp. 520–530"),
    institutionsChapter("v2", {
      slug: "invasion-2-13",
      abbr: "IG 2.13",
      title: "Livre II, Chapitre XIII — Que la population gauloise n’a pas été réduite en servage",
      english: "Book Two, Chapter XIII — That the Gallic Population Was Not Reduced to Serfdom",
      group: INVASION_TWO,
      summary: "Fustel denies that the Germanic invasion was a conquest that enslaved Gaul: the idea is modern, born " +
        "of class antagonism, and unknown to medieval writers. The Germans, soldiers of the Empire, did not " +
        "subjugate the Gauls, who kept their former condition; slavery and serfdom were older than the " +
        "invasion and existed on both sides of the Rhine.",
    }, "pp. 531–535"),
    institutionsChapter("v2", {
      slug: "invasion-2-14",
      abbr: "IG 2.14",
      title: "Livre II, Chapitre XIV — S’il est vrai que la propriété du sol ait été enlevée aux Gaulois",
      english: "Book Two, Chapter XIV — Whether the Ownership of the Soil Was Taken from the Gauls",
      group: INVASION_TWO,
      summary: "Fustel denies that the Germans stripped the Gauls of two thirds of their land and divided it by lot. " +
        "No contemporary writer, law, or charter records such a confiscation; sors meant any hereditary " +
        "property, kings granted only public domain, and Salvian, Sidonius, and Gregory of Tours show " +
        "Gallo-Roman fortunes surviving the invasion intact.",
    }, "pp. 536–542"),
    institutionsChapter("v2", {
      slug: "invasion-2-15",
      abbr: "IG 2.15",
      title: "Livre II, Chapitre XV — Que les Gaulois n’ont pas été traités comme une race inférieure",
      english: "Book Two, Chapter XV — That the Gauls Were Not Treated as an Inferior Race",
      group: INVASION_TWO,
      summary: "Fustel argues that the Gauls were not a subject race. Chroniclers, laws, and charters show them " +
        "keeping Latin as the official language and their Roman law, serving as soldiers, generals, judges, " +
        "counts, and royal ministers, marrying Franks, and sharing names and dress, so that within a few " +
        "generations the two races were indistinguishable.",
    }, "pp. 543–549"),
    institutionsChapter("v2", {
      slug: "invasion-2-16",
      abbr: "IG 2.16",
      title: "Livre II, Chapitre XVI — Des conséquences de l’invasion germanique",
      english: "Book Two, Chapter XVI — Of the Consequences of the Germanic Invasion",
      group: INVASION_TWO,
      summary: "Fustel argues that the importance of the fifth-century invasion has been exaggerated: it brought " +
        "Gaul little Germanic blood and no new language, religion, morals, law, or political institutions. " +
        "Its effect was that of any invasion: by destroying Roman authority and spreading disorder it created " +
        "new habits and institutions, whose results appear only by the eighth century.",
    }, "pp. 549–559"),
    institutionsChapter("v2", {
      slug: "invasion-conclusion",
      abbr: "IG Concl.",
      title: "[Conclusion]",
      english: "[Conclusion]",
      group: INVASION_TWO,
      summary: "Fustel concludes that the Germanic invasion was not a national conquest but the last stage of Rome’s " +
        "long absorption of auxiliary barbarians, who became masters while still serving the Empire. Imperial " +
        "government and the landed aristocracy continued unchanged; the State’s weakening and the nobles’ " +
        "growth were only hastened.",
    }, "pp. 560–568"),
    institutionsChapter("v3", {
      slug: "monarchie-preface",
      abbr: "MF Préf.",
      title: "Préface",
      english: "Preface",
      group: MONARCHIE_FRONT,
      summary: "Fustel announces that this volume treats only the political institutions of Merovingian Gaul, " +
        "between 506 and 687, leaving private-law institutions to another volume. He asks whether that " +
        "government came from Germany, from Rome, or from a Frankish king’s invention, and declares his " +
        "method: the direct study of texts alone, without modern ideas.",
    }, "pp. V–VI"),
    institutionsChapter("v3", {
      slug: "monarchie-1",
      abbr: "MF 1",
      title: "Chapitre I — Les documents",
      english: "Chapter I — The Documents",
      group: MONARCHIE,
      summary: "Fustel surveys the sources for Merovingian Gaul: the histories of Gregory of Tours, Fortunatus and " +
        "Fredegar, the Lives of saints, the laws and councils, the charters and formulas. Though all are in " +
        "Latin, they are the work of Franks and Romans alike and suffice to show the institutions, provided " +
        "they are read in full and without preconceived ideas.",
    }, "pp. 1–33"),
    institutionsChapter("v3", {
      slug: "monarchie-2",
      abbr: "MF 2",
      title: "Chapitre II — La royauté",
      english: "Chapter II — The Kingship",
      group: MONARCHIE,
      summary: "The Merovingian kingship was hereditary, not elective: the Salic Law and the chroniclers show sons " +
        "inheriting the kingdom like a private estate, divided by lot among brothers, with no assembly ever " +
        "choosing a king. The ceremony of raising on a shield and the oath of fidelity were acts of " +
        "subjection, and the other Germanic kingdoms followed the same rules.",
    }, "pp. 33–62"),
    institutionsChapter("v3", {
      slug: "monarchie-3",
      abbr: "MF 3",
      title: "Chapitre III — Existait-il des assemblées du peuple franc ?",
      english: "Chapter III — Were There Assemblies of the Frankish People?",
      group: MONARCHIE,
      summary: "Fustel asks whether the Franks brought the national assemblies of ancient Germany into Gaul. Reading " +
        "Gregory of Tours exactly, he finds under Clovis only armies reviewed, harangued, and obedient, and " +
        "in the sixth century no Frankish assembly at all; the other Germanic States show none either. " +
        "Assemblies of a new kind appear only in the seventh century.",
    }, "pp. 63–76"),
    institutionsChapter("v3", {
      slug: "monarchie-4",
      abbr: "MF 4",
      title: "Chapitre IV — Existait-il une noblesse franque ? Leudes, Antrustions, Optimates",
      english: "Chapter IV — Was There a Frankish Nobility? Leudes, Antrustions, Optimates",
      group: MONARCHIE,
      summary: "Fustel argues that the Franks had no hereditary nobility. Leudes and antrustions were men bound to " +
        "the king by personal dependence; optimates and proceres were his courtiers and officials, whom he " +
        "made and unmade; the nobiles of the saints’ Lives denote no caste. Burgundians, Goths and Lombards " +
        "had none either; only peoples left in Germany kept one.",
    }, "pp. 76–87"),
    institutionsChapter("v3", {
      slug: "monarchie-5",
      abbr: "MF 5",
      title: "Chapitre V — Du conseil des rois mérovingiens",
      english: "Chapter V — The Council of the Merovingian Kings",
      group: MONARCHIE,
      summary: "Around the Merovingian king there was always a council, never a national assembly: bishops, abbots " +
        "and high officials, whom he summoned at will, sat there by no right and represented no people. The " +
        "sessions show neither debate nor vote; the king uses the council to give his acts more force, and " +
        "every act he issues records its assent.",
    }, "pp. 87–98"),
    institutionsChapter("v3", {
      slug: "monarchie-6",
      abbr: "MF 6",
      title: "Chapitre VI — Du pouvoir législatif",
      english: "Chapter VI — On the Legislative Power",
      group: MONARCHIE,
      summary: "Merovingian writers never say who held the legislative power, so Fustel looks to the laws " +
        "themselves. Salic, Ripuarian and royal edicts alike show the king legislating, with his great men as " +
        "counselors, as under the Roman emperors. No people or national assembly ever made a law; the " +
        "Burgundians, Goths and Lombards were the same.",
    }, "pp. 99–115"),
    institutionsChapter("v3", {
      slug: "monarchie-7",
      abbr: "MF 7",
      title: "Chapitre VII — Étendue du pouvoir royal",
      english: "Chapter VII — Extent of the Royal Power",
      group: MONARCHIE,
      summary: "Fustel argues that Merovingian royal power was absolute: no assembly, aristocracy, or people limited " +
        "it, and publicus meant simply “royal.” The king ruled Franks and Romans alike through the same " +
        "agents, and his titles, forms of address, and law of lese-majesty were Roman, as in the other " +
        "Germanic kingdoms.",
    }, "pp. 116–135"),
    institutionsChapter("v3", {
      slug: "monarchie-8",
      abbr: "MF 8",
      title: "Chapitre VIII — Le Palais",
      english: "Chapter VIII — The Palace",
      group: MONARCHIE,
      summary: "The Merovingian Palace was both the king’s household and the center of government: its domestic " +
        "officers, chancery, Treasury, domestici and count of the Palace served also as the kingdom’s supreme " +
        "council and court. Franks and Romans served together, and the Visigothic, Italian and Lombard courts " +
        "match it, so its offices came from the Empire.",
    }, "pp. 135–165"),
    institutionsChapter("v3", {
      slug: "monarchie-9",
      abbr: "MF 9",
      title: "Chapitre IX — Le maire du Palais",
      english: "Chapter IX — The Mayor of the Palace",
      group: MONARCHIE,
      summary: "The mayor of the Palace was originally the chief of the royal household, an office with Roman and " +
        "probably Germanic precedents. Because the Palace held all government, he became the king’s prime " +
        "minister. He was appointed by the king, not elected by the great men; only later disorders made him " +
        "independent.",
    }, "pp. 166–183"),
    institutionsChapter("v3", {
      slug: "monarchie-10",
      abbr: "MF 10",
      title: "Chapitre X — L’administration provinciale",
      english: "Chapter X — The Provincial Administration",
      group: MONARCHIE,
      summary: "The Franks kept the Roman city as the only real administrative district; pagus came to mean the " +
        "whole city, and territorial hundreds appear only in the eighth century. The king appointed and " +
        "dismissed a count in each city, with dukes above him and vicars and centenarii below; there were no " +
        "local assemblies, and the other Germanic kingdoms did the same.",
    }, "pp. 183–242"),
    institutionsChapter("v3", {
      slug: "monarchie-11",
      abbr: "MF 11",
      title: "Chapitre XI — Les impôts",
      english: "Chapter XI — Taxes",
      group: MONARCHIE,
      summary: "Fustel finds no clear Germanic idea of taxation, while the Roman taxes survived in Merovingian Gaul: " +
        "customs and tolls, the right of lodging, and above all the land tax, still assessed by cadastres and " +
        "collected through exactors. The Franks paid them too, with no privilege of race; the tax stayed " +
        "public, as in the other Germanic kingdoms.",
    }, "pp. 242–287"),
    institutionsChapter("v3", {
      slug: "monarchie-12",
      abbr: "MF 12",
      title: "Chapitre XII — Le service militaire",
      english: "Chapter XII — Military Service",
      group: MONARCHIE,
      summary: "With the Roman permanent, paid army gone, the Frankish kings waged war almost yearly by levying the " +
        "whole civilian population, Roman and Frank alike, through counts and other civil officials. Unpaid, " +
        "untrained, and living off the land, these mass levies ravaged their own country and were often " +
        "routed. Fustel finds nothing feudal in them.",
    }, "pp. 288–303"),
    institutionsChapter("v3", {
      slug: "monarchie-13",
      abbr: "MF 13",
      title: "Chapitre XIII — Le pouvoir judiciaire",
      english: "Chapter XIII — The Judicial Power",
      group: MONARCHIE,
      summary: "Fustel shows from the laws, the narratives and the acts that justice under the Merovingians belonged " +
        "to the king and his officials, the count judging with notables beside him, never a popular assembly; " +
        "the other Germanic kingdoms agree. Fines, compositions and freda made justice a major royal revenue, " +
        "which the Middle Ages later treated as a domain.",
    }, "pp. 304–406"),
    institutionsChapter("v3", {
      slug: "monarchie-14",
      abbr: "MF 14",
      title: "Chapitre XIV — Comment les hommes étaient jugés",
      english: "Chapter XIV — How Men Were Judged",
      group: MONARCHIE,
      summary: "Judicial procedure under the Merovingians: citation and prosecution, proof by documents, witnesses, " +
        "ordeals, oath and duel, then punishment and composition. Fustel shows that death and bodily " +
        "penalties were really inflicted, while composition—a voluntary, private agreement for money, drawn " +
        "from Germanic custom, Roman practice and Church influence—was settled before the count and " +
        "rachimburgi.",
    }, "pp. 406–507"),
    institutionsChapter("v3", {
      slug: "monarchie-15",
      abbr: "MF 15",
      title: "Chapitre XV — Rapports des rois avec l’Église",
      english: "Chapter XV — The Relations of the Kings with the Church",
      group: MONARCHIE,
      summary: "The Frankish kings found in Gaul a powerful, independent episcopate. They took over the appointment " +
        "of bishops and the summoning of councils, yet this only strengthened the bishops: rich in lands and " +
        "men, patrons of freedmen and the poor, sacred and independent of the crown, they became petty " +
        "sovereigns who in the seventh century shared public authority with the counts.",
    }, "pp. 507–598"),
    institutionsChapter("v3", {
      slug: "monarchie-16",
      abbr: "MF 16",
      title: "Chapitre XVI — Le CONVENTUS ou la réunion générale du peuple",
      english: "Chapter XVI — The Conventus, or the General Gathering of the People",
      group: MONARCHIE,
      summary: "The conventus generalis is absent from the sixth century, when the king consulted only the optimates " +
        "of his Palace; neither the treaty of Andelot nor the edict of 614 was an aristocratic victory over " +
        "the monarchy. The seventh-century gathering grew from it: officials and bishops summoned by the " +
        "king, each with a retinue, and a people that never deliberated.",
    }, "pp. 598–648"),
    institutionsChapter("v3", {
      slug: "monarchie-conclusion",
      abbr: "MF Concl.",
      title: "Conclusion",
      english: "Conclusion",
      group: MONARCHIE,
      summary: "Surveying the whole Merovingian government, Fustel finds the monarchy the sole dominant institution, " +
        "with no independent nobility, people or national assembly; all administration, justice, taxation and " +
        "war derive from the king. Its institutions are mostly Roman, those of the fourth-century empire; the " +
        "invasion brought neither liberty nor feudalism into the political order.",
    }, "pp. 649–651"),
    institutionsChapter("v4", {
      slug: "alleu-avertissement",
      abbr: "AD Avert.",
      title: "[Avertissement]",
      english: "[Notice]",
      group: ALLEU_FRONT,
      summary: "The editor’s notice announces Fustel de Coulanges’s death in September, with his great history of " +
        "French institutions, planned to reach Charles the Bald, left unfinished. Only the volume on the " +
        "allod and the rural estate in the Merovingian period was complete, and it shows his firm method and " +
        "his motto, Quæro.",
    }, "pp. I–II"),
    institutionsChapter("v4", {
      slug: "alleu-introduction",
      abbr: "AD Intr.",
      title: "Introduction",
      english: "Introduction",
      group: ALLEU_FRONT,
      summary: "To understand feudal institutions one must first know how land was held in the early Middle Ages, " +
        "since the rural estate was then the center of social life. Fustel defines history as the science of " +
        "social facts, indeed sociology itself, and lists the laws, charters, formulas and polyptychs on " +
        "which his inquiry rests.",
    }, "pp. III–VII"),
    institutionsChapter("v4", {
      slug: "alleu-1",
      abbr: "AD 1",
      title: "Chapitre I — La villa gallo-romaine",
      english: "Chapter I — The Gallo-Roman Villa",
      group: ALLEU,
      summary: "Fustel describes landownership in Roman Gaul around 350: full private ownership with no eminent " +
        "domain of the State; estates bearing proper names, mostly large; slave gangs, free farmers, slave " +
        "tenants and coloni bound to the soil; and the division of each estate into tenures and a reserved " +
        "demesne, prefiguring village and castle.",
    }, "pp. 1–96"),
    institutionsChapter("v4", {
      slug: "alleu-2",
      abbr: "AD 2",
      title: "Chapitre II — Le droit de propriété après les invasions",
      english: "Chapter II — The Right of Property after the Invasions",
      group: ALLEU,
      summary: "Fustel asks whether the Germanic invasions altered the right of property in land. The Roman and " +
        "Germanic laws, and above all some three hundred charters and four hundred formulas, show full " +
        "private ownership as before, inherited, sold, given, bounded, and covering forests, waters, and " +
        "mills, with no communal, beneficiary, or warrior tenure. Feudalism would later rest on this " +
        "foundation.",
    }, "pp. 97–130"),
    institutionsChapter("v4", {
      slug: "alleu-3",
      abbr: "AD 3",
      title: "Chapitre III — Le droit mérovingien en ce qui concerne la terre",
      english: "Chapter III — Merovingian Law Concerning Land",
      group: ALLEU,
      summary: "Fustel shows that land passed in Merovingian Gaul by Roman modes—sale, gift, inheritance, will—in " +
        "Roman written forms, even among Franks. The old Germanic rules (no wills, no inheritance by " +
        "daughters, no representation) faded as the family itself changed; women inherited, received dowry " +
        "lands, and bought, sold, and bequeathed estates, and thirty-year prescription survived.",
    }, "pp. 130–148"),
    institutionsChapter("v4", {
      slug: "alleu-4",
      abbr: "AD 4",
      title: "Chapitre IV — Ce que c’était que l’alleu",
      english: "Chapter IV — What the Allod Was",
      group: ALLEU,
      summary: "Fustel argues that alodis in Merovingian texts means inheritance, not a special class of lands drawn " +
        "by lot and reserved to Frankish warriors. Charters and formulas use it interchangeably with " +
        "hereditas, among Romans as among Franks. Its etymology is unknown; it arose in Gaul, first in Roman " +
        "deeds. The words sors and consortes likewise mean ordinary property, not lots.",
    }, "pp. 149–171"),
    institutionsChapter("v4", {
      slug: "alleu-5",
      abbr: "AD 5",
      title: "Chapitre V — Est-il vrai que les Francs aient pratiqué la communauté de village ?",
      english: "Chapter V — Is It True That the Franks Practiced the Village Community?",
      group: ALLEU,
      summary: "Fustel tests the modern theory that the Franks practiced agrarian or village community. No " +
        "Merovingian law, charter, or narrative mentions it; all show private property. Verifying the " +
        "forty-five citations in M. Glasson’s account, he finds thirteen irrelevant and thirty-two contrary, " +
        "none exact, so the theory is a romance, not history.",
    }, "pp. 171–198"),
    institutionsChapter("v4", {
      slug: "alleu-6",
      abbr: "AD 6",
      title: "Chapitre VI — Le sol était-il distribué en villages ou en domaines ?",
      english: "Chapter VI — Was the Soil Distributed in Villages or in Estates?",
      group: ALLEU,
      summary: "Fustel asks how the soil was distributed after the invasions. From the Burgundian, Salic, and " +
        "Ripuarian laws, the formulas, and thousands of charters, he shows that the unit of rural life was " +
        "the villa, an estate cultivated by coloni and slaves; the vicus was usually only its group of " +
        "dwellings, and truly free villages were rare.",
    }, "pp. 198–220"),
    institutionsChapter("v4", {
      slug: "alleu-7",
      abbr: "AD 7",
      title: "Chapitre VII — Nature du domaine rural",
      english: "Chapter VII — The Nature of the Rural Estate",
      group: ALLEU,
      summary: "The rural estate, or villa, bore a proper name, usually that of a Roman owner. These names passed " +
        "unchanged from Roman times through the Merovingian period to our own, so that most modern communes " +
        "are former estates. Whether held by private persons, the king or churches, each villa was a " +
        "complete, independent unit with a single owner.",
    }, "pp. 220–238"),
    institutionsChapter("v4", {
      slug: "alleu-8",
      abbr: "AD 8",
      title: "Chapitre VIII — Quelques modifications du domaine rural",
      english: "Chapter VIII — Some Modifications of the Rural Estate",
      group: ALLEU,
      summary: "A Merovingian villa was often divided into portiones among heirs, buyers, or donees, yet remained " +
        "one estate, as under Roman law. Small properties survived inside great estates, and several villas " +
        "could depend on one owner. Potestas, finis, terminus, and marca came to name private estates; before " +
        "the ninth century marca never meant common land.",
    }, "pp. 238–272"),
    institutionsChapter("v4", {
      slug: "alleu-9",
      abbr: "AD 9",
      title: "Chapitre IX — Les hommes du domaine ; les esclaves",
      english: "Chapter IX — The Men of the Estate; the Slaves",
      group: ALLEU,
      summary: "Slavery, as Germanic as Roman, continued under the Merovingians; slaves were of every race and were " +
        "recruited through war, the slave trade, penal law, and voluntary self-sale. Legally the slave " +
        "remained mere property, without rights or court; but the Church, preaching a common Master and " +
        "sanctifying slave marriage, transformed his real condition and gave him a family.",
    }, "pp. 273–303"),
    institutionsChapter("v4", {
      slug: "alleu-10",
      abbr: "AD 10",
      title: "Chapitre X — Les affranchis",
      english: "Chapter X — The Freedmen",
      group: ALLEU,
      summary: "Fustel describes the freedmen who lived beside slaves on the estate. Slaves were freed by purchase, " +
        "charity, piety, or testament, in four forms: before the king by the toss of a denarius (of doubtful " +
        "Germanic origin), in a church, by testament, or by letter. The master alone chose the form, which " +
        "fixed the freedman’s rank; race played no part.",
    }, "pp. 303–322"),
    institutionsChapter("v4", {
      slug: "alleu-11",
      abbr: "AD 11",
      title: "Chapitre XI — De la condition des affranchis",
      english: "Chapter XI — On the Condition of Freedmen",
      group: ALLEU,
      summary: "Manumission did not make a slave a free man: the freedman stayed in a permanent, hereditary " +
        "condition, subject to his former master as patron, protector and heir. Only the denarialis and the " +
        "civis romanus escaped; liti, church freedmen and the king’s men stayed dependent, so manumission " +
        "created a subject class, not independent landowners.",
    }, "pp. 322–355"),
    institutionsChapter("v4", {
      slug: "alleu-12",
      abbr: "AD 12",
      title: "Chapitre XII — Les colons",
      english: "Chapter XII — The Coloni",
      group: ALLEU,
      summary: "Fustel argues that the colonate, which had grown up spontaneously in the Roman Empire from long " +
        "cultivation of the same land, survived the invasions unchanged. Barbarian laws, formulas and " +
        "charters show the colonus as neither slave nor independent: free, but bound to the soil and so to " +
        "its owner, with hereditary tenure.",
    }, "pp. 355–360"),
    institutionsChapter("v4", {
      slug: "alleu-13",
      abbr: "AD 13",
      title: "Chapitre XIII — Division du domaine en deux parts. Le « dominicum ». Les manses",
      english: "Chapter XIII — Division of the Estate into Two Parts. The “Dominicum.” The Manses",
      group: ALLEU,
      summary: "Of three ways of working the land, individual tenure prevailed in Gaul, from Roman practice and " +
        "Germanic custom. The owner kept a demesne, the dominicum, and divided the rest into small, unequal " +
        "manses held by slaves, freedmen and coloni. Charters and polyptychs, in Gaul and Germany alike, show " +
        "these manses to be permanent, personal and hereditary.",
    }, "pp. 360–374"),
    institutionsChapter("v4", {
      slug: "alleu-14",
      abbr: "AD 14",
      title: "Chapitre XIV — Les tenures serviles ; le servage de la glèbe",
      english: "Chapter XIV — Servile Tenures; Serfdom Bound to the Soil",
      group: ALLEU,
      summary: "Fustel argues that serfdom bound to the soil grew out of slavery without any law: the same men, once " +
        "worked in gangs, were settled on manses of their own, owing dues and labor services that varied " +
        "widely and were fixed by the master. The tenures became hereditary in practice, and the serf’s lot " +
        "improved.",
    }, "pp. 374–392"),
    institutionsChapter("v4", {
      slug: "alleu-15",
      abbr: "AD 15",
      title: "Chapitre XV — Tenures d’affranchis",
      english: "Chapter XV — Tenures of Freedmen",
      group: ALLEU,
      summary: "Many manumitted slaves stayed on the master’s estate as freedmen, each given a lot of land held only " +
        "as a peculium, with dues and services owed in perpetuity by them and their heirs. Forbidden to sell " +
        "or leave, they were tenants bound to the soil, like the Germanic liti; their tenures differed from " +
        "servile ones only in name.",
    }, "pp. 392–402"),
    institutionsChapter("v4", {
      slug: "alleu-16",
      abbr: "AD 16",
      title: "Chapitre XVI — Tenures de colons",
      english: "Chapter XVI — Tenures of Coloni",
      group: ALLEU,
      summary: "Fustel shows that coloni, nominally free, held hereditary manses at unalterable dues in produce, " +
        "money, and above all labor services, differing little from serf tenures; some free men and guests " +
        "held on the same terms. In modern money the burdens were moderate, but labor at the lord’s command " +
        "made the tenant a subject, not an oppressed man.",
    }, "pp. 403–424"),
    institutionsChapter("v4", {
      slug: "alleu-17",
      abbr: "AD 17",
      title: "Chapitre XVII — Les communaux de village",
      english: "Chapter XVII — The Village Common Lands",
      group: ALLEU,
      summary: "In the Merovingian age, village common lands were not the remnant of an ancient collective ownership " +
        "by the peasants. The charters show them lying inside estates, owned, sold and given by the landowner " +
        "like his fields, while serf and colonus tenants merely enjoyed rights of use over them, granted and " +
        "measured by the owner.",
    }, "pp. 424–437"),
    institutionsChapter("v4", {
      slug: "alleu-18",
      abbr: "AD 18",
      title: "Chapitre XVIII — Le gouvernement intérieur de la villa",
      english: "Chapter XVIII — The Internal Government of the Villa",
      group: ALLEU,
      summary: "Fustel presents the villa as a self-sufficient unit of lands and men under one owner, divided into " +
        "demesne and tenures and run by dependent stewards. The owner’s judicial authority over everyone " +
        "living there arose from ownership itself; royal immunities merely confirmed it, and it was not yet " +
        "feudal.",
    }, "pp. 438–461"),
    institutionsChapter("v4", {
      slug: "alleu-conclusion",
      abbr: "AD Concl.",
      title: "Conclusion",
      english: "Conclusion",
      group: ALLEU,
      summary: "From the fourth to the ninth century the rural estate stayed the same, untouched by the invasions " +
        "and owing nothing to public authority. Nothing in it is feudal; the benefice was an operation upon " +
        "land, not a kind of land. The allod and the great estate are the foundations on which feudalism " +
        "rose.",
    }, "pp. 462–464"),
    institutionsChapter("v5", {
      slug: "feodal-preface",
      abbr: "OF Préf.",
      title: "Préface",
      english: "Preface",
      group: FEODAL_FRONT,
      summary: "Camille Jullian explains how he completed Fustel’s volume: the introduction and chapters one to " +
        "fourteen are Fustel’s own; chapter fifteen, chapter sixteen and the conclusion come from earlier " +
        "lectures and articles; his additions are in brackets. The title “The Benefice” was changed to fit " +
        "the book’s true subject, the origins of feudalism, and immunity was left unwritten.",
    }, "pp. V–VIII"),
    institutionsChapter("v5", {
      slug: "feodal-introduction",
      abbr: "OF Intr.",
      title: "Introduction",
      english: "Introduction",
      group: FEODAL_FRONT,
      summary: "No text dates or explains the birth of feudalism, and neither a Roman nor a Germanic origin accounts " +
        "for it: it formed slowly, from many causes, among many peoples. Fustel defines it by three " +
        "traits—conditional possession of land, men subject to lords, a hierarchy of fiefs—and resolves to " +
        "trace its formation from the earlier institutions.",
    }, "pp. IX–XV"),
    institutionsChapter("v5", {
      slug: "feodal-1",
      abbr: "OF 1",
      title: "Chapitre I — Qu’il n’existait pas dans l’Empire romain de bénéfices militaires",
      english: "Chapter I — That There Were No Military Benefices in the Roman Empire",
      group: FEODAL,
      summary: "Fustel examines the old view, held by Loyseau, Godefroi and Dubos, that the benefice and the fief " +
        "began as military land grants under the Roman emperors. The texts of Lampridius, Vopiscus, the " +
        "Theodosian Code and the pseudo-Augustine sermon show outright gifts or collective frontier lands, " +
        "never conditional benefices; the military benefice was never a Roman institution.",
    }, "pp. 1–11"),
    institutionsChapter("v5", {
      slug: "feodal-2",
      abbr: "OF 2",
      title: "Chapitre II — Le « comitatus » germanique est-il l’origine des institutions féodales ?",
      english: "Chapter II — Is the Germanic “Comitatus” the Origin of Feudal Institutions?",
      group: FEODAL,
      summary: "Tacitus shows the Germans governed by the State, not by lordship. His comitatus, a voluntary band " +
        "sworn to a chief and rewarded with horses, arms and meals rather than land, differs essentially from " +
        "vassalage and the benefice, and nothing shows it was transplanted into Gaul, though some of its " +
        "habits may indirectly have favored feudalism.",
    }, "pp. 12–30"),
    institutionsChapter("v5", {
      slug: "feodal-3",
      abbr: "OF 3",
      title: "Chapitre III — Que le système bénéficiaire ne s’est établi ni immédiatement après la conquête franque, ni par l’effet de concessions royales",
      english: "Chapter III — That the Beneficial System Was Established Neither Immediately after the Frankish Conquest nor as a Result of Royal Grants",
      group: FEODAL,
      summary: "The beneficial system did not arise from the conquest: the Franks left the Romans their allods " +
        "intact, and the kings, heirs of the imperial fisc, gave land in full perpetual ownership, on the " +
        "model of imperial donations. Confiscations, confirmations of grants, and the treaty of Andelot do " +
        "not show that royal gifts were revocable.",
    }, "pp. 30–62"),
    institutionsChapter("v5", {
      slug: "feodal-4",
      abbr: "OF 4",
      title: "Chapitre IV — Le précaire romain",
      english: "Chapter IV — The Roman Precarium",
      group: FEODAL,
      summary: "Fustel seeks the roots of feudalism in private life and finds one in the Roman precarium: a " +
        "revocable, gratuitous grant of possession made on petition, leaving ownership with the grantor. He " +
        "follows it through the Republic, where it fostered clientage and aristocratic power, then Salvian, " +
        "and its late-imperial uses in loans, patronage of estates, and leases.",
    }, "pp. 63–110"),
    institutionsChapter("v5", {
      slug: "feodal-5",
      abbr: "OF 5",
      title: "Chapitre V — Le précaire dans l’État mérovingien. — Le précaire sur les terres laïques",
      english: "Chapter V — The Precarium in the Merovingian State — The Precarium on Lay Lands",
      group: FEODAL,
      summary: "Fustel shows that the Roman precarium survived the invasions unchanged on lay lands. Burgundian, " +
        "Visigothic and Ostrogothic laws and the formulas of Bourges, Marculf and Visigothic Spain show " +
        "owners granting land on a revocable prayer, recorded in a letter of prayer (precaria) that served as " +
        "the owner’s proof and bound the holder to his will.",
    }, "pp. 110–127"),
    institutionsChapter("v5", {
      slug: "feodal-6",
      abbr: "OF 6",
      title: "Chapitre VI — Le précaire dans l’État mérovingien. — Le précaire sur terres d’église",
      english: "Chapter VI — The Precarium in the Merovingian State — The Precarium on Church Lands",
      group: FEODAL,
      summary: "The Church used the precarium on its lands in four ways: grants to clerics and servants as a favor, " +
        "leases for an annual cens under a double letter, grants joined to a sale or donation, and exchanges " +
        "for bare ownership. Through all these uses it remained the Roman precarium, keeping the holder " +
        "subordinate to the grantor.",
    }, "pp. 128–152"),
    institutionsChapter("v5", {
      slug: "feodal-7",
      abbr: "OF 7",
      title: "Chapitre VII — Le bénéfice de l’époque mérovingienne",
      english: "Chapter VII — The Benefice of the Merovingian Period",
      group: FEODAL,
      summary: "Fustel shows that the Merovingian beneficium was not a special class of land, nor reserved to Franks " +
        "or warriors, nor bound to military service. It was a private grant of favor, like loan, usufruct or " +
        "precarium, which kings also used to pay officials. Its spread absorbed small properties, divided " +
        "possession from ownership, and made free men dependent on benefactors.",
    }, "pp. 152–192"),
    institutionsChapter("v5", {
      slug: "feodal-8",
      abbr: "OF 8",
      title: "Chapitre VIII — Le patronat chez les Gaulois et les Germains",
      english: "Chapter VIII — Patronage among the Gauls and the Germans",
      group: FEODAL,
      summary: "Patronage, the voluntary subjection of a weaker man to a stronger one, existed long before Rome and " +
        "feudalism. Caesar shows the Gauls with a clientage of labor and a warrior clientage; Tacitus’s " +
        "comitatus is its Germanic form. Among both peoples it remained a private practice outside the State " +
        "and did not yet produce feudal society.",
    }, "pp. 192–204"),
    institutionsChapter("v5", {
      slug: "feodal-9",
      abbr: "OF 9",
      title: "Chapitre IX — Le patronat et la « commendatio » dans la société romaine",
      english: "Chapter IX — Patronage and the “Commendatio” in Roman Society",
      group: FEODAL,
      summary: "Fustel shows that Roman society knew a voluntary patronage, outside the law, formed by commendation " +
        "and the mutual bond of fides. Under the Empire it shaped the prince’s amici and comites; in the " +
        "fourth century it spread to every class and bound the client’s land as well as his person, yet " +
        "remained unwarlike.",
    }, "pp. 205–247"),
    institutionsChapter("v5", {
      slug: "feodal-10",
      abbr: "OF 10",
      title: "Chapitre X — Le patronage et la recommandation dans l’État franc",
      english: "Chapter X — Patronage and Commendation in the Frankish State",
      group: FEODAL,
      summary: "Patronage, or personal subordination, known to Gauls, Germans, and Romans alike, continued and grew " +
        "under the Merovingians, each language having its own words for it. The regime was never a single " +
        "finished system, and since the documents use only Latin, Fustel analyzes it by classes of men " +
        "(ecclesiastics, private individuals, kings) rather than by race.",
    }, "pp. 248–252"),
    institutionsChapter("v5", {
      slug: "feodal-11",
      abbr: "OF 11",
      title: "Chapitre XI — De la « commendatio » à l’Église",
      english: "Chapter XI — On “Commendatio” to the Church",
      group: FEODAL,
      summary: "The Church exercised patronage: free men commended themselves and their lands to bishops, abbots, " +
        "and saints, to hold church land or find protection from violence, as under the Empire. Formulas " +
        "reserving a saint’s right imply commendation, ceding only eminent domain, not Brunner’s lease. No " +
        "fixed rules appear; the patron is a person, never the Church as a body.",
    }, "pp. 252–266"),
    institutionsChapter("v5", {
      slug: "feodal-12",
      abbr: "OF 12",
      title: "Chapitre XII — La « commendatio » et la mainbour des particuliers",
      english: "Chapter XII — The “Commendatio” and the Mundeburdium of Private Persons",
      group: FEODAL,
      summary: "Commendation continued under the Merovingians: the poor commended themselves for food and clothing, " +
        "the ambitious to a great man at court, Franks and Romans alike. The barbarian codes, formulas, and " +
        "chroniclers show dependents bound to a patron by protection, nurture, and service, never as warrior " +
        "bands; the supposed arimannies and the “protection” (mitium) were not armed groups.",
    }, "pp. 267–299"),
    institutionsChapter("v5", {
      slug: "feodal-13",
      abbr: "OF 13",
      title: "Chapitre XIII — Du patronage royal",
      english: "Chapter XIII — Royal Patronage",
      group: FEODAL,
      summary: "Kings, like churches and great men, exercise patronage in several distinct forms. The first, " +
        "attested in Merovingian Gaul and Ostrogothic Italy, is a special protection granted by letter, on " +
        "personal request, to particular women, ecclesiastics, and other weak persons: the king’s “word.” It " +
        "withdraws the protégé from ordinary jurisdiction and obliges the king to avenge him.",
    }, "pp. 299–314"),
    institutionsChapter("v5", {
      slug: "feodal-14",
      abbr: "OF 14",
      title: "Chapitre XIV — La truste du roi",
      english: "Chapter XIV — The King’s Trustis",
      group: FEODAL,
      summary: "A third royal patronage, known chiefly from Marculf’s formula, binds a man who comes armed to the " +
        "palace and swears trustis and fidelity into the king’s hand: he becomes an antrustion, protected by " +
        "a triple wergeld. Open to Romans as to Franks, this voluntary, bilateral bond of faith and " +
        "protection already shows features of feudalism.",
    }, "pp. 314–332"),
    institutionsChapter("v5", {
      slug: "feodal-15",
      abbr: "OF 15",
      title: "[Chapitre XV] — Bénéfice et sujétion",
      english: "[Chapter XV] — Benefice and Subjection",
      group: FEODAL,
      summary: "Patronage, which binds the person, and benefice, which binds the land, were distinct institutions " +
        "but produced the same effect. Whoever held land by benefice depended on its grantor’s will and owed " +
        "him fidelity, that is, a complete subjection. The two institutions grew together, built a hierarchy " +
        "of men and of lands, and gave birth to almost the whole feudal regime.",
    }, "pp. 333–336"),
    institutionsChapter("v5", {
      slug: "feodal-16",
      abbr: "OF 16",
      title: "[Chapitre XVI] — L’immunité",
      english: "[Chapter XVI] — Immunity",
      group: FEODAL,
      summary: "From the royal diplomas and Marculf’s formulas, Fustel describes Merovingian immunity: a personal " +
        "benefaction, granted by the king on request, that barred his officials from an estate—no judging, " +
        "freda, taxes, or seizure of men. Royal authority survived but became personal patronage, and the " +
        "owner became master of his dependents. Neither Roman nor Germanic, it helped found the feudal " +
        "regime.",
    }, "pp. 336–425"),
    institutionsChapter("v5", {
      slug: "feodal-conclusion",
      abbr: "OF Concl.",
      title: "Conclusion",
      english: "Conclusion",
      group: FEODAL,
      summary: "Benefice, patronage and immunity are the three institutions from which feudalism sprang: each grew " +
        "from Roman or older practice and ended in the seventh century by placing many men under a few " +
        "powerful lords. A feudal order thus already existed beside the State, though not yet in public law " +
        "and not yet military.",
    }, "pp. 427–430"),
    institutionsChapter("v6", {
      slug: "royaute-preface",
      abbr: "TR Préf.",
      title: "Préface",
      english: "Preface",
      group: ROYAUTE_FRONT,
      summary: "Jullian explains how he assembled the volume from Fustel’s manuscripts, which parts are Fustel’s own " +
        "and where he intervened, and presents the six volumes as a finished whole. He portrays Fustel as a " +
        "reader of texts reacting against the Restoration historians, who read their own present into the " +
        "past, yet himself a man of his age.",
    }, "pp. I–XIV"),
    institutionsChapter("v6", {
      slug: "royaute-1-intro",
      abbr: "TR 1 Intr.",
      title: "Livre I — L’Affaiblissement de l’autorité publique sous les derniers Mérovingiens",
      english: "Book One — The Weakening of Public Authority under the Last Merovingians",
      group: ROYAUTE_ONE,
      summary: "The precarium, the benefice, and patronage prepared the feudal regime but remained private practices " +
        "in the sixth century. Fustel recalls the strong, hereditary, wholly monarchical State that Clovis " +
        "organized, and announces that he will trace how, two centuries later, that authority had almost " +
        "vanished under the same dynasty.",
    }, "pp. 1–2"),
    institutionsChapter("v6", {
      slug: "royaute-1-1",
      abbr: "TR 1.1",
      title: "Livre I, Chapitre I — [Qu’il n’y a eu, contre la royauté, ni mouvement national, ni résistance de l’aristocratie]",
      english: "Book One, Chapter I — [That There Was, against the Kingship, Neither a National Movement nor Resistance from the Aristocracy]",
      group: ROYAUTE_ONE,
      summary: "Fustel asks whether the Merovingian monarchy was weakened by a national uprising or an aristocratic " +
        "resistance. From Gregory of Tours and Fredegar he shows that the revolts were local or military, the " +
        "civil wars were quarrels between kings, Dagobert’s kingship was strong, and no political aim or " +
        "right of election appears.",
    }, "pp. 3–15"),
    institutionsChapter("v6", {
      slug: "royaute-1-2",
      abbr: "TR 1.2",
      title: "Livre I, Chapitre II — Le principe moral de l’autorité publique s’affaiblit",
      english: "Book One, Chapter II — The Moral Principle of Public Authority Weakens",
      group: ROYAUTE_ONE,
      summary: "Fustel argues that the Merovingian kings themselves weakened public authority: their crimes, their " +
        "greed for treasure, and their wars of private covetousness show a moral decline and an absence of " +
        "political purpose. They treated kingship as a fortune rather than a function, and the very idea of " +
        "the respublica vanished.",
    }, "pp. 16–28"),
    institutionsChapter("v6", {
      slug: "royaute-1-3",
      abbr: "TR 1.3",
      title: "Livre I, Chapitre III — Comment les impôts ont disparu",
      english: "Book One, Chapter III — How the Taxes Disappeared",
      group: ROYAUTE_ONE,
      summary: "Fustel shows that the Merovingian kings never abolished the Roman taxes and that no revolt overthrew " +
        "them. They vanished because the kings came to regard taxation as plunder, bishops denounced and " +
        "defeated it, and endless grants of immunity to churches, monasteries, and favorites left few people " +
        "paying: the taxes remained in law, the taxpayers disappeared.",
    }, "pp. 29–40"),
    institutionsChapter("v6", {
      slug: "royaute-1-4",
      abbr: "TR 1.4",
      title: "Livre I, Chapitre IV — Comment les rois mérovingiens ont perdu leur pouvoir judiciaire",
      english: "Book One, Chapter IV — How the Merovingian Kings Lost Their Judicial Power",
      group: ROYAUTE_ONE,
      summary: "Fustel argues that the Merovingian kings lost their judicial power through four causes: their " +
        "arbitrary and venal use of royal justice; the Church’s indulgence, which undermined the State’s " +
        "penalties; the growth of episcopal jurisdiction; and countless immunities that removed whole domains " +
        "and populations from the counts’ courts, leaving a sort of feudal justice.",
    }, "pp. 40–51"),
    institutionsChapter("v6", {
      slug: "royaute-1-5",
      abbr: "TR 1.5",
      title: "Livre I, Chapitre V — Comment la royauté franque a perdu son système administratif",
      english: "Book One, Chapter V — How the Frankish Kingship Lost Its Administrative System",
      group: ROYAUTE_ONE,
      summary: "Fustel shows that the Frankish kings kept the Roman system of dukes, counts, and lesser agents, but " +
        "these officials, unsalaried and having bought their posts, lived off justice, fines, and extortion. " +
        "General disaffection, not revolt, followed; it fed the grants of immunity that closed countless " +
        "domains to the counts, so that the administrators remained while the administered vanished.",
    }, "pp. 51–59"),
    institutionsChapter("v6", {
      slug: "royaute-1-6",
      abbr: "TR 1.6",
      title: "Livre I, Chapitre VI — D’une sorte d’aristocratie féodale au VIIe siècle",
      english: "Book One, Chapter VI — Of a Sort of Feudal Aristocracy in the Seventh Century",
      group: ROYAUTE_ONE,
      summary: "Fustel argues that the seventh-century aristocracy was no hereditary caste but the Palace itself: " +
        "bishops, dukes, counts, and officials whom the king’s favor made noble and rich. Gaining irremovable " +
        "offices and local sovereignty, they formed a feudal ladder; during royal minorities they chose the " +
        "mayors and used their assemblies to bind the kings.",
    }, "pp. 60–84"),
    institutionsChapter("v6", {
      slug: "royaute-1-7",
      abbr: "TR 1.7",
      title: "Livre I, Chapitre VII — [La lutte entre les associations des grands]",
      english: "Book One, Chapter VII — [The Struggle between the Associations of the Great Men]",
      group: ROYAUTE_ONE,
      summary: "Fustel argues that the seventh-century civil wars were no struggles of parties, classes, races, or " +
        "of Austrasia against Neustria. The careers of Ebroin and Saint Leodegar show them to be quarrels " +
        "between rival associations of Palace great men and bishops over offices and honors; the " +
        "Carolingians, heirs of this aristocracy, will build on its patronage and fidelity.",
    }, "pp. 85–111"),
    institutionsChapter("v6", {
      slug: "royaute-2-intro",
      abbr: "TR 2 Intr.",
      title: "Livre II — L’Avènement des Carolingiens",
      english: "Book Two — The Accession of the Carolingians",
      group: ROYAUTE_TWO,
      summary: "Fustel opens Book Two by announcing the study of Carolingian society: the seven or eight generations " +
        "who lived in Gaul under the family of Charlemagne. He will examine how they were governed, what " +
        "their social condition was, and why feudal institutions came to prevail over them.",
    }, "p. 113"),
    institutionsChapter("v6", {
      slug: "royaute-2-1",
      abbr: "TR 2.1",
      title: "Livre II, Chapitre I — Nos documents pour l’époque carolingienne",
      english: "Book Two, Chapter I — Our Documents for the Carolingian Period",
      group: ROYAUTE_TWO,
      summary: "Fustel surveys the sources for the Carolingian age: annals, biographies, poems, letters of kings, " +
        "popes and churchmen, capitularies, charters, formularies, polyptychs and saints’ lives. He concludes " +
        "that they are numerous, contemporary and largely authentic, and that they suffice to reconstruct the " +
        "government, society and landholding of the period.",
    }, "pp. 113–123"),
    institutionsChapter("v6", {
      slug: "royaute-2-2",
      abbr: "TR 2.2",
      title: "Livre II, Chapitre II — [Origines de la famille carolingienne. — Qu’elle ne représente ni le sang ni l’esprit germanique]",
      english: "Book Two, Chapter II — [Origins of the Carolingian Family — That It Represents Neither Germanic Blood nor the Germanic Spirit]",
      group: ROYAUTE_TWO,
      summary: "Fustel tests the theories that 753 was a political revolution or a Germanic invasion by tracing the " +
        "Carolingians’ origins. They were an old family of the Merovingian aristocracy, partly of Roman " +
        "senatorial descent through Ansbert, whose power rested on a long line of bishops and saints and on " +
        "vast landed estates.",
    }, "pp. 123–149"),
    institutionsChapter("v6", {
      slug: "royaute-2-3",
      abbr: "TR 2.3",
      title: "Livre II, Chapitre III — [Débuts de la famille Carolingienne. — Elle ne représente pas des traditions hostiles à la monarchie mérovingienne]",
      english: "Book Two, Chapter III — [Beginnings of the Carolingian Family — It Does Not Represent Traditions Hostile to the Merovingian Monarchy]",
      group: ROYAUTE_TWO,
      summary: "Fustel studies the ancestors of Charlemagne to see whether they were hostile to the Merovingian " +
        "regime. Arnulf and Pippin of Landen were ordinary Palace officials who rose by allying with Chlothar " +
        "II; Pippin, as mayor of the Palace, headed both the administration and the vassalage, and was " +
        "powerful through the Merovingian regime, not against it.",
    }, "pp. 149–167"),
    institutionsChapter("v6", {
      slug: "royaute-2-4",
      abbr: "TR 2.4",
      title: "Livre II, Chapitre IV — Le gouvernement de Pépin II en Austrasie. — Que Pépin s’appuie surtout sur la vassalité",
      english: "Book Two, Chapter IV — Pippin II’s Government in Austrasia — That Pippin Relies Chiefly on Vassalage",
      group: ROYAUTE_TWO,
      summary: "Pippin II rose in Austrasia not as a royal official but as a chief of faithful men, who gave " +
        "themselves to him with their dependents; his power rested on vassalage. The Merovingian kings were " +
        "still recognized there, as charters show, yet exercised no power: the mayor commanded the army, " +
        "judged, and distributed offices and fiscal lands.",
    }, "pp. 167–176"),
    institutionsChapter("v6", {
      slug: "royaute-2-5",
      abbr: "TR 2.5",
      title: "Livre II, Chapitre V — [Le gouvernement des Carolingiens comme maires du Palais. — La vassalité prédomine sur toute la Gaule]",
      english: "Book Two, Chapter V — [The Government of the Carolingians as Mayors of the Palace — Vassalage Prevails over All Gaul]",
      group: ROYAUTE_TWO,
      summary: "Fustel follows the Carolingians’ rise as mayors of the Palace. Pippin II and Charles Martel " +
        "conquered Neustria and used its offices, bishoprics, and fiscal lands to reward their faithful men, " +
        "ruling absolutely while keeping the Merovingian kings, whose names still validated acts. Pippin III " +
        "and Carloman even restored the kingship in 743.",
    }, "pp. 177–197"),
    institutionsChapter("v6", {
      slug: "royaute-2-6",
      abbr: "TR 2.6",
      title: "Livre II, Chapitre VI — Comment Pépin s’est fait roi",
      english: "Book Two, Chapter VI — How Pippin Made Himself King",
      group: ROYAUTE_TWO,
      summary: "Fustel shows that Pippin, whose family had grown powerful for two centuries, became king openly and " +
        "in three successive acts: the question put to the pope at Rome, whose mandate all the annalists " +
        "report; the assent of an assembly of great men, not a modern election; and the new anointing, " +
        "renewed by the pope.",
    }, "pp. 197–208"),
    institutionsChapter("v6", {
      slug: "royaute-3-intro",
      abbr: "TR 3 Intr.",
      title: "Livre III — Les Institutions monarchiques sous le gouvernement des Carolingiens",
      english: "Book Three — The Monarchical Institutions under the Carolingians",
      group: ROYAUTE_THREE,
      summary: "Fustel observes that Carolingian documents from every region agree, and that the races show no " +
        "hostility. Beneath that unity lie deep contradictions within each district and each man: monarchical " +
        "and feudal institutions coexist. He warns against modern demands for symmetry, and announces that he " +
        "will analyze the monarchical institutions first, the feudal later.",
    }, "pp. 209–213"),
    institutionsChapter("v6", {
      slug: "royaute-3-1",
      abbr: "TR 3.1",
      title: "Livre III, Chapitre I — De la royauté",
      english: "Book Three, Chapter I — On Kingship",
      group: ROYAUTE_THREE,
      summary: "Fustel argues that the change of dynasty in 753 aimed to restore royal power, not weaken it: " +
        "annalists blame the Merovingians only for lack of vigor, Carolingian diplomas continue Merovingian " +
        "ones, and the formula gratia Dei, borrowed from bishops, expressed piety, not independence from the " +
        "nation.",
    }, "pp. 214–225"),
    institutionsChapter("v6", {
      slug: "royaute-3-2",
      abbr: "TR 3.2",
      title: "Livre III, Chapitre II — Le sacre des rois",
      english: "Book Three, Chapter II — The Anointing of Kings",
      group: ROYAUTE_THREE,
      summary: "Fustel shows that the anointing of kings, a Christian rite modeled on the Old Testament and on " +
        "episcopal ordination, began with the Carolingians. It gave the king a quasi-priestly character and a " +
        "religious office, but it also bound him to the bishops: the ceremony of Charles the Bald in 869 was " +
        "a contract resting on episcopal election and promises.",
    }, "pp. 226–237"),
    institutionsChapter("v6", {
      slug: "royaute-3-3",
      abbr: "TR 3.3",
      title: "Livre III, Chapitre III — Le serment de fidélité au roi",
      english: "Book Three, Chapter III — The Oath of Fidelity to the King",
      group: ROYAUTE_THREE,
      summary: "Fustel examines the oath of fidelity sworn to the Carolingian kings: first by the great men at each " +
        "accession, then by every free man and even by the dependent population, in a fixed form that " +
        "Charlemagne explained. It made all subjects the king’s faithful men, bound to obey him, but it also " +
        "bred disorder and became a contract.",
    }, "pp. 238–256"),
    institutionsChapter("v6", {
      slug: "royaute-3-4",
      abbr: "TR 3.4",
      title: "Livre III, Chapitre IV — De la transmission du pouvoir royal",
      english: "Book Three, Chapter IV — On the Transmission of Royal Power",
      group: ROYAUTE_THREE,
      summary: "Fustel asks whether the Carolingian kingship was elective or hereditary. Examining each accession " +
        "from Pippin’s sons to Louis the Stammerer, he finds neither: the reigning king transmitted his " +
        "powers and divided the realm by his own will, and the great men then acknowledged the new king in a " +
        "public ceremony of adhesion, which was no election.",
    }, "pp. 256–288"),
    institutionsChapter("v6", {
      slug: "royaute-3-5",
      abbr: "TR 3.5",
      title: "Livre III, Chapitre V — Le titre d’empereur",
      english: "Book Three, Chapter V — The Title of Emperor",
      group: ROYAUTE_THREE,
      summary: "The Roman Empire had never perished, and the popes were its subjects until quarrels with " +
        "Constantinople and the Lombards drew them to the Frankish kings, who became patricians of the " +
        "Romans. Charlemagne’s coronation in 800, in Byzantine form, made a Roman emperor, not a Frankish " +
        "one, and changed titles and phraseology but not institutions.",
    }, "pp. 289–321"),
    institutionsChapter("v6", {
      slug: "royaute-3-6",
      abbr: "TR 3.6",
      title: "Livre III, Chapitre VI — Le Palais",
      english: "Book Three, Chapter VI — The Palace",
      group: ROYAUTE_THREE,
      summary: "The Carolingian Palace continues the Merovingian one: not a building but the body of men around the " +
        "king, headed by the count of the Palace since the mayoralty was abolished. Its domestic, scribal and " +
        "chapel services were staffed by men commended to the king as faithful men; household and public " +
        "functions mingled, so the Palace was the central administration.",
    }, "pp. 322–337"),
    institutionsChapter("v6", {
      slug: "royaute-3-7",
      abbr: "TR 3.7",
      title: "Livre III, Chapitre VII — Les optimates",
      english: "Book Three, Chapter VII — The Optimates",
      group: ROYAUTE_THREE,
      summary: "The great men, optimates or proceres, were not a hereditary caste but men of the king’s Palace, who " +
        "held their rank by royal will and by closer obedience to him. Even the titles “noble” and “friend of " +
        "the prince” denoted attachment to the king; no independent nobility appears before the end of the " +
        "ninth century.",
    }, "pp. 337–340"),
    institutionsChapter("v6", {
      slug: "royaute-3-8",
      abbr: "TR 3.8",
      title: "Livre III, Chapitre VIII — Le conseil du roi",
      english: "Book Three, Chapter VIII — The King’s Council",
      group: ROYAUTE_THREE,
      summary: "Fustel shows that the Carolingian king never acted alone: for war, treaties and laws he took counsel " +
        "of a few bishops, abbots and lay great men whom he chose and summoned at will. This council was no " +
        "constituted or representative body; its members, bound to him as faithful men, owed counsel and aid " +
        "as a duty, not a right.",
    }, "pp. 341–355"),
    institutionsChapter("v6", {
      slug: "royaute-3-9",
      abbr: "TR 3.9",
      title: "Livre III, Chapitre IX — Les Assemblées générales",
      english: "Book Three, Chapter IX — The General Assemblies",
      group: ROYAUTE_THREE,
      summary: "The Carolingian general assembly, never defined by any law, was a military summons, a court, and a " +
        "gathering for public business. The king alone convoked it, fixed its time and place at his own " +
        "villa, presided, judged, decided, and dismissed it; the great men advised, the obedient crowd " +
        "acclaimed. It served centralized royal government and was no national sovereignty.",
    }, "pp. 356–412"),
    institutionsChapter("v6", {
      slug: "royaute-3-10",
      abbr: "TR 3.10",
      title: "Livre III, Chapitre X — L’administration provinciale",
      english: "Book Three, Chapter X — Provincial Administration",
      group: ROYAUTE_THREE,
      summary: "Carolingian administration rested on regions, pagi, counties and hundreds. The count, a royal " +
        "companion and agent, was appointed and removable by the king and was not hereditary; paid from fines " +
        "and county lands, he named the lower officials and answered to no local assembly. This hierarchy, " +
        "once the king’s hold slackened, became the frame of feudal society.",
    }, "pp. 412–453"),
    institutionsChapter("v6", {
      slug: "royaute-3-11",
      abbr: "TR 3.11",
      title: "Livre III, Chapitre XI — [Du pouvoir législatif et] de la confection des lois",
      english: "Book Three, Chapter XI — [On the Legislative Power and] on the Making of Laws",
      group: ROYAUTE_THREE,
      summary: "Fustel argues that legislative power stayed wholly with the Carolingian kings. Capitularies were " +
        "drafted by the prince and his counselors; assemblies heard them read and gave an assent that meant a " +
        "promise to obey. So it was under Louis the Pious and Charles the Bald, even at Pistes and Kiersy; " +
        "“Lex consensu populi fit” is no exception.",
    }, "pp. 453–494"),
    institutionsChapter("v6", {
      slug: "royaute-3-12",
      abbr: "TR 3.12",
      title: "Livre III, Chapitre XII — De la justice",
      english: "Book Three, Chapter XII — On Justice",
      group: ROYAUTE_THREE,
      summary: "Judging, like lawmaking, was an attribute of the omnipotent king. The counts, his officials, held " +
        "the pleas, where assessors, later the scabini chosen by the count or the missi, advised them; " +
        "judgments could be reviewed by the missi and appealed to the king. There was neither popular jury " +
        "nor independent magistracy.",
    }, "pp. 494–501"),
    institutionsChapter("v6", {
      slug: "royaute-3-13",
      abbr: "TR 3.13",
      title: "Livre III, Chapitre XIII — [Les charges de la population]",
      english: "Book Three, Chapter XIII — [The Burdens of the Population]",
      group: ROYAUTE_THREE,
      summary: "Fustel reckons the burdens that weighed on the population under the Carolingians: direct taxes (the " +
        "annual gift and the cens), indirect ones (tolls, lodging, the corvée), and above all unpaid military " +
        "service owed by every free man in proportion to his property. They fell chiefly on the middle class " +
        "of free landowners and drove it into serfdom or vassalage.",
    }, "pp. 501–524"),
    institutionsChapter("v6", {
      slug: "royaute-3-14",
      abbr: "TR 3.14",
      title: "Livre III, Chapitre XIV — Des rapports de l’État avec l’Église",
      english: "Book Three, Chapter XIV — The Relations of the State with the Church",
      group: ROYAUTE_THREE,
      summary: "The Carolingian kings were not ruled by the Church. They convened and presided over councils, " +
        "enacted or rejected their decisions, supervised and judged the clergy, appointed bishops and abbots, " +
        "and treated prelates as their officials. Church and State being undistinguished, Charlemagne " +
        "governed the Church as sovereign, reforming its discipline and morals.",
    }, "pp. 524–533"),
    institutionsChapter("v6", {
      slug: "royaute-3-15",
      abbr: "TR 3.15",
      title: "Livre III, Chapitre XV — Les « missi »",
      english: "Book Three, Chapter XV — The “Missi”",
      group: ROYAUTE_THREE,
      summary: "Fustel describes the missi, royal envoys chosen each year in pairs, one layman and one ecclesiastic, " +
        "who toured fixed districts at the inhabitants’ expense. They enforced the king’s will, guarded his " +
        "domains, watched counts and bishops, judged cases and appeals, protected the weak, and taught the " +
        "people their religious and moral duties, embodying the spirit of Carolingian government.",
    }, "pp. 534–569"),
    institutionsChapter("v6", {
      slug: "royaute-4-intro",
      abbr: "TR 4 Intr.",
      title: "Livre IV — Le Triomphe de la féodalité",
      english: "Book Four — The Triumph of Feudalism",
      group: ROYAUTE_FOUR,
      summary: "Fustel recalls that two systems of institutions coexisted in the Merovingian age: monarchy, resting " +
        "on public authority and general laws, and feudalism, resting on personal pacts of fidelity, " +
        "benefice, and patronage. Men could pass freely from one to the other. The earlier volumes traced " +
        "their interpenetration down to Charlemagne; this book relates the triumph of fidelity over " +
        "monarchical right.",
    }, "pp. 571–573"),
    institutionsChapter("v6", {
      slug: "royaute-4-1",
      abbr: "TR 4.1",
      title: "Livre IV, Chapitre I — Pourquoi le régime du patronage prévalut [sous les derniers Mérovingiens]",
      english: "Book Four, Chapter I — Why the Regime of Patronage Prevailed [under the Last Merovingians]",
      group: ROYAUTE_FOUR,
      summary: "Fustel argues that feudalism was not imposed by conquest or by a class conspiracy but arose from " +
        "countless individual choices. In the disorder after the Germanic invasions, with powerless kings, " +
        "spoliation everywhere, and men too timid to resist, the weak gave land and person to strong patrons " +
        "for security, and patronage and vassalage spread through every rank.",
    }, "pp. 573–590"),
    institutionsChapter("v6", {
      slug: "royaute-4-2",
      abbr: "TR 4.2",
      title: "Livre IV, Chapitre II — [L’avènement des Carolingiens est la conséquence du développement de la fidélité]",
      english: "Book Four, Chapter II — [The Accession of the Carolingians Is the Consequence of the Development of Fidelity]",
      group: ROYAUTE_FOUR,
      summary: "By about 700 public authority had waned while patronage and fidelity grew: the kingship, intact in " +
        "law, was nothing in fact, and power lay with great landowners and the mayors of the Palace. The " +
        "Pippin family, foremost in lands, followers, and religious influence, took the mayoralty and then " +
        "the crown peacefully, bringing feudal and religious ideas into the public order.",
    }, "pp. 590–594"),
    institutionsChapter("v6", {
      slug: "royaute-4-3",
      abbr: "TR 4.3",
      title: "Livre IV, Chapitre III — [Charlemagne relève l’autorité publique]",
      english: "Book Four, Chapter III — [Charlemagne Restores Public Authority]",
      group: ROYAUTE_FOUR,
      summary: "Charlemagne, at once head of State, of the Church, and of faithful men, joined every means of ruling " +
        "then available. As head of State he revived Roman civil and military authority and the most complete " +
        "centralization Gaul had known; as anointed king he was a sacred person; and the kingship became " +
        "suzerain of the feudal world.",
    }, "pp. 594–598"),
    institutionsChapter("v6", {
      slug: "royaute-4-4",
      abbr: "TR 4.4",
      title: "Livre IV, Chapitre IV — [Charlemagne consacre et développe le système du patronage;] la féodalité sous Charlemagne",
      english: "Book Four, Chapter IV — [Charlemagne Consecrates and Develops the System of Patronage;] Feudalism under Charlemagne",
      group: ROYAUTE_FOUR,
      summary: "Fustel argues that Charlemagne, while restoring the public authority of the Empire, left the social " +
        "institutions of patronage, benefice and vassalage intact, wrote their rules into law, and governed " +
        "through lords and vassals. His empire was feudalism centralized: obedience depended on personal " +
        "fidelity, and the monarchy’s own officials spread the feudal network.",
    }, "pp. 599–616"),
    institutionsChapter("v6", {
      slug: "royaute-4-5",
      abbr: "TR 4.5",
      title: "Livre IV, Chapitre V — De la dissolution de l’Empire carolingien ; [les fidèles se partagent entre plusieurs chefs]",
      english: "Book Four, Chapter V — On the Dissolution of the Carolingian Empire; [the Faithful Men Divide among Several Chiefs]",
      group: ROYAUTE_FOUR,
      summary: "Fustel argues that the Carolingian Empire fell apart not through conflicts of race or nationality " +
        "but because its unity rested on personal fidelity, which was inherited and divided like a patrimony. " +
        "Each partition split the faithful men, and the civil wars and the Treaty of Verdun were struggles of " +
        "rival bands of vassals for benefices and offices.",
    }, "pp. 616–639"),
    institutionsChapter("v6", {
      slug: "royaute-4-6",
      abbr: "TR 4.6",
      title: "Livre IV, Chapitre VI — Comment les rois perdirent l’autorité sur leurs fidèles",
      english: "Book Four, Chapter VI — How the Kings Lost Authority over Their Faithful Men",
      group: ROYAUTE_FOUR,
      summary: "Fustel argues that the Carolingians, though bound to their faithful men by oath, lost real authority " +
        "over them: the faithful men were strong in their own right and cared only for their benefices. Under " +
        "Charles the Bald they imposed charters, a reciprocal oath and a veto on gifts and confiscations, so " +
        "that kings became kings without subjects.",
    }, "pp. 640–653"),
    institutionsChapter("v6", {
      slug: "royaute-4-7",
      abbr: "TR 4.7",
      title: "Livre IV, Chapitre VII — Comment les rois ont perdu l’autorité publique",
      english: "Book Four, Chapter VII — How the Kings Lost Public Authority",
      group: ROYAUTE_FOUR,
      summary: "Fustel argues that public authority passed from the kings to the lords because counts, who were also " +
        "heads of faithful men, became irremovable and then hereditary, with the peoples’ consent, and " +
        "because bishops gained the same powers through immunities. The monarchy fell at its peak of " +
        "centralized power, overthrown by its own officials and bishops.",
    }, "pp. 653–666"),
    institutionsChapter("v6", {
      slug: "royaute-4-8",
      abbr: "TR 4.8",
      title: "Livre IV, Chapitre VIII — Pourquoi les classes inférieures ont accepté le régime féodal",
      english: "Book Four, Chapter VIII — Why the Lower Classes Accepted the Feudal Regime",
      group: ROYAUTE_FOUR,
      summary: "Fustel argues that the lower classes accepted the feudal regime because kingship, unlike the Empire, " +
        "could not protect them from oppression by officials, brigands and the Northmen. They turned to lords " +
        "who could defend them, buying safeguard with subjection by contract, so that men became vassals of " +
        "one another rather than subjects of public authority.",
    }, "pp. 666–689"),
    institutionsChapter("v6", {
      slug: "royaute-4-9",
      abbr: "TR 4.9",
      title: "Livre IV, Chapitre IX — La royauté devient élective",
      english: "Book Four, Chapter IX — Kingship Becomes Elective",
      group: ROYAUTE_FOUR,
      summary: "Hereditary in principle, the kingship became elective in fact: since fidelity was not hereditary, on " +
        "each king’s death the faithful men chose a lord who would renew their benefices and dignities, as at " +
        "Metz in 869 and after Charles the Bald. Obedience was personal and contractual, the monarchy weak, " +
        "and the principle of fidelity prevailed over public authority.",
    }, "pp. 689–698"),
    institutionsChapter("v6", {
      slug: "royaute-4-10",
      abbr: "TR 4.10",
      title: "Livre IV, Chapitre X — De la chute de la dynastie carolingienne [le triomphe des principes de fidélité]",
      english: "Book Four, Chapter X — On the Fall of the Carolingian Dynasty [The Triumph of the Principles of Fidelity]",
      group: ROYAUTE_FOUR,
      summary: "The tenth-century great men formed no organized party against the monarchy; each followed his own " +
        "interest, making and unmaking kings by shifting fidelity, yet none wished to abolish a kingship that " +
        "gave them their benefices. Hugh Capet was chosen in 987 not by heredity but because he could protect " +
        "his faithful men: the triumph of fidelity over monarchy.",
    }, "pp. 699–702"),
    institutionsChapter("v6", {
      slug: "royaute-conclusion",
      abbr: "TR Concl.",
      title: "[Conclusion]",
      english: "[Conclusion]",
      group: ROYAUTE_FOUR,
      summary: "From the Roman Empire to the tenth century, public authority steadily weakened while great property " +
        "and patronage grew, until benefice and fidelity governed society. Fustel sums up the slow birth of " +
        "the feudal regime: allod, revocable benefice, clientage, the Merovingian trustis, the mayors of the " +
        "Palace, Charlemagne’s centralization, and its dissolution in the ninth century.",
    }, "pp. 703–709"),
  ],
  sourceNotes: {
    e: `<span class="badge" title="Tagged by UDPipe 2 (french-gsd-ud-2.17-251125) and not checked word by word">machine-tagged</span>`,
  },
  notes: {
    credit: "Fustel de Coulanges’s footnote, in his 1864 French and in English.",
    introLabel: "About this chapter",
  },
};
