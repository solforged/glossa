// The rows of Goethe's Faust I, from the pinned GerDraCor TEI text and Bayard Taylor's translation, aligned by
// goethe/lib/faust1.ts: each verse or prose unit is paired with its pinned UDPipe 2 CoNLL-U paragraph character for
// character. Verse and drama rows do not fit a paragraph model, so the units' lines are cut from the tagged sentences
// here and only the words are made by the shared builder.
import { join } from "node:path";
import { GERMAN } from "../../../../packs/deu/build/reader";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { parseConlluUnit, type Sentence, type Surface } from "../../../../scripts/core/conllu";
import { cacheDir } from "../../../../scripts/core/fetch";
import { readPinned } from "../../../../scripts/core/pins";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { mergeStrings, type Words } from "../../../../scripts/core/udpipe-reader";
import { FAUST1_CONLLU } from "../fetch";
import { alignFaust1 } from "../goethe/lib/faust1";
import { FAUST1_CONLLU_SHA, GOETHE_SOURCES } from "../sources";

/**
 * Slices a tagged CoNLL-U paragraph back into exact verse/prose lines, checking character-for-character reconstruction
 * of every line so enjambed stanzas tagged with full sentence context preserve exact line breaks.
 */
function buildLinePieces(words: Words, sentences: readonly Sentence[], expectedLines: readonly string[], table: AnalysisTable, where: string): Piece[][] {
  const flat: { surf: Surface; spaceAfter: boolean }[] = [];
  for (let s = 0; s < sentences.length; s++) {
    const surfaces = sentences[s]!.surfaces;
    for (let i = 0; i < surfaces.length; i++) {
      const isLastInSent = i === surfaces.length - 1;
      const spaceAfter = isLastInSent ? s < sentences.length - 1 : surfaces[i]!.spaceAfter;
      flat.push({ surf: surfaces[i]!, spaceAfter });
    }
  }

  const out: Piece[][] = [];
  let idx = 0;
  for (let l = 0; l < expectedLines.length; l++) {
    const target = expectedLines[l]!;
    const pieces: Piece[] = [];
    let rebuilt = "";
    while (rebuilt.length < target.length) {
      const item = flat[idx++];
      if (!item) throw new Error(`${where} line ${l}: ran out of tokens rebuilding ${JSON.stringify(target)}`);
      rebuilt += item.surf.form;
      pieces.push(words.surface(item.surf, table));
      if (rebuilt.length < target.length && item.spaceAfter) {
        rebuilt += " ";
        pieces.push(" ");
      }
    }
    if (rebuilt !== target) {
      throw new Error(`${where} line ${l}: rebuilt ${JSON.stringify(rebuilt)}, expected ${JSON.stringify(target)}`);
    }
    if (l < expectedLines.length - 1 && !flat[idx - 1]!.spaceAfter) {
      throw new Error(`${where} line ${l}: expected whitespace boundary after ${JSON.stringify(target)}`);
    }
    out.push(mergeStrings(pieces));
  }
  if (idx !== flat.length) {
    throw new Error(`${where}: ${flat.length - idx} trailing tokens unconsumed`);
  }
  return out;
}

export async function faustWorks(words: Words): Promise<Work[]> {
  // Build Goethe: Faust I
  const cache = cacheDir("german");
  const deXml = await readPinned(join(cache, "goethe-faust-1-de.xml"), GOETHE_SOURCES["goethe-faust-1-de.xml"]![1], "goethe-faust-1-de.xml");
  const enTxt = await readPinned(join(cache, "goethe-faust-1-taylor.txt"), GOETHE_SOURCES["goethe-faust-1-taylor.txt"]![1], "goethe-faust-1-taylor.txt");
  const conlluText = await readPinned(FAUST1_CONLLU, FAUST1_CONLLU_SHA, "goethe/data/conllu/faust-1.conllu");

  const plan = alignFaust1(deXml, enTxt);
  const conllu = new Map(parseConlluUnit(conlluText, "faust-1", GERMAN.model).map((p) => [p.par, p]));
  if (conllu.size !== plan.paragraphs.length) {
    throw new Error(`faust-1: CoNLL-U has ${conllu.size} paragraphs, source plan has ${plan.paragraphs.length}`);
  }

  const faustTable = new AnalysisTable();
  const faustRows: Row[] = plan.rows.map((planned): Row => {
    const deUnits: SourceUnit[] = planned.de.map((u, idx): SourceUnit => {
      const key = `de-${planned.id}-${idx}`;
      if (u.kind === "head") {
        return { key, kind: "head", lines: [[u.text]] };
      }
      const par = conllu.get(u.par);
      if (!par) throw new Error(`faust-1 ${planned.id}: missing CoNLL-U paragraph ${u.par}`);
      if (u.kind === "prose") {
        if (par.text !== u.text) throw new Error(`faust-1 ${planned.id} par ${u.par}: CoNLL-U text mismatch`);
        return {
          key,
          kind: "prose",
          ...(u.speaker ? { speaker: u.speaker } : {}),
          lines: buildLinePieces(words, par.sentences, [u.text], faustTable, `faust-1 ${planned.id} p${u.par}`),
        };
      }
      const joined = u.lines.join(" ");
      if (par.text !== joined) throw new Error(`faust-1 ${planned.id} par ${u.par}: CoNLL-U text mismatch`);
      return {
        key,
        kind: "stanza",
        firstLine: u.firstLine,
        ...(u.speaker ? { speaker: u.speaker } : {}),
        lines: buildLinePieces(words, par.sentences, u.lines, faustTable, `faust-1 ${planned.id} p${u.par}`),
      };
    });

    const enUnits: TextUnit[] = planned.en.map((u, idx): TextUnit => {
      const key = `en-${planned.id}-${idx}`;
      if (u.kind === "head") return { key, kind: "head", lines: [u.text] };
      if (u.kind === "prose") return { key, kind: "prose", ...(u.speaker ? { speaker: u.speaker } : {}), lines: [u.text] };
      return { key, kind: "stanza", stichic: true, ...(u.speaker ? { speaker: u.speaker } : {}), lines: u.lines };
    });

    return { id: planned.id, sides: { de: deUnits, en: enUnits } };
  });

  const works: Work[] = [{
    slug: "faust-1",
    rows: faustRows,
    analyses: faustTable.list,
    notes: {},
    intro: [
      "<i>Faust. Der Tragödie erster Teil</i> (1808) opens with three frames—<i>Zueignung</i>, <i>Vorspiel auf dem " +
        "Theater</i>, and <i>Prolog im Himmel</i>—before the twenty-five scenes of the tragedy, from Faust’s nocturnal " +
        "monologue to Gretchen’s dungeon.",
      "Line citations follow the standard Weimar / Hamburger Ausgabe numbering (1–4612). Shared antilabe verse lines " +
        "split across speakers carry the same canonical line number (e.g. lines 299, 1698, 4611); the prose scene " +
        "<i>Trüber Tag. Feld.</i> stands unnumbered between lines 4398 and 4399. Use the outline to jump to any scene, " +
        "or jump straight to a line such as <a href=\"#/german/read/faust-1?cite=354\">Faust I 354</a> or " +
        "<a href=\"#/german/read/faust-1?cite=1700\">Faust I 1700</a>.",
    ],
  }];
  return works;
}
