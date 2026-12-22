import { esc } from "../../scripts/core/html";
import type { Piece, Row, Work } from "../../scripts/core/types";
import type { Edition } from "../wisdom/build";

interface Question {
  topic: string;
  question: string;
  answer: string;
  englishQuestion: string;
  englishAnswer: string;
}
interface Witness extends Pick<Edition, "source" | "links" | "glossary"> {
  questions: Question[];
}

const witness = (lang: "ar" | "fa"): Promise<Witness> => Bun.file(new URL(`data/${lang}.json`, import.meta.url)).json();
const english = (from: string, q: Question) => `<p><b>From the ${from}</b><br>${esc(q.englishQuestion)}</p><p>${esc(q.englishAnswer)}</p>`;

/**
 * The same pairs and citations in both packs. Only the language used for word lookups changes, and with it the English
 * column, which translates that language; the note on the other version gives the English of that one.
 */
export async function loadTafhim(code: string) {
  if (code !== "ar" && code !== "fa") throw new Error(`Tafhīm has no ${code} witness`);
  const [ar, fa] = await Promise.all([witness("ar"), witness("fa")]);
  const arabic = code === "ar";
  const facing = arabic ? "fa" : "ar";
  const switchTo = arabic ? "Persian" : "Arabic";
  return {
    source: `${ar.source} ${fa.source} English translations are independent AI-assisted drafts, not a claim that either version was translated from the other.`,
    links: [...ar.links, ...fa.links],
    glossary: (arabic ? ar : fa).glossary,
    compose(pieces: (line: string) => Piece[]): Pick<Work, "rows" | "notes"> {
      if (ar.questions.length !== fa.questions.length) throw new Error("Tafhīm: unequal question counts");
      const notes: Record<string, string> = {};
      const rows = ar.questions.map((a, i): Row => {
        const p = fa.questions[i]!;
        const id = String(i + 1);
        if (a.topic !== p.topic) throw new Error(`Tafhīm ${id}: ${a.topic} faces ${p.topic}`);
        for (const q of [a, p]) {
          if (![q.question, q.answer, q.englishQuestion, q.englishAnswer].every(s => s.trim())) throw new Error(`Tafhīm ${id}: incomplete ${q.topic} reading`);
        }
        const [source, parallel] = arabic ? [a, p] : [p, a];
        notes[id] = `${english(switchTo, parallel)}<p><a href="#/${switchTo.toLowerCase()}/read/tafhim?cite=${id}">Read question ${id} with ${switchTo} word lookup</a></p>`;
        return { id, sides: {
          [code]: [
            { key: id, kind: "head", lines: [pieces(source.question)] },
            { key: id, kind: "prose", lines: source.answer.split("\n").map(pieces) },
          ],
          en: [
            { key: id, kind: "head", lines: [source.englishQuestion] },
            { key: id, kind: "prose", lines: source.englishAnswer.split("\n") },
          ],
          [facing]: [
            { key: id, kind: "head", lines: [parallel.question], notes: [id] },
            { key: id, kind: "prose", lines: parallel.answer.split("\n") },
          ],
        } };
      });
      return { rows, notes };
    },
  };
}
