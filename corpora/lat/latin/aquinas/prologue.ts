import type { Passage } from "./edition";

export const LATIN_PROLOGUE = "https://www.corpusthomisticum.org/sth0000.html";
export const ENGLISH_PROLOGUE = "https://github.com/GITenberg/Summa-Theologica-Part-I--Prima-Pars-From-the-Complete-American-Edition_17611/blob/f7dc754e30b251bb719e003b7effbd2aefadbf7b/17611.txt";

// The mirror omits the prologue. Latin from Corpus Thomisticum (Leonine text), and English from
// Project Gutenberg 17611, divided where its final paragraph begins.
export const PROLOGUE: readonly Passage[] = [
  { id: "0.0.0", kind: "head", la: "Prooemium", en: "Prologue" },
  { id: "0.0.1", kind: "prose",
    la: "Quia Catholicae veritatis doctor non solum provectos debet instruere, sed ad eum pertinet etiam incipientes erudire, secundum illud apostoli I ad Corinth. III, tanquam parvulis in Christo, lac vobis potum dedi, non escam; propositum nostrae intentionis in hoc opere est, ea quae ad Christianam religionem pertinent, eo modo tradere, secundum quod congruit ad eruditionem incipientium. Consideravimus namque huius doctrinae novitios, in his quae a diversis conscripta sunt, plurimum impediri, partim quidem propter multiplicationem inutilium quaestionum, articulorum et argumentorum; partim etiam quia ea quae sunt necessaria talibus ad sciendum, non traduntur secundum ordinem disciplinae, sed secundum quod requirebat librorum expositio, vel secundum quod se praebebat occasio disputandi; partim quidem quia eorundem frequens repetitio et fastidium et confusionem generabat in animis auditorum.",
    en: "Because the Master of Catholic Truth ought not only to teach the proficient, but also to instruct beginners (according to the Apostle: As Unto Little Ones in Christ, I Gave You Milk to Drink, Not Meat—1 Cor. iii. 1, 2)—we purpose in this book to treat of whatever belongs to the Christian Religion, in such a way as may tend to the instruction of beginners. We have considered that students in this Science have not seldom been hampered by what they have found written by other authors, partly on account of the multiplication of useless questions, articles, and arguments; partly also because those things that are needful for them to know are not taught according to the order of the subject-matter, but according as the plan of the book might require, or the occasion of the argument offer; partly, too, because frequent repetition brought weariness and confusion to the minds of the readers." },
  { id: "0.0.2", kind: "prose",
    la: "Haec igitur et alia huiusmodi evitare studentes, tentabimus, cum confidentia divini auxilii, ea quae ad sacram doctrinam pertinent, breviter ac dilucide prosequi, secundum quod materia patietur.",
    en: "Endeavoring to avoid these and other like faults, we shall try, by God's help, to set forth whatever is included in this Sacred Science as briefly and clearly as the matter itself may allow." },
];
