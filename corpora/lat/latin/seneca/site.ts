// Seneca: the 124 letters to Lucilius (Epistulae Morales) in Latin (Gummere's Loeb text, with LASLA's annotation) and
// Gummere's English, one letter per work and one section per row, grouped by the books of the letters.
import type { Collection, WorkInfo } from "../../../../src/sites/types";

/** The books of the letters as the manuscripts divide them: the first letter of each, and its label. */
const BOOKS: readonly (readonly [first: number, label: string])[] = [
  [1, "1"], [13, "2"], [22, "3"], [30, "4"], [42, "5"], [53, "6"], [63, "7"], [70, "8"], [75, "9"], [81, "10"],
  [84, "11–13"], [89, "14"], [93, "15"], [96, "16"], [101, "17–18"], [110, "19"], [118, "20"],
];
const GROUPS = BOOKS.map(([, label]) => `Letters, ${label.includes("–") ? "Books" : "Book"} ${label}`);

/** Each letter: Gummere's title for it, and a summary. */
const TITLES: readonly (readonly [english: string, summary: string])[] = [
  ["On saving time", "Time is the one thing truly ours, and we let it be taken, stolen or slip away: hold every " +
    "hour, and do not live for tomorrow."],
  ["On discursiveness in reading", "Read a few authors thoroughly rather than many in passing; each day take one " +
    "thought to digest. Epicurus: contented poverty is honourable."],
  ["On true and false friendship", "Judge a man before you make him a friend, then trust him as yourself; neither " +
    "restlessness nor idleness is the life of quiet."],
  ["On the terrors of death", "Keep on in philosophy: no one fears death who has learned not to cling to life, and " +
    "nature asks only for what is enough."],
  ["On the philosopher’s mean", "A philosopher should not court notice by a rough and strange way of life; live by " +
    "nature, and set hope and fear aside together."],
  ["On sharing knowledge", "Seneca feels himself changed and wants to share what he learns; living with a good man " +
    "teaches more than precepts."],
  ["On crowds", "Avoid the crowd and its shows: Seneca comes home from the midday games crueller. Withdraw into " +
    "yourself, and live among those who will improve you."],
  ["On the philosopher’s seclusion", "Seneca has withdrawn to write for those who come after; the body needs only " +
    "what health requires, and true freedom is service of philosophy."],
  ["On philosophy and friendship", "The wise man is sufficient to himself and yet wants friends, not for his need " +
    "but to have someone to befriend."],
  ["On living to oneself", "Shun company and live with yourself; pray for a good mind, and live with men as though " +
    "God saw you."],
  ["On the blush of modesty", "A blush is nature, which wisdom cannot remove; choose a good man to keep before your " +
    "eyes as a witness and guide."],
  ["On old age", "Seneca’s country house and old slave show him his age; old age has its pleasures, and every day " +
    "should be lived as a whole life."],
  ["On groundless fears", "We suffer more in imagination than in reality: examine what you fear, and do not suffer " +
    "before the time."],
  ["On the reasons for withdrawing from the world", "Care for the body without being its slave; avoid what provokes " +
    "the powerful, and let philosophy, practised quietly, be your refuge."],
  ["On brawn and brains", "Exercise the mind more than the body: short, easy exercise, and voice and reading rather " +
    "than athletes’ training."],
  ["On philosophy, the guide of life", "Philosophy shapes the soul and orders life; live by nature, not by opinion, " +
    "whose wants have no end."],
  ["On philosophy and riches", "Do not wait for wealth before turning to philosophy: poverty is unburdened, and " +
    "philosophy asks only for what nature needs."],
  ["On festivals and fasting", "During the Saturnalia, keep the feast without excess, and practise poverty for a " +
    "few days so as not to fear it."],
  ["On worldliness and retirement", "Leave public office while you can, before it holds you; choose your companions " +
    "for dinner before your food."],
  ["On practising what you preach", "Let your deeds match your words and your life be consistent; poverty borne " +
    "willingly makes one free."],
  ["On the renown which my writings will bring you", "Seneca’s letters will make Lucilius remembered, as Epicurus " +
    "made Idomeneus; the garden’s gate promises pleasure, but plain fare."],
  ["On the futility of half-way measures", "Withdraw from business when the right moment comes: loosen the knot if " +
    "you can, cut it if you must, and leave its rewards behind."],
  ["On the true joy which comes from philosophy", "Real joy is a serious thing that comes from within, from virtue; " +
    "most men are always beginning to live."],
  ["On despising death", "Facing a lawsuit, Lucilius should rehearse the worst; examples of those who met death " +
    "bravely, and death as no evil."],
  ["On reformation", "Two friends need different treatment, but both may be reformed; live simply, as if Epicurus " +
    "watched you, and withdraw into yourself when you must be in a crowd."],
  ["On old age and death", "Seneca’s mind is vigorous though his body is old; death will test what he has learned, " +
    "so rehearse it daily."],
  ["On the good which abides", "Seneca, still sick in vices himself, counsels as a fellow patient; only virtue " +
    "gives lasting joy, and wisdom cannot be bought like Calvisius’s learned slaves."],
  ["On travel as a cure for discontent", "Travel cannot cure a troubled mind, for you take yourself along; change " +
    "your soul, not your sky."],
  ["On the critical condition of Marcellinus", "Whether to rebuke the wayward Marcellinus; Seneca will try, though " +
    "philosophy should not be offered to the unwilling. Shun popular applause."],
  ["On conquering the conqueror", "Old Aufidius Bassus, sinking cheerfully toward death, shows how reason overcomes " +
    "the fear of it."],
  ["On siren songs", "Stop your ears even to the prayers of those who love you; seek not wealth or rank but virtue " +
    "and a steadfast soul."],
  ["On progress", "Hurry to complete your life before death comes; Seneca prays that Lucilius may master himself " +
    "and have a mind content with itself."],
  ["On the futility of learning maxims", "Stoic writings are full of fine sayings, but Lucilius should study whole " +
    "works and speak for himself rather than repeat maxims."],
  ["On a promising pupil", "Lucilius has been Seneca’s work, and is now running of his own accord; a good man’s " +
    "words and deeds agree."],
  ["On the friendship of kindred minds", "Only a good man can be a true friend: Seneca urges Lucilius to perfect " +
    "himself so that their friendship may be complete."],
  ["On the value of retirement", "A friend who has withdrawn from public life should be encouraged, not pitied; let " +
    "him learn to despise death."],
  ["On allegiance to virtue", "Philosophy is a soldier’s oath: to endure, and to be free by submitting to reason."],
  ["On quiet conversation", "Quiet talk does the most good, as seeds sown little by little grow; few words, well " +
    "chosen."],
  ["On noble aspirations", "Seneca promises Lucilius an outline of philosophy; a noble soul strives for great " +
    "things, while too much prosperity makes men slaves to pleasure."],
  ["On the proper style for a philosopher’s discourse", "A philosopher should speak slowly and plainly, not in the " +
    "headlong torrent of the orator Serapio."],
  ["On the god within us", "A holy spirit dwells in us; praise a man for what is his own, the reason in him, not " +
    "his possessions."],
  ["On values", "A good man is as rare as the phoenix; most men’s virtues are untried, and what we desire costs us " +
    "more than we think."],
  ["On the relativity of fame", "A man stands out where his neighbours are small; live so that you have nothing to " +
    "hide."],
  ["On philosophy and pedigrees", "Philosophy looks at no man’s ancestry: a noble soul is open to all, and every " +
    "family springs from slaves and kings."],
  ["On sophistical argumentation", "Do not waste time on verbal puzzles; philosophy should teach us to tell good " +
    "from evil."],
  ["On a new book by Lucilius", "Seneca has read Lucilius’s new book at a sitting and praises it; a fuller " +
    "judgement must wait."],
  ["On master and slave", "Slaves are men and fellow slaves: treat them kindly, eat with them, and judge them by " +
    "character, not station."],
  ["On quibbling as unworthy of the philosopher", "A friend’s interests are one’s own; philosophy should help the " +
    "suffering, not play with syllogisms about mice and syllables."],
  ["On the shortness of life", "Revisiting Campania reminds Seneca of his friend and of how brief life is; there is " +
    "no time for trivial learning."],
  ["On our blindness and its cure", "Like the blind Harpaste who thinks the house is dark, we put our faults " +
    "outside ourselves; the mind can still be reformed."],
  ["On Baiae and morals", "Baiae is a resort of vice; a wise man chooses a place that suits good morals, and must " +
    "be hardened, not softened."],
  ["On choosing our teachers", "Some reach wisdom alone, some need a guide, some must be driven; choose teachers by " +
    "their lives, not by the crowd’s applause."],
  ["On the faults of the spirit", "Seasick on a short voyage, Seneca reflects that the soul’s diseases are hidden " +
    "from the sick; philosophy wakes us to them."],
  ["On asthma and death", "An attack of asthma, ‘rehearsing death’, teaches Seneca that death is only the not-being " +
    "we knew before birth."],
  ["On Vatia’s villa", "At the villa of Vatia, famous only for his idleness, Seneca reflects that leisure is not " +
    "hiding; friends can be present in mind."],
  ["On quiet and study", "Living over a bathhouse, Seneca finds that noise cannot disturb a mind at peace with " +
    "itself."],
  ["On the trials of travel", "In the dark tunnel near Naples Seneca feels a start he cannot help: such reactions " +
    "are nature, not fear, and no weight can crush the soul."],
  ["On being", "Plato’s six kinds of being and the flux of visible things; then frugal living, and when it is right " +
    "to leave life."],
  ["On pleasure and joy", "Joy belongs to the wise man alone; Lucilius’s style is praised, and he is urged to work " +
    "at virtue."],
  ["On harmful prayers", "Our families pray for what harms us; nature needs little, and only a life useful to " +
    "others is truly lived."],
  ["On meeting death cheerfully", "Seneca lives each day as though it completed his life, and prepares to meet " +
    "death willingly before it comes."],
  ["On good company", "Seneca is never idle: he spends his time with the best men of all ages, and has learned to " +
    "want little."],
  ["On grief for lost friends", "Grieve for Flaccus with measure and take pleasure in his memory; Seneca owns that " +
    "he wept too much for Serenus."],
  ["On the philosopher’s task", "Reading Quintus Sextius fires Seneca; the wise of the past are to be honoured as " +
    "teachers, and their work carried on."],
  ["On the first cause", "A discussion of causes, from Aristotle’s four and Plato’s five to the Stoic one cause, " +
    "God, the active reason of the world."],
  ["On various aspects of virtue", "Claranus, frail in body and strong in mind, prompts the argument that all goods " +
    "are equal, whether virtue shows in joy or in suffering."],
  ["On ill-health and endurance of suffering", "Is it a good to be tortured? Not the torture, but enduring it " +
    "bravely is a good to be chosen."],
  ["On wisdom and retirement", "Retire quietly, without advertising it, to examine your own faults: a troubled soul " +
    "is like a diseased body."],
  ["On rest and restlessness", "Frequent journeys unsettle the mind; vices grow while we move about, and must be " +
    "uprooted at rest."],
  ["On the proper time to slip the cable", "Life is not a good in itself but living well; the wise man may choose " +
    "his death, and examples of humble men who did."],
  ["On the supreme good", "The supreme good is the honourable; Cato’s defeat and death show that virtue alone is " +
    "good and all goods are equal."],
  ["On business as the enemy of philosophy", "Philosophy cannot be postponed until business is done; happiness lies " +
    "in a soul that fortune cannot touch."],
  ["On philosophers and kings", "Philosophers are not rebels: they owe gratitude to the ruler who gives them peace, " +
    "and God is within the good man."],
  ["On virtue as a refuge from worldly distractions", "If only the honourable is good, we are safe from fortune; " +
    "whoever counts other things goods is at their mercy."],
  ["On the diseases of the soul", "A philosopher’s style should be plain, like a letter; the soul’s diseases and " +
    "passions, and the stages of progress."],
  ["On learning wisdom in old age", "Seneca, old, still goes to the philosophers’ lectures; man’s own good is " +
    "reason, and the good man would die for honour."],
  ["On taking one’s own life", "The Alexandrian fleet arrives; Marcellinus’s calm suicide; life is not long or " +
    "short, but well or ill lived."],
  ["On the healing power of the mind", "Seneca’s youthful illness and the study that saved him: the mind can " +
    "despise pain and disease."],
  ["On the rewards of scientific discovery", "Seneca asks Lucilius about Charybdis and Etna and urges him to write " +
    "on the mountain; there is always more to find, and fame follows virtue like a shadow."],
  ["On worldly deceptions", "While the crowd watches a boxing match, Seneca thinks how men train the body and not " +
    "the soul; the rich are like actors in masks."],
  ["On benefits", "Go on giving despite ingratitude, and weigh a benefactor’s later injuries generously; gratitude " +
    "is its own reward."],
  ["On the natural fear of death", "Death is not an evil yet nature makes us fear it; the soul must be trained, not " +
    "reasoned with in syllogisms."],
  ["On drunkenness", "Seneca recounts his day, a run with his slave Pharius and a bath barely warm; Zeno’s " +
    "syllogism is weak, but drunkenness is voluntary madness."],
  ["On gathering ideas", "Read and write by turns, as bees make honey from many flowers: digest what you read until " +
    "it is your own."],
  ["On some vain syllogisms", "The Peripatetics’ measured emotions and the Stoic proofs that virtue suffices for " +
    "happiness; the pilot’s art and fortune."],
  ["On Scipio’s villa", "At Scipio Africanus’s villa, its small dark bath shames our luxury; a lesson on " +
    "transplanting olive trees."],
  ["Some arguments in favour of the simple life", "Seneca travels with Maximus in a farmer’s cart and is ashamed to " +
    "be seen in it; syllogisms show that riches are not goods."],
  ["On liberal and vocational studies", "The liberal arts do not make men good; only philosophy, the study of " +
    "virtue, is truly liberal."],
  ["On the parts of philosophy", "Philosophy and wisdom distinguished, and the divisions of philosophy into moral, " +
    "natural and logical."],
  ["On the part played by philosophy in the progress of man", "Against Posidonius, Seneca denies that philosophers " +
    "invented the crafts; it teaches virtue, and the golden age was innocence, not wisdom."],
  ["On the lesson to be drawn from the burning of Lyons", "A single night destroyed Lugdunum: foresee every " +
    "disaster, and accept that all things perish."],
  ["On the happy life", "Happiness consists in reason made perfect; the body and its goods add nothing to it."],
  ["On the quality, as contrasted with the length, of life", "Metronax died young: a life is long if it is full, " +
    "and a short life well lived is complete."],
  ["On the value of advice", "Against Aristo, precepts are useful as well as doctrines; advice strengthens the mind " +
    "and moves it to action."],
  ["On the usefulness of basic principles", "Precepts need the support of philosophy’s principles: the vices bred " +
    "by luxury are diseases, and Cato and Tubero are examples of virtue."],
  ["On facing hardships", "Do not complain: life is a soldier’s service, and what happens must be willed."],
  ["On the degeneracy of the age", "Vice is not new to our age: the trial of Clodius shows the corruption of " +
    "earlier times, and conscience punishes the guilty."],
  ["On the fickleness of fortune", "Nothing fortune gives is secure: the mind that depends on itself is above her."],
  ["On consolation to the bereaved", "Seneca’s letter to Marullus on the death of his little son: grieve with " +
    "measure, and be grateful for what you had."],
  ["On the writings of Fabianus", "Fabianus’s style is flowing rather than polished, but his mind is great and his " +
    "matter sound."],
  ["On the futility of planning ahead", "Senecio died suddenly amid his plans: live each day as a whole life, and " +
    "do not depend on tomorrow."],
  ["On the intimations of our immortality", "Seneca defends the Stoic view that deserved renown is a good, then " +
    "imagines death as a birth into the soul’s eternal life."],
  ["On the dangers of association with our fellow-men", "Man is the greatest danger to man; withdraw into " +
    "philosophy, but do not flaunt it."],
  ["On care of health and peace of mind", "Fleeing a fever, Seneca leaves Rome for Nomentum against Paulina’s " +
    "wishes and for her sake cares for his life; travel cannot heal the mind, but Socrates and Cato can."],
  ["On facing the world with confidence", "To live safely, give no one cause for greed, envy, hatred or fear; speak " +
    "little and do no wrong. Contempt does least harm, and can even protect."],
  ["On the corporeality of virtue", "The Stoic proof that the good is a body, because it acts; then a rebuke of " +
    "such subtleties."],
  ["On obedience to the universal will", "Lucilius’s slaves have run away: expect such things, and follow the fates " +
    "willingly, with Cleanthes’ prayer."],
  ["On the approaches to philosophy", "How to listen to philosophers; Seneca’s youthful enthusiasm for Attalus, " +
    "Sotion and vegetarianism; read poets for their wisdom."],
  ["On the fellowship of wise men", "Can the wise man help the wise man? Yes, by stirring him to virtue, though he " +
    "is sufficient to himself."],
  ["On true and false riches", "We fear and desire what we only imagine; Attalus learned to despise riches by " +
    "watching a lavish display of them."],
  ["On the vanity of mental gymnastics", "The Latin for sophisms; the true philosopher shows his greatness in his " +
    "life, not his quibbles."],
  ["On reforming hardened sinners", "Lucilius’s friend is set in his vices and loves them; such a man may be past " +
    "reforming."],
  ["On the vitality of the soul and its attributes", "Are the virtues animals? Seneca mocks the Stoic subtlety, and " +
    "turns to what truly matters."],
  ["On style as a mirror of character", "Speech mirrors morals: Maecenas’s effeminate style showed his life, and a " +
    "corrupt age shows in its eloquence."],
  ["On the superficial blessings", "Do not fuss over style; the soul of a good man, if we could see it, would amaze " +
    "us; wealth makes nothing good."],
  ["On self-control", "Against the Peripatetics, the passions are to be uprooted, not moderated; it is easier to " +
    "keep them out than restrain them."],
  ["On real ethics as superior to syllogistic subtleties", "Is wisdom a good while being wise is not? Seneca weighs " +
    "the Stoic distinction and calls for teaching that helps us live."],
  ["On the vanity of place-seeking", "Seneca rejects the pursuit of office, contrasting Cato with Vatinius; the " +
    "good is the honourable, in full accord with nature."],
  ["On nature as our best provider", "Whoever desires nothing is rich: nature asks for bread and water and shelter " +
    "from the cold, while ambition, like Alexander’s, is never satisfied."],
  ["More about virtue", "How we came to know the good and the honourable: from examples of noble deeds, as of " +
    "Fabricius and Horatius."],
  ["On instinct in animals", "Every animal is aware of its own constitution and cares for itself from birth, " +
    "without being taught."],
  ["On darkness as a veil for wickedness", "Those who turn night into day live against nature; luxury seeks to be " +
    "seen to be perverse."],
  ["On the conflict between pleasure and virtue", "Arriving late at his Alban villa, Seneca finds that a hungry " +
    "man’s bread is good; beware the voices that praise pleasure."],
  ["On the true good as attained by reason", "The good is judged by reason, not by the senses; animals and infants " +
    "cannot have it, for it is perfected reason."],
];

/** The letters, numbered 1–124, with their site slugs. */
export const LETTERS = TITLES.map((_, i) => ({ n: i + 1, slug: `epistula-${i + 1}` }));

const book = (n: number): number => BOOKS.findLastIndex(([first]) => first <= n);

export const seneca: Collection = {
  info: {
    id: "seneca", title: "Seneca", subtitle: "L. Annaeus Seneca · Epistulae Morales ad Lucilium",
    notes: {
      credit: "Gummere’s note to his translation (Loeb, 1917–1925), via English Wikisource.",
      introLabel: "Introduction",
    },
    group: "Prose",
  },
  credits: "Seneca: Richard M. Gummere’s Latin and English of the letters to Lucilius (Loeb, 1917–1925), the Latin via " +
    "the Perseus Digital Library and the English via English Wikisource.",
  groups: GROUPS,
  works: TITLES.map(([english, summary], i): WorkInfo => ({
    slug: LETTERS[i]!.slug,
    abbr: `Sen. Ep. ${i + 1}`,
    title: `Epistula ${i + 1}`,
    english,
    summary,
    collection: "seneca",
    group: GROUPS[book(i + 1)]!,
    levels: [{ name: "Section" }],
    paragraphMarks: true,
    sources: {
      la: "R. M. Gummere (Loeb, 1917–1925); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "R. M. Gummere (Loeb, 1917–1925)",
    },
  })),
};
