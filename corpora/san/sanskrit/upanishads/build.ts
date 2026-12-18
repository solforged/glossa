// Builds the Principal Upaniṣads (Kena, Kaṭha, Muṇḍaka, and Chāndogya I–VIII) for the Sanskrit reader
// (corpora/san/sanskrit/build.ts).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pack as sanskrit } from "../../../../packs/san";
import type { AlignedSurfaceToken } from "../../../../packs/san/build/align";
import type { DcsWord } from "../../../../packs/san/build/conllu";
import { dcsMorph } from "../../../../packs/san/build/morph";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { sourceUnits, type Piece, type Row, type SourceUnit, type TextUnit, type Work } from "../../../../scripts/core/types";
import type { CollectionBuild, Dictionaries, LemmaRows } from "../common";
import {
  alignUpanishadDivision,
  normalizeChandogyaSanskrit,
  normalizeChandogyaSbe,
  normalizeKathaSbe,
  parseKathaDcsValli,
  type AlignedUpanishadVerse,
} from "./alignment";
import { parseSaUpanishad, type SanskritVerse } from "./lib/sanskrit";
import { parseSbeUpanishad, type SbeVerse } from "./lib/sbe";
import { CHANDOGYA_PRAPATHAKAS } from "./site";
import { CACHE, DCS_FILES, SA_WIKISOURCE_PAGES, SBE_PAGES } from "./sources";

const esc = (s: string) =>
  s.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;").replace(/"/gu, "&quot;");

export async function build({ dcs: dictionary }: Dictionaries): Promise<CollectionBuild> {
  const lemmaRows: LemmaRows = new Map();
  const labelledMorphs = new Set<string>();
  let grammaticalWords = 0;
  let multiwordTokens = 0;
  let alignedTokens = 0;
  let unanalysedTokens = 0;
  let rejectedTokens = 0;
  let totalNotes = 0;

  function recordLemma(word: DcsWord): void {
    const key = sanskrit.fold(word.lemma);
    const byId = lemmaRows.get(key) ?? new Map();
    lemmaRows.set(key, byId);
    const matches = word.misc.LemmaId
      ? [dictionary.byId.get(word.misc.LemmaId)]
      : dictionary.byWord.get(key) ?? [];
    for (const row of matches) if (row) byId.set(row.id, row);
  }

  function tokenAnalysis(token: AlignedSurfaceToken, wordForm: string, table: AnalysisTable): number[] {
    if (token.unanalysed || !token.words.length) return [];
    const multiword = token.words.length > 1;
    if (multiword) multiwordTokens++;
    return token.words.map((word) => {
      grammaticalWords++;
      recordLemma(word);
      const morph = dcsMorph(word.upos, word.features);
      if (!labelledMorphs.has(morph)) {
        sanskrit.describeMorph(morph); // Throws on any word class, feature or value without an English label.
        labelledMorphs.add(morph);
      }
      const unsandhied = word.misc.Unsandhied && word.misc.Unsandhied !== "_" ? word.misc.Unsandhied : word.form;
      return table.add(
        multiword || unsandhied !== wordForm.normalize("NFC")
          ? [word.lemma, morph, "e", unsandhied]
          : [word.lemma, morph, "e"],
      );
    });
  }

  /** Splits trailing punctuation (daṇḍas `|` / `||`) out of a surface token so clickable words stay clean. */
  function buildSourceLine(tokens: readonly AlignedSurfaceToken[], table: AnalysisTable, addClosingDanda?: "|" | "||"): Piece[] {
    const line: Piece[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i]!;
      // Handle non-breaking space + daṇḍa attached to the end of a token (`upāsīta\u00A0||` or `vācam\u00A0|`).
      const punctMatch = /^(.*?)(\u00A0?\|\||\u00A0?\|)$/u.exec(tok.form);
      const wordForm = punctMatch ? punctMatch[1]! : tok.form;
      const trailingPunct = punctMatch ? punctMatch[2]! : "";

      if (line.length && wordForm) line.push(" ");
      if (wordForm) {
        const ids = tokenAnalysis(tok, wordForm, table);
        if (ids.length) alignedTokens++;
        else unanalysedTokens++;
        line.push([wordForm, ids]);
      }
      if (trailingPunct) line.push(trailingPunct);
    }
    if (addClosingDanda) {
      const last = line[line.length - 1];
      if (!(typeof last === "string" && last.includes("|"))) {
        line.push(`\u00A0${addClosingDanda}`);
      }
    }
    return line;
  }

  const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

  function loadSbe(key: "kena" | "katha" | "mundaka" | "chandogya"): SbeVerse[] {
    const pages = SBE_PAGES
      .filter((p) => p.key === key)
      .sort((a, b) => a.page - b.page)
      .map((p) => readFileSync(join(CACHE, p.local), "utf8"));
    return parseSbeUpanishad(pages, key);
  }

  function loadSa(id: string, mode: "kena" | "mundaka" | "chandogya", prapathaka?: number): SanskritVerse[] {
    const pin = SA_WIKISOURCE_PAGES.find((p) => p.id === id);
    if (!pin) throw new Error(`Missing SA Wikisource pin: ${id}`);
    return parseSaUpanishad(readFileSync(join(CACHE, pin.local), "utf8"), mode, prapathaka);
  }

  function loadDcsMap(key: "kena" | "katha" | "mundaka" | "chandogya"): Map<string, string> {
    const out = new Map<string, string>();
    for (const pin of DCS_FILES) {
      if (pin.key !== key) continue;
      const raw = readFileSync(join(CACHE, pin.local), "utf8");
      if (key === "kena") {
        const m = /JUB,\s*4,\s*(\d+)/.exec(pin.path);
        if (m) out.set(String(Number(m[1]) - 17), raw); // JUB 4.18..21 -> Kena Khaṇḍa 1..4
      } else if (key === "katha") {
        const m = /KaṭhUp,\s*(\d+)/.exec(pin.path);
        if (m) out.set(m[1]!, raw); // 1..6
      } else if (key === "mundaka") {
        const m = /MuṇḍU,\s*(\d+),\s*(\d+)/.exec(pin.path);
        if (m) out.set(`${m[1]}.${m[2]}`, raw);
      } else {
        const m = /ChU,\s*(\d+),\s*(\d+)/.exec(pin.path);
        if (m) out.set(`${m[1]}.${m[2]}`, raw);
      }
    }
    return out;
  }

  function assembleWork(
    slug: string,
    alignedVerses: readonly AlignedUpanishadVerse[],
    sbeVerses: readonly SbeVerse[],
    opts: {
      rowId: (v: AlignedUpanishadVerse) => string;
      /** Source-side rubric (uses Arabic digits so iastToDevanagari renders Devanagari numerals, never Latin Roman I/II/III). */
      saHeading: (division: string) => string;
      enHeading: (division: string, sbe?: SbeVerse) => string;
      verseKind: "stanza" | "prose";
      addKathaDandas?: boolean;
    },
  ): { work: Work; table: AnalysisTable } {
    const table = new AnalysisTable();
    const sbeMap = new Map(sbeVerses.map((v) => [`${v.division}.${v.verse}`, v]));
    const rows: Row[] = [];
    const notes: Record<string, string> = {};
    const seenDivs = new Set<string>();
    let matchedEn = 0;

    for (const v of alignedVerses) {
      const key = `${v.division}.${v.verse}`;
      const en = sbeMap.get(key);
      if (!en) throw new Error(`${slug}: missing SBE English translation for ${key}`);
      matchedEn++;

      const id = opts.rowId(v);
      const isDivStart = !seenDivs.has(v.division);
      seenDivs.add(v.division);

      const saLines: Piece[][] = v.lines.map((toks, idx) =>
        buildSourceLine(
          toks,
          table,
          opts.addKathaDandas ? (idx === v.lines.length - 1 ? "||" : "|") : undefined,
        ),
      );
      const saUnits: SourceUnit[] = [];
      if (isDivStart) {
        saUnits.push({ kind: "head", key: `${id}.head`, lines: [[opts.saHeading(v.division)]] });
      }
      saUnits.push({ kind: opts.verseKind, key: id, lines: saLines });

      const noteKeys: string[] = [];
      for (let ni = 0; ni < en.notes.length; ni++) {
        const noteKey = `${id}.n${ni + 1}`;
        notes[noteKey] = `<p>${esc(en.notes[ni]!.text)}</p>`;
        noteKeys.push(noteKey);
        totalNotes++;
      }

      const enUnits: TextUnit[] = [];
      if (isDivStart) {
        enUnits.push({ kind: "head", key: `${id}.head`, lines: [opts.enHeading(v.division, en)] });
      }
      if (opts.verseKind === "prose") {
        en.paragraphs.forEach((p, pi) => {
          enUnits.push({
            kind: "prose",
            key: `${id}.${pi + 1}`,
            lines: [p],
            ...(pi === en.paragraphs.length - 1 && noteKeys.length ? { notes: noteKeys } : {}),
          });
        });
      } else {
        enUnits.push({
          kind: "prose",
          key: id,
          lines: en.paragraphs,
          ...(noteKeys.length ? { notes: noteKeys } : {}),
        });
      }

      rows.push({
        id,
        sides: {
          sa: saUnits,
          en: enUnits,
        },
      });
    }

    if (matchedEn !== sbeVerses.length) {
      const used = new Set(alignedVerses.map((v) => `${v.division}.${v.verse}`));
      const leftover = sbeVerses.filter((v) => !used.has(`${v.division}.${v.verse}`)).map((v) => `${v.division}.${v.verse}`);
      throw new Error(`${slug}: ${leftover.length} unmatched SBE English verses: ${leftover.slice(0, 10).join(", ")}`);
    }

    return { work: { slug, rows, analyses: table.list, notes }, table };
  }

  const works: Work[] = [];
  const tables = new Map<string, AnalysisTable>();
  const summaryLines: string[] = [];

  // 1. Kena Upaniṣad (4 khaṇḍas, 35 verses)
  {
    const sa = loadSa("kena", "kena");
    const en = loadSbe("kena");
    const dcs = loadDcsMap("kena");
    const aligned: AlignedUpanishadVerse[] = [];
    let tokTotal = 0;
    let tokAligned = 0;
    for (let k = 1; k <= 4; k++) {
      const div = String(k);
      const res = alignUpanishadDivision(sa.filter((v) => v.division === div), dcs.get(div));
      aligned.push(...res.verses);
      tokTotal += res.stats.tokens;
      tokAligned += res.stats.aligned;
      rejectedTokens += res.stats.rejected;
    }
    const { work, table } = assembleWork("kena", aligned, en, {
      rowId: (v) => `${v.division}.${v.verse}`,
      saHeading: (div) => `Khaṇḍa ${div}`,
      enHeading: (div) => `Khaṇḍa ${ROMAN[Number(div)] ?? div}`,
      verseKind: "stanza",
    });
    works.push(work);
    tables.set(work.slug, table);
    summaryLines.push(`kena: ${work.rows.length} verses, ${tokAligned}/${tokTotal} exact tokens (${((tokAligned / tokTotal) * 100).toFixed(1)}%)`);
  }

  // 2. Kaṭha Upaniṣad (2 adhyāyas × 3 vallīs = 6 vallīs, 119 verses)
  {
    const en = normalizeKathaSbe(loadSbe("katha"));
    const dcs = loadDcsMap("katha");
    const aligned: AlignedUpanishadVerse[] = [];
    for (let v = 1; v <= 6; v++) {
      const raw = dcs.get(String(v));
      if (!raw) throw new Error(`Missing DCS Kaṭha Vallī ${v}`);
      aligned.push(...parseKathaDcsValli(v, raw));
    }
    const { work, table } = assembleWork("katha", aligned, en, {
      rowId: (v) => `${v.division}.${v.verse}`,
      saHeading: (div) => {
        const [a, v] = div.split(".");
        return `Adhyāya ${a} · Vallī ${v}`;
      },
      enHeading: (div) => {
        const [a, v] = div.split(".").map(Number);
        return `Adhyāya ${ROMAN[a!] ?? a} · Vallī ${v}`;
      },
      verseKind: "stanza",
      addKathaDandas: true,
    });
    works.push(work);
    tables.set(work.slug, table);
    summaryLines.push(`katha: ${work.rows.length} verses (native DCS sandhi + MWT)`);
  }

  // 3. Muṇḍaka Upaniṣad (3 muṇḍakas × 2 khaṇḍas = 6 khaṇḍas, 64 verses)
  {
    const sa = loadSa("mundaka", "mundaka");
    const en = loadSbe("mundaka");
    const dcs = loadDcsMap("mundaka");
    const aligned: AlignedUpanishadVerse[] = [];
    let tokTotal = 0;
    let tokAligned = 0;
    for (let m = 1; m <= 3; m++) {
      for (let k = 1; k <= 2; k++) {
        const div = `${m}.${k}`;
        const res = alignUpanishadDivision(sa.filter((v) => v.division === div), dcs.get(div));
        aligned.push(...res.verses);
        tokTotal += res.stats.tokens;
        tokAligned += res.stats.aligned;
        rejectedTokens += res.stats.rejected;
      }
    }
    const { work, table } = assembleWork("mundaka", aligned, en, {
      rowId: (v) => `${v.division}.${v.verse}`,
      saHeading: (div) => {
        const [m, k] = div.split(".");
        return `Muṇḍaka ${m} · Khaṇḍa ${k}`;
      },
      enHeading: (div) => {
        const [m, k] = div.split(".").map(Number);
        return `Muṇḍaka ${ROMAN[m!] ?? m} · Khaṇḍa ${k}`;
      },
      verseKind: "stanza",
    });
    works.push(work);
    tables.set(work.slug, table);
    summaryLines.push(`mundaka: ${work.rows.length} verses, ${tokAligned}/${tokTotal} exact tokens (${((tokAligned / tokTotal) * 100).toFixed(1)}%)`);
  }

  // 4. Chāndogya Upaniṣad (8 Prapāṭhakas, 154 khaṇḍas, 618 verses)
  {
    const allEn = normalizeChandogyaSbe(loadSbe("chandogya"));
    const dcs = loadDcsMap("chandogya");
    for (const spec of CHANDOGYA_PRAPATHAKAS) {
      const p = spec.number;
      const slug = `chandogya-${p}`;
      const sa = normalizeChandogyaSanskrit(loadSa(slug, "chandogya", p));
      const en = allEn.filter((v) => v.division.startsWith(`${p}.`));
      const khandas = [...new Set(sa.map((v) => Number(v.division.split(".")[1])))].sort((a, b) => a - b);
      const aligned: AlignedUpanishadVerse[] = [];
      let tokTotal = 0;
      let tokAligned = 0;
      for (const k of khandas) {
        const div = `${p}.${k}`;
        const res = alignUpanishadDivision(sa.filter((v) => v.division === div), dcs.get(div));
        aligned.push(...res.verses);
        tokTotal += res.stats.tokens;
        tokAligned += res.stats.aligned;
        rejectedTokens += res.stats.rejected;
      }
      const { work, table } = assembleWork(slug, aligned, en, {
        rowId: (v) => `${v.division.split(".")[1]}.${v.verse}`,
        saHeading: (div) => `Khaṇḍa ${div.split(".")[1]}`,
        enHeading: (div) => `Khaṇḍa ${div.split(".")[1]}`,
        verseKind: "prose",
      });
      works.push(work);
      tables.set(work.slug, table);
      summaryLines.push(`${slug}: ${khandas.length} khaṇḍas, ${work.rows.length} verses, ${tokAligned}/${tokTotal} exact tokens (${((tokAligned / tokTotal) * 100).toFixed(1)}%)`);
    }
  }

  // Fill the small tail of unannotated tokens (including ChU 7.16) from unambiguously attested corpus forms (src="a").
  const attested = new Map<string, Map<string, { lemma: string; morph: string; count: number }>>();
  function eachWord(work: Work, visit: (piece: [string, number[]]) => void): void {
    for (const row of work.rows) for (const unit of sourceUnits(row, "sa")) for (const line of unit.lines) {
      for (const piece of line) if (typeof piece !== "string") visit(piece as [string, number[]]);
    }
  }
  for (const work of works) {
    eachWord(work, ([form, ids]) => {
      const analysis = ids.length === 1 ? work.analyses[ids[0]!] : undefined;
      if (!analysis || analysis[2] !== "e") return;
      const key = sanskrit.fold(form);
      const tally = attested.get(key) ?? new Map();
      const k = `${analysis[0]}\t${analysis[1]}`;
      const entry = tally.get(k) ?? { lemma: analysis[0], morph: analysis[1], count: 0 };
      entry.count++;
      tally.set(k, entry);
      attested.set(key, tally);
    });
  }

  let candidateTokens = 0;
  for (const work of works) {
    const table = tables.get(work.slug)!;
    eachWord(work, (piece) => {
      if (piece[1].length) return;
      const tally = attested.get(sanskrit.fold(piece[0]));
      if (!tally) return;
      piece[1] = [...tally.values()]
        .sort((a, b) => b.count - a.count)
        .slice(0, 4)
        .map((c) => table.add([c.lemma, c.morph, "a"]));
      candidateTokens++;
      unanalysedTokens--;
    });
  }

  return {
    works,
    lemmaRows,
    summary: [
      ...summaryLines,
      `DCS: ${grammaticalWords.toLocaleString()} grammatical words, ${multiwordTokens.toLocaleString()} multiword tokens; labelled morphologies: ${labelledMorphs.size}; Max Müller notes: ${totalNotes}`,
      `alignment: ${alignedTokens.toLocaleString()} exact edition tokens, ${candidateTokens.toLocaleString()} candidate-filled, ${unanalysedTokens.toLocaleString()} unanalysed (${rejectedTokens} strict-rejected)`,
    ],
  };
}
