// Aristotle: the Politics (8 books), Constitution of the Athenians (69 chapters), Nicomachean Ethics (10 books),
// Eudemian Ethics (books 1–3, 7–8; books 4–6 are common to the Nicomachean Ethics as books 5–7), Metaphysics (14
// books), Rhetoric (3 books), Poetics (1 book) and Economics (books 1–2; book 3 survives only in Latin). Greek from
// Perseus with GLAUx 2.1 annotation; English from the Loeb Classical Library translations via Perseus and Frederic G.
// Kenyon's Oxford translation (Constitution of the Athenians).
import type { Collection, WorkInfo } from "../../../../src/sites/types";

const GROUPS = [
  "Politics", "Constitution of the Athenians", "Nicomachean Ethics", "Eudemian Ethics",
  "Metaphysics", "Rhetoric", "Poetics", "Economics",
] as const;

const POLITICS_SOURCES = {
  grc: "W. D. Ross, Oxford Classical Texts (1957); annotation: GLAUx 2.1, partly by hand (CC BY-SA 4.0)",
  en: "Harris Rackham, Loeb Classical Library (1932; CC BY-SA 4.0 via Perseus)",
} as const;

const ATH_POL_SOURCES = {
  grc: "Frederic G. Kenyon, Oxford Classical Texts (1920); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
  en: "Frederic G. Kenyon (Oxford, 1921)",
} as const;

const NE_SOURCES = {
  grc: "Ingram Bywater, Oxford Classical Texts (1894); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
  en: "Harris Rackham, Loeb Classical Library (1926)",
} as const;

const EE_SOURCES = {
  grc: "Franz Susemihl, Teubner (1884); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
  en: "Harris Rackham, Loeb Classical Library (1935; CC BY-SA 4.0 via Perseus)",
} as const;

const METAPHYSICS_SOURCES = {
  grc: "W. D. Ross, Oxford (1924); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
  en: "Hugh Tredennick, Loeb Classical Library (1933–1935; CC BY-SA 4.0 via Perseus)",
} as const;

const RHETORIC_SOURCES = {
  grc: "W. D. Ross, Oxford Classical Texts (1959); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
  en: "John Henry Freese, Loeb Classical Library (1926)",
} as const;

const POETICS_SOURCES = {
  grc: "Immanuel Bekker (Berlin, 1831); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
  en: "W. Hamilton Fyfe, Loeb Classical Library (1939; CC BY-SA 4.0 via Perseus)",
} as const;

const ECONOMICS_SOURCES = {
  grc: "G. Cyril Armstrong, Loeb Classical Library (1935); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
  en: "G. Cyril Armstrong, Loeb Classical Library (1935; CC BY-SA 4.0 via Perseus)",
} as const;

/** Books of the Politics: [book, opening Bekker page, title, summary]. */
const POLITICS_BOOKS: readonly (readonly [string, string, string, string])[] = [
  ["1", "1252a", "The polis and the household", "The polis as the highest association, existing by nature for the good life. " +
    "The household and its parts: master and slave, acquisition of wealth and retail trade, husband and wife, father and children."],
  ["2", "1260b", "Earlier ideal states and constitutions", "Criticism of Plato’s Republic and Laws, Phaleas of Chalcedon and " +
    "Hippodamus of Miletus; examination of the constitutions of Sparta, Crete and Carthage, and of Solon and other lawgivers."],
  ["3", "1274b", "Citizenship and the kinds of constitution", "What a citizen is and whether the virtue of a good man is the same " +
    "as that of a good citizen; the six kinds of constitution (kingship, aristocracy, polity and their deviations), justice in distribution, and kingship."],
  ["4", "1288b", "Varieties of democracy, oligarchy and polity", "The task of political science beyond the best constitution; the " +
    "species of democracy, oligarchy, aristocracy and polity, the middle constitution, and the deliberative, executive and judicial offices."],
  ["5", "1301a", "Faction and constitutional change", "Causes of faction and revolution in democracies, oligarchies, aristocracies " +
    "and monarchies; how each constitution is preserved, including the preservation of tyranny, and a critique of Plato’s cycle of regimes."],
  ["6", "1316b", "Constructing democracies and oligarchies", "How to establish the different kinds of democracy and oligarchy so that " +
    "they endure, and the magistracies indispensable to any polis."],
  ["7", "1323a", "The best constitution", "The best life for the individual and the polis; the ideal city’s population, territory, " +
    "site, citizen body, marriage, and the early upbringing of children."],
  ["8", "1337a", "Education in the best state", "Why education must be public and common to all citizens; the place of letters, " +
    "gymnastics, drawing and music in forming character and preparing for leisure."],
];

/** Books of the Nicomachean Ethics: [book, opening Bekker page, title, summary]. */
const NE_BOOKS: readonly (readonly [string, string, string, string])[] = [
  ["1", "1094a", "The human good and eudaimonia", "Every craft and inquiry aims at some good; political science seeks the chief " +
    "human good, eudaimonia, defined as an activity of the soul in accordance with virtue in a complete life."],
  ["2", "1103a", "Virtue of character and the mean", "Moral virtue is formed by habituation rather than nature; it is a settled " +
    "state concerned with choice, lying in a mean relative to us, determined by reason."],
  ["3", "1109b", "Voluntary action, choice, courage and temperance", "Distinction between voluntary and involuntary action, choice, " +
    "deliberation and wish; examination of courage and temperance."],
  ["4", "1119b", "The social and moral virtues", "Generosity and magnificence, greatness of soul, proper ambition, mildness of " +
    "temper, friendliness, truthfulness, wit, and shame."],
  ["5", "1129a", "Justice", "General and particular justice, distributive and corrective justice, reciprocity in exchange, political " +
    "and natural justice, and equity as the correction of legal justice."],
  ["6", "1138b", "The intellectual virtues", "The five states by which the soul attains truth — scientific knowledge, craft, " +
    "practical wisdom (phronesis), comprehension and theoretical wisdom — and how phronesis and moral virtue require each other."],
  ["7", "1145a", "Akrasia and pleasure", "Self-control (enkrateia) and lack of self-control (akrasia), how someone can act against " +
    "knowledge, and an examination of pleasure as an unimpeded activity."],
  ["8", "1155a", "Friendship and its kinds", "The three species of friendship — for utility, for pleasure and for virtue — unequal " +
    "friendships, and the parallel between household relations and constitutions."],
  ["9", "1163b", "Friendship in practice", "Conflicts of obligation, dissolution of friendships, the relation of friendship to " +
    "self-love, goodwill and concord, and why the flourishing person still needs friends."],
  ["10", "1172a", "Pleasure, contemplation and politics", "Pleasure as perfecting activity; contemplative activity as the highest " +
    "eudaimonia, the secondary happiness of moral life, and the transition from ethics to legislation and the Politics."],
];

/** Books of the Eudemian Ethics (books 4–6 are common to Nicomachean Ethics 5–7): [book, opening Bekker page, title, summary]. */
const EE_BOOKS: readonly (readonly [string, string, string, string])[] = [
  ["1", "1214a", "Happiness and the lives", "The inscription at Delos; how happiness is acquired, the three ways of life " +
    "(philosophical, political and pleasure-seeking), method in ethics, and criticism of Plato’s Form of the Good."],
  ["2", "1218b", "Virtue, the mean and voluntary action", "The soul and its virtues, the table of virtues as means between excess " +
    "and deficiency, and an analysis of the voluntary, force, compulsion and choice."],
  ["3", "1228a", "The particular virtues of character", "Courage, temperance, mildness, generosity, greatness of soul, magnificence, " +
    "and the mean states of feeling such as righteous indignation, modesty and friendliness."],
  ["7", "1234b", "Friendship", "The three forms of friendship (virtue, utility and pleasure), primary friendship as focal meaning, " +
    "friendship with oneself, concord, beneficence, and the question of the self-sufficient person’s need for friends."],
  ["8", "1246a", "Good fortune and nobility", "Whether virtue can be misused, the nature of good fortune (eutychia) and divine " +
    "impulse, and nobility-and-goodness (kalokagathia) as the standard for natural goods and the contemplation of God."],
];

/** Books of the Metaphysics: [book, Greek letter, opening Bekker page, title, summary]. */
const METAPHYSICS_BOOKS: readonly (readonly [string, string, string, string, string])[] = [
  ["1", "Α", "980a", "Wisdom and the four causes", "All human beings by nature desire to know: from sensation and experience to " +
    "wisdom as knowledge of first causes, followed by a critical history of earlier thinkers from Thales to Plato."],
  ["2", "α", "993a", "The study of truth and finitude of causes", "Why truth is both easy and hard to attain, why causal chains " +
    "cannot go on to infinity, and why each inquiry demands its own degree of precision."],
  ["3", "Β", "995a", "The aporiai of first philosophy", "Fifteen foundational puzzles that the science of being must resolve, " +
    "including the unity of wisdom, whether forms exist apart from particulars, and the principles of things."],
  ["4", "Γ", "1003a", "Being qua being and non-contradiction", "The science of being as being; the focal unity of substance; " +
    "and the defence of the principles of non-contradiction and excluded middle against relativism."],
  ["5", "Δ", "1012b", "Philosophical lexicon", "A dictionary of thirty key philosophical terms — beginning, cause, element, " +
    "nature, necessity, unity, being, substance, sameness, potency, limit, whole, part and accident."],
  ["6", "Ε", "1025b", "The theoretical sciences and accidental being", "Division of theoretical philosophy into physics, " +
    "mathematics and theology; why accidental being and being as truth fall outside primary metaphysics."],
  ["7", "Ζ", "1028a", "Substance, essence and form", "What substance (ousia) is: examination of subject, essence (to ti en einai), " +
    "universal and genus, concluding that form is primary substance and cause of being."],
  ["8", "Η", "1042a", "Sensible substance, matter and form", "Matter as potentiality and form as actuality in sensible substances; " +
    "how matter and form constitute one unified thing without needing an external bond."],
  ["9", "Θ", "1045b", "Potentiality and actuality", "Active and passive potencies, rational capacities, the meaning of actuality " +
    "(energeia), its priority in definition, substance and time over potentiality, and truth in simples."],
  ["10", "Ι", "1052a", "Unity, contrariety and difference", "The senses of unity, the One as measure, sameness, similarity, " +
    "otherness, contrariety, and why contraries differ in species while perishable and imperishable differ in genus."],
  ["11", "Κ", "1059a", "Summary of first philosophy and physics", "A concise parallel summary of Books Β, Γ and Ε on the scope of " +
    "wisdom and non-contradiction, followed by excerpts from the Physics on chance, motion and the infinite."],
  ["12", "Λ", "1069a", "The Unmoved Mover and divine intellect", "Sensible and eternal substances, the principles of change, and " +
    "the eternal unmoved mover: pure actuality, thought thinking itself (noesis noeseos), moving the heavens as object of desire."],
  ["13", "Μ", "1076a", "Mathematical objects and Platonic Forms", "Whether numbers, lines and Forms exist as separate substances; " +
    "systematic critique of Plato’s Forms and the Academy’s doctrines of ideal numbers."],
  ["14", "Ν", "1087a", "Numbers, contraries and the Good", "Critique of treating contraries as principles of eternal things, " +
    "of deriving the universe from numbers, and of identifying mathematical principles with the Good."],
];

/** Books of the Rhetoric: [book, opening Bekker page, title, summary]. */
const RHETORIC_BOOKS: readonly (readonly [string, string, string, string])[] = [
  ["1", "1354a", "Proofs and the three kinds of oratory", "Rhetoric as the counterpart of dialectic; the enthymeme and example; " +
    "the three modes of persuasion (ethos, pathos, logos); and the materials of deliberative, epideictic and forensic speech."],
  ["2", "1377b", "Emotions, character and common topics", "Analysis of the emotions (anger, calm, friendship, enmity, fear, shame, " +
    "pity, indignation, envy), character by age and fortune, maxims, common lines of argument (topoi), and fallacious enthymemes."],
  ["3", "1403b", "Style and arrangement", "Delivery, clarity and appropriateness of diction, metaphor and vividness (bringing " +
    "before the eyes), prose rhythm, periodic style, and the parts of a speech from proem to epilogue."],
];

/** Books of the Economics (books 1–2 in Greek; book 3 survives only in Latin): [book, opening Bekker page, title, summary]. */
const ECONOMICS_BOOKS: readonly (readonly [string, string, string, string])[] = [
  ["1", "1343a", "Household management", "How household management (oikonomia) differs from statesmanship; agriculture as primary " +
    "wealth, the relation of husband and wife, the treatment of slaves, and the layout and oversight of an estate."],
  ["2", "1345b", "Public finance and historical stratagems", "The four kinds of financial administration — royal, satrapal, civic " +
    "and private — followed by a rich collection of historical anecdotes on how Greek cities, tyrants and generals raised revenue."],
];

const bekkerWork = (
  group: (typeof GROUPS)[number],
  slugPrefix: string,
  abbrPrefix: string,
  titlePrefix: string,
  sources: WorkInfo["sources"],
  [book, example, english, summary]: readonly [string, string, string, string],
  titleSuffix = "",
): WorkInfo => ({
  slug: `${slugPrefix}-${book}`,
  abbr: `${abbrPrefix} ${book}`,
  title: `${titlePrefix} ${book}${titleSuffix}`,
  english,
  summary,
  collection: "aristotle",
  group,
  levels: [{ name: "Book" }, { name: "Bekker page", list: true, opening: true, example }],
  paragraphMarks: true,
  sources,
});

export const aristotle: Collection = {
  info: {
    id: "aristotle",
    title: "Aristotle",
    subtitle: "Ἀριστοτέλης · Πολιτικά · Ἀθηναίων Πολιτεία · Ἠθικὰ Νικομάχεια · Ἠθικὰ Εὐδήμεια · τὰ Μετὰ τὰ Φυσικά · Ῥητορική · Περὶ ποιητικῆς · Οἰκονομικά",
    notes: {
      credit: "Translator’s note: Loeb Classical Library via Perseus (Rackham, Tredennick, Freese, Fyfe, Armstrong) and Frederic G. Kenyon (1921, via English Wikisource) in the Constitution of the Athenians.",
      introLabel: "About this book",
    },
    group: "Philosophy",
  },
  groups: GROUPS,
  credits: "Aristotle: Greek texts from the Perseus Digital Library (Ross’s Politics, Metaphysics and Rhetoric, Kenyon’s " +
    "Constitution of the Athenians, Bywater’s Nicomachean Ethics, Susemihl’s Eudemian Ethics, Bekker’s Poetics, Armstrong’s " +
    "Economics); English translations from the Loeb Classical Library via Perseus (Rackham, Tredennick, Freese, Fyfe, Armstrong) " +
    "and Frederic G. Kenyon (Constitution of the Athenians, Oxford, 1921, public domain, via English Wikisource); annotation " +
    'from GLAUx 2.1, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  works: [
    ...POLITICS_BOOKS.map((b) => bekkerWork(GROUPS[0], "politics", "Arist. Pol.", "Politics", POLITICS_SOURCES, b)),
    {
      slug: "athenian-constitution",
      abbr: "Arist. Ath. Pol.",
      title: "Constitution of the Athenians",
      english: "The Athenian Constitution",
      summary: "Recovered from papyrus in 1891: a history of Athens’s constitutional changes from Cylon, Draco and Solon through " +
        "Peisistratus, Cleisthenes, the Areopagus, the Four Hundred and the Thirty (chapters 1–41), followed by an account of " +
        "fourth-century Athenian citizenship, the Council, the magistrates and the law-courts (chapters 42–69).",
      collection: "aristotle",
      group: GROUPS[1],
      levels: [{ name: "Chapter", list: true, opening: true }],
      sources: ATH_POL_SOURCES,
    },
    ...NE_BOOKS.map((b) => bekkerWork(GROUPS[2], "nicomachean-ethics", "Arist. EN", "Nicomachean Ethics", NE_SOURCES, b)),
    ...EE_BOOKS.map((b) => bekkerWork(GROUPS[3], "eudemian-ethics", "Arist. EE", "Eudemian Ethics", EE_SOURCES, b)),
    ...METAPHYSICS_BOOKS.map(([book, letter, example, english, summary]) =>
      bekkerWork(GROUPS[4], "metaphysics", "Arist. Met.", "Metaphysics", METAPHYSICS_SOURCES, [book, example, english, summary], ` (${letter})`)),
    ...RHETORIC_BOOKS.map((b) => bekkerWork(GROUPS[5], "rhetoric", "Arist. Rh.", "Rhetoric", RHETORIC_SOURCES, b)),
    {
      slug: "poetics",
      abbr: "Arist. Poet.",
      title: "Poetics",
      english: "On Poetics",
      summary: "Poetry as mimesis and its kinds; the origin and definition of tragedy, plot (mythos) with reversal (peripeteia) " +
        "and recognition (anagnorisis), tragic error (hamartia), character, diction and metaphor, and a comparison of epic and tragedy.",
      collection: "aristotle",
      group: GROUPS[6],
      levels: [{ name: "Chapter", list: true, opening: true }, { name: "Section" }],
      paragraphMarks: true,
      sources: POETICS_SOURCES,
    },
    ...ECONOMICS_BOOKS.map((b) => bekkerWork(GROUPS[7], "economics", "Arist. Oec.", "Economics", ECONOMICS_SOURCES, b)),
  ],
};
