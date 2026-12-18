// The Tkachev collection's works and pinned data (scripts/core/wikisource-reader.ts), and its glossary, for
// corpora/rus/russian-radicals/{build,fetch}.ts and tools/tag.ts.
import { RUSSIAN } from "../../../../packs/rus/build/reader";
import { esc } from "../../../../scripts/core/html";
import type { GlossaryItem } from "../../../../scripts/core/glossary";
import type { WikisourceCollection } from "../../../../scripts/core/wikisource-reader";
import { READER } from "../common";
import { tkachev } from "./site";
import { CONLLU_SHA, SOURCES } from "./sources";

/** Tkachev's own terms and the period words Wiktionary lacks or glosses too narrowly. */
export const GLOSSARY: readonly GlossaryItem[] = [
  {
    head: "наба́т",
    pos: "noun",
    gloss: "tocsin, alarm bell rung to summon people to a fire, a riot or a rising; the title of Tkachev’s Geneva journal (1875–1881)",
  },
  {
    head: "кула́чество",
    pos: "noun",
    gloss: "the kulaks as a class: rich peasants and village usurers who prospered by exploiting their neighbours",
  },
  {
    head: "мирое́дство",
    pos: "noun",
    gloss: "“commune-eating”: the exploitation of the peasant commune (мир) by its own rich members and usurers",
  },
  {
    head: "охрани́тель",
    pos: "noun",
    gloss: "guardian of the existing order; a conservative, a defender of autocracy",
  },
  {
    head: "вертогра́д",
    pos: "noun",
    gloss: "(Church Slavonic, poetic) vineyard, garden; ironically, the “vineyard” of peaceful progress",
  },
  {
    head: "возде́лыватель",
    pos: "noun",
    gloss: "cultivator, tiller",
  },
  {
    head: "санкти́ровать",
    pos: "verb",
    gloss: "(dated) to sanction, ratify",
  },
  {
    head: "многонача́лие",
    pos: "noun",
    gloss: "divided command, a plurality of authorities (the opposite of единоначалие)",
  },
  {
    head: "удобоприменя́емость",
    pos: "noun",
    gloss: "practicability, ease of application",
  },
  {
    head: "устрои́тельный",
    pos: "adjective",
    gloss: "constructive, organizing (революционно-устроительная деятельность, the revolutionary state’s constructive work)",
  },
  {
    head: "предержа́щий",
    pos: "participle",
    gloss: "(Church Slavonic) ruling, holding sway; власть предержащая, власти предержащие, “the powers that be” (Romans 13:1)",
  },
  {
    head: "подготовле́ние",
    pos: "noun",
    gloss: "(dated) preparation; for Tkachev, the propagandists’ endless “preparing” of the people instead of making the revolution",
  },
  {
    head: "резонёр",
    pos: "noun",
    gloss: "moralizing reasoner, armchair arguer (one who reasons instead of acting)",
  },
  {
    head: "своекоры́стный",
    pos: "adjective",
    gloss: "self-seeking, mercenary",
  },
  {
    head: "хи́щнический",
    pos: "adjective",
    gloss: "predatory, rapacious",
  },
  {
    head: "антиреволюцио́нный",
    pos: "adjective",
    gloss: "antirevolutionary",
  },
  {
    head: "централизацио́нный",
    pos: "adjective",
    gloss: "centralizing, centralist",
  },
  {
    head: "реакционе́р",
    pos: "noun",
    gloss: "reactionary; революционеры-реакционеры, Tkachev’s name for the propagandists who would put off the revolution",
  },
  {
    head: "самопо́мощь",
    pos: "noun",
    gloss: "self-help; народная самопомощь, “the people’s self-help,” for Tkachev a myth of bourgeois economists",
  },
  {
    head: "выжида́ние",
    pos: "noun",
    gloss: "waiting, temporizing; теория выжидания, the theory of waiting for the people to be ready",
  },
  {
    head: "парализи́ровать",
    pos: "verb",
    gloss: "(dated) to paralyse (modern парализовать)",
  },
  {
    head: "пререка́ние",
    pos: "noun",
    gloss: "wrangling, altercation (usually plural)",
  },
  {
    head: "ону́ча",
    pos: "noun",
    gloss: "foot-rag: the cloth a peasant wound round his foot and shin under bast shoes",
  },
  {
    head: "перепу́тье",
    pos: "noun",
    gloss: "crossroads; на перепутье, at the parting of the ways",
  },
];

/** UDPipe SynTagRus lemma → the lemma meant. */
const LEMMA_ALIASES: Readonly<Record<string, string>> = {
  предержаща: "предержащий",
  уничтожьть: "уничтожить",
  борющтя: "бороться",
  возвышеннейший: "возвышенный",
  благороднейший: "благородный",
  онуч: "онуча",
  кичаться: "кичиться",
  "групп“а": "группа",
};

export const TKACHEV: WikisourceCollection = {
  site: { id: READER, works: tkachev.works },
  collection: tkachev.info.id,
  language: RUSSIAN,
  dir: import.meta.dir,
  works: [
    {
      slug: "nabat-programme",
      source: "nabat.wiki",
      fixes: [
        ["может снасти свое", "может спасти свое"],
        ["коснулся коронных основ", "коснулся коренных основ"],
        ["фразы;«Нет", "фразы: «Нет"],
        ["войска-<sup>Ми</sup>", "войсками"],
        ["глупость наши врагов", "глупость наших врагов"],
        ["Такие минуть! не часты", "Такие минуты не часты"],
        ["подрывают <его в корне", "подрывают его в корне"],
        ["отвечающую се наклонностям", "отвечающую ее наклонностям"],
        ["франко-русской войной", "франко-прусской войной"],
      ],
    },
    {
      slug: "our-illusions",
      source: "our-illusions.wiki",
      fixes: [
        ["преступно?\"", "преступно?"],
        ["патриозные барьеры", "партийные барьеры"],
        // Tkachev's footnote, set in braces across a paragraph break, and the Soviet editors' gloss inside it.
        ["укрыться {«Enfant terrible» (ужасный ребенок — ''ред.)'' царствующего", "укрыться<ref>«Enfant terrible» царствующего"],
        ["описывая: делаемые", "описывая делаемые"],
        ["надо знать народ!».\n\nНе говорят", "надо знать народ!». Не говорят"],
        ["своею собственною?}.", "своею собственною?</ref>."],
      ],
    },
    {
      slug: "people-and-revolution",
      source: "people-and-revolution.wiki",
      fixes: [["у индейцев. Однако, у афганцев", "у индейцев, у афганцев"]],
    },
    {
      slug: "revolutionaries-reactionaries",
      source: "revolutionaries-reactionaries.wiki",
      fixes: [
        ["ваша же революционная партия", "наша же революционная партия"],
        ["революции; в настоящем", "революции в настоящем"],
        ["молодежи: начало", "молодежи начало"],
        ["отношение, к практиковавшимся", "отношение к практиковавшимся"],
        ["в горазда большей", "в гораздо большей"],
        ["может ли это удастся и когда это может удастся", "может ли это удаться и когда это может удаться"],
        ["буржуазного \"прогресса.", "буржуазного «прогресса»."],
        ["задыхалась и: изнывала", "задыхалась и изнывала"],
        ["эта утодия", "эта утопия"],
        ["Если; они", "Если они"],
        ["самым Деморализирующим", "самым деморализирующим"],
      ],
    },
  ],
  sources: SOURCES,
  conllu: CONLLU_SHA,
  lemmaAliases: LEMMA_ALIASES,
  noteHtml: (en, kind) => kind === "author" ? `<p>${esc(en)}</p>` : `<p>${esc(en)} <i>(Translator’s note.)</i></p>`,
};
