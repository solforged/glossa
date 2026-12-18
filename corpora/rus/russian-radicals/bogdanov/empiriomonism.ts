// The Empiriomonism collection's plan: which essays of the pinned FB2 are works, how they divide into tagging units,
// and the few transcription errors the build corrects. Read by lib/works.ts and tools/tag.ts.
//
// Only Bogdanov's own text is translated: Sadovsky's essays, the commentary, the bibliography and the name index of the
// Respublika edition (2003) stay out.
import { join } from "node:path";
import { type Fb2Essay, type Fb2Section, parseFb2Essay, readFb2Zip } from "./lib/fb2";
import { CACHE, SOURCES } from "./sources";

export interface EmpiriomonismWork {
  slug: string;
  /**
   * The work's key in its unit ids ("1-1-s1"): the book and the essay's place in it, or "c" for Book I's conclusion
   * and "p" for Book III's preface.
   */
  key: string;
  /** The essay's title in the FB2. */
  title: string;
}

export const EMPIRIOMONISM_WORKS: readonly EmpiriomonismWork[] = [
  { slug: "ideal-poznaniya", key: "1-1", title: "Идеал познания" },
  { slug: "zhizn-i-psikhika", key: "1-2", title: "Жизнь и психика" },
  { slug: "universum", key: "1-3", title: "Universum" },
  { slug: "zaklyuchenie", key: "1-c", title: "Заключение" },
  { slug: "veshch-v-sebe", key: "2-1", title: "«Вещь в себе» с точки зрения эмпириомонизма" },
  { slug: "psikhicheskii-podbor", key: "2-2", title: "Психический подбор" },
  { slug: "dve-teorii-zhizneraznosti", key: "2-3", title: "Две теории жизнеразности" },
  // The first essay so titled in the FB2: Books I and II have no preface.
  { slug: "predislovie", key: "3-p", title: "Предисловие" },
  { slug: "obshchestvennyi-podbor", key: "3-1", title: "Общественный подбор" },
  { slug: "istoricheskii-monizm", key: "3-2", title: "Исторический монизм" },
  { slug: "samopoznanie-filosofii", key: "3-3", title: "Самопознание философии" },
];

/**
 * The 2003 editors' footnotes among Bogdanov's, left out: each translates a foreign phrase of the text («An sich (нем.) —
 * в себе»). Bogdanov's notes into which the editors inserted a page reference («наст. изд. … — Ред.») are his, and the
 * English points to the essay in this reader instead.
 */
export const EDITORIAL_NOTES: ReadonlySet<string> = new Set(["n_59", "n_89", "n_112", "n_114", "n_127"]);

/**
 * A tagging unit: one section of an essay. "1-1-intro" = Book I, Essay 1, before § I; "1-1-s3" = its § III;
 * "1-1-end" = its closing "* * *"; in an essay divided into parts the part's id comes first: "1-2-a-s1", "2-2-a1-s2".
 */
export const unitId = (work: EmpiriomonismWork, section: Fb2Section): string =>
  `${work.key}-${section.key.replace(/(^|-)(\d+)$/u, "$1s$2")}`;

/**
 * Transcription errors in the FB2, corrected before tagging: [paragraph, wrong, right], `wrong` occurring once. They are
 * a Latin letter inside a Russian word, a stray hard sign, words broken at the old line ends, a German word without its
 * umlaut, misread case endings, a dropped hyphen and a stray comma: slips that leave the printed text ungrammatical.
 * Where an emendation would change a word's meaning, the Russian stays as printed and a translator's note
 * (data/notes.tsv, "<slug>:<paragraph>") explains the reading the English follows.
 */
const FIXES: Readonly<Record<string, readonly (readonly [number, string, string])[]>> = {
  "ideal-poznaniya": [
    [35, "Dualitat", "Dualität"],
    // A Latin «e» in Hering's name.
    [47, "Гeринга", "Геринга"],
    [98, "«объективного» и «субъективному»", "«объективного» к «субъективному»"],
    [98, "формы „объективного“, опыта", "формы „объективного“ опыта"],
    [102, "на идеи параллелизма", "на идее параллелизма"],
    [107, "зрительно тактильный", "зрительно-тактильный"],
  ],
  "zhizn-i-psikhika": [
    [18, "жизне-разностью", "жизнеразностью"],
    [34, "guand moi est bete", "quand moi est bête"],
    // Avenarius in German, which the FB2 prints without umlauts and with misread letters.
    [61, "Ernahrung", "Ernährung"],
    [71, "erhaltungsfreunliche", "erhaltungsfreundliche"],
    [71, "den Anderangen, die", "den Änderungen, die"],
    [71, "ausgeseszt", "ausgesetzt"],
    [71, "typischen Anderangen", "typischen Änderungen"],
    [71, "aufdrangen", "aufdrängen"],
    [72, "annaherend", "annähernd"],
    [73, "zunachst", "zunächst"],
    [73, "bie Anderangen", "die Änderungen"],
    [73, "Behauptungen, dieses Systems", "Behauptungen dieses Systems"],
    [78, "angenommen wird, mit demselben", "angenommen wird — mit demselben"],
    [78, "wenn fur", "wenn für"],
    [78, "verlangte denkbar grosste", "verlangte denkbar grösste"],
    [78, "der denkbar grosste vitale", "der denkbar grösste vitale"],
    [78, "grossten", "grössten"],
    [83, "gunstiger", "günstiger"],
    [83, "Bedingunden fur", "Bedingungen für"],
    [87, "Ernahrung", "Ernährung"],
    [165, "согласования восприятии и представлении", "согласования восприятий и представлений"],
  ],
  "universum": [
    [27, "жизне-разность", "жизнеразность"],
    [45, "жизнеразностъ", "жизнеразность"],
  ],
  "veshch-v-sebe": [[96, "г. е.", "т. е."]],
  "psikhicheskii-podbor": [
    [38, "ассоциативных координации", "ассоциативных координаций"],
    // A Cyrillic «а» in «a priori».
    [52, "а priori", "a priori"],
    [65, "с остальными содержанием", "с остальным содержанием"],
    [69, "Ubung", "Übung"],
    [76, "комплексов «обобщением»", "комплексом «обобщением»"],
    [150, "в данной «специально» области", "в данной «специальной» области"],
    [155, "энергии и направлении", "энергии и направления"],
    [162, "интересоваться военном делом", "интересоваться военным делом"],
    // A Latin «To».
    [190, "sans phrases. To же самое", "sans phrases. То же самое"],
    [227, "главой координации", "главной координации"],
    [233, "внесознатеяьные", "внесознательные"],
  ],
  "dve-teorii-zhizneraznosti": [
    [23, "Arbeitsbedurfniss, Mehrarbeitsbedurfhiss", "Arbeitsbedürfniss, Mehrarbeitsbedürfniss"],
    [55, "Авенариусуа", "Авенариуса"],
    [57, "жиз-неразность", "жизнеразность"],
  ],
  "samopoznanie-filosofii": [[18, "придется к самого", "придется с самого"]],
  "predislovie": [
    [11, "обьективно", "объективно"],
    [12, "endgultige", "endgültige"],
    [16, "leizter Instanz", "letzter Instanz"],
    [24, "какой-то «Ubung»", "какой-то «Übung»"],
    [24, "ламарксистская «Ubung»", "ламарксистская «Übung»"],
    [62, "soidisant", "soi-disant"],
    [118, "эмпиримонисты", "эмпириомонисты"],
    [122, "эмпириокритичеекой", "эмпириокритической"],
    // Conrad Schmidt, whom Plekhanov attacks in «Критика наших критиков».
    [126, "Шладтом", "Шмидтом"],
    [130, "кан-тианизм", "кантианизм"],
    [134, "дискреционного властью", "дискреционною властью"],
  ],
};

let xml: Promise<string> | undefined;

/** The essay of a work from the pinned FB2, with FIXES applied. */
export async function loadEssay(work: EmpiriomonismWork): Promise<Fb2Essay> {
  const file = "empiriomonizm.fb2.zip";
  xml ??= readFb2Zip(join(CACHE, file), SOURCES[file]![1], file);
  const essay = parseFb2Essay(await xml, work.title);
  const pars = new Map(essay.sections.flatMap((s) => s.paragraphs).map((p) => [p.n, p]));
  for (const [n, wrong, right] of FIXES[work.slug] ?? []) {
    const par = pars.get(n);
    if (!par) throw new Error(`${work.slug}: no paragraph ${n} to correct`);
    if (par.text.split(wrong).length !== 2) throw new Error(`${work.slug} ${n}: "${wrong}" does not occur exactly once`);
    par.text = par.text.replace(wrong, right);
  }
  return essay;
}
