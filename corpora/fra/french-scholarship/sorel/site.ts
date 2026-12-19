// Georges Sorel's La Ruine du monde antique in French beside a new English translation, with the footnotes of Sorel
// and Édouard Berth in French and English: the second edition (Paris: Marcel Rivière, 1925), complete—Berth's
// foreword, Sorel's notices to both editions, the Hypothèses sur la conquête chrétienne, the eleven chapters, the
// Notes et observations A–P, the appendix Église, Évangile et Socialisme and the Conclusions (data/TEXT.md).
import type { ReaderSite, WorkInfo } from "../../../../src/sites/types";
import { SCAN } from "./sources";

const BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
const BY_NC_SA = '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>';

const EDITION = "Georges Sorel, La Ruine du monde antique. Conception matérialiste de l’histoire, 2nd ed., with a " +
  "foreword by Édouard Berth (Paris: Marcel Rivière, 1925; Études sur le devenir social, XIX)";
const MORPH_NOTE = "Morphology: UDPipe 2 (french-gsd-ud-2.17-251125), machine-tagged.";
const ENGLISH = "A new English translation drafted for this reader directly from the French, with the footnotes of " +
  "Sorel and Berth in French and English. It is not a published translation.";

const FRONT = "Avant-propos et avertissements";
const CHAPTERS = "Hypothèses et chapitres";
const NOTES = "Notes et observations";
const END = "Appendice et conclusions";

/** A work of the book: rows are cut at the printed page breaks and cited page.part (RMA 47.2). */
const ruineWork = (
  work: Pick<WorkInfo, "slug" | "abbr" | "title" | "english" | "summary" | "group">,
  pages: string,
): WorkInfo => ({
  ...work,
  collection: "ruine",
  levels: [{ name: "Page" }, { name: "Part" }],
  paragraphMarks: true,
  sources: { fr: `${EDITION}, ${pages}. ${MORPH_NOTE}`, en: ENGLISH },
});

export const site: ReaderSite = {
  id: "sorel",
  name: "Georges Sorel",
  shortName: "Sorel",
  eyebrow: "Georges Sorel · La Ruine du monde antique",
  lede: "Georges Sorel’s <i>La Ruine du monde antique</i>, a materialist account of how Christianity conquered " +
    "the Roman world and why that world fell: the ancient City dissolved by an ideology, the Church inheriting " +
    "what the State let go, the barbarians finding an Empire that no longer knew how to fight. First written " +
    "as articles in 1894 and published as a book in 1902, it is given here complete in the second edition of " +
    "1925, with Sorel’s last essay on the Christian conquest and Édouard Berth’s foreword, beside a new English " +
    "translation with the footnotes of both. Click any French word for its lemma, grammar, Wiktionary entry, " +
    "and glossary notes.",
  credits: `French text: ${EDITION}, transcribed for this reader from the Bayerische Staatsbibliothek’s scan of ` +
    `its copy (<a href="${SCAN.page}">${SCAN.id}</a>), public domain. Lemmas and morphology: ` +
    `<a href="https://lindat.mff.cuni.cz/services/udpipe/">UDPipe 2</a> (<code>french-gsd-ud-2.17-251125</code>, ${BY_NC_SA}). ` +
    `Dictionary: Wiktionary’s French entries via <a href="https://kaikki.org/">kaikki.org</a> (${BY_SA} and GFDL), ` +
    "supplemented by a glossary of Sorel’s terms. English: a new translation drafted for this reader directly " +
    "from the French; not a published translation.",
  corpus: "Sorel",
  searchHint: "Accents, capitals, and ligatures are optional: <i>eglise</i> finds <i>Église</i>, <i>moeurs</i> " +
    "finds <i>mœurs</i>. The text keeps the 1925 printing, which often sets capitals without accents " +
    "(<i>l’Eglise</i>, <i>l’Etat</i>).",
  searchPlaceholder: "e.g. Eglise, Cité, idéologie, prolétariat, mœurs",
  countNote: "Counts use UDPipe 2’s French GSD lemmas, repaired for tagger slips. Contractions (<i>du</i> = " +
    "<i>de</i> + <i>le</i>, <i>aux</i> = <i>à</i> + <i>les</i>) count once for each word. Glosses come from the " +
    "corpus glossary and Wiktionary’s French entries.",
  sides: [
    { id: "fr", role: "source", label: "French" },
    { id: "en", role: "translation", label: "English", lang: "en" },
  ],
  collections: [{
    id: "ruine",
    title: "La Ruine du monde antique",
    subtitle: "Georges Sorel (1847–1922) · 2nd ed. (Rivière, 1925)",
    intro: "Sorel began the book as three articles on <i>La Fin du paganisme</i> in <i>L’Ère nouvelle</i> (1894) " +
      "and reissued them, nearly unchanged, in 1902 as an essay in the materialist conception of history, with " +
      "new notes marked <i>N. N.</i> (<i>notes nouvelles</i>). Against both the " +
      "Church’s historians and the anticlericals, he reads the victory of Christianity as a vast ideological " +
      "dissociation: the ancient City lost its hold on men’s minds, the Church took over the functions of a " +
      "failing State, and an idealist economy, monastic flight from the world and the corruption of classical " +
      "education left the Empire unable to defend itself. The second edition, which Sorel prepared before his " +
      "death in 1922 and Édouard Berth published in 1925, adds his unfinished <i>Hypothèses sur la conquête " +
      "chrétienne</i>; Berth’s foreword answers Guglielmo Ferrero’s claim that Bolshevism is ruining the " +
      "modern world. The footnotes of Sorel and Berth are given in French and English.",
    notes: {
      credit: "Footnote of Georges Sorel (in the foreword, of Édouard Berth), in the French of the 1925 edition " +
        "and in English.",
      introLabel: "About this chapter",
    },
  }],
  groups: [FRONT, CHAPTERS, NOTES, END],
  works: [
    ruineWork({
      slug: "ruine-avant-propos",
      abbr: "RMA Av.-pr.",
      title: "Avant-propos (Édouard Berth)",
      english: "Foreword (Édouard Berth)",
      group: FRONT,
      summary: "Berth presents the second edition of Sorel’s unfinished book and answers Ferrero’s charge that " +
        "Bolshevism is ruining the modern world. As the Church inherited social authority from the dying " +
        "ancient State, he argues, the proletariat’s unions and soviets, founded on Labor, will rebuild the " +
        "City that Christian and bourgeois individualism dissolved.",
    }, "pp. I–XV"),
    ruineWork({
      slug: "ruine-avertissement-1",
      abbr: "RMA Avert. I",
      title: "Avertissement de la première édition",
      english: "Notice to the First Edition",
      group: FRONT,
      summary: "Sorel explains why he reissues his 1894 articles on the end of paganism almost unaltered, though he " +
        "now rejects their confidence in a scientific transformation of society. He presents them as a " +
        "familiar conversation with the reader, written with scrupulous probity and chiefly from Catholic " +
        "authors.",
    }, "pp. XVII–XX"),
    ruineWork({
      slug: "ruine-avertissement-2",
      abbr: "RMA Avert. II",
      title: "Avertissement de la deuxième édition",
      english: "Notice to the Second Edition",
      group: FRONT,
      summary: "Sorel explains that he let the first edition lapse, doubting his competence, and reissues the book " +
        "only because Ferrero’s pamphlet on the ruin of ancient civilization and Bolshevism raises the " +
        "comparison anew. He contrasts Ferrero’s scientism with Marx’s myths, shortens the appendix on the " +
        "Church, and adds a preface on the Christian conquest.",
    }, "pp. XXI–XXVIII"),
    ruineWork({
      slug: "ruine-hypotheses",
      abbr: "RMA Hyp.",
      title: "Hypothèses sur la conquête chrétienne",
      english: "Hypotheses on the Christian Conquest",
      group: CHAPTERS,
      summary: "Sorel argues that every historical “development” rests on hypotheses about the value of rival " +
        "currents of becoming, as Harnack and Renan show, and that such becomings spring from passionate " +
        "tension. He proposes that Christianity won the Roman world through class and civil struggles, among " +
        "Egyptian peasants and the artisans of Asia Minor, and under Diocletian’s terror.",
    }, "pp. 1–28"),
    ruineWork({
      slug: "ruine-1",
      abbr: "RMA I",
      title: "Chapitre I — De l’impartialité que l’on peut demander à l’historien du christianisme. — Atténuations et omissions fréquentes. — L’Empire romain devait-il succomber ?",
      english: "Chapter I — On the Impartiality One May Ask of the Historian of Christianity — Frequent Attenuations and Omissions — Was the Roman Empire Bound to Fall?",
      group: CHAPTERS,
      summary: "Sorel argues that no historian of Christianity can be wholly disinterested, and faults Gaston " +
        "Boissier for softening or omitting awkward sources, notably on Alaric’s sack of Rome. He rejects " +
        "Boissier’s skeptical determinism, locates the Empire’s ruin partly in military disorganization, and " +
        "announces that Christian ideology, like any ideology, broke the ancient world from outside.",
    }, "pp. 29–44"),
    ruineWork({
      slug: "ruine-2",
      abbr: "RMA II",
      title: "Chapitre II — L’action du christianisme sur les jugements éthiques. — Le droit et les opinions reçues. — Les lois de l’action sentimentale et l’inversion des fonctions raisonnantes",
      english: "Chapter II — The Action of Christianity on Ethical Judgments — Law and Received Opinions — The Laws of Sentimental Action and the Inversion of the Reasoning Functions",
      group: CHAPTERS,
      summary: "Sorel argues that Christianity hastened the Empire’s fall by making men clearly aware of the gap " +
        "between reality and inherited legal forms. Law, like architecture, is a formal system that " +
        "dissociates itself from its sources, and received opinions, fixed by emotion rather than reason, " +
        "govern judgment and justify decisions after the fact.",
    }, "pp. 45–56"),
    ruineWork({
      slug: "ruine-3",
      abbr: "RMA III",
      title: "Chapitre III — Les mœurs. — Adaptation aux usages romains. — Les jeux. — L’ascétisme des couvents. — Le bonheur monacal. — L’idée égoïste et la fin du monde",
      english: "Chapter III — Morals — Adaptation to Roman Usages — The Games — The Asceticism of the Monasteries — Monastic Happiness — The Egoistic Idea and the End of the World",
      group: CHAPTERS,
      summary: "Sorel argues that Christianity left Roman morals almost unchanged: the Church adapted to Roman " +
        "usages, tolerated the games, slavery and imperial cult, and offered monastic happiness only to a " +
        "privileged minority. Expecting the world to end, its doctors proposed no economic reform and so left " +
        "Roman society without a remedy.",
    }, "pp. 57–74"),
    ruineWork({
      slug: "ruine-4",
      abbr: "RMA IV",
      title: "Chapitre IV — Les mœurs du clergé. — Le parasitisme littéraire. — L’éducation classique et ses conséquences. — La corruption de l’intelligence par le système d’éducation adopté dans les corps ecclésiastiques",
      english: "Chapter IV — The Morals of the Clergy — Literary Parasitism — Classical Education and Its Consequences — The Corruption of Intelligence by the System of Education Adopted in the Ecclesiastical Bodies",
      group: CHAPTERS,
      summary: "Sorel argues that the venality of the Christian clergy springs from the classical, rhetorical " +
        "education the Church inherited from Rome and perfected: it breeds ideological dissociation, contempt " +
        "for reality and an aristocracy of talents that claims levies on society, a corruption of the " +
        "educated classes that persists today.",
    }, "pp. 75–90"),
    ruineWork({
      slug: "ruine-5",
      abbr: "RMA V",
      title: "Chapitre V — L’économie idéaliste des Romains continuée par l’Eglise. — Le luxe des constructions. — L’aspect civique de la propriété antique disparaît",
      english: "Chapter V — The Idealist Economy of the Romans Continued by the Church — The Luxury of Buildings — The Civic Aspect of Ancient Property Disappears",
      group: CHAPTERS,
      summary: "Sorel argues that the Church inherited the Roman idealist economy of ostentatious, unproductive " +
        "expenditure, building monuments meant to astonish, and that Christian teaching, by treating wealth " +
        "as a mystical offering to God, dissolved the ancient civic character of property and made it an " +
        "absolute private right.",
    }, "pp. 91–105"),
    ruineWork({
      slug: "ruine-6",
      abbr: "RMA VI",
      title: "Chapitre VI — L’Eglise contre les fictions et les traditions romaines. — L’autel de la Victoire. — La question de la légitimité de l’Empire. — La ruine de l’idée de Cité",
      english: "Chapter VI — The Church Against Roman Fictions and Traditions — The Altar of Victory — The Question of the Legitimacy of the Empire — The Ruin of the Idea of the City",
      group: CHAPTERS,
      summary: "Sorel argues that in the fourth century the Church, led by Jacobin-like bishops, destroyed the " +
        "fictions on which Roman society rested: respect for temples, the altar of Victory, the superhuman " +
        "right of conquest. Preaching a poor providential history and citizenship of the world, Christianity " +
        "ended the idea of the City and the old law.",
    }, "pp. 106–123"),
    ruineWork({
      slug: "ruine-7",
      abbr: "RMA VII",
      title: "Chapitre VII — L’Etat comme serviteur de l’Eglise. — L’Eglise et la guerre. — Influence des idées issues des guerres de la Révolution",
      english: "Chapter VII — The State as Servant of the Church — The Church and War — Influence of the Ideas Born of the Wars of the Revolution",
      group: CHAPTERS,
      summary: "Sorel argues that the Church inherited from Rome both its legal framework and the attributes of a " +
        "collapsing State, which is reduced to a policeman’s role while spiritual authority takes the noble " +
        "functions; Christian hostility to the military ethos completes the Empire’s bourgeois decline, but " +
        "modern collectivism and revolutionary tradition make a repeat transfer improbable.",
    }, "pp. 124–141"),
    ruineWork({
      slug: "ruine-8",
      abbr: "RMA VIII",
      title: "Chapitre VIII — L’individualisme conçu par l’Eglise. — Théorie de l’intolérance. — La liberté de conscience dans un Etat socialiste",
      english: "Chapter VIII — Individualism as Conceived by the Church — Theory of Intolerance — Freedom of Conscience in a Socialist State",
      group: CHAPTERS,
      summary: "Sorel argues that Christianity completes the individualization of property and of persons, yet gives " +
        "no freedom of conscience: by placing each soul before a divine judge and the Church beside it, " +
        "theology makes intolerance a rational duty of the State, whereas scientific socialism, confined to " +
        "the economic domain, alone can secure that freedom.",
    }, "pp. 142–159"),
    ruineWork({
      slug: "ruine-9",
      abbr: "RMA IX",
      title: "Chapitre IX — La formation des milieux superstitieux. — La recherche de la science supérieure. — Le bonheur procuré par les voies ultra-scientifiques",
      english: "Chapter IX — The Formation of Superstitious Milieus — The Search for Higher Science — Happiness Obtained by Ultra-Scientific Ways",
      group: CHAPTERS,
      summary: "Sorel argues that the Roman world, weary of freethought, is ripe for Christian dogma, and he " +
        "explains how superstitious milieus form: the bourgeois cult of personal merit breeds contempt for " +
        "common science and a craving for superior occult knowledge and individual happiness, which skeptical " +
        "ages produce and which Christianity, with its certain way of salvation, satisfies.",
    }, "pp. 160–180"),
    ruineWork({
      slug: "ruine-10",
      abbr: "RMA X",
      title: "Chapitre X — Les institutions sociales de l’Eglise. — Son régime financier. — Ses ressources dues trop souvent aux femmes et à la fraude. — La corruption de sa morale comme résultat de sa pratique financière",
      english: "Chapter X — The Social Institutions of the Church — Its Financial Regime — Its Resources Owed Too Often to Women and to Fraud — The Corruption of Its Morality as a Result of Its Financial Practice",
      group: CHAPTERS,
      summary: "Sorel argues that the Church inherits the State’s functions as a juridical entity grounded in " +
        "science and fed by sentimental propaganda, and that its finances, from Tertullian’s communism to " +
        "Saint Augustine’s handling of the Pinianus affair, show abstract morality bending to economic " +
        "interest.",
    }, "pp. 181–194"),
    ruineWork({
      slug: "ruine-11",
      abbr: "RMA XI",
      title: "Chapitre XI — Les intérêts économiques. — La théorie de l’intérêt et sa véritable portée. — La poursuite des richesses accumulées par l’Eglise. — Les partis et les brigandages. — Impossibilité de corriger les abus",
      english: "Chapter XI — Economic Interests — The Theory of Interest and Its True Scope — The Pursuit of the Riches Accumulated by the Church — Parties and Brigandage — The Impossibility of Correcting Abuses",
      group: CHAPTERS,
      summary: "Sorel argues that the economists’ “interest” is a description of the automatism of social groups, " +
        "not a psychology, and that fourth- and fifth-century Church quarrels were factions struggling for " +
        "ecclesiastical and political office, the great industry of the time; hence councils and imperial " +
        "dogmatizing could never end them.",
    }, "pp. 195–211"),
    ruineWork({
      slug: "ruine-note-a",
      abbr: "RMA Note A",
      title: "Note A — Les conditions économiques de la conquête",
      english: "Note A — The Economic Conditions of the Conquest",
      group: NOTES,
      summary: "Sorel argues that the lure of treasure drove ancient conquest most strongly, which is why Rome left " +
        "poor Germany alone; modern capitalism, with cheap transport, new markets, tropical goods and mines, " +
        "has altered the motives of conquest, so that ancient and modern policy differ chiefly for " +
        "technological reasons.",
    }, "pp. 212–216"),
    ruineWork({
      slug: "ruine-note-b",
      abbr: "RMA Note B",
      title: "Note B — La législation des empereurs chrétiens et les mœurs",
      english: "Note B — The Legislation of the Christian Emperors and Morals",
      group: NOTES,
      summary: "Sorel argues that the Church Fathers must be read with caution and that Christianity, though it " +
        "destroyed obscene cults by public force, was powerless against persistent customs; prostitution, " +
        "mixed baths and the theater survived, and the emperors’ vacillating laws on actresses were mere " +
        "declamation to ease their consciences.",
    }, "pp. 216–222"),
    ruineWork({
      slug: "ruine-note-c",
      abbr: "RMA Note C",
      title: "Note C — Le mariage chrétien",
      english: "Note C — Christian Marriage",
      group: NOTES,
      summary: "Sorel examines Christian marriage and finds the Fathers’ teaching on divorce, remarriage and " +
        "concubinage shaped by class situation and hierarchy: imperial laws vary and favor rank, Chrysostom " +
        "and Augustine show little respect for woman, and after its victory the Church abandoned its " +
        "primitive discipline.",
    }, "pp. 223–231"),
    ruineWork({
      slug: "ruine-note-d",
      abbr: "RMA Note D",
      title: "Note D — Les courtisanes dans les festins",
      english: "Note D — Courtesans at Banquets",
      group: NOTES,
      summary: "Sorel argues that the Church Fathers’ sermons and the emperors’ laws against courtesans at banquets " +
        "and weddings changed little, since social phenomena derive from external conditions rather than from " +
        "preaching; the rivalry of pagans and Christians counted for more, and Chrysostom’s satirical " +
        "eloquence reformed no one.",
    }, "pp. 231–235"),
    ruineWork({
      slug: "ruine-note-e",
      abbr: "RMA Note E",
      title: "Note E — L’idée de la fin du monde",
      english: "Note E — The Idea of the End of the World",
      group: NOTES,
      summary: "Sorel argues that the Church’s ascetic hostility to marriage, its scruples over kinship, and the " +
        "Roman aristocracy’s terror of death spring from the sense of a doomed society and its approaching " +
        "end; such ideas arise from the ruling classes’ conditions of life, and matter historically once " +
        "codified in jurisprudence.",
    }, "pp. 235–237"),
    ruineWork({
      slug: "ruine-note-f",
      abbr: "RMA Note F",
      title: "Note F — Les superstitions magiques chrétiennes",
      english: "Note F — Christian Magical Superstitions",
      group: NOTES,
      summary: "Sorel, following Boissier and Puech, shows that Constantine’s conversion was bound up with magical " +
        "superstition: a stronger god sought for protection, a purification after his crimes, baptism delayed " +
        "to the deathbed. He distinguishes survivals of pagan belief from a properly Christian magic of " +
        "sacraments and rites.",
    }, "pp. 237–241"),
    ruineWork({
      slug: "ruine-note-g",
      abbr: "RMA Note G",
      title: "Note G — Le mouvement pacifique",
      english: "Note G — The Peace Movement",
      group: NOTES,
      summary: "Sorel reads the pacifist movement of the Hague conferences as hypocrisy: the pope, Russia and the " +
        "Catholic clergy each hope to profit from an international tribunal, the powers plunder China " +
        "unarbitrated, and French pacifists serve the bourgeoisie by lulling the proletariat while peace " +
        "through law becomes an export article.",
    }, "pp. 241–245"),
    ruineWork({
      slug: "ruine-note-h",
      abbr: "RMA Note H",
      title: "Note H — L’idée de patrie",
      english: "Note H — The Idea of the Fatherland",
      group: NOTES,
      summary: "Sorel holds that the idea of the fatherland can be expressed only in mythical form, since the " +
        "languages of science and law cannot reach it. He illustrates with Renan on Roman conquest and Thamin " +
        "on Cicero, and charges modern sociology with ignoring the mythical character of its notions.",
    }, "pp. 245–248"),
    ruineWork({
      slug: "ruine-note-i",
      abbr: "RMA Note I",
      title: "Note I — Insuffisance militaire des oligarchies",
      english: "Note I — The Military Inadequacy of Oligarchies",
      group: NOTES,
      summary: "Sorel argues that rich oligarchies are unfit for war: the English landed aristocracy, its officers " +
        "playing at gentlemen in the Transvaal and its governments sacrificing the future to peace, resembles " +
        "the over-civilized Romans of the fourth century, who left to the barbarians alone any understanding " +
        "of war.",
    }, "pp. 248–250"),
    ruineWork({
      slug: "ruine-note-j",
      abbr: "RMA Note J",
      title: "Note J — Stilicon",
      english: "Note J — Stilicho",
      group: NOTES,
      summary: "Sorel defends Stilicho against the Catholic slanders that Ferrère revives, and recalls his relative " +
        "tolerance. After his fall the Catholic party, led at court by Placidia, hounded his family, passed " +
        "fury-driven laws and disorganized the army by dismissing non-Catholics, bringing incapable men to " +
        "power.",
    }, "pp. 251–253"),
    ruineWork({
      slug: "ruine-note-k",
      abbr: "RMA Note K",
      title: "Note K — Mystique et respect humain",
      english: "Note K — Mysticism and Human Respect",
      group: NOTES,
      summary: "Sorel argues that respectability underpins authority, ancient and modern. Mystical contempt for " +
        "human respect, as in the cult of Saint Labre and its filthy devotional literature, he links to " +
        "masochism and impotence, a mark of contemporary Catholicism’s weakness, which physicians wrongly mix " +
        "up with diabolical magic.",
    }, "pp. 253–258"),
    ruineWork({
      slug: "ruine-note-l",
      abbr: "RMA Note L",
      title: "Note L — La persécution des donatistes",
      english: "Note L — The Persecution of the Donatists",
      group: NOTES,
      summary: "Sorel rejects the denial that Saint Augustine took part in persecuting the Donatists: his theses " +
        "make him the great doctor of persecution. He explains the schism, which endangered the unity of " +
        "episcopal power and might have brought freedom of conscience, by the anarchic temperament of the " +
        "Berbers, whose rival Çofs each wanted a bishop.",
    }, "pp. 258–263"),
    ruineWork({
      slug: "ruine-note-m",
      abbr: "RMA Note M",
      title: "Note M — La persistance de l’idée chrétienne au XVIIIe siècle",
      english: "Note M — The Persistence of the Christian Idea in the Eighteenth Century",
      group: NOTES,
      summary: "Sorel argues that the Revolution was not the end of a world but a crisis within a continuing " +
        "process: Rousseau’s religiosity, the Catholic revival and the utopian reformers carried Christian " +
        "sentiment into early socialism, until after 1850 socialism turned economic, materialist and atheist, " +
        "and Proudhon declared war on Christianity.",
    }, "pp. 263–269"),
    ruineWork({
      slug: "ruine-note-n",
      abbr: "RMA Note N",
      title: "Note N — Travail et talent",
      english: "Note N — Labor and Talent",
      group: NOTES,
      summary: "Drawing on Reuleaux, Sorel argues that technical invention is a regular, anonymous growth, not a " +
        "gift of divine genius. The modern workshop thus yields a new, proportional equality, with no place " +
        "for thinkers outside production, who appear as parasites; the socialism of poor intellectuals is " +
        "literary parasitism.",
    }, "pp. 269–273"),
    ruineWork({
      slug: "ruine-note-o",
      abbr: "RMA Note O",
      title: "Note O — Prêtres et femmes troublées",
      english: "Note O — Priests and Troubled Women",
      group: NOTES,
      summary: "Sorel argues that women, whom physicians too readily call hysterics, played an enormous part in the " +
        "early Church, and that their mystical crises exposed them to magicians, apostles and priests; the " +
        "Church knows the danger yet heightens it, and modern female education may only deliver women further " +
        "to clerical power.",
    }, "pp. 274–280"),
    ruineWork({
      slug: "ruine-note-p",
      abbr: "RMA Note P",
      title: "Note P — Moines et mafiosi",
      english: "Note P — Monks and Mafiosi",
      group: NOTES,
      summary: "Sorel argues that the vagabond, noisy monks of the fourth century resembled Sicilian mafiosi, men of " +
        "the point of honor whom governments must placate; this explains their street tumults, their " +
        "destruction of pagan temples, the bishops’ obstinacy toward the civil authority, and perhaps the " +
        "martyrs’ conduct.",
    }, "pp. 280–286"),
    ruineWork({
      slug: "ruine-eglise",
      abbr: "RMA Égl.",
      title: "Église, Évangile et Socialisme",
      english: "Church, Gospel and Socialism",
      group: END,
      summary: "Replying to Professor Talamo, Sorel credits the Bible and Christianity with lasting moral ideas but " +
        "denies that the Gospel, written for ascetics and beggars, offers a social morality for producers; " +
        "Christian charity, he argues, sustains hierarchy and authority, and socialism must instead build on " +
        "work and the ethics of producers.",
    }, "pp. 287–311"),
    ruineWork({
      slug: "ruine-conclusions",
      abbr: "RMA Concl.",
      title: "Conclusions",
      english: "Conclusions",
      group: END,
      summary: "Sorel draws contemporary lessons from the fall of the pagan world: Ideas are powerless to change " +
        "morals, idealist revolutions are ferocious, and ideological dissociation always ends in a transfer " +
        "to some Church or State. Against Church socialism and State socialism he sets the proletariat, which " +
        "builds its own Trades and Unions.",
    }, "pp. 312–320"),
  ],
  sourceNotes: {
    e: `<span class="badge" title="Tagged by UDPipe 2 (french-gsd-ud-2.17-251125) and not checked word by word">machine-tagged</span>`,
  },
};
