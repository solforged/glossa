// Alignment and scholarly crosswalks for the Principal Upaniṣads (Kena, Kaṭha, Muṇḍaka, Chāndogya):
// - Pairs Sanskrit Wikisource sandhied verses with DCS CoNLL-U morphology via packs/san/build/align.ts.
// - Extracts Kaṭha Upaniṣad directly from DCS's native sandhied MWT sentences with exact verse counters.
// - Crosswalks documented numbering discrepancies between Sanskrit Wikisource, DCS, and Max Müller's SBE.
import { alignSanskritSection, type AlignedSurfaceToken, type SectionAlignmentStats } from "../../../../packs/san/build/align";
import { parseConllu } from "../../../../packs/san/build/conllu";
import { written } from "../readings";
import type { SanskritVerse } from "./lib/sanskrit";
import type { SbeVerse } from "./lib/sbe";

export interface AlignedUpanishadVerse {
  division: string;
  verse: number;
  lines: AlignedSurfaceToken[][];
}

// Chāndogya verses where Max Müller's SBE Vol. 1 combined a trailing canonical Sanskrit verse onto the
// preceding numbered paragraph (verified line-by-line against SBE Vol. 1 DjVu pages).
const CHANDOGYA_MERGE_INTO_PREV = new Set([
  "1.3.12",
  "2.13.2",
  "3.11.6",
  "4.8.4",
  "4.17.10",
  "5.24.5",
  "6.15.3",
  "6.16.3",
  "8.2.10",
  "8.5.4",
  "8.6.6",
  "8.7.4",
  "8.12.6",
]);

/**
 * ChU 2.13.1–2, which Max Müller left untranslated, printing the Sanskrit in a footnote under the line "Next follows
 * the Vāmadevya as interwoven in generation": the reader's own English, in his manner.
 */
const CHANDOGYA_2_13: readonly string[] = [
  "He beckons to her: that is the Hiṅkāra. He makes his wish known: that is the Prastāva. He lies down with the " +
    "woman: that is the Udgītha. He lies upon the woman: that is the Pratihāra. He comes to his time: that is the " +
    "Nidhana. He comes to the end: that is the Nidhana. This is the Vāmadevya Sāman, as interwoven in generation.",
  "He who thus knows this Vāmadevya interwoven in generation couples, and from every coupling he has offspring. He " +
    "reaches the full life, he lives long, becomes great with children and cattle, great by fame. The rule is, 'Let " +
    "him shun no woman.'",
];

/**
 * Normalizes Chāndogya SBE verses so every English row aligns 1-to-1 with Sanskrit Wikisource:
 * - ChU 2.13: the reader's own English where Müller has none.
 * - ChU 5.21: Müller's first paragraph runs on into the chain of 5.21.2 ("If Apāna is satisfied…"); give it to 5.21.2.
 * - ChU 2.23: Max Müller split canonical 2.23.1 ("Three branches of the law…") across numbered 1 & 2,
 *   shifting 2.23.2–3 to 3–4; merge 1+2 back into 2.23.1 and shift 3→2, 4→3.
 */
export function normalizeChandogyaSbe(verses: readonly SbeVerse[]): SbeVerse[] {
  const out: SbeVerse[] = [];
  let chain = "";
  for (let i = 0; i < verses.length; i++) {
    const v = verses[i]!;
    if (v.division === "2.13" && v.verse === 1) {
      out.push({ ...v, paragraphs: [...CHANDOGYA_2_13], notes: [] });
      continue;
    }
    if (v.division === "5.21" && v.verse === 1) {
      const text = v.paragraphs.join(" ");
      const at = text.indexOf("If Apāna is satisfied");
      if (at < 0) throw new Error("ChU 5.21.1: the chain of 5.21.2 is not where it was");
      chain = text.slice(at).trim();
      out.push({ ...v, paragraphs: [text.slice(0, at).trim()] });
      continue;
    }
    if (v.division === "5.21" && v.verse === 2) {
      const [first = "", ...rest] = v.paragraphs;
      out.push({ ...v, paragraphs: [`'${chain} ${first.replace(/^'/u, "")}`, ...rest] });
      continue;
    }
    if (v.division === "2.23" && v.verse === 1 && verses[i + 1]?.division === "2.23" && verses[i + 1]?.verse === 2) {
      const next = verses[++i]!;
      out.push({
        ...v,
        paragraphs: [...v.paragraphs, ...next.paragraphs],
        notes: [...v.notes, ...next.notes],
      });
      continue;
    }
    if (v.division === "2.23" && v.verse >= 3) {
      out.push({ ...v, verse: v.verse - 1 });
      continue;
    }
    out.push(v);
  }
  return out;
}

/**
 * Merges trailing Chāndogya Sanskrit verses that Max Müller translated inside the preceding numbered verse
 * so zero Sanskrit text is dropped and every row aligns 1-to-1 with SBE English.
 */
export function normalizeChandogyaSanskrit(verses: readonly SanskritVerse[]): SanskritVerse[] {
  const out: SanskritVerse[] = [];
  for (const v of verses) {
    const key = `${v.division}.${v.verse}`;
    if (CHANDOGYA_MERGE_INTO_PREV.has(key) && out.length && out[out.length - 1]!.division === v.division) {
      const prev = out[out.length - 1]!;
      out[out.length - 1] = { ...prev, lines: [...prev.lines, ...v.lines] };
      continue;
    }
    out.push(v);
  }
  return out;
}

/**
 * Normalizes Kaṭha SBE verses:
 * - SBE Vol. 15 (1884 print) misprinted Kaṭha 1.3.15–17 as 18–20; restore canonical 15–17.
 * - Drop 2.3.19 (closing śānti mantra "May He protect us both", absent from DCS, matching Kena/Muṇḍaka/Chāndogya).
 */
export function normalizeKathaSbe(verses: readonly SbeVerse[]): SbeVerse[] {
  const out: SbeVerse[] = [];
  for (const v of verses) {
    if (v.division === "2.3" && v.verse === 19) continue;
    if (v.division === "1.3" && v.verse >= 18 && v.verse <= 20) {
      out.push({ ...v, verse: v.verse - 3 });
      continue;
    }
    out.push(v);
  }
  return out;
}

/**
 * Parses one DCS Kaṭhopaniṣad Vallī file (1..6 -> canonical divisions 1.1..1.3, 2.1..2.3).
 * Its sentences' text lines are the lines, with DCS's analysis of each written word (readings.ts); in Vallī 2, merges
 * DCS's 3-word counter 16 ("om ity etat") onto canonical 1.2.15 and shifts DCS 17..26 to canonical 16..25.
 */
export function parseKathaDcsValli(valliSeq: number, dcsRaw: string): AlignedUpanishadVerse[] {
  const adhyaya = valliSeq <= 3 ? 1 : 2;
  const valli = valliSeq <= 3 ? valliSeq : valliSeq - 3;
  const division = `${adhyaya}.${valli}`;
  const sentences = parseConllu(dcsRaw);

  const byVerse = new Map<number, AlignedSurfaceToken[][]>();
  for (const sent of sentences) {
    let verse = sent.verse;
    if (verse === null) throw new Error(`Kaṭha Vallī ${valliSeq}: missing sent_counter on ${sent.id}`);
    if (valliSeq === 2) {
      if (verse === 16) verse = 15;
      else if (verse >= 17) verse -= 1;
    }
    const list = byVerse.get(verse) ?? [];
    list.push(written(`katha ${division}.${verse}.${sent.part}`, sent));
    byVerse.set(verse, list);
  }

  return [...byVerse.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([verse, lines]) => ({ division, verse, lines }));
}

/**
 * Repairs 144 Chāndogya DCS rows where the UD export left FORM=_ on indeclinable words (oṃ, vā, yadi, ced, hanta…)
 * while retaining exact LEMMA, UPOS, and LemmaId, so parseConllu and surface alignment stay intact.
 */
function repairBlankForms(dcsRaw: string): string {
  return dcsRaw.replace(/^(\d+)\t_\t([^\t]+)\t([^\r\n]*)$/gmu, (_, id: string, lemma: string, rest: string) =>
    `${id}\t${lemma}\t${lemma}\t${rest.replace("Unsandhied=_", `Unsandhied=${lemma}`)}`);
}

/**
 * Aligns one division's Sanskrit Wikisource verses (Kena khaṇḍa, Muṇḍaka khaṇḍa, or Chāndogya khaṇḍa)
 * onto its corresponding DCS CoNLL-U file using the shared semi-global Sanskrit aligner.
 */
export function alignUpanishadDivision(
  verses: readonly SanskritVerse[],
  dcsRaw: string | undefined,
): { verses: AlignedUpanishadVerse[]; stats: SectionAlignmentStats } {
  if (!dcsRaw) {
    // Handles the single DCS omission (ChU 7.16): keep surface text visible and unanalysed (candidate-filled later).
    let tokens = 0;
    const out: AlignedUpanishadVerse[] = verses.map((v) => ({
      division: v.division,
      verse: v.verse,
      lines: v.lines.map((line) =>
        line.trim().split(/\s+/).filter(Boolean).map((form) => {
          if (form !== "|" && form !== "||") tokens++;
          return { form, words: [], unanalysed: true };
        }),
      ),
    }));
    return { verses: out, stats: { tokens, aligned: 0, rejected: 0, unannotated: tokens } };
  }

  const sentences = parseConllu(repairBlankForms(dcsRaw));
  const { units, stats } = alignSanskritSection(
    verses.map((v) => v.lines),
    sentences,
  );
  return {
    verses: verses.map((v, i) => ({ division: v.division, verse: v.verse, lines: units[i]! })),
    stats,
  };
}
