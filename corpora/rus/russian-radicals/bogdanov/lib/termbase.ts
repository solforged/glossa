// The locked English renderings of Bogdanov's terms, fixed for a whole work before its chapters are drafted.
//
// Tektology: where they exist, the renderings follow the two English translations the secondary literature cites:
// Peter Dudley's edition of Book 1 (Centre for Systems Studies, Hull, 1996), and George Gorelik's abridged *Essays in
// Tektology* (Intersystems, 1980; 2nd ed. 1984), which reaches the Book 2 concepts. Where they differ, the choice is
// noted.
//
// Empiriomonism: where they can be checked, the renderings follow David G. Rowley's complete English translation
// (*Empiriomonism: Essays in Philosophy, Books 1–3*, Brill, 2019), whose chapter and part titles name the book's main
// terms (“The Realm of Experiences”, “Psychical Selection”, “Two Theories of the Vital-Differential”). The terms
// Bogdanov carries over into Tektology (selection, equilibrium, assimilation, organizedness) keep Tektology's renderings.
//
// scripts/audit-translations.ts reads the table: a paragraph of a work in the term's scope whose Russian matches `ru`
// must have English that matches `en`, unless the paragraph is listed in `except` (with the reason in a comment). Terms
// with a `glossary` entry also appear in the word panel (lib/glossary.ts), and every term is listed on the Sources page.

/** The works a term governs. */
export type TermScope = "tektology" | "empiriomonism";

export interface Term {
  /** The term as the Sources page lists it. */
  term: string;
  /** Matches the term in the Russian text (stems, so that every case form matches). */
  ru: RegExp;
  /** Matches the locked rendering in the English. */
  en: RegExp;
  /** The rendering as the Sources page lists it. */
  rendering: string;
  /**
   * Tektology: "Dudley", "Gorelik", "both" (the two agree), or "this reader" for a term neither translation renders.
   * Empiriomonism: "Rowley", or "this reader" where his rendering is not known.
   */
  source: "Dudley" | "Gorelik" | "both" | "Rowley" | "this reader";
  /** The works the term governs: Tektology unless it says otherwise. */
  scope?: "empiriomonism" | "both";
  /** Why the rendering was chosen, where the translations disagree or the word also has an ordinary sense. */
  note?: string;
  /** A word-panel entry for a single-word coinage: stressed headword, part of speech, gloss. */
  glossary?: { head: string; pos: string; gloss: string };
  /** Paragraphs ("tektology-1:42", "ideal-poznaniya:12") whose English may render the term otherwise. */
  except?: readonly string[];
}

// `(?<!\p{L})` stands for a word start: JavaScript's \b does not know Cyrillic.
export const TERMS: readonly Term[] = [
  {
    ru: /(?<!\p{L})тектолог/iu, en: /tektolog/i, term: "тектология, тектологический", rendering: "tektology, tektological", source: "both",
    glossary: { head: "тектоло́гия", pos: "noun", gloss: "tektology: Bogdanov’s universal organizational science (Greek τέκτων, “builder”), the study of the organizational forms and methods common to nature, labor and thought" },
  },
  {
    ru: /(?<!\p{L})тектологическ\p{L}* точк\p{L}* зрени/iu, en: /tektological (point of view|standpoint)/i,
    term: "тектологическая точка зрения", rendering: "tektological point of view", source: "both",
  },
  {
    ru: /(?<!\p{L})всеобщ\p{L}* организационн\p{L}* наук/iu, en: /universal organizational science/i,
    term: "всеобщая организационная наука", rendering: "universal organizational science", source: "both",
  },
  {
    ru: /(?<!\p{L})народн\p{L}* тектолог/iu, en: /folk tektology/i, term: "народная тектология", rendering: "folk tektology", source: "Dudley",
    note: "Gorelik has “popular tektology”.",
  },
  {
    ru: /(?<!\p{L})организационн/iu, en: /organizational/i, term: "организационный", rendering: "organizational", source: "both",
    note: "Always the adjective, never “organizing” or “of organization”, so that Bogdanov’s key word stays visible.",
  },
  {
    ru: /(?<!\p{L})организационн\p{L}* точк\p{L}* зрени/iu, en: /organizational point of view/i,
    term: "организационная точка зрения", rendering: "organizational point of view", source: "both",
  },
  {
    ru: /(?<!\p{L})организационн\p{L}* опыт/iu, en: /organizational experience/i,
    term: "организационный опыт", rendering: "organizational experience", source: "both",
  },
  {
    ru: /(?<!\p{L})организованност/iu, en: /organizedness/i, term: "организованность", rendering: "organizedness", source: "Dudley", scope: "both",
    glossary: { head: "организо́ванность", pos: "noun", gloss: "organizedness: the degree to which a whole is more than the sum of its parts (Bogdanov’s measure of organization)" },
  },
  {
    ru: /(?<!\p{L})дезорганизованност/iu, en: /disorganizedness/i, term: "дезорганизованность", rendering: "disorganizedness", source: "Dudley",
    glossary: { head: "дезорганизо́ванность", pos: "noun", gloss: "disorganizedness: the state of a whole that is less than the sum of its parts" },
  },
  {
    ru: /(?<!\p{L})комплекс/iu, en: /complex/i, term: "комплекс", rendering: "complex", source: "both", scope: "both",
    glossary: { head: "ко́мплекс", pos: "noun", gloss: "complex (in Tektology): any organized whole or combination of elements, activities and resistances" },
  },
  {
    ru: /(?<!\p{L})нейтральн\p{L}* комплекс/iu, en: /neutral complex/i, term: "нейтральный комплекс", rendering: "neutral complex", source: "both",
  },
  {
    ru: /(?<!\p{L})активност/iu, en: /activit/i, term: "активность", rendering: "activity, activities", source: "both",
  },
  {
    ru: /(?<!\p{L})сопротивлен/iu, en: /resist/i, term: "сопротивление", rendering: "resistance", source: "both",
  },
  {
    ru: /(?<!\p{L})активност\p{L}*-сопротивлен/iu, en: /activit(y|ies)-resistances?/i,
    term: "активности-сопротивления", rendering: "activities-resistances", source: "both",
  },
  {
    ru: /(?<!\p{L})конъюгац/iu, en: /conjugat/i, term: "конъюгация", rendering: "conjugation", source: "both",
    glossary: { head: "конъюга́ция", pos: "noun", gloss: "conjugation (Bogdanov’s term, from biology): any joining of complexes or of their activities, the basic formative process" },
  },
  {
    ru: /(?<!\p{L})цепн\p{L}* связ/iu, en: /chain connection/i, term: "цепная связь", rendering: "chain connection", source: "Dudley",
    note: "Dudley’s “chain connexion” in modern spelling; Gorelik has “chain linkage”.",
  },
  {
    ru: /(?<!\p{L})связк/iu, en: /linkage/i, term: "связка", rendering: "linkage", source: "both",
    note: "The elements common to complexes in a chain connection. Where the word has its ordinary sense (“bundle”, “ligament”), the paragraph is exempted.",
    glossary: { head: "свя́зка", pos: "noun", gloss: "linkage (in Tektology): the elements common to two complexes, through which they are joined in a chain connection" },
    // Tekt. 6.98: «голосовые связки», the vocal cords.
    except: ["tektology-6:98"],
  },
  {
    ru: /(?<!\p{L})ингресс/iu, en: /(?<!dis)ingress/i, term: "ингрессия", rendering: "ingression", source: "both",
    glossary: { head: "ингре́ссия", pos: "noun", gloss: "ingression: the joining of complexes through an intermediate complex, the linkage, that enters into both" },
  },
  {
    ru: /(?<!\p{L})дезингресс/iu, en: /disingress/i, term: "дезингрессия", rendering: "disingression", source: "both",
    glossary: { head: "дезингре́ссия", pos: "noun", gloss: "disingression: the mutual cancelling of opposed activities at a boundary, which separates complexes" },
  },
  {
    ru: /(?<!(?:по|в) )(?<!\p{L})отдельност/iu, en: /separateness/i, term: "отдельность", rendering: "separateness", source: "both",
    note: "The idioms по отдельности, в отдельности (“separately”, “individually”) do not count.",
    glossary: { head: "отде́льность", pos: "noun", gloss: "separateness (in Tektology): the isolation of a complex from its environment, maintained by disingressions at its boundary" },
  },
  {
    ru: /(?<!\p{L})пограничн\p{L}* област/iu, en: /boundary (area|region)/i, term: "пограничная область", rendering: "boundary area", source: "Dudley",
  },
  {
    ru: /(?<!\p{L})формующ\p{L}* механизм|(?<!\p{L})формирующ\p{L}* механизм/iu, en: /formative mechanism/i,
    term: "формирующий (формующий) механизм", rendering: "formative mechanism", source: "Dudley", note: "Gorelik has “formulating mechanism”.",
  },
  {
    ru: /(?<!\p{L})регулирующ\p{L}* механизм/iu, en: /regulat\w* mechanism/i,
    term: "регулирующий механизм", rendering: "regulative mechanism", source: "Dudley",
  },
  {
    ru: /(?<!\p{L})подбор/iu, en: /select/i, term: "подбор", rendering: "selection", source: "both", scope: "both",
    glossary: { head: "подбо́р", pos: "noun", gloss: "selection (in Tektology): the regulative mechanism by which an environment preserves or destroys forms; positive selection increases a complex’s activities, negative selection reduces them" },
  },
  {
    ru: /(?<!\p{L})консервативн\p{L}* подбор/iu, en: /conservative selection/i, term: "консервативный подбор", rendering: "conservative selection", source: "both", scope: "both",
  },
  {
    ru: /(?<!\p{L})прогрессивн\p{L}* подбор/iu, en: /progressive selection/i, term: "прогрессивный подбор", rendering: "progressive selection", source: "both", scope: "both",
  },
  {
    ru: /(?<!\p{L})положительн\p{L}* подбор/iu, en: /positive selection/i, term: "положительный подбор", rendering: "positive selection", source: "both", scope: "both",
  },
  {
    ru: /(?<!\p{L})отрицательн\p{L}* подбор/iu, en: /negative selection/i, term: "отрицательный подбор", rendering: "negative selection", source: "both", scope: "both",
  },
  {
    ru: /(?<!\p{L})равновеси/iu, en: /equilibri/i, term: "равновесие", rendering: "equilibrium", source: "both", scope: "both",
    note: "Never “balance”, which would hide the physical model.",
  },
  {
    ru: /(?<!\p{L})подвижн\p{L}* равновеси/iu, en: /dynamic equilibri/i, term: "подвижное равновесие", rendering: "dynamic equilibrium", source: "both", scope: "both",
  },
  {
    // The noun only: «системное равновесие» is "systemic equilibrium".
    ru: /(?<!\p{L})систем(?!н)\p{L}* равновеси/iu, en: /systems? of equilibri/i, term: "система равновесия", rendering: "system of equilibrium", source: "both",
  },
  {
    ru: /(?<!\p{L})бирегулятор/iu, en: /biregulat/i, term: "бирегулятор", rendering: "biregulator", source: "Gorelik",
    glossary: { head: "бирегуля́тор", pos: "noun", gloss: "biregulator: a pair of complexes each of which regulates the other (Bogdanov’s anticipation of feedback)" },
  },
  {
    // Not «закон наименьшего действия», the physicists' law of least action (Tekt. 7).
    ru: /(?<!\p{L})закон\p{L}* наименьш(?!\p{L}* действ)/iu, en: /law of the minimum/i, term: "закон наименьших", rendering: "law of the minimum", source: "Gorelik",
    note: "Gorelik’s rendering, the name of Liebig’s law it generalizes; Dudley has the literal “law of the leasts”.",
  },
  {
    ru: /(?<!\p{L})закон\p{L}* относительн\p{L}* сопротивлен/iu, en: /law of relative resistances/i,
    term: "закон относительных сопротивлений", rendering: "law of relative resistances", source: "both",
  },
  {
    ru: /(?<!\p{L})ч[её]точн/iu, en: /rosary/i, term: "чёточная (структура)", rendering: "rosary (structure)", source: "Dudley",
    note: "Like a string of beads, alternately narrow and wide; Gorelik’s “diffused” loses the image.",
    glossary: { head: "чёточный", pos: "adjective", gloss: "rosary-like, beaded (Bogdanov’s term for a structure of alternate narrowings and widenings, with many points of contact)" },
  },
  {
    ru: /(?<!\p{L})слитн/iu, en: /compact/i, term: "слитная (структура), слитность", rendering: "compact (structure), compactness", source: "Gorelik",
    note: "Dudley has “even”, which the English could not keep apart from the ordinary word.",
    glossary: { head: "сли́тность", pos: "noun", gloss: "compactness (in Tektology): a structure with few points of contact with its environment, the opposite of a rosary structure" },
  },
  {
    ru: /(?<!\p{L})дезассимил/iu, en: /disassimilat/i, term: "дезассимиляция", rendering: "disassimilation", source: "Gorelik",
    note: "Dudley has “de-assimilation”.", scope: "both",
    glossary: { head: "дезассимиля́ция", pos: "noun", gloss: "disassimilation: the loss of activities by a complex to its environment, the opposite of assimilation" },
  },
  {
    ru: /(?<!\p{L})ассимил/iu, en: /assimilat/i, term: "ассимиляция", rendering: "assimilation", source: "both", scope: "both",
  },
  {
    ru: /(?<!\p{L})кризис/iu, en: /cris[ie]s/i, term: "кризис", rendering: "crisis", source: "both",
  },
  {
    ru: /(?<!\p{L})[Кк]ризис\p{L}* «?[СC]»?(?!\p{L})/u, en: /cris[ie]s C\b/, term: "кризис С", rendering: "crisis C", source: "Gorelik",
  },
  {
    ru: /(?<!\p{L})[Кк]ризис\p{L}* «?[ДD]»?(?!\p{L})/u, en: /cris[ie]s D\b/, term: "кризис Д", rendering: "crisis D", source: "Gorelik",
  },
  {
    ru: /(?<!\p{L})дифференциац/iu, en: /differentiat/i, term: "дифференциация", rendering: "differentiation", source: "both",
  },
  {
    ru: /(?<!\p{L})контр-?дифференциац/iu, en: /counter-differentiat/i, term: "контрдифференциация", rendering: "counter-differentiation",
    source: "this reader",
    glossary: { head: "контрдифференциа́ция", pos: "noun", gloss: "counter-differentiation: the reconnection of the diverged parts of a system, which resolves its systemic contradictions" },
  },
  {
    ru: /(?<!\p{L})расхожден/iu, en: /diverg/i, term: "расхождение", rendering: "divergence", source: "both",
    note: "Where the word has its ordinary sense (“discrepancy”), the paragraph is exempted.",
  },
  {
    ru: /(?<!\p{L})системн\p{L}* расхожден/iu, en: /systemic divergence/i, term: "системное расхождение", rendering: "systemic divergence", source: "Gorelik",
  },
  {
    ru: /(?<!\p{L})схожден/iu, en: /converg/i, term: "схождение", rendering: "convergence", source: "both",
    glossary: { head: "схожде́ние", pos: "noun", gloss: "convergence (in Tektology): the drawing together of forms in a similar environment or through counter-differentiation" },
    // Tekt. 6.92: «схождение вниз», the Latin sense of «degressio» (a going down).
    except: ["tektology-6:92"],
  },
  {
    ru: /(?<!\p{L})системн\p{L}* противоречи/iu, en: /systemic contradiction/i, term: "системное противоречие", rendering: "systemic contradiction",
    source: "Gorelik",
  },
  {
    ru: /(?<!\p{L})дополнительн\p{L}* (связ|соотношени|отношени)/iu, en: /complementary/i,
    term: "дополнительная связь, дополнительное соотношение", rendering: "complementary connection, relation", source: "Gorelik",
  },
  {
    // The FB2 prints эгрессия as «агрессия» throughout Book 2; tektology.ts (SOURCE_FIXES) corrects it before parsing.
    ru: /(?<!\p{L})эгресс/iu, en: /egress/i, term: "эгрессия", rendering: "egression", source: "Gorelik",
    glossary: { head: "эгре́ссия", pos: "noun", gloss: "egression: centralist organization, in which one complex of higher organization leads and joins the others" },
  },
  {
    ru: /(?<!\p{L})дегресс/iu, en: /degress/i, term: "дегрессия", rendering: "degression", source: "Gorelik",
    glossary: { head: "дегре́ссия", pos: "noun", gloss: "degression: skeletal organization, in which a lower, more stable complex fixes and protects a higher, more plastic one" },
  },
  {
    ru: /(?<!\p{L})централистическ/iu, en: /centralist/i, term: "централистическая (форма)", rendering: "centralist (form)", source: "both",
    glossary: { head: "централисти́ческий", pos: "adjective", gloss: "centralist: of a form organized by egression, around a leading center" },
  },
  {
    ru: /(?<!\p{L})скелетн/iu, en: /skelet/i, term: "скелетная (форма)", rendering: "skeletal (form)", source: "Gorelik",
    glossary: { head: "скеле́тный", pos: "adjective", gloss: "skeletal (in Tektology): belonging to degression, where a lower, more stable complex fixes and protects a higher, more plastic one" },
  },
  {
    ru: /(?<!\p{L})организационн\p{L}* диалектик/iu, en: /organizational dialectic/i,
    term: "организационная диалектика", rendering: "organizational dialectics", source: "Gorelik",
  },
  {
    ru: /(?<!\p{L})рассуждательств/iu, en: /armchair reasoning/i, term: "рассуждательство", rendering: "armchair reasoning", source: "this reader",
    note: "Bogdanov’s scornful coinage for argument without the methods of the sciences it judges.",
    glossary: { head: "рассужда́тельство", pos: "noun", gloss: "armchair reasoning: Bogdanov’s scornful word for verbal argument without the methods of the sciences it judges" },
  },
  // Empiriomonism.
  {
    ru: /(?<!\p{L})эмпириомони/iu, en: /empiriomoni/i, term: "эмпириомонизм", rendering: "empiriomonism", source: "Rowley", scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})эмпириокрити/iu, en: /empiriocriti/i, term: "эмпириокритицизм", rendering: "empiriocriticism", source: "Rowley",
    scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})монизм|(?<!\p{L})монистич/iu, en: /monis/i, term: "монизм, монистический", rendering: "monism, monist", source: "Rowley",
    scope: "empiriomonism", note: "Rowley’s “The Monist Conception of Life”; “monistic” is the same choice.",
  },
  {
    ru: /(?<!\p{L})энергетик/iu, en: /energetic/i, term: "энергетика", rendering: "energetics", source: "Rowley", scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})психоэнергетик/iu, en: /psychoenergetic/i, term: "психоэнергетика", rendering: "psychoenergetics", source: "Rowley",
    scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})переживани/iu, en: /experienc/i, term: "переживание", rendering: "experience", source: "Rowley", scope: "empiriomonism",
    note: "Rowley’s “The Realm of Experiences”. Опыт is “experience” too: Bogdanov’s переживания are the units of which experience consists.",
    // Emp. 3.1.4: «путем переживания или ранней гибели», survival (outliving).
    except: ["obshchestvennyi-podbor:4"],
  },
  {
    ru: /(?<!\p{L})непосредственн\p{L}* переживани/iu, en: /immediate experienc/i, term: "непосредственное переживание",
    rendering: "immediate experience", source: "this reader", scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})пол(?:е|я|ю|ем|ях|ям|ями)? переживани/iu, en: /fields? of experienc/i, term: "поле переживаний",
    rendering: "field of experiences", source: "this reader", scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})социально[- ]организованн/iu, en: /socially[- ]organi[sz]ed/i, term: "социально-организованный (опыт)",
    rendering: "socially organized (experience)", source: "this reader", scope: "empiriomonism",
    note: "The phrase as English translations of Lenin’s Materialism and Empirio-criticism quote it.",
  },
  {
    ru: /(?<!\p{L})индивидуально[- ]организованн/iu, en: /individually[- ]organi[sz]ed/i, term: "индивидуально-организованный (опыт)",
    rendering: "individually organized (experience)", source: "this reader", scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})коллективно[- ]организованн/iu, en: /collectively[- ]organi[sz]ed/i, term: "коллективно-организованный (опыт)",
    rendering: "collectively organized (experience)", source: "this reader", scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})подстановк/iu, en: /substitut/i, term: "подстановка", rendering: "substitution", source: "Rowley", scope: "empiriomonism",
    note: "As in Rowley’s translation of The Philosophy of Living Experience (2016), where it heads a section.",
  },
  {
    ru: /(?<!\p{L})всеобщ\p{L}* подстановк/iu, en: /universal substitution/i, term: "всеобщая подстановка", rendering: "universal substitution",
    source: "this reader", scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})жизнеразност/iu, en: /vital-differential/i, term: "жизнеразность", rendering: "vital-differential", source: "Rowley",
    scope: "empiriomonism",
    note: "Avenarius’s Vitaldifferenz; Rowley’s “Two Theories of the Vital-Differential”, a noun, with the plural “vital-differentials”.",
  },
  {
    ru: /(?<!\p{L})аффекционал/iu, en: /affectional/i, term: "аффекционал", rendering: "affectional", source: "this reader",
    scope: "empiriomonism", note: "Avenarius’s Affektional, the coloring of pleasure and pain: a noun (“the affectional”) and an adjective.",
    glossary: { head: "аффекциона́л", pos: "noun", gloss: "the affectional: Avenarius’s term (Affektional) for the coloring of pleasure and pain that accompanies experience" },
  },
  {
    ru: /(?<!\p{L})[Сс]истем\p{L}* «?[СC]»?(?!\p{L})/u, en: /[Ss]ystems? C\b/, term: "система С", rendering: "system C", source: "this reader",
    scope: "empiriomonism", note: "Avenarius’s System C, the central nervous system as the bearer of experience.",
  },
  {
    ru: /(?<!\p{L})психическ\p{L}* подбор/iu, en: /psychical selection/i, term: "психический подбор", rendering: "psychical selection",
    source: "Rowley", scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})общественн\p{L}* подбор/iu, en: /social selection/i, term: "общественный подбор", rendering: "social selection",
    source: "Rowley", scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})вещ\p{L}* в себе/iu, en: /things?-in-(?:itself|themselves)/i, term: "вещь в себе", rendering: "thing-in-itself",
    source: "Rowley", scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})психическ\p{L}* ряд/iu, en: /psychical series/i, term: "психический ряд", rendering: "psychical series", source: "this reader",
    scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})физическ\p{L}* ряд/iu, en: /physical series/i, term: "физический ряд", rendering: "physical series", source: "this reader",
    scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})познани|(?<!\p{L})познавательн/iu, en: /cogni/i, term: "познание, познавательный", rendering: "cognition, cognitive",
    source: "Rowley", scope: "empiriomonism", note: "Rowley’s “The Ideal of Cognition”; never “knowledge”, which is знание.",
  },
  {
    ru: /(?<!\p{L})приспособлен/iu, en: /adapt/i, term: "приспособление", rendering: "adaptation", source: "this reader", scope: "empiriomonism",
    note: "Where the word means a device, the paragraph is exempted.",
    // Emp. 1.3.55: «оптические приспособления», optical devices; Emp. 3.2.87: «кухонных приспособлений», kitchen devices;
    // Emp. 3.2.111: a box «с приспособлениями» for breathing, devices.
    except: ["universum:55", "istoricheskii-monizm:87", "istoricheskii-monizm:111"],
  },
  {
    ru: /(?<!\p{L})интроекц/iu, en: /introject/i, term: "интроекция", rendering: "introjection", source: "this reader", scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})параллелизм/iu, en: /parallelism/i, term: "параллелизм", rendering: "parallelism", source: "this reader", scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})психофизическ/iu, en: /psychophysical/i, term: "психофизический", rendering: "psychophysical", source: "this reader",
    scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})иннерваци/iu, en: /innervat/i, term: "иннервация", rendering: "innervation", source: "this reader", scope: "empiriomonism",
  },
  {
    ru: /(?<!\p{L})интерференц/iu, en: /interfer/i, term: "интерференция", rendering: "interference", source: "this reader", scope: "empiriomonism",
  },
];

/** The terms of `scope` whose Russian occurs in `ru` and whose locked rendering the English `en` lacks. */
export function missingTerms(scope: TermScope, ru: string, en: string, where?: string): Term[] {
  return TERMS.filter((t) => (t.scope === "both" || (t.scope ?? "tektology") === scope) && t.ru.test(ru) && !t.en.test(en) &&
    !(where && t.except?.includes(where)));
}
