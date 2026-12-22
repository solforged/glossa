// Reads the first part of the OpenITI file of Ibn ʿAbd al-Ḥakam's Futūḥ Miṣr (sources.ts TEXTS.futuh) into works and
// rows, as lib/openiti.ts reads the Muqaddimah's: from the author's preface through the conquest of Egypt, the
// topography of al-Fusṭāṭ and the government of the conquered land, to the digging of the Commander of the Faithful's
// canal, the forty sections (dhikr) before the conquest of the Fayyum (ذكر فتح الفيوم), which is where the parser stops.
// data/futuh/units.json lists the sections the reader has published so far (tools/units.ts --works).
//
// The file is the edition of Maktabat al-Thaqāfa al-Dīniyya (Cairo, 1415/1995), typed for al-Maktaba al-Shāmila
// #11404 and carried into OpenITI as mARkdown. Its editor builds on Torrey's edition (Yale, 1922), whose manuscripts he
// lists, and marks where ʿĀmir's of 1961 goes wrong. A section of the book is a work, titled by its heading; its rows are
// the edition's paragraphs, mostly one report (khabar) with its chain of transmitters each. What the file does, and what
// this parser does about it:
//
//   ### | heading                      opens a section, so a work. [ ] around the preface's heading are the editor's.
//   # text                             opens a paragraph.
//   ~~text                             continues the paragraph over the wrapped line.
//   # hemistich %~% hemistich          a line of verse. The run of verse lines between two prose paragraphs is one verse
//                                      row, its hemistichs " ... " apart as in the Muqaddimah.
//   PageV01P019, ms001                 a page of the edition, a folio of the manuscript. Dropped.
//   «1»                                a footnote reference; the footnotes are not in the file. Dropped.
//   (1 … 1), (* … *)                   the editor's marks around a passage that he annotates (a parallel in another
//                                      source, a variant). The marks are dropped, the passage kept.
//   [ … ]                              words the editor supplies from another manuscript. The brackets are dropped, the
//                                      words kept.
//
// After the marks go, a space left before a closing mark (، . : ؛ ؟ ! » )) or after an opening one (« () is removed. A
// long paragraph is cut into rows at sentence ends as the Muqaddimah's are (data/futuh/cuts.tsv), the later pieces
// marked `continues`. Anything else throws: a line that is none of these, a character outside the Arabic letters and
// the text's punctuation, a section that is not where FUTUH_WORKS says.
import { splitParagraph, type Cuts, type OitiRow, type OitiWork } from "./openiti";

/** The sections the reader covers, in the file's order. The English titles are this project's own. */
export const FUTUH_WORKS: readonly { slug: string; heading: string; titleEn: string }[] = [
  { slug: "futuh-1", heading: "مقدمة ابن عبد الحكم", titleEn: "Ibn ʿAbd al-Ḥakam's Preface" },
  { slug: "futuh-2", heading: "ذكر وصية رسول الله صلى الله عليه وسلم بالقبط", titleEn: "The Prophet's Charge Concerning the Copts" },
  { slug: "futuh-3", heading: "ذكر بعض فضائل مصر", titleEn: "Some of the Merits of Egypt" },
  { slug: "futuh-4", heading: "ذكر نزول القبط بمصر وسكناهم بها", titleEn: "How the Copts Came to Egypt and Settled There" },
  { slug: "futuh-5", heading: "ذكر دخول إبراهيم مصر", titleEn: "Abraham Comes to Egypt" },
  { slug: "futuh-6", heading: "ذكر ظفر العمالقة بمصر وأمر يوسف", titleEn: "The Amalekites Win Egypt, and the Story of Joseph" },
  { slug: "futuh-7", heading: "ذكر استنباط الفيوم", titleEn: "The Making of the Fayyum" },
  { slug: "futuh-8", heading: "ذكر دخول أهل يوسف مصر ووفاة يعقوب ودفنه", titleEn: "Joseph's Family Comes to Egypt; the Death and Burial of Jacob" },
  { slug: "futuh-9", heading: "ذكر وفاة يوسف", titleEn: "The Death of Joseph" },
  { slug: "futuh-10", heading: "ذكر ملوك مصر بعد زمان يوسف", titleEn: "The Kings of Egypt after Joseph's Time" },
  { slug: "futuh-11", heading: "ذكر حمل عظام يوسف إلى الشام", titleEn: "Joseph's Bones Are Carried to Syria" },
  { slug: "futuh-12", heading: "ذكر خروج بنى إسرائيل من مصر", titleEn: "The Children of Israel Leave Egypt" },
  { slug: "futuh-13", heading: "ذكر الملكة دلوكة", titleEn: "Queen Dalūka" },
  { slug: "futuh-14", heading: "ذكر عمل البرابى", titleEn: "The Making of the Temples" },
  { slug: "futuh-15", heading: "ذكر ملوك مصر بعد العجوز دلوكة", titleEn: "The Kings of Egypt after the Old Woman Dalūka" },
  { slug: "futuh-16", heading: "ذكر دخول بخت نصر مصر", titleEn: "Nebuchadnezzar Enters Egypt" },
  { slug: "futuh-17", heading: "ذكر ظهور الروم وفارس على مصر", titleEn: "The Romans and the Persians Master Egypt" },
  { slug: "futuh-18", heading: "ذكر انكشاف فارس عن الروم", titleEn: "The Persians Fall Back before the Romans" },
  { slug: "futuh-19", heading: "ذكر بناء الاسكندرية", titleEn: "The Building of Alexandria" },
  { slug: "futuh-20", heading: "ذكر كتاب رسول الله صلى الله عليه واله إلى المقوقس", titleEn: "The Prophet's Letter to al-Muqawqis" },
  { slug: "futuh-21", heading: "ذكر سبب دخول عمرو بن العاص مصر", titleEn: "Why ʿAmr ibn al-ʿĀṣ Entered Egypt" },
  { slug: "futuh-22", heading: "ذكر فتح مصر", titleEn: "The Conquest of Egypt" },
  { slug: "futuh-23", heading: "ذكر من قال إن مصر فتحت بصلح", titleEn: "Those Who Say Egypt Was Taken by Treaty" },
  { slug: "futuh-24", heading: "ذكر من قال فتحت مصر عنوة", titleEn: "Those Who Say Egypt Was Taken by Force" },
  { slug: "futuh-25", heading: "ذكر الخطط", titleEn: "The Laying Out of al-Fusṭāṭ" },
  { slug: "futuh-26", heading: "ذكر من اختط حول المسجد الجامع مع عمرو بن العاص", titleEn: "Those Who Marked Out Plots around the Congregational Mosque with ʿAmr ibn al-ʿĀṣ" },
  { slug: "futuh-27", heading: "خطط الجيزة", titleEn: "The Plots of Giza" },
  { slug: "futuh-28", heading: "ذكر أخائذ الإسكندرية", titleEn: "The Houses Taken at Alexandria" },
  { slug: "futuh-29", heading: "الزيادة فى المسجد الجامع", titleEn: "The Enlargement of the Congregational Mosque" },
  { slug: "futuh-30", heading: "ذكر القطائع", titleEn: "The Land Grants" },
  { slug: "futuh-31", heading: "خروج عمرو إلى الريف", titleEn: "ʿAmr Goes Out to the Countryside" },
  { slug: "futuh-32", heading: "ذكر مرتبع الجند", titleEn: "The Army's Spring Pastures" },
  { slug: "futuh-33", heading: "ذكر خيل مصر", titleEn: "The Horses of Egypt" },
  { slug: "futuh-34", heading: "ذكر مقاسمة عمر بن الخطاب العمال", titleEn: "ʿUmar ibn al-Khaṭṭāb Takes Half of His Governors' Wealth" },
  { slug: "futuh-35", heading: "ذكر النيل", titleEn: "The Nile" },
  { slug: "futuh-36", heading: "ذكر الجزية", titleEn: "The Poll Tax" },
  { slug: "futuh-37", heading: "ذكر المقطم", titleEn: "Al-Muqaṭṭam" },
  { slug: "futuh-38", heading: "ذكر استبطاء عمر بن الخطاب عمرو بن العاص فى الخراج", titleEn: "ʿUmar ibn al-Khaṭṭāb Finds ʿAmr ibn al-ʿĀṣ Slow with the Land Tax" },
  { slug: "futuh-39", heading: "ذكر نهي الجند عن الزرع", titleEn: "The Army Forbidden to Farm" },
  { slug: "futuh-40", heading: "ذكر حفر خليج أمير المؤمنين", titleEn: "The Digging of the Canal of the Commander of the Faithful" },
];

/** The heading after the last section the parser reads. */
const STOP = "ذكر فتح الفيوم";

/** The lines of the file the sections run over: the preface's heading to the line before STOP. */
export const FUTUH_LINES: readonly [number, number] = [39, 4186];

const HEADER_END = "#META#Header#End#";
const HEADING = /^### \| (.+)$/u;
const MARKERS = /PageV\d+P\d+|\bms\d+\b|«\d+»|\(\*|\*\)|\(\d+|\d+\)|[[\]]/gu;
const SPACE_BEFORE = /\s+(?=[،.:؛؟!»)])/gu;
const SPACE_AFTER = /(?<=[«(])\s+/gu;
const HEMISTICHS = " %~% ";

/** Arabic letters, space and the text's punctuation. */
const ALLOWED = /^[\u0621-\u064A .،؛؟:!«»()\-]+$/u;

/** A line of the file without its markers, single-spaced. */
function clean(raw: string, where: string): string {
  const text = raw.replace(MARKERS, " ").replace(/\s+/gu, " ").replace(SPACE_BEFORE, "").replace(SPACE_AFTER, "").trim();
  const bare = text.replace(HEMISTICHS, " ");
  if (bare && !ALLOWED.test(bare)) {
    const bad = [...bare].find((ch) => !ALLOWED.test(ch))!;
    throw new Error(`${where}: unexpected character ${JSON.stringify(bad)} (U+${bad.codePointAt(0)!.toString(16)}) in ${JSON.stringify(text)}`);
  }
  return text;
}

interface Paragraph {
  kind: "prose" | "verse";
  parts: string[];
  first: number;
  last: number;
}

export function parseFutuh(markdown: string, cuts: Cuts): OitiWork[] {
  const file = markdown.split("\n");
  const start = file.indexOf(HEADER_END);
  if (start < 0) throw new Error(`the file has no "${HEADER_END}" line`);

  const sections: { heading: string; line: number; paragraphs: Paragraph[] }[] = [];
  let last = start + 1;
  for (let no = start + 2; no <= file.length; no++) {
    const raw = file[no - 1]!;
    const where = `line ${no}`;
    if (!raw.trim()) continue;
    const heading = HEADING.exec(raw);
    if (heading) {
      const title = clean(heading[1]!.replace(/^\[(.*)\]$/u, "$1"), where);
      if (title === STOP) break;
      sections.push({ heading: title, line: no, paragraphs: [] });
      last = no;
      continue;
    }
    const section = sections.at(-1);
    if (!section) throw new Error(`${where}: text before the first heading: ${JSON.stringify(raw.slice(0, 60))}`);
    const wrapped = raw.startsWith("~~");
    if (!wrapped && !raw.startsWith("# ")) throw new Error(`${where}: not a heading, paragraph or continuation: ${JSON.stringify(raw.slice(0, 60))}`);
    const text = clean(raw.slice(2), where);
    last = no;
    if (!text) continue;
    const previous = section.paragraphs.at(-1);
    if (wrapped) {
      if (!previous || previous.kind !== "prose") throw new Error(`${where}: a continuation after ${previous ? "verse" : "the heading"}`);
      previous.parts.push(text);
      previous.last = no;
    } else if (text.includes(HEMISTICHS)) {
      if (text.split(HEMISTICHS).length !== 2) throw new Error(`${where}: a verse line with other than two hemistichs`);
      const line = text.replace(HEMISTICHS, " ... ");
      if (previous?.kind === "verse") {
        previous.parts.push(line);
        previous.last = no;
      } else section.paragraphs.push({ kind: "verse", parts: [line], first: no, last: no });
    } else {
      section.paragraphs.push({ kind: "prose", parts: [text], first: no, last: no });
    }
  }
  if (sections[0]?.line !== FUTUH_LINES[0] || last !== FUTUH_LINES[1]) {
    throw new Error(`the sections run over lines ${sections[0]?.line}–${last}, not ${FUTUH_LINES.join("–")}`);
  }

  const headings = sections.map((section) => section.heading);
  if (headings.join("\n") !== FUTUH_WORKS.map((work) => work.heading).join("\n")) {
    const at = headings.findIndex((heading, i) => heading !== FUTUH_WORKS[i]?.heading);
    throw new Error(`section ${at + 1} of the file is ${JSON.stringify(headings[at])}, FUTUH_WORKS expects ${JSON.stringify(FUTUH_WORKS[at]?.heading)}`);
  }
  return FUTUH_WORKS.map((spec, w): OitiWork => {
    const section = sections[w]!;
    const rows: OitiRow[] = [];
    for (const paragraph of section.paragraphs) {
      const base = { work: spec.slug, kind: paragraph.kind, source: [paragraph.first, paragraph.last] as [number, number] };
      if (paragraph.kind === "verse") {
        const n = rows.length + 1;
        rows.push({ ...base, pid: `${spec.slug}.${n}`, n, text: paragraph.parts.join(" "), lines: paragraph.parts });
        continue;
      }
      splitParagraph(paragraph.parts.join(" "), cuts.get(paragraph.first)).forEach((piece, k) => {
        const n = rows.length + 1;
        rows.push({ ...base, pid: `${spec.slug}.${n}`, n, text: piece, ...(k > 0 ? { continues: true as const } : {}) });
      });
    }
    if (!rows.length) throw new Error(`${spec.slug}: no paragraphs`);
    const next = sections[w + 1]?.line;
    return {
      slug: spec.slug, titleEn: spec.titleEn, titleAr: section.heading, rows,
      first: section.line, last: next ? next - 1 : last, opening: { line: section.line, level: 1 },
    };
  });
}
