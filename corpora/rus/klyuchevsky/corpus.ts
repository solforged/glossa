// The Klyuchevsky reader's works, pinned data and glossary, for fetch.ts, tools/tag.ts and build.ts
// (scripts/core/wikisource-reader.ts).
import { join } from "node:path";
import { readGlossaryJsonl } from "../../../scripts/core/glossary";
import { RUSSIAN } from "../../../packs/rus/build/reader";
import type { GlossaryItem } from "../../../scripts/core/glossary";
import type { WikisourceReader } from "../../../scripts/core/wikisource-reader";
import { site } from "./site";
import { CONLLU_SHA, SOURCES } from "./sources";

/** Klyuchevsky's terms and the period words Wiktionary lacks or glosses too narrowly. */
const GLOSSARY: readonly GlossaryItem[] = [
  {
    head: "общежи́тие",
    pos: "noun",
    gloss: "(Klyuchevsky’s key term) human community: the common life of people in society, whose course is the historical process",
  },
  {
    head: "прее́мство",
    pos: "noun",
    gloss: "succession, continuity: the handing on of a generation’s material and spiritual possessions to the next, by inheritance and upbringing",
  },
  {
    head: "прее́мственно",
    pos: "adverb",
    gloss: "successively, in succession (one taking over from another)",
  },
  {
    head: "своеобра́зность",
    pos: "noun",
    gloss: "peculiarity, distinctiveness (of a people’s history or social make-up)",
  },
  {
    head: "усвоя́ть",
    pos: "verb",
    gloss: "(dated) to adopt, assimilate (modern усваивать)",
  },
  {
    head: "реципи́ровать",
    pos: "verb",
    gloss: "to receive, adopt (a foreign law or institution), as Germany “received” Roman law",
  },
  {
    head: "челяди́нец",
    pos: "noun",
    gloss: "household slave or servant in old Rus (from че́лядь, a household’s unfree dependants)",
  },
  {
    head: "домовла́дыка",
    pos: "noun",
    gloss: "master of the household, paterfamilias",
  },
  {
    head: "ари́йский",
    pos: "adjective",
    gloss: "(19th-century usage) Aryan, i.e. Indo-European",
  },
  {
    head: "алау́нский",
    pos: "adjective",
    gloss: "Alaunian: of the Alaunian (Valdai) Hills; алаунский суглинок, the clay loam of the upper Volga basin",
  },
  {
    head: "пустынножи́тельство",
    pos: "noun",
    gloss: "eremitic life, living as a hermit in the wilderness",
  },
  {
    head: "ино́чество",
    pos: "noun",
    gloss: "monasticism, the monastic state",
  },
  {
    head: "фиваи́дский",
    pos: "adjective",
    gloss: "of the Thebaid, the Egyptian desert of the first Christian hermits",
  },
  {
    head: "пече́рский",
    pos: "adjective",
    gloss: "of the Caves; Печерский монастырь, the Kiev Caves Monastery",
  },
  {
    head: "верхнево́лжский",
    pos: "adjective",
    gloss: "Upper Volga; Верхневолжская Русь, Klyuchevsky’s second period (13th to mid-15th century)",
  },
  {
    head: "днепро́вский",
    pos: "adjective",
    gloss: "Dnieper; Днепровская Русь, Klyuchevsky’s first period (8th to 13th century)",
  },
  {
    head: "среднево́лжский",
    pos: "adjective",
    gloss: "middle Volga",
  },
  {
    head: "нарожде́ние",
    pos: "noun",
    gloss: "birth, natural increase (of a population)",
  },
  {
    head: "звероло́вство",
    pos: "noun",
    gloss: "trapping, hunting for furs",
  },
  {
    head: "новоза́нятый",
    pos: "adjective",
    gloss: "newly occupied, newly settled",
  },
  {
    head: "переде́ржка",
    pos: "noun",
    gloss: "overspending, overdraft (in an account); Klyuchevsky’s image of a people’s history as a ledger",
  },
  {
    head: "софи́йский",
    pos: "adjective",
    gloss: "of St Sophia; Софийский собор, the Cathedral of St Sophia",
  },
  {
    head: "неотделённый",
    pos: "adjective",
    gloss: "unseparated, not portioned off (in old Russian family property law, of kin who remained within an undivided household estate)",
  },
];

/** UDPipe SynTagRus lemma → the lemma meant. */
const LEMMA_ALIASES: Readonly<Record<string, string>> = {
  исследуть: "исследовать",
  чередующимисть: "чередоваться",
  чернозь: "чернозём",
  суглинка: "суглинок",
  неотделенный: "неотделённый",
  суглинк: "суглинок",
  борющтя: "бороться",
  бориться: "бороться",
  понямь: "понять",
  озавьётся: "отозваться",
  чернозёе: "чернозём",
  разроться: "разрастись",
  насизить: "насиженный",
  сужден: "суждено",
  ловать: "Ловать",
  "де-куланжа": "Куланж",
  приходо: "приход",
  императорско: "императорский",
};

export const KLYUCHEVSKY: WikisourceReader = {
  site,
  language: RUSSIAN,
  dir: import.meta.dir,
  works: [
    { slug: "lecture-1", source: "lecture-1.wiki" },
    // The 1987 edition's Latin credo, typed in Cyrillic look-alikes on Wikisource.
    { slug: "lecture-2", source: "lecture-2.wiki", fixes: [["{{lang|la|сгеdo}}", "credo"]] },
  ],
  sources: SOURCES,
  conllu: CONLLU_SHA,
  glossary: [...GLOSSARY, ...readGlossaryJsonl(join(import.meta.dir, "data", "glossary.jsonl"))],
  lemmaAliases: LEMMA_ALIASES,
  minCoverage: 0.94,
};
