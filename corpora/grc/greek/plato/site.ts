// Plato: all thirty-six works of Thrasyllus’s nine tetralogies, in the order of the Greek tradition, the Republic and
// the Laws one work per book. The Greek is John Burnet’s Oxford text as GLAUx 2.1 gives it, with GLAUx’s annotation of
// the same words: by hand for the Euthyphro, Apology, Crito and Cleitophon, by its tagger for the rest. The English is
// the Loeb Classical Library translation as the Perseus Digital Library publishes it (Fowler, Lamb, Shorey, Bury), except
// the Euthyphro, Apology, Crito and Ion, which have the reader’s own drafts. Rows are Stephanus sections. A collection
// of the Ancient Greek reader (corpora/grc/greek/site.ts).
import type { Collection, WorkInfo } from "../../../../src/sites/types";

const GROUPS = [
  "First tetralogy: the trial and death of Socrates",
  "Second tetralogy: names, knowledge and the statesman",
  "Third tetralogy: the Forms, pleasure, love and rhetoric",
  "Fourth tetralogy: Alcibiades and the Socratic circle",
  "Fifth tetralogy: virtue, courage and friendship",
  "Sixth tetralogy: sophists and the teaching of virtue",
  "Seventh tetralogy: beauty, falsehood, poetry and the funeral oration",
  "Eighth tetralogy: the just city and the cosmos",
  "Ninth tetralogy: law, the stars and the letters",
] as const;

/** Burnet’s Oxford volumes: the year of the volume that holds each work. */
const BURNET = { 1: 1900, 2: 1901, 3: 1903, 4: 1902, 5: 1907 } as const;
type Volume = keyof typeof BURNET;

const FOWLER = "Harold North Fowler";
const LAMB = "Walter Rangeley Maitland Lamb";
const SHOREY = "Paul Shorey";
const BURY = "Robert Gregg Bury";

const DRAFT = "The reader’s own draft (AI-assisted, 2026)";
const loeb = (translator: string, year: string): string => `${translator}, Loeb Classical Library (${year}; CC BY-SA 4.0 via Perseus)`;
const burnet = (volume: Volume, annotation: "hand" | "auto"): string =>
  `J. Burnet, Oxford (${BURNET[volume]}); annotation: GLAUx 2.1, ${annotation === "hand" ? "checked by hand" : "by its tagger"} (CC BY-SA 4.0)`;

/** The tetralogy of a work, an index into GROUPS. */
type Tetralogy = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

/** One work of the collection before it becomes a WorkInfo. */
interface PlatoWork {
  slug: string;
  abbr: string;
  title: string;
  english: string;
  summary: string;
  group: Tetralogy;
  /** The Stephanus section the Greek opens with. */
  example: string;
  sources: WorkInfo["sources"];
}

const work = (w: PlatoWork): WorkInfo => ({
  slug: w.slug,
  abbr: w.abbr,
  title: w.title,
  english: w.english,
  summary: w.summary,
  collection: "plato",
  group: GROUPS[w.group],
  levels: [{ name: "Stephanus page", example: w.example }],
  sources: w.sources,
});

/** A work of the Loeb translation, its Greek annotated by GLAUx’s tagger. */
const loebWork = (
  w: Omit<PlatoWork, "sources">,
  volume: Volume,
  translator: string,
  year: string,
  annotation: "hand" | "auto" = "auto",
): WorkInfo => work({ ...w, sources: { grc: burnet(volume, annotation), en: loeb(translator, year) } });

/** A book of the Republic or the Laws: [book, opening section, title of the book, summary]. */
type Book = readonly [string, string, string, string];

const REPUBLIC_BOOKS: readonly Book[] = [
  ["1", "327a", "Justice defined and challenged", "Socrates goes down to the Piraeus and is kept at Cephalus’s house, where " +
    "Cephalus speaks of old age and wealth. Polemarchus defends justice as helping friends and harming enemies, and Thrasymachus " +
    "bursts in to say that it is only the interest of the stronger; Socrates answers him but admits the question is not settled."],
  ["2", "357a", "The challenge of Glaucon and Adeimantus", "Glaucon, with the ring of Gyges, and Adeimantus ask Socrates to " +
    "show that justice pays for its own sake, apart from reputation and reward. Socrates proposes to read it in the city writ " +
    "large, builds one from need, then a luxurious one, and begins to educate its guardians, censoring the poets’ tales of the gods."],
  ["3", "386a", "Poetry, music and the guardians’ way of life", "The censorship goes on: stories that make death or the " +
    "gods dreadful, then the style of poetry, narrative against imitation, and music and rhythm. Gymnastic and diet follow. " +
    "Rulers are picked from the guardians, a “noble lie” of the metals founds the city, and the guardians live without private property."],
  ["4", "419a", "The city complete, and the soul divided", "Is the guardians’ life unhappy? Socrates replies that the city’s " +
    "good, not a class’s, is the aim, and finds wisdom, courage, moderation and justice in the finished city, justice being " +
    "each part doing its own work. The soul has the same three parts, reason, spirit and appetite, so a just man is a soul in order."],
  ["5", "449a", "Women, children, war and the philosopher-kings", "Pressed by his hearers, Socrates takes up the “three waves”: " +
    "women guard on equal terms with men, wives and children are held in common under a managed breeding, and the rules of war " +
    "are laid down. Such a city can exist only if philosophers rule; he begins to say who they are, and how knowledge differs from opinion."],
  ["6", "484a", "The philosopher’s nature and the Good", "What is it to be a philosopher, and why do philosophers seem " +
    "useless or corrupt? Socrates answers with the ship of state, the sophists as keepers of the great beast, and the " +
    "rulers’ long education, whose highest object is the Good, which he approaches through the images of the sun and the divided line."],
  ["7", "514a", "The cave and the education of the rulers", "The allegory of the cave: prisoners mistake shadows for reality, " +
    "and the freed philosopher must go back down. Then the course that turns the soul upward, arithmetic, geometry, " +
    "astronomy and harmonics, crowned by dialectic, and the stages of life through which a ruler is tested."],
  ["8", "543a", "The four bad constitutions", "Socrates traces the decline of the ideal city into timocracy, oligarchy, " +
    "democracy and tyranny, setting beside each its matching kind of man and soul, the democratic man’s liberty ripening into the tyrant’s slavery."],
  ["9", "571a", "The tyrant, and the three pleasures", "The tyrannical man, ruled by lawless appetite, is the unhappiest of all, " +
    "and the king the happiest, by an argument from the three parts of the soul and their pleasures. Socrates closes with the image of the many-headed beast, the lion and the man within."],
  ["10", "595a", "The quarrel with poetry, and the Myth of Er", "Imitative poetry is banished again: the painter’s bed is a copy " +
    "of a copy, and poetry feeds the passions. The soul is argued immortal, the just are shown rewarded in life and after it, " +
    "and Er’s vision of the judgment of the dead and the choice of new lives ends the dialogue."],
];

const LAWS_BOOKS: readonly Book[] = [
  ["1", "624a", "Aims of laws and the use of drinking", "An Athenian, Cleinias of Crete and Megillus of Sparta walk from " +
    "Cnossus toward the cave of Zeus and ask what Cretan and Spartan law is for. The Athenian argues that war is not its aim; " +
    "it should train all of virtue, including temperance in pleasure, and that wine-parties can be a test of character."],
  ["2", "652a", "Education, choruses and the drinking party", "Education is the right training of pleasure and pain. " +
    "The Athenian describes the three choruses and the place of music and dance, holds that good music is what pleases the " +
    "best men, and says that a drinking party can be a school of character if a sober master presides."],
  ["3", "676a", "The origin of cities and of constitutions", "A history of states from the survivors of floods to patriarchal " +
    "rule, the Dorian kingdoms of Argos, Messene and Sparta, and Persia and Athens as extremes of despotism and freedom. " +
    "The best constitution mixes the two, and Cleinias reveals that Cnossus is about to found a colony."],
  ["4", "704a", "Site, settlers and the prelude to law", "Where should the new city lie: inland, away from the sea and its " +
    "traders. A tyrant with a wise lawgiver is the swiftest founder; the lawgiver should first persuade, as a doctor of free men " +
    "does, and the Athenian writes a prelude to the laws on honouring the gods."],
  ["5", "726a", "Honouring the soul, and the allotment of land", "The prelude goes on with the honour due to soul, body and " +
    "wealth. Then the plan of the city: five thousand and forty households, divided by property classes, with the land " +
    "fixed in equal lots, a number chosen for its many divisors."],
  ["6", "751a", "Offices and marriage", "The appointment of magistrates: guardians of the laws, generals, council, " +
    "wardens, priests, judges and the examiners of the office-holders. Then the laws of marriage and of the common meals of men and women."],
  ["7", "788a", "The education of children", "Education from birth to adulthood: nursing, games, dancing and " +
    "gymnastics, then the schooling of letters, music and mathematics, and the choice of what poetry the young shall be given."],
  ["8", "828a", "Festivals, sport and the economy", "The calendar of festivals and contests, the training for war, the " +
    "restraint of sexual desire, then farming, the crafts, the market, and the foreign residents of the city."],
  ["9", "853a", "Criminal law", "Theft, treason and the shedding of blood: murder, wounding, the voluntary and " +
    "involuntary, and why punishment is meant to cure the wrongdoer and not to avenge."],
  ["10", "884a", "Impiety", "The law against impiety, and the argument behind it: the soul is older than the body, the " +
    "heavens are moved by good souls, the gods do care for men and cannot be bribed. The punishment for atheists and for private shrines."],
  ["11", "913a", "Civil law", "Property and its trade: lost goods, deposits, sale, retail, wills and the care " +
    "of orphans, divorce and slaves, doctors and quacks, and the law of insult and of begging."],
  ["12", "941a", "Courts, examiners and the Nocturnal Council", "Envoys, the soldier’s discipline, the scrutiny of " +
    "officials, the courts, the carrying out of judgments, funerals. The Athenian ends by setting over the city a Nocturnal " +
    "Council of the old and the young who understand its aim, as the city’s mind and anchor."],
];

const bookWork = (
  stem: string,
  abbr: string,
  title: string,
  group: Tetralogy,
  volume: Volume,
  translator: string,
  year: string,
  [book, example, english, summary]: Book,
): WorkInfo => loebWork({ slug: `${stem}-${book}`, abbr: `${abbr} ${book}`, title: `${title}, book ${book}`, english, summary, group, example }, volume, translator, year);

export const plato: Collection = {
  info: {
    id: "plato",
    title: "Plato",
    subtitle: "Πλάτων · τὰ σῳζόμενα · the thirty-six works of Thrasyllus’s nine tetralogies",
    notes: {
      credit: "Translator’s note: Loeb Classical Library via Perseus (Fowler, Lamb, Shorey, Bury); in the Euthyphro, Apology, Crito and Ion, " +
        "the reader’s own draft translation (AI-assisted, not yet reviewed).",
      introLabel: "About this book",
    },
    group: "Philosophy",
  },
  groups: GROUPS,
  credits: "Plato: John Burnet’s Oxford text (1900–1907), public domain, as tokenized and annotated by GLAUx 2.1 " +
    '(<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>), by hand for the Euthyphro, Apology, Crito and ' +
    "Cleitophon and by its tagger for the other works; the English is the Loeb Classical Library translation by Harold North Fowler, " +
    "W. R. M. Lamb, Paul Shorey and R. G. Bury (1914–1935) from the " +
    '<a href="https://www.perseus.tufts.edu/">Perseus Digital Library</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>), ' +
    "except the Euthyphro, Apology, Crito and Ion, which are the reader’s own AI-assisted drafts, awaiting review.",
  works: [
    // First tetralogy
    work({
      slug: "euthyphro",
      abbr: "Pl. Euthphr.",
      title: "Euthyphro",
      english: "Euthyphro",
      summary: "Outside the court where he must answer Meletus’ charge of impiety, Socrates meets Euthyphro, who is " +
        "prosecuting his own father for murder, and asks him what holiness is. Each definition fails: is the holy " +
        "loved by the gods because it is holy, or holy because it is loved?",
      group: 0,
      example: "2a",
      sources: { grc: "J. Burnet, Oxford (1900); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)", en: DRAFT },
    }),
    work({
      slug: "apology",
      abbr: "Pl. Ap.",
      title: "Apology",
      english: "The Defence of Socrates",
      summary: "Socrates answers the old slanders and Meletus’s charge of impiety and corrupting the young, tells of " +
        "the oracle that sent him questioning, refuses to stop philosophizing, proposes free meals in the Prytaneum " +
        "as his penalty, and, condemned, speaks to the jurors on death.",
      group: 0,
      example: "17a",
      sources: { grc: "J. Burnet, Oxford (1900); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)", en: DRAFT },
    }),
    work({
      slug: "crito",
      abbr: "Pl. Cri.",
      title: "Crito",
      english: "Crito",
      summary: "Before dawn in prison, days before his execution, Socrates is woken by his old friend Crito, who has " +
        "arranged his escape. Socrates will not go: one must never do wrong, even in return for wrong, and he lets the " +
        "Laws of Athens make the case that to break them now would undo the agreement of a lifetime.",
      group: 0,
      example: "43a",
      sources: { grc: "J. Burnet, Oxford (1900); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)", en: DRAFT },
    }),
    loebWork({
      slug: "phaedo",
      abbr: "Pl. Phd.",
      title: "Phaedo",
      english: "On the Soul",
      summary: "Phaedo tells Echecrates of Socrates’ last day in prison. Socrates argues with Simmias and Cebes that " +
        "the soul survives death, from the cycle of opposites, recollection and its kinship with the Forms, answers their " +
        "objections, tells how he turned from natural science to the Forms, describes the afterlife in a myth, and drinks the hemlock.",
      group: 0,
      example: "57a",
    }, 1, FOWLER, "1914"),

    // Second tetralogy
    loebWork({
      slug: "cratylus",
      abbr: "Pl. Cra.",
      title: "Cratylus",
      english: "On the Correctness of Names",
      summary: "Hermogenes holds that names are mere convention, Cratylus that each thing has its natural name. Socrates " +
        "tests both with a long run of etymologies of gods, virtues and the elements, and shows that names can be only imperfect " +
        "images; if everything flowed as the namers believed, there could be no knowledge, so we must look to the things themselves.",
      group: 1,
      example: "383a",
    }, 1, FOWLER, "1926"),
    loebWork({
      slug: "theaetetus",
      abbr: "Pl. Tht.",
      title: "Theaetetus",
      english: "On Knowledge",
      summary: "Socrates asks the young mathematician Theaetetus, in the presence of old Theodorus, what knowledge is, and " +
        "plays the midwife to his answers: perception, which brings in Protagoras and Heraclitus, then true judgment, with " +
        "the puzzle of false judgment, then true judgment with an account. All fail, and the dialogue ends without a definition.",
      group: 1,
      example: "142a",
    }, 1, FOWLER, "1921"),
    loebWork({
      slug: "sophist",
      abbr: "Pl. Soph.",
      title: "Sophist",
      english: "On Being",
      summary: "A Visitor from Elea, Theodorus and Theaetetus hunt the sophist by dividing kinds, and find that he deals in " +
        "images and falsehood. To make falsehood possible the Visitor challenges Parmenides’ ban on not-being, analyses the " +
        "greatest kinds (being, sameness, difference, motion and rest) and takes not-being to be difference.",
      group: 1,
      example: "216a",
    }, 1, FOWLER, "1921"),
    loebWork({
      slug: "statesman",
      abbr: "Pl. Plt.",
      title: "Statesman",
      english: "On Kingship",
      summary: "The Eleatic Visitor and Young Socrates look for the statesman by division and first find a shepherd of men; " +
        "a myth of the cosmos turning backward under Cronus shows the error. Weaving then serves as a model of the royal art: " +
        "true rule is knowledge, law the second best, and the statesman weaves the brave and the moderate into one city.",
      group: 1,
      example: "257a",
    }, 1, FOWLER, "1925"),

    // Third tetralogy
    loebWork({
      slug: "parmenides",
      abbr: "Pl. Prm.",
      title: "Parmenides",
      english: "On the Forms",
      summary: "Cephalus recounts what Antiphon heard of a meeting of the young Socrates with Parmenides and Zeno. Parmenides " +
        "presses hard objections to the Forms, about participation and the “third man”, and then, as an exercise, runs a long " +
        "series of deductions from the hypothesis that the One is and the hypothesis that it is not.",
      group: 2,
      example: "126a",
    }, 2, FOWLER, "1926"),
    loebWork({
      slug: "philebus",
      abbr: "Pl. Phlb.",
      title: "Philebus",
      english: "On Pleasure",
      summary: "Socrates, Philebus and Protarchus debate whether the good life is pleasure or intelligence. Socrates sorts " +
        "everything into limit, the unlimited, their mixture and its cause, sets true pleasures apart from false ones, and ranks the goods: " +
        "measure first, then beauty and proportion, intelligence, the sciences, and last the pure pleasures.",
      group: 2,
      example: "11a",
    }, 2, FOWLER, "1925"),
    loebWork({
      slug: "symposium",
      abbr: "Pl. Symp.",
      title: "Symposium",
      english: "On Love",
      summary: "Apollodorus tells of the dinner at Agathon’s after his victory, where the guests each praise Eros: " +
        "Phaedrus, Pausanias, Eryximachus, Aristophanes with his tale of the halved humans, and Agathon. Socrates gives " +
        "Diotima’s teaching of the ladder from one beloved body to the Beautiful itself, and a drunken Alcibiades praises Socrates.",
      group: 2,
      example: "172a",
    }, 2, LAMB, "1925"),
    loebWork({
      slug: "phaedrus",
      abbr: "Pl. Phdr.",
      title: "Phaedrus",
      english: "On Beauty",
      summary: "By the Ilissus, Phaedrus reads out a speech of Lysias saying that a boy should favour the man who does " +
        "not love him. Socrates answers with two speeches, the second praising love as divine madness, with the charioteer " +
        "and two horses of the soul. The dialogue turns to rhetoric, which needs knowledge of the truth, and to the dangers of writing.",
      group: 2,
      example: "227a",
    }, 2, FOWLER, "1914"),

    // Fourth tetralogy
    loebWork({
      slug: "alcibiades-1",
      abbr: "Pl. Alc. 1",
      title: "Alcibiades I",
      english: "On the Nature of Man",
      summary: "Socrates stops the ambitious young Alcibiades before he enters politics, shows that he does not know what " +
        "is just, and argues that he must first care for himself. To know oneself is to know the soul, as it can be seen in " +
        "the divine part of another soul. Its authorship is often doubted.",
      group: 3,
      example: "103a",
    }, 2, LAMB, "1927"),
    loebWork({
      slug: "alcibiades-2",
      abbr: "Pl. Alc. 2",
      title: "Alcibiades II",
      english: "On Prayer",
      summary: "Meeting Alcibiades on his way to pray, Socrates warns that a prayer may ask for what is bad, since " +
        "most men do not know what is good for them, and that unwise wishes, even for a tyranny, are dangerous. " +
        "He advises waiting until the god, or someone wise, removes the darkness. Its authorship is doubted.",
      group: 3,
      example: "138a",
    }, 2, LAMB, "1927"),
    loebWork({
      slug: "hipparchus",
      abbr: "Pl. Hipparch.",
      title: "Hipparchus",
      english: "On Gain",
      summary: "Socrates and a friend ask what the love of gain is. The friend claims that everyone loves it because " +
        "gain is good, and Socrates draws the contradiction out. A tale of Hipparchus, son of Peisistratus, who set up wise " +
        "sayings on the Herms, frames the talk. Its authorship is doubted.",
      group: 3,
      example: "225a",
    }, 2, LAMB, "1927"),
    loebWork({
      slug: "lovers",
      abbr: "Pl. Amat.",
      title: "Lovers",
      english: "The Rival Lovers",
      summary: "In a schoolroom, Socrates sees two boys arguing about astronomy and questions their lovers, an athlete and " +
        "a man of learning, about what philosophy is. It is not knowing a bit of everything but understanding what is good " +
        "for oneself and others, that is, justice. Its authorship is doubted.",
      group: 3,
      example: "132a",
    }, 2, LAMB, "1927"),

    // Fifth tetralogy
    loebWork({
      slug: "theages",
      abbr: "Pl. Thg.",
      title: "Theages",
      english: "On Wisdom",
      summary: "Demodocus asks Socrates to teach his son Theages, who wants wisdom and a tyrant’s power. Socrates says " +
        "his gains come only if the god allows, tells of his divine sign, and of pupils who flourished or gained nothing. " +
        "Its authorship is doubted.",
      group: 4,
      example: "121a",
    }, 3, LAMB, "1927"),
    loebWork({
      slug: "charmides",
      abbr: "Pl. Chrm.",
      title: "Charmides",
      english: "On Temperance",
      summary: "Back from the army at Potidaea, Socrates meets the beautiful Charmides and his cousin Critias, and asks " +
        "what temperance is. Quietness, modesty, doing one’s own business, knowing oneself and a knowledge of knowledge are tried and " +
        "found wanting, and the dialogue closes in perplexity.",
      group: 4,
      example: "153a",
    }, 3, LAMB, "1927"),
    loebWork({
      slug: "laches",
      abbr: "Pl. La.",
      title: "Laches",
      english: "On Courage",
      summary: "Two fathers ask the generals Laches and Nicias whether their sons should learn fighting in armour. " +
        "Socrates changes the question to what courage is, and endurance, wise endurance and knowledge of what is to be " +
        "feared are each refuted. Nothing is concluded, and the old men agree to go on learning.",
      group: 4,
      example: "178a",
    }, 3, LAMB, "1924"),
    loebWork({
      slug: "lysis",
      abbr: "Pl. Ly.",
      title: "Lysis",
      english: "On Friendship",
      summary: "In a new wrestling-school, Socrates talks with the boys Lysis and Menexenus, with Hippothales listening, about what " +
        "makes one person another’s friend: like for like, opposite for opposite, the neither good nor bad for the good, " +
        "or the one who belongs to us. Every answer fails, and the question stays open.",
      group: 4,
      example: "203a",
    }, 3, LAMB, "1925"),

    // Sixth tetralogy
    loebWork({
      slug: "euthydemus",
      abbr: "Pl. Euthd.",
      title: "Euthydemus",
      english: "The Disputer",
      summary: "Socrates tells Crito of his meeting with the sophist brothers Euthydemus and Dionysodorus, who trap " +
        "men in verbal fallacies, and sets the young Cleinias’s earnest exhortation to wisdom beside their play. " +
        "Crito is then warned to judge philosophy by itself and not by those who pretend to it.",
      group: 5,
      example: "271a",
    }, 3, LAMB, "1924"),
    loebWork({
      slug: "protagoras",
      abbr: "Pl. Prt.",
      title: "Protagoras",
      english: "The Sophists",
      summary: "Socrates tells how, at Callias’s house, he questioned Protagoras with Hippias and Prodicus looking on: " +
        "can virtue be taught, and are its parts one? Protagoras gives a myth of Prometheus; Socrates takes a poem of Simonides apart " +
        "and argues that virtue is knowledge, so that each now holds the other’s original position.",
      group: 5,
      example: "309a",
    }, 3, LAMB, "1924"),
    loebWork({
      slug: "gorgias",
      abbr: "Pl. Grg.",
      title: "Gorgias",
      english: "On Rhetoric",
      summary: "Socrates asks Gorgias, then Polus and Callicles, what rhetoric is, and calls it flattery that aims at pleasure and not at the " +
        "good. He argues that to do injustice is worse than to suffer it, answers Callicles’ praise of the strong " +
        "and of pleasure, and ends with a myth of judgment after death.",
      group: 5,
      example: "447a",
    }, 3, LAMB, "1925"),
    loebWork({
      slug: "meno",
      abbr: "Pl. Men.",
      title: "Meno",
      english: "On Virtue",
      summary: "Meno asks if virtue can be taught; Socrates says they must first know what it is, and refutes Meno’s " +
        "definitions. Faced with the paradox that one cannot search for what one does not know, he leads a slave boy " +
        "to double a square, as recollection. Anytus bristles, and virtue appears to be right opinion, a gift of the gods.",
      group: 5,
      example: "70a",
    }, 3, LAMB, "1924"),

    // Seventh tetralogy
    loebWork({
      slug: "hippias-major",
      abbr: "Pl. Hp. Ma.",
      title: "Hippias Major",
      english: "On the Beautiful",
      summary: "Socrates, playing the part of a nagging questioner, asks the sophist Hippias what the beautiful itself is. " +
        "A beautiful girl, gold, the fitting, the useful, the beneficial and pleasure through sight and hearing are each " +
        "rejected, and Socrates ends with the proverb that beautiful things are hard. Its authorship is sometimes doubted.",
      group: 6,
      example: "281a",
    }, 3, FOWLER, "1926"),
    loebWork({
      slug: "hippias-minor",
      abbr: "Pl. Hp. Mi.",
      title: "Hippias Minor",
      english: "On Falsehood",
      summary: "After a talk by Hippias on Homer, Socrates asks whether Achilles or Odysseus is the better man, " +
        "the one who speaks truly or the cunning liar. He argues that whoever errs willingly, since he has the knowledge, is the " +
        "better, a paradox Socrates himself cannot accept.",
      group: 6,
      example: "363a",
    }, 3, FOWLER, "1926"),
    work({
      slug: "ion",
      abbr: "Pl. Ion",
      title: "Ion",
      english: "Ion",
      summary: "Socrates meets Ion, a rhapsode fresh from a victory, who can speak finely on Homer but on no other poet. " +
        "Socrates draws from him that he speaks not by art or knowledge but by divine dispensation: the Muse, like a " +
        "magnet, holds poet, performer and audience in a chain of inspiration.",
      group: 6,
      example: "530a",
      sources: { grc: "J. Burnet, Oxford (1903); annotation: GLAUx 2.1 (CC BY-SA 4.0)", en: DRAFT },
    }),
    loebWork({
      slug: "menexenus",
      abbr: "Pl. Menex.",
      title: "Menexenus",
      english: "The Funeral Oration",
      summary: "Socrates meets Menexenus on his way to the Council, where a speaker is to be chosen for the funeral oration. " +
        "He recites one he says he learned from Aspasia: a praise of Athens that runs from its birth from the earth through " +
        "the Persian wars to the Corinthian War, with the dead urging their children and parents to bear their loss.",
      group: 6,
      example: "234a",
    }, 3, BURY, "1929"),

    // Eighth tetralogy
    loebWork({
      slug: "cleitophon",
      abbr: "Pl. Clit.",
      title: "Cleitophon",
      english: "Exhortation",
      summary: "Cleitophon complains to Socrates that his exhortations to care for justice are splendid, " +
        "but those who ask what justice is and how to practise it get no answer, and he has therefore thought of going to " +
        "Thrasymachus. The short dialogue ends abruptly with no reply, and it is often doubted whether Plato wrote it.",
      group: 7,
      example: "406a",
    }, 4, BURY, "1929", "hand"),
    ...REPUBLIC_BOOKS.map((b) => bookWork("republic", "Pl. Resp.", "Republic", 7, 4, SHOREY, "1930–1935", b)),
    loebWork({
      slug: "timaeus",
      abbr: "Pl. Ti.",
      title: "Timaeus",
      english: "On Nature",
      summary: "Socrates recalls the Republic and Critias promises the story of Atlantis, but first the astronomer Timaeus " +
        "gives a likely account of the world: a divine craftsman looks to an eternal model, makes a living cosmos with a soul, " +
        "shapes the elements from regular solids, and forms mortals and their bodies, ending with the animals.",
      group: 7,
      example: "17a",
    }, 4, BURY, "1929"),
    loebWork({
      slug: "critias",
      abbr: "Pl. Criti.",
      title: "Critias",
      english: "Atlanticus",
      summary: "Critias describes primeval Athens, and Atlantis as Poseidon founded it: its concentric canals, its wealth and " +
        "the ten kings’ laws. As its people’s virtue grew thin with a mortal admixture, Zeus called the gods together to " +
        "judge them, and the unfinished dialogue breaks off in mid-sentence.",
      group: 7,
      example: "106a",
    }, 4, BURY, "1929"),

    // Ninth tetralogy
    loebWork({
      slug: "minos",
      abbr: "Pl. Min.",
      title: "Minos",
      english: "On Law",
      summary: "Socrates asks a friend what law is. The answers are that it is a city’s decree, then that it is the " +
        "discovery of what is, and Socrates defends King Minos as the best lawgiver against the Athenian tragedians’ " +
        "slanders. Its authorship is doubted.",
      group: 8,
      example: "313a",
    }, 5, LAMB, "1927"),
    ...LAWS_BOOKS.map((b) => bookWork("laws", "Pl. Leg.", "Laws", 8, 5, BURY, "1926", b)),
    loebWork({
      slug: "epinomis",
      abbr: "Pl. Epin.",
      title: "Epinomis",
      english: "The Philosopher",
      summary: "Added as a sequel to the Laws: the Athenian, Cleinias and Megillus ask what wisdom makes a man " +
        "happy, and find it in number and in astronomy, the study of the stars as gods. These studies would equip the " +
        "Nocturnal Council to rule. Its authorship is doubted, and some ancient writers gave it to Philip of Opus.",
      group: 8,
      example: "973a",
    }, 5, LAMB, "1927"),
    loebWork({
      slug: "letters",
      abbr: "Pl. Ep.",
      title: "Letters",
      english: "The Letters",
      summary: "Thirteen letters in Plato’s name, to Dionysius II of Syracuse, Dion’s friends, Archytas and others. The " +
        "long Seventh Letter tells of his three Sicilian visits and of why he does not write down his deepest teaching; most " +
        "of the collection is now judged spurious, and the Seventh and Eighth are disputed.",
      group: 8,
      example: "309a",
    }, 5, BURY, "1929"),
  ],
};
