// Bogdanov: Alexander Bogdanov's philosophical and organizational works in Russian beside new parallel
// English translations, both complete: Empiriomonism (Books I–III, 1904–1906), the eleven essays with Book I's
// conclusion and Book III's preface, and Tektology (the third edition, 1925–1929): Bogdanov's prefaces, Chapters I–IX
// and the appendices of both books, with his 1918 essay on Marx, which the edition prints at the end of Book 2. A
// collection of the Russian Radical Thought reader (corpora/rus/russian-radicals/site.ts).
//
// Structure. Empiriomonism's three books and Tektology's two are separate home-page groups. Each Empiriomonism essay is
// one work, cited Book.Essay.Paragraph ("Emp. 1.1.12" = Book I, Essay 1, Paragraph 12; "Emp. 1 Concl.", "Emp. 3
// Pref."), with the titles of its parts and its Roman numerals as heading rows. Each Tektology chapter is one work, cited
// Chapter.Paragraph ("Tekt. 1.42"), with its § and subsection headings as heading rows.
import type { Collection } from "../../../../src/sites/types";

const BOOK_ONE = "Empiriomonism, Book I (1904)";
const BOOK_TWO = "Empiriomonism, Book II (1905)";
const BOOK_THREE = "Empiriomonism, Book III (1906)";
const TEKT_BOOK_ONE = "Tektology, Book 1";
const TEKT_BOOK_TWO = "Tektology, Book 2";

const RUSSIAN_EDITION = "A. A. Bogdanov, Эмпириомонизм. Статьи по философии (1904–1906), text of V. N. Sadovsky’s " +
  "Respublika edition (Moscow, 2003). Morphology: UDPipe 2 (russian-syntagrus-ud-2.17-251125), machine-tagged.";
const ENGLISH_EDITION = "A new paragraph-aligned English translation, AI-assisted and drafted for this reader directly " +
  "from the Russian, with Bogdanov’s own footnotes; Bogdanov’s terms follow the renderings of David G. Rowley’s " +
  "translation (Brill, 2019) where they are known (see Sources). It is not a published translation.";
const TEKT_RUSSIAN = "A. A. Bogdanov, Тектология. Всеобщая организационная наука, the third edition as reprinted by " +
  "Ekonomika (Moscow, 1989), with a few transcription errors corrected. Morphology: UDPipe 2 " +
  "(russian-syntagrus-ud-2.17-251125), machine-tagged.";
const TEKT_ENGLISH = "A new paragraph-aligned English translation, AI-assisted and drafted for this reader directly from " +
  "the Russian, with Bogdanov’s own footnotes; Bogdanov’s terms follow the renderings of the Dudley and Gorelik " +
  "translations (see Sources). It is not a published translation.";

export const bogdanov: Collection = {
  info: {
    id: "bogdanov",
    title: "Alexander Bogdanov",
    subtitle: "Эмпириомонизм (1904–1906) · Тектология (1913–1922; 3-е изд. 1925–1929)",
    intro: "Empiriomonism is Bogdanov’s three-book philosophical synthesis attempting to unify Ernst Mach and Richard " +
      "Avenarius’s empiriocriticism with Marx’s historical materialism into a single monistic theory of socially " +
      "organized experience—the treatise that sparked Lenin’s <i>Materialism and Empirio-criticism</i> and laid the " +
      "groundwork for his later <i>Tektology</i>. The translation gives all three books, essay by essay, with " +
      "Bogdanov’s footnotes, and keeps his terms in the renderings of David G. Rowley’s English edition where they " +
      "are known. " +
      "Tektology is his “universal organizational science”: the claim that the same few organizational forms and " +
      "methods—conjugation, ingression, disingression, selection, dynamic equilibrium—run through nature, labor, " +
      "and thought alike, worked out decades before general systems theory and cybernetics. The translation follows " +
      "the third edition, chapter by chapter, and keeps Bogdanov’s terms in the renderings of the English systems " +
      "literature.",
    notes: {
      credit: "Bogdanov’s footnote (rendered in English for this reader’s translation).",
      introLabel: "About this text",
    },
  },
  groups: [BOOK_ONE, BOOK_TWO, BOOK_THREE, TEKT_BOOK_ONE, TEKT_BOOK_TWO],
  works: [
    {
      slug: "ideal-poznaniya",
      abbr: "Emp. 1.1",
      title: "Идеал познания",
      english: "The Ideal of Cognition",
      summary: "Why an age of criticism must culminate in positive, unifying forms of thought, followed by Bogdanov’s " +
        "exposition of Mach and Avenarius’s empiriocriticism: cognition as social adaptation, the elements of " +
        "experience, the physical and psychical series. The duality of the two series is no ultimate dualism: physical " +
        "experience is socially organized experience, its universal significance the coordination of many people’s " +
        "experiences, while the psychical is experience organized individually. From psychophysical parallelism " +
        "Bogdanov arrives at the scheme of empiriomonism, a cognition that harmonizes experience, and sets this ideal " +
        "beside the organizing ideal of the practical life of labor.",
      collection: "bogdanov",
      group: BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: RUSSIAN_EDITION, en: ENGLISH_EDITION },
    },
    {
      slug: "zhizn-i-psikhika",
      abbr: "Emp. 1.2",
      title: "Жизнь и психика",
      english: "Life and the Psyche",
      summary: "The empiriomonism of physiological and psychical life, in three parts. “The Realm of Experiences” " +
        "shows that experiences reach far beyond the utterances and motor reactions through which they appear, and " +
        "reads split and alternating personalities as groupings of experience cut off from the principal system. " +
        "“Psychoenergetics” recasts Avenarius’s vital-differential biologically, as a disturbance of the equilibrium " +
        "between assimilation and expenditure of energy, ties pleasure and pain to positive and negative " +
        "vital-differentials, and derives the Weber–Fechner law from the loss of energy in its transmission. " +
        "“The Monist Conception of Life” concludes that there is no vital-differential without its experience: " +
        "physiological life is the reflection of immediate experiences in socially organized experience.",
      collection: "bogdanov",
      group: BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: RUSSIAN_EDITION, en: ENGLISH_EDITION },
    },
    {
      slug: "universum",
      abbr: "Emp. 1.3",
      title: "Universum",
      english: "Universum",
      summary: "The empiriomonism of the separate and the continuous. If associative coordinations can be “reflected” " +
        "in one another, why are fields of experience, separate “I”s, cut off from each other? Bogdanov answers with " +
        "the interference of experiences: opposed vital-differentials annihilate each other, leaving a break between " +
        "fields of consciousness, as split consciousness, hypnosis and suggestion show. The “physical” environment " +
        "of life is the reflection, in the socially organized experience of living beings, of an immediate " +
        "environment of unorganized complexes, through which living beings reach one another by an indirect chain. " +
        "The essay ends on world progress as the growth of organization in a continuous universum.",
      collection: "bogdanov",
      group: BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: RUSSIAN_EDITION, en: ENGLISH_EDITION },
    },
    {
      slug: "zaklyuchenie",
      abbr: "Emp. 1 Concl.",
      title: "Заключение",
      english: "Conclusion to Book One",
      summary: "Bogdanov sums up Book One: its three essays reduce to one task, to bring the breaks in experience under " +
        "the principle of continuity. The break between spirit and matter becomes the difference between experience " +
        "organized individually and socially; the break between consciousness and physiology, a relation of the " +
        "reflected to its reflection; the break between the individual and the universal, the interference of " +
        "immediate experiences.",
      collection: "bogdanov",
      group: BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: RUSSIAN_EDITION, en: ENGLISH_EDITION },
    },
    {
      slug: "veshch-v-sebe",
      abbr: "Emp. 2.1",
      title: "«Вещь в себе» с точки зрения эмпириомонизма",
      english: "The “Thing-in-Itself” from the Perspective of Empiriomonism",
      summary: "A historical philosophy cannot simply refute an error; it must show what the error meant in its time. " +
        "Bogdanov follows the “thing-in-itself” from animism, where it began as the substitution of a soul under the " +
        "things of experience, to Kant, who emptied it. Its living core is substitution: the cognizer substitutes " +
        "other people’s experiences under their utterances, and science substitutes physical processes under " +
        "phenomena and the psychical under the physiological. Empiriomonism carries substitution through monistically, " +
        "down to the immediate complexes under inorganic processes, and passes a just sentence on the old " +
        "“thing-in-itself”.",
      collection: "bogdanov",
      group: BOOK_TWO,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: RUSSIAN_EDITION, en: ENGLISH_EDITION },
    },
    {
      slug: "psikhicheskii-podbor",
      abbr: "Emp. 2.2",
      title: "Психический подбор",
      english: "Psychical Selection",
      summary: "Empiriomonism in the theory of the psyche. “Foundations of the Method” lays out three schemes: " +
        "psychoenergetics, which makes pleasure and pain measures of the psychical system’s vital-differentials; " +
        "psychical selection, by which a psychical complex that brings an increase of energy is fixed and one that " +
        "brings a loss is pushed out; and associations, which selection forms and generalizes. “Applications of the " +
        "Method” tests the scheme on types of psychical development, from the harmonious “Hellene” through the " +
        "suffering “Hebrew” and Hamlet to the eclectic philistine, on punishment and reform as the influence of one " +
        "psyche on another, and on labor, consciously purposive activity, as the field where selection works most " +
        "plainly.",
      collection: "bogdanov",
      group: BOOK_TWO,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: RUSSIAN_EDITION, en: ENGLISH_EDITION },
    },
    {
      slug: "dve-teorii-zhizneraznosti",
      abbr: "Emp. 2.3",
      title: "Две теории жизнеразности",
      english: "Two Theories of the Vital-Differential",
      summary: "Bogdanov’s psychoenergetics ties pleasure to a rise in the energy of the centers of consciousness and " +
        "pain to its fall; if that is wrong, the theory of psychical selection falls with it. He therefore answers A. " +
        "Lunacharsky, who defends against him Avenarius’s doctrine that pleasure goes with a diminution of the " +
        "vital-differential. Taking Lunacharsky’s examples one by one, from a burned hand to the ascetic’s " +
        "“over-accumulation” of energy, he argues that Avenarius’s scheme cannot account for them and that his own " +
        "remains a necessary part of the empiriomonist worldview.",
      collection: "bogdanov",
      group: BOOK_TWO,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: RUSSIAN_EDITION, en: ENGLISH_EDITION },
    },
    {
      slug: "predislovie",
      abbr: "Emp. 3 Pref.",
      title: "Предисловие",
      english: "Preface to Book Three",
      summary: "Bogdanov, writing in 1906 from the “Kresty” prison, completes the exposition of his worldview and " +
        "tells how it took shape. “Three Materialisms” sets the materialism of the natural scientists he once held " +
        "and Marx’s social materialism against the philosophical materialism of Comrade Beltov (Plekhanov), whose " +
        "eternal truths and “things in themselves” he finds formally empty. “Energetics and Empiriocriticism” and " +
        "“The Path of Empiriomonism” follow his way from Ostwald’s energetics through Mach and Avenarius to a monism " +
        "of socially organized experience. “Regarding Eclecticism and Monism” rejects the charge of eclecticism and " +
        "the confusion of empiriomonism with the school of Mach and Avenarius.",
      collection: "bogdanov",
      group: BOOK_THREE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: RUSSIAN_EDITION, en: ENGLISH_EDITION },
    },
    {
      slug: "obshchestvennyi-podbor",
      abbr: "Emp. 3.1",
      title: "Общественный подбор",
      english: "Social Selection",
      summary: "The foundations of the method of Book III. Social selection is not the Darwinist sociologists’ struggle " +
        "of individuals: society is a living system, and its forms, technical and ideological, are preserved or " +
        "eliminated by their connection with the whole, as they raise or lower its energy. Social selection is the " +
        "social form of causality and works through the ordinary physiological and psychical processes. Positive " +
        "selection widens the field of life and multiplies its contradictions, negative selection narrows it and " +
        "removes them; Bogdanov follows both through the petty bourgeoisie, the rentier and English trade unionism.",
      collection: "bogdanov",
      group: BOOK_THREE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: RUSSIAN_EDITION, en: ENGLISH_EDITION },
    },
    {
      slug: "istoricheskii-monizm",
      abbr: "Emp. 3.2",
      title: "Исторический монизм",
      english: "Historical Monism",
      summary: "Social selection applied to history, in two parts. “Main Lines of Development” treats society as one " +
        "living whole: the technical process, its immediate struggle with nature, is the basic domain of social life, " +
        "and ideology, the many-storied superstructure of organizing forms, the derivative one; development runs " +
        "from technology upward through the lower forms of ideology to the higher, which grow more conservative the " +
        "higher they stand. “Classes and Groups” follows how specialization splits society into social groups and " +
        "the separation of the organizational and executive functions into classes, each with its own ideology, " +
        "through slaveholding, feudal and capitalist society, where social fetishism grows as the organizer class " +
        "withdraws from production.",
      collection: "bogdanov",
      group: BOOK_THREE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: RUSSIAN_EDITION, en: ENGLISH_EDITION },
    },
    {
      slug: "samopoznanie-filosofii",
      abbr: "Emp. 3.3",
      title: "Самопознание философии",
      english: "The Self-Awareness of Philosophy",
      summary: "Cognition, the last of the phenomena it studies, turns on itself: Bogdanov asks what social conditions " +
        "empiriomonism expresses. His position is equally alien to materialism, which systematizes the natural " +
        "sciences, the ideology of the productive forces, and to idealism; the dualist type of thinking itself springs " +
        "from the labor dualism of organizational and executive functions. In class society every worldview is a " +
        "class ideology. Empiriomonism’s doctrine of substitution, cleansed of authoritarian dualism and social " +
        "fetishism, gives a picture of the world as one continuous universum.",
      collection: "bogdanov",
      group: BOOK_THREE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: RUSSIAN_EDITION, en: ENGLISH_EDITION },
    },
    {
      slug: "tektology-preface-1",
      abbr: "Tekt. Pref. 1",
      title: "От автора",
      english: "From the Author (1924)",
      summary: "Bogdanov’s note to the third edition: the preface he wrote for the German translation will serve " +
        "instead of a new one, and his remarks on the criticism of the work go to an appendix at the end of the book.",
      collection: "bogdanov",
      group: TEKT_BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-preface-2",
      abbr: "Tekt. Pref. 2",
      title: "Предисловие к немецкому переводу",
      english: "Preface to the German Translation (1923)",
      summary: "Problems are solved more readily when posed in generalized form, and every problem, practical, " +
        "cognitive or aesthetic, is at bottom organizational. Since the heterogeneity of the problems a person or a " +
        "class faces is the chief difficulty of life, universal organizational methods are needed. Bogdanov finds " +
        "them taking shape in energetics, in selection and in the mechanism of equilibrium, and in the first Western " +
        "attempts at a general theory of organization.",
      collection: "bogdanov",
      group: TEKT_BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-preface-3",
      abbr: "Tekt. Pref. 3",
      title: "Предисловие к 1-му изданию I части",
      english: "Preface to the First Edition of Part I (1912)",
      summary: "The first part studies the formative principle of ingression and the regulative principle of world " +
        "selection. Bogdanov stresses the new science’s practical use and presents it as the necessary continuation " +
        "of what people have done in practice and theory, not a leap, in the conviction that he will not remain alone.",
      collection: "bogdanov",
      group: TEKT_BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-preface-4",
      abbr: "Tekt. Pref. 4",
      title: "Предисловие к 1-му изданию II части",
      english: "Preface to the First Edition of Part II (1916–1917)",
      summary: "Written during the world war, which Bogdanov reads as an organizational crisis on a world scale: war " +
        "poses the organizational task more acutely, in constantly new circumstances and integrally, treating men, " +
        "machines and terrain as mutually replaceable. He answers a reviewer who would call tektology a philosophy, " +
        "and adds a postscript on the revolution of 1917.",
      collection: "bogdanov",
      group: TEKT_BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-preface-5",
      abbr: "Tekt. Pref. 5",
      title: "Предисловие ко 2-му изданию",
      english: "Preface to the Second Edition (1921)",
      summary: "The second edition places the formative mechanism before the regulative, replaces the “conjugational " +
        "sum” with the “analytical sum”, and adds a third part on crises and organizational dialectics. The years of " +
        "great disorganization have made the question of organization urgent, and Bogdanov greets the comrades who " +
        "have joined the work.",
      collection: "bogdanov",
      group: TEKT_BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-preface-6",
      abbr: "Tekt. Pref. 6",
      title: "Предисловие к 3-му изданию II части",
      english: "Preface to the Third Edition of Part II",
      summary: "Specialists who have never read Bogdanov arrive at tektological ideas on their own: J. W. Classen on " +
        "the refraction of light, V. I. Tadiev on the unity of life, and T. Brailsford Robertson, whose account of " +
        "growth and senescence could pass for the chapter on the law of the minimum.",
      collection: "bogdanov",
      group: TEKT_BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-1",
      abbr: "Tekt. 1",
      title: "Глава I. Введение",
      english: "Chapter I. Introduction: The Historical Necessity and Scientific Possibility of Tektology",
      summary: "All human activity is organizing or disorganizing, and nature too is a field of organizational " +
        "experience; the organizational methods of nature and of people are one, as imitation, independent invention " +
        "and parallel evolution show. Bogdanov traces the organizational point of view from the basic metaphor of " +
        "primitive speech, through religious tradition, the generalizing sciences and folk tektology, to the " +
        "divergence of methods under specialization and the class that can overcome it.",
      collection: "bogdanov",
      group: TEKT_BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-2",
      abbr: "Tekt. 2",
      title: "Глава II. Основные понятия и методы",
      english: "Chapter II. Basic Concepts and Methods",
      summary: "An organized whole is practically greater than the sum of its parts, a disorganized one smaller, a " +
        "neutral one equal: not because anything is created from nothing, but because activities combine more or " +
        "less perfectly than the resistances they meet. Mathematics is the tektology of neutral complexes. Bogdanov " +
        "sets out the relativity of organizedness, tektology's symbolic and experimental methods, and its relation to " +
        "the special sciences, which it unifies and checks, and to philosophy, which it is to make superfluous.",
      collection: "bogdanov",
      group: TEKT_BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-3",
      abbr: "Tekt. 3",
      title: "Глава III. Основные организационные механизмы",
      english: "Chapter III. The Basic Organizational Mechanisms",
      summary: "The formative mechanism joins and separates. Conjugation of complexes yields chain connections " +
        "through the linkages they share; ingression, joining through such a linkage, underlies cooperation, " +
        "association and generalization, and so all cognition and the social bond of a common language and ideology. " +
        "Disingression, the mutual paralysis of opposed activities, draws the boundaries that make complexes separate; " +
        "every difference felt in experience is an incomplete one. The regulative mechanism is selection: conservative, " +
        "which preserves or destroys forms as dynamic equilibria, and progressive, which increases or reduces a " +
        "complex’s sum of activities.",
      collection: "bogdanov",
      group: TEKT_BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-4",
      abbr: "Tekt. 4",
      title: "Глава IV. Устойчивость и организованность форм",
      english: "Chapter IV. The Stability and Organizedness of Forms",
      summary: "A complex is stable quantitatively, by the sum of activities it opposes to its environment, or " +
        "structurally, by how its parts are combined. The whole holds only as well as its relatively weakest part: the " +
        "law of relative resistances, or law of the minimum, which Bogdanov follows through building, warfare, " +
        "upbringing and politics. A compact structure has few points of contact with its environment and a rosary " +
        "structure many, to its advantage under positive selection and its harm under negative. Systems of equilibrium " +
        "answer every disturbance with a counteraction, as Le Chatelier’s principle states.",
      collection: "bogdanov",
      group: TEKT_BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-appendix-1",
      abbr: "Tekt. App. 1",
      title: "Приложение 1. Труд и потребности работника",
      english: "Appendix 1. Labor and the Worker’s Needs",
      summary: "A public lecture of 1921. Labor spends the worker’s energy and the satisfaction of needs restores it, " +
        "so work and needs are vitally correlative. Bogdanov follows the connection from physiology into society, " +
        "measuring needs against the energy and skill the work demands, and concludes that the two form the " +
        "organizational balance of the worker’s life, to be solved in theory and practice as a scientific task.",
      collection: "bogdanov",
      group: TEKT_BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-appendix-2",
      abbr: "Tekt. App. 2",
      title: "Приложение 2. Организационные принципы единого хозяйственного плана",
      english: "Appendix 2. The Organizational Principles of a Unified Economic Plan",
      summary: "A report to the first congress on the scientific organization of labor, January 1921. The anarchy of " +
        "production that Marx exposed has ended in the greatest collapse in history. Bogdanov sets out the plan as a " +
        "chain of interdependent branches, calculated from the needs of the population and limited after a catastrophe " +
        "by its weakest links: a task soluble tektologically, and only tektologically.",
      collection: "bogdanov",
      group: TEKT_BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-appendix-3",
      abbr: "Tekt. App. 3",
      title: "Приложение 3. Учение об аналогиях",
      english: "Appendix 3. The Doctrine of Analogies",
      summary: "A review of Mihailo Petrović’s <i>Mécanismes communs aux phénomènes disparates</i> (1921). Thinking " +
        "that treats organization as universal is the thinking of the class that organizes things, people and ideas. " +
        "Petrović’s analogies between disparate phenomena are first steps from particular analogies toward general " +
        "laws of the structure of the world, a line his bourgeois scientific training kept him from following through.",
      collection: "bogdanov",
      group: TEKT_BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-appendix-4",
      abbr: "Tekt. App. 4",
      title: "Приложение 4. О критиках «Тектологии»",
      english: "Appendix 4. On the Critics of Tektology",
      summary: "Bogdanov answers the little polemic <i>Tektology</i> drew in its first eleven years, from V. I. Nevskii, " +
        "P. M. Kerzhentsev and others, quoting them at length: the charges of metaphysics and needless terminology, " +
        "and the reading of the law of the minimum as a call to level everything down. If the work is done poorly, " +
        "criticism must show how to do it better.",
      collection: "bogdanov",
      group: TEKT_BOOK_ONE,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-5",
      abbr: "Tekt. 5",
      title: "Глава V. Расхождение и схождение форм",
      english: "Chapter V. The Divergence and Convergence of Forms",
      summary: "Separated complexes diverge, and ever more, unless conjugation keeps evening out their differences; " +
        "within a system, diverging parts can become complementary, as in the division of labor. But systemic " +
        "divergence also breeds contradictions, which counter-differentiation resolves by joining the diverged parts " +
        "through a new linkage. Bogdanov follows the scheme through racial and linguistic mixing, the origin of " +
        "biological conjugation, generalization, the antifeudal revolutions and contemporary ideals, and into his own " +
        "exchange transfusions of blood against old age. The convergence of forms is counter-differentiation at one " +
        "remove.",
      collection: "bogdanov",
      group: TEKT_BOOK_TWO,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-6",
      abbr: "Tekt. 6",
      title: "Глава VI. Формы централистические и скелетные («эгрессия» и «дегрессия»)",
      english: "Chapter VI. Centralist and Skeletal Forms (“Egression” and “Degression”)",
      summary: "Systemic divergence yields two forms found on a world scale. Egression concentrates activities in a " +
        "central complex, as the Sun among its planets, the brain in the organism or the organizer in an " +
        "authoritarian collective; its strength and its limits both lie in the center. Degression fixes activities " +
        "in a skeleton, from the shell and the bone to words, norms, dogmas and the world forms of space and time; " +
        "it protects the plastic part but lags behind its growth, and the ossified skeleton must be shed or broken " +
        "through. Seven diagrams illustrate the schemes. Ingression collects the content to be organized, egression " +
        "concentrates it, and degression fixes it.",
      collection: "bogdanov",
      group: TEKT_BOOK_TWO,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-7",
      abbr: "Tekt. 7",
      title: "Глава VII. Пути и результаты подбора",
      english: "Chapter VII. The Paths and Results of Selection",
      summary: "In a complex system, selection acts first on the boundary elements that meet the environment and passes " +
        "inward as chain selection, from technique to economy to ideology. A conservative environment perfects forms " +
        "that a changing one destroys; man selects directly or through representative traits, and selection " +
        "generalizes. Cognition selects among concepts: the hedonic selection of pleasure and suffering in the psyche, " +
        "Darwin and Malthus, Crookes’s evolution of matter. Positive and negative selection are opposite in their " +
        "results but unequal: organization multiplies its own possibilities, disorganization exhausts its own. Hence " +
        "gravitation, the cell’s first reflexes, the laws of maximum and minimum and of entropy, and the irreversibility " +
        "of nature, which is the inexhaustibility of creativity.",
      collection: "bogdanov",
      group: TEKT_BOOK_TWO,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-preface-7",
      abbr: "Tekt. Pref. 7",
      title: "От автора",
      english: "From the Author: Part III (1928)",
      summary: "Part III appeared first in Grzhebin’s Berlin edition of 1922, its first half in Samara in 1921; this " +
        "edition adds the articles on Petrović’s doctrine of analogies and on the critics of <i>Tektology</i>.",
      collection: "bogdanov",
      group: TEKT_BOOK_TWO,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-8",
      abbr: "Tekt. 8",
      title: "Глава VIII. Кризисы форм",
      english: "Chapter VIII. The Crises of Forms",
      summary: "To ordinary thinking a crisis breaks the continuity of a form; tektology resolves it into two " +
        "continuities in a changing relation. Crises C begin when a boundary between complexes is broken and " +
        "conjugation follows; crises D when a new boundary arises and connections are ruptured; every crisis has both " +
        "phases. Each tends toward a limiting equilibrium, which makes its outcome foreseeable. Bogdanov follows " +
        "dying-away and avalanche-like crises through chemistry, explosions, production and thought, regeneration and " +
        "destruction, and offers a theory of ball lightning. What counts as a crisis depends on the limits of the " +
        "investigation.",
      collection: "bogdanov",
      group: TEKT_BOOK_TWO,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-9",
      abbr: "Tekt. 9",
      title: "Глава IX. Организационная диалектика",
      english: "Chapter IX. Organizational Dialectics",
      summary: "Every organizational process runs through a tektological act of three phases: a conjugation (crisis " +
        "C), systemic differentiation with its contradictions (crisis D), and consolidation. Hegel’s and Marx’s triad " +
        "of thesis, antithesis and synthesis is a formal, philosophical expression of the same cycle. Organizedness " +
        "can grow in quantity while declining in structure, as Ringelmann’s experiments on joint effort show, and " +
        "what counts as progress depends on the environment. The newest layers of a form are the least durable, so " +
        "destruction retraces formation in reverse, and development repeats its history in abbreviated form.",
      collection: "bogdanov",
      group: TEKT_BOOK_TWO,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-appendix-5",
      abbr: "Tekt. App. 5",
      title: "Приложение. Наука и рассуждательство",
      english: "Appendix. Science and Armchair Reasoning",
      summary: "Bogdanov’s reply to N. Karev’s three articles “Tektology or Dialectics?” (1926): criticism of a " +
        "science requires knowing the natural-scientific, mathematical and social-scientific cycles it rests on, and " +
        "without them objections become word-play. He takes Karev’s premises apart one field at a time and answers " +
        "the report of his own ideological death. Under “Clerical Critics” he turns on Johann Plenge’s German review " +
        "and on I. Vainshtein’s book, issued with A. M. Deborin’s preface.",
      collection: "bogdanov",
      group: TEKT_BOOK_TWO,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
    {
      slug: "tektology-marx",
      abbr: "Marx",
      title: "Памяти великого учителя. Маркс и его дело",
      english: "In Memory of the Great Teacher: Marx and His Cause (1918)",
      summary: "Bogdanov’s essay for the centenary of Marx’s birth, which the 1989 edition prints at the end of Book 2. " +
        "As Copernicus made astronomy simple by ceasing to look from the Earth, Marx transformed " +
        "social science by looking at society from the standpoint of the working class. Bogdanov follows Marx the " +
        "organizer through the defeats of 1848 and of the First International to the hope of a Third, and presents " +
        "him as the model of a new type, uniting creative thought and creative practice.",
      collection: "bogdanov",
      group: TEKT_BOOK_TWO,
      levels: [{ name: "Paragraph", list: true, opening: true }],
      sources: { ru: TEKT_RUSSIAN, en: TEKT_ENGLISH },
    },
  ],
  credits: "Bogdanov’s <i>Empiriomonism</i> and <i>Tektology</i>. Russian texts: A. A. Bogdanov, <i>Эмпириомонизм. Статьи по " +
    "философии</i> (Books I–III, 1904–1906), V. N. Sadovsky’s Respublika edition (Moscow, 2003), and <i>Тектология. " +
    "Всеобщая организационная наука</i>, the third edition as reprinted by Ekonomika (Moscow, 1989), both via RoyalLib " +
    "FB2. English: new AI-assisted translations drafted for this reader from the Russian; not published translations.",
};
