// Corpus-specific philosophical and technical glossary for Bogdanov's Empiriomonism: covers Bogdanov/Avenarius
// coinages and technical compounds that Wiktionary omits or only glosses generically (e.g. эмпириомонизм,
// иннервационный, жизнеразность, подстановка, психофизический). Tektology's coinages come from the term base
// (lib/termbase.ts), so that the word panel gives the same renderings as the translation.
import type { GlossaryItem } from "../../../../../scripts/core/glossary";
import { TERMS } from "./termbase";

const ITEMS: readonly GlossaryItem[] = [
  {
    head: "эмпириомони́зм",
    pos: "noun",
    gloss: "empiriomonism: Bogdanov’s philosophical synthesis unifying physical and psychical experience as differing levels of socially organized experience",
  },
  {
    head: "эмпириокритици́зм",
    pos: "noun",
    gloss: "empiriocriticism: the critical positivism of Ernst Mach and Richard Avenarius analyzing cognition from the standpoint of pure experience",
  },
  {
    head: "иннервацио́нный",
    pos: "adjective",
    gloss: "innervational: relating to nerve-impulse / efferent motor sensations (a key term in late-19th-century psychophysiology and Simmel’s theory of will)",
  },
  {
    head: "психофизи́ческий",
    pos: "adjective",
    gloss: "psychophysical: belonging jointly to both the psychical and physical series of experience",
  },
  {
    head: "психоэнерге́тика",
    pos: "noun",
    gloss: "psychoenergetics: Bogdanov’s energetic analysis of nervous/psychical processes in terms of assimilation and expenditure of energy",
  },
  {
    head: "жизнера́зность",
    pos: "noun",
    gloss: "vital-differential (calque of Avenarius’s Vitaldifferenz): a disturbance of dynamic equilibrium in the central nervous system driving adaptation",
  },
  {
    head: "жизнеравнове́сие",
    pos: "noun",
    gloss: "vital equilibrium: dynamic balance between energy assimilation and expenditure in an organism or psyche",
  },
  {
    head: "подстано́вка",
    pos: "noun",
    gloss: "substitution: Bogdanov’s methodological principle of substituting psychical or lower-order organized complexes beneath physical phenomena to establish monistic continuity",
  },
  {
    head: "экономиза́ция",
    pos: "noun",
    gloss: "economization: Mach and Avenarius’s principle of the “economy of thought” (minimizing expenditure of time and energy in systematizing experience)",
  },
  {
    head: "психи́чность",
    pos: "noun",
    gloss: "psychicality, psychical character: the quality of belonging exclusively to the dependent (psychical) series of experience",
  },
  {
    head: "интрое́кция",
    pos: "noun",
    gloss: "introjection: Avenarius’s term for the philosophical error of projecting perceptual experience “inside” the subject’s head as an inner double of the outer world",
  },
  {
    head: "то́жество",
    pos: "noun",
    gloss: "identity, sameness (19th/early-20th-century spelling of то́ждество)",
  },
  {
    head: "тоже́ственный",
    pos: "adjective",
    gloss: "identical, the very same (19th/early-20th-century spelling of тожде́ственный)",
  },
  {
    head: "сантани́н",
    pos: "noun",
    gloss: "santonin (alternate spelling of сантони́н): an anthelmintic drug famous in 19th-century physiology for inducing temporary yellow-green color vision (xanthopsia)",
  },
  {
    head: "жизнера́зностный",
    pos: "adjective",
    gloss: "vital-differential (adjective): relating to Avenarius’s Vitaldifferenz",
  },
  {
    head: "некрити́ческий",
    pos: "adjective",
    gloss: "uncritical, pre-critical (in Bogdanov’s contrast between ordinary uncritical cognition and scientific critical cognition)",
  },
  {
    head: "социа́льно-трудово́й",
    pos: "adjective",
    gloss: "social-labor, socio-labor: pertaining to collective human labor as the organizing basis of cognition",
  },
  {
    head: "социа́льно-генети́ческий",
    pos: "adjective",
    gloss: "socio-genetic: tracing the origin and development of thought and language to social life",
  },
  {
    head: "крити́чески-эволюцио́нный",
    pos: "adjective",
    gloss: "critical-evolutionary: combining philosophical criticism of experience with an evolutionary/adaptive view of cognition",
  },
  {
    head: "специа́льно-психи́ческий",
    pos: "adjective",
    gloss: "specifically psychical: belonging exclusively to the psychical series (emotions, volitions, and the “I”)",
  },
  {
    head: "элеме́нт-ощуще́ние",
    pos: "noun",
    gloss: "element-sensation: Mach’s neutral basic constituent of experience, called an “element” in physical complexes and a “sensation” in psychological analysis",
  },
  {
    head: "фетиши́ст",
    pos: "noun",
    gloss: "fetishist: in early anthropology and Bogdanov’s usage, a believer in spirits/fetishes conceived as quasi-physical bodies",
  },
  {
    head: "такти́льный",
    pos: "adjective",
    gloss: "tactile, relating to the sense of touch (in Bogdanov, the tactile series of elements — pressure, resistance, shape, temperature)",
  },
  {
    head: "параллели́зм",
    pos: "noun",
    gloss: "parallelism: the lawful correspondence of changes across heterogeneous sensory series (visual, tactile, acoustic) that grounds the unity of a body",
  },
  {
    head: "ощу́пывание",
    pos: "noun",
    gloss: "palpation, feeling/handling by touch (verbal noun from ощу́пывать)",
  },
  {
    head: "среда́",
    pos: "noun",
    gloss: "environment; medium (in Tektology, the totality of external complexes and activities surrounding a complex, or a physical/biological medium)",
  },
  {
    head: "сли́тный",
    pos: "adjective",
    gloss: "compact (in Tektology): having few points of contact with the environment, as opposed to a rosary structure",
  },
  {
    head: "тектологи́ческий",
    pos: "adjective",
    gloss: "tektological: pertaining to tektology, Bogdanov’s universal organizational science",
  },
  {
    head: "тектологи́чески",
    pos: "adverb",
    gloss: "tektologically: from the standpoint of tektology",
  },
  {
    head: "конъюгацио́нный",
    pos: "adjective",
    gloss: "conjugational: pertaining to conjugation, the joining of complexes or their activities",
  },
  {
    head: "конъюги́ровать",
    pos: "verb",
    gloss: "to conjugate: to join complexes or their activities together",
  },
  {
    head: "дезорганиза́ция",
    pos: "noun",
    gloss: "disorganization: the breaking or weakening of organizational connections in a complex",
  },
  {
    head: "дезорганизова́ть",
    pos: "verb",
    gloss: "to disorganize: to break or weaken the organizational connections of a complex",
  },
  {
    head: "дезорганизацио́нный",
    pos: "adjective",
    gloss: "disorganizational: tending to break or weaken organizational connections",
  },
  {
    head: "эгресси́вный",
    pos: "adjective",
    gloss: "egressive: organized by egression, around a central leading complex",
  },
  {
    head: "ингресси́вный",
    pos: "adjective",
    gloss: "ingressive: joined by ingression, through an intermediate linkage",
  },
  {
    head: "дегресси́вный",
    pos: "adjective",
    gloss: "degressive: organized by degression, through a stabilizing skeletal form",
  },
  {
    head: "дезингресси́вный",
    pos: "adjective",
    gloss: "disingressive: pertaining to disingression, the mutual cancelling of opposed activities at a boundary",
  },
];

export const GLOSSARY: readonly GlossaryItem[] = [...ITEMS, ...TERMS.flatMap((t) => (t.glossary ? [t.glossary] : []))];
