// Livy from Conway and Walters's Oxford text (Perseus lat3) beside Roberts's English (eng3). Rows are cited by
// book.chapter.section, as the Latin numbers them. Perseus's section marks in Roberts fall where its encoder put them,
// often inside a sentence, and a chapter's mark now and then a chapter late, so his sentences are aligned to the Latin
// sections afresh, a book at a time, each drawn to the chapter it is marked for; sections one sentence covers share a row.
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import { join } from "node:path";
import { align, sentences } from "../lib/align";
import { outlineOf, readHeadings, reopen, tidyLatin, type Passage, type WorkText } from "../lib/passage";
import { LIVY_BOOKS } from "./books";

/**
 * Rows whose English the alignment opens in the wrong place, each with the words it opens on: a sentence that translates
 * the row before or after it, shorter than the lengths can tell.
 */
const OPENS: Readonly<Record<string, string>> = {
  "1.3.8": "Their names are Alba",
  "1.6.1": "At the beginning of the fray, Numitor gave",
  "1.7.7": "Some of the cattle, missing those",
  "1.7.10": "When he heard his name, and learnt",
  "1.10.5": "then after slaying their leader took their",
  "1.14.8": "and when their apparent hesitation",
  "1.17.6": "Ten therefore were in office, but only one",
  "1.17.7": "After a time the plebs began",
  "1.20.5": "The next office to be filled",
  "1.36.1": "arcades and shops were put up. He was also",
  "1.38.3": "After bringing the Sabine war",
  "1.43.7": "their only arms were a spear and a javelin.",
  "2.6.6": "Valerius with the infantry in phalanx",
  "2.8.4": "The consul elected was",
  "2.8.6": "The temple of Jupiter on the Capitol had not yet",
  "2.8.8": "As to whether he disbelieved the message, or",
  "2.8.9": "These were the principal incidents",
  "2.9.1": "The consuls elected for the next year were",
  "2.12.5": "“I wish,” he said, “Fathers, to swim the",
  "2.18.3": "The alarm was increased by the authentic",
  "2.19.2": "During their consulship Fidenae was",
  "2.19.3": "A. Postumius, the Dictator, and T. Aebutius,",
  "2.19.10": "The Latin leader, in no way deterred by his",
  "2.30.8": "The war could no longer be delayed. The",
  "2.33.2": "Two “tribunes of the plebs” were elected, C.",
  "2.40.14": "The new consuls were T. Sicinius",
  "2.42.7": "Nor was the victory only a momentary one,",
  "2.48.1": "their popularity was won by no methods which",
  "2.53.1": "The domestic conflicts came to an end",
  "2.54.8": "Accordingly, on the day of the trial, whilst",
  "2.54.9": "At last some who had been waiting in the",
  "2.55.5": "Volero appealed to the tribunes. None came",
  "2.56.13": "The tribune, in a burning rage, sent his",
  "3.3.5": "Fortunately the consul Quinctius had",
  "3.3.9": "Then the census was made and the “lustrum”",
  "3.6.1": "Then the elections were held and L. Aebutius",
  "3.8.11": "The consul, after securing enormous booty,",
  "3.10.1": "Lucretius returned",
  "3.10.2": "By universal consent a triumph was due to",
  "3.10.4": "The other consul was allowed to enter the",
  "3.10.9": "On this information being laid",
  "3.13.4": "Verginius ordered him",
  "3.13.7": "The question was, what sum would it be fair",
  "3.31.1": "M. Valerius and Sp. Vergilius",
  "3.33.10": "It was brought into the Assembly. As it was",
  "3.58.7": "Soon after Sp.",
  "3.59.1": "Great alarm seized",
  "3.59.2": "M. Duillius the tribune imposed",
  "3.59.3": "I disapprove of old crimes",
  "3.59.4": "This spirit of moderation",
  "3.67.6": "It is the dissensions between the two",
  "4.3.9": "Why! Heaven forgive me, they actually say",
  "4.4.1": "“But, I may be told, no consul, since the",
  "4.10.5": "They halted not far from the city of",
  "4.15.5": "And who was this man? Although no nobility",
  "4.17.4": "it is impossible to believe that when the",
  "4.25.5": "consular tribunes were appointed, all",
  "4.26.5": "The reports of this increased the alarm in",
  "4.27.2": "He formed the army",
  "4.27.5": "Ever since the camps had confronted each",
  "4.28.5": "Come on in the way you see me go. You who",
  "4.30.16": "The plebs gained a further advantage in",
  "4.31.4": "they incurred more disgrace than loss. The",
  "4.31.8": "The chiefs of the two peoples consulted",
  "4.32.1": "The Dictator despatched criers through the",
  "4.42.6": "Then he addressed his colleagues",
  "4.43.4": "It was proposed to create in addition to the",
  "4.47.7": "One thousand five hundred colonists were",
  "4.48.1": "The fomenters of the disturbance",
  "5.15.2": "During this period many portents were",
  "5.15.8": "He was brought before the commander-in-chief",
  "5.18.7": "Titinius and Genucius marched",
  "5.19.9": "From there the army was led to Veii. The",
  "5.32.8": "He was impeached by the plebeian tribune L.",
  "5.33.2": "After the expulsion of that citizen whose",
  "5.38.6": "For a short time the reserves were protected",
  "5.48.7": "At last not only food but hope failed them.",
  "5.54.5": "The mere size of so young a City",
  "5.54.6": "This has hitherto been your Fortune",
  "6.4.7": ". —At the close of the year elections of",
  "6.6.3": "They again fell back",
  "6.18.7": "You have only to make a show of war and you",
  "6.18.11": "For why is it that you display such spirit",
  "6.18.13": "Now it is time to attempt greater things. If",
  "6.32.10": "The following night they evacuated Satricum,",
  "7.9.7": "Each side had left the bridge between them",
  "7.9.8": "as these were indecisive, the question was",
  "7.13.10": "This is what we would say to the",
  "7.15.13": "It was intended to check the canvassing",
  "7.16.1": "Another measure",
  "7.17.7": "The patricians were indignant at even the",
  "7.17.11": "There was a succession of interreges —Q.",
  "7.18.1": "So in the 400th year from the foundation of",
  "7.18.3": "The consuls had a more serious conflict at",
  "7.19.4": "These successes in war",
  "7.19.5": "The plebs did not enjoy the same good",
  "7.20.3": "When the deputation came before the senate",
  "7.25.12": "Leaving two legions to protect the City, the",
  "7.27.2": "In this year colonists from Antium rebuilt",
  "7.31.8": "They determined to lose no time in",
  "7.36.7": "They rested accordingly. As soon as it was",
  "8.6.11": "When the consuls compared these visions of",
  "8.13.9": "Garrisons were placed in the captured towns,",
  "8.19.1": "L. Papirius Crassus and L. Plautius Venox",
  "8.33.3": "The Master of the Horse was ordered to",
  "8.37.10": "Q. Fabius and L. Fulvius were the consuls for the following",
  "8.38.1": "Fabius and L. Fulvius were the consuls for",
  "9.4.7": "Then followed a long silence. The consuls",
  "9.6.3": "—Thus were they marched",
  "9.7.3": "That stubborn silence, those eyes fixed on",
  "9.15.6": "the soldiers he should send under the yoke",
  "9.16.17": "The commander of the Praenestine",
  "9.21.1": "At the termination of their year of office",
  "9.33.1": "The consuls for the following year were Q. Fabius and C",
  "9.33.5": "P. Sempronius was the tribune",
  "9.36.9": "When the consul received this report, he",
  "9.37.11": "Some authors assert that this great battle",
  "9.38.1": "During these occurrences in Etruria the",
  "9.38.7": "The consul advanced against them, and a",
  "9.40.1": "Equally hard fighting",
  "9.40.11": "This roused the men; the cavalry behaved",
  "9.40.13": "and the double attack increased",
  "9.40.14": "The senate decreed a triumph",
  "9.40.15": "and so magnificent",
  "9.40.16": "Whilst the Romans made use of this armour",
  "9.43.2": "P. Cornelius was despatched",
  "9.43.10": "The arrival of Marcius, who after",
  "9.43.13": "He at once ordered the men to arm for",
  "9.43.21": "They were ordered to supply corn for three",
  "9.46.1": "It was during this year that Cn",
  "10.3.5": "The Dictator took the field and routed the",
  "10.5.13": "Some of my authorities aver that Etruria was",
  "10.6.6": "The Ogulnii accordingly gave notice of a",
  "10.14.13": "Since, however, the cavalry",
  "10.19.22": "the camp was captured and plundered, and a",
  "10.24.16": "He prayed Jupiter Optimus Maximus",
  "10.25.1": "When this decision was come to",
  "10.27.9": "On this a soldier in the front rank",
  "10.31.10": "The Samnite wars are still with us",
  "10.33.6": "On the Roman side, the outposts who were",
  "10.35.6": "They all assured him that as far as they",
  "10.35.11": "To these taunts and reproaches they replied",
  "10.37.9": "And with that he left the senate. A sharp",
  "10.39.1": "The consuls left the City. The first to go",
  "21.4.8": "what did make him conspicuous were his arms",
  "21.5.5": "Here, by a lavish distribution",
  "21.16.1": "The commissioners who had been sent to Carthage",
  "21.17.3": "and a fleet of 220 ships",
  "21.18.1": "When these preparations were completed",
  "21.25.9": "He advanced without throwing out scouting",
  "21.25.13": "When they at last got out of the trackless",
  "21.28.5": "at all events, the accounts",
  "21.32.7": "But the sight of the Alps",
  "21.33.9": "but when he saw that the column was broken",
  "21.33.10": "but it was very quickly allayed",
  "21.33.11": "He then seized a fortified village",
  "21.34.1": "They now came to another canton",
  "21.35.5": "Some of the baggage animals",
  "21.35.6": "To add to the misfortunes",
  "21.35.7": "In the early morning of the third day",
  "21.35.8": "He rode on in front",
  "21.35.11": "The remainder of the march",
  "21.35.12": "narrow, and slippery",
  "21.36.1": "At length they came",
  "21.36.2": "The place had always been precipitous",
  "21.36.5": "But this, too, soon proved",
  "21.36.6": "but when it had become melted",
  "21.51.5": "Whilst he was returning to Sicily the news",
  "22.5.1": "In the universal panic, the consul displayed",
  "22.5.3": "But such was the uproar and confusion that",
  "22.6.3": "everywhere a desperate struggle was kept up,",
  "22.7.3": "2500 of the enemy perished on the field,",
  "22.7.7": "Matrons were wandering about the streets and",
  "22.7.8": "At last, shortly before sunset",
  "22.10.7": "To the same end the Great Games were vowed",
  "22.14.13": "What else but rapidity",
  "22.14.14": "It is mere folly",
  "22.22.1": "This was the position of affairs when P.",
  "22.24.4": "and incredible as it may sound",
  "22.24.8": "By this time there was but a very small",
  "22.25.9": "they were deprived of their arms as though",
  "22.27.8": "Q. Fabius met this proposal",
  "22.32.7": "If we thought that our personal services",
  "22.35.1": "the people will freely dispose of it and",
  "22.35.5": "those elected were Manlius Pomponius Matho",
  "22.59.12": "I hear that eight thousand slaves are armed.",
  "22.59.19": "I know that my life and person are at stake,",
  "22.60.26": "Am I to ransom you? When you ought to have",
};

/** Words the encoded Latin runs together, breaks or misspells: [as encoded, as printed]. */
const LATIN: readonly (readonly [string, string])[] = [
  ["qui- paulo", "qui paulo"], ["ignominiaequeaut", "ignominiaeque aut"], ["quaeipsis", "quae ipsis"],
  ["earumipsarum", "earum ipsarum"], ["deorum inagis", "deorum magis"], ["atque imparandum", "atque imperandum"],
  ["reli>- quum", "reli>quum"], ["commeatu praepalato", "commeatu praeparato"],
  ["respondissent . . ", "respondissent … "], ["de lacn Albano", "de lacu Albano"], ["periculum conrnune", "periculum commune"], ["postea amp exercitu", "postea exercitu"],
  ["contionem consumes", "contionem consules"], ["extra vincula capture", "extra vincula captum"],
];

/** Misprints of the encoded English, each corrected wherever it stands. */
const MISPRINTS: readonly (readonly [string, string])[] = [
  ["still,alive", "still alive"], ["consul., Cn.", "consul, Cn."], ["ground.In", "ground. In"], ["the.senate", "the senate"],
  ["Dissensions.The", "Dissensions. The"], ["XII.There", "There"], ["LIX. None", "None"], ["owing, m the first", "owing, in the first"],
  ["transacted m the name", "transacted in the name"], ["B.C..>", "B.C.)"], ["B.C.>", "B.C.)"],
  ["<or the second time>", "(for the second time)"], ["rushed in in close", "rushed in close"], ["possession of of Rome", "possession of Rome"],
  ["time- and", "time—and"], ["(for the second time>", "(for the second time)"], ["tribe. . Fabius", "tribe. Q. Fabius"],
  ["Appius first ordered. Icilius", "Appius first ordered Icilius"],
];

/** Roberts's text: figures the scan read with the letter o, loose spaces about stops and quotation marks, split words. */
const tidyEnglish = (text: string): string =>
  MISPRINTS.reduce((out, [from, to]) => out.replaceAll(from, to), text)
    .replace(/\d[\dOo,]*[Oo]/gu, (figure) => figure.replace(/[Oo]/gu, "0"))
    .replace(/” ” (?=\p{Lu})/gu, "” “ ").replace(/“ +/gu, "“").replace(/(?<!”) +”/gu, "”")
    .replace(/(?<![.†]) +(?=[,;:?!)]|\.(?! ?\.))/gu, "").replace(/(?<=\p{Ll})- (?=\p{Ll})(?!(?:and|or) )/gu, "")
    .replace(/,:/gu, ":").replace(/,,+/gu, ",").replace(/([,;])(?=\p{Ll})/gu, "$1 ").replace(/(?<!\.)\.\.(?!\.)/gu, ".").replace(/\. \.(?=—)/gu, ".");

interface Chapter {
  n: string;
  sections: { n: string; text: string }[];
}

/** An element's text without notes, headings and page marks; an editor's correction in place of what it corrects. */
function plain(node: Node): string {
  if (node.nodeType === 3) return node.nodeValue ?? "";
  if (node.nodeType !== 1) return "";
  const tag = (node as Element).localName;
  if (tag === "note" || tag === "head" || tag === "pb" || tag === "sic") return tag === "pb" ? " " : "";
  let out = "";
  for (let child = node.firstChild; child; child = child.nextSibling) out += plain(child);
  return tag === "p" ? `${out} ` : out;
}

const divisions = (element: Element, subtype: string): Element[] =>
  Array.from(element.getElementsByTagName("div")).filter((div) => div.getAttribute("subtype") === subtype);

/** The books wanted, each its chapters and their sections. */
function books(xml: string): Map<number, Chapter[]> {
  const root = new DOMParser().parseFromString(xml, "text/xml").documentElement!;
  const out = new Map<number, Chapter[]>();
  for (const book of divisions(root, "book")) {
    const n = Number(book.getAttribute("n"));
    if (!(LIVY_BOOKS as readonly number[]).includes(n)) continue;
    out.set(n, divisions(book, "chapter").map((chapter) => ({
      n: chapter.getAttribute("n")!,
      sections: divisions(chapter, "section").map((section) =>
        ({ n: section.getAttribute("n")!, text: plain(section).replace(/\s+/gu, " ").trim() })).filter((s) => s.text),
    })));
  }
  return out;
}

export async function livy(latin: string, english: string): Promise<WorkText[]> {
  const text = books(latin);
  const translation = books(english);
  const headings = await readHeadings(join(import.meta.dir, "headings.tsv"));
  return LIVY_BOOKS.map((book) => {
    const roberts = new Map(translation.get(book)!.map((c) => [c.n === "0" ? "pr" : c.n, c]));
    const chapters = text.get(book)!;
    const sections = chapters.flatMap((chapter, c) => chapter.sections.map((s) => ({ ...s, chapter: chapter.n, c })));
    // Each sentence with the chapter Perseus puts it in, which is now and then a chapter out.
    const english = chapters.flatMap((chapter, c) => {
      const facing = roberts.get(chapter.n);
      roberts.delete(chapter.n);
      return facing ? sentences(facing.sections.map((s) => s.text).join(" ")).map((sentence) => ({ sentence, c })) : [];
    });
    if (roberts.size) throw new Error(`Livy ${book}: the Latin lacks Roberts's chapters ${[...roberts.keys()].join(", ")}`);
    const breaks = new Set(sections.flatMap((s, i) => i && s.c !== sections[i - 1]!.c ? [i] : []));
    const groups = align(sections.map((s) => s.text), english.map((e) => e.sentence), {
      maxLatin: 4, maxEnglish: 8, breaks, band: 80,
      extra: (i, _a, j, b) => {
        let cost = 0;
        for (let k = j; k < j + b; k++) if (english[k]!.c !== sections[i]!.c) cost += 0.6;
        return cost;
      },
    });
    const passages: Passage[] = [];
    let s = 0;
    let e = 0;
    for (const [a, b] of groups) {
      const held = sections.slice(s, s += a);
      const id = (section: { chapter: string; n: string }) => `${book}.${section.chapter}.${section.n}`;
      const first = held[0]!;
      passages.push({
        id: id(first),
        ...(held.length > 1 ? { holds: held.slice(1).map(id) } : {}),
        ...(s - a && sections[s - a - 1]!.c === first.c ? { continues: true as const } : {}),
        // Stray line numbers of the printed page stand in the Latin; its angle brackets are the editors' supplements.
        la: tidyLatin(LATIN.reduce((out, [from, to]) => out.replace(from, to), held.map((h) => h.text).join(" "))
          .replace(/ \d+(?= )/gu, "").replace(/</gu, "⟨").replace(/>/gu, "⟩")
          .replace(/(?<=[:;,] )(["']) (?=\p{L})/gu, "$1").replace(/(?<=[.?!]) "(?= |$)/gu, "\"")),
        en: [tidyEnglish(english.slice(e, e += b).map((x) => x.sentence).join(" "))],
      });
    }
    reopen(passages, OPENS);
    return { slug: `livy-${book}`, passages, outline: outlineOf(passages, headings, book) };
  });
}
