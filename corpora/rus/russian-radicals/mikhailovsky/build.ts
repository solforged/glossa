// The works of Mikhailovsky's «Герои и толпа» for the Russian Radical Thought reader (corpora/rus/russian-radicals/build.ts):
// the rows from lib/works.ts, their words repaired by LEMMA_ALIASES.
import type { Words } from "../../../../scripts/core/udpipe-reader";
import { mikhailovskyWorks } from "./lib/works";

/** Repairs UDPipe SynTagRus lemmatization quirks (fleeting vowels, emphatic -то clitics, superlatives, variants). */
export const LEMMA_ALIASES: Readonly<Record<string, string>> = {
  ротной: "ротный",
  молебн: "молебен",
  молебный: "молебен",
  моро: "мор",
  "этоова-ь": "это",
  "его-то": "он",
  жмяться: "жаться",
  реть: "реветь",
  колеблаться: "колебаться",
  "настолько-": "настолько",
  благороднейший: "благородный",
  подлейший: "подлый",
  приспособленнейший: "приспособленный",
  военно: "военный",
  патриция: "патриций",
  геликонид: "геликонида",
  стигмата: "стигмат",
  омерятить: "омерячить",
};

export const works = (words: Words) =>
  mikhailovskyWorks(words.repairing(({ lemma, morph }) => ({ lemma: LEMMA_ALIASES[lemma] ?? lemma, morph })));
