// Builds all ten Maṇḍalas of the Rigveda (1,028 hymns, 10,552 stanzas) for the Sanskrit reader
// (corpora/san/sanskrit/build.ts).
import { join } from "node:path";
import { pack as sanskrit } from "../../../../packs/san";
import { dcsMorph } from "../../../../packs/san/build/morph";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { sourceUnits, type Piece, type Row, type SourceUnit, type TextUnit, type Work } from "../../../../scripts/core/types";
import { type CollectionBuild, countRows, type Dictionaries, type LemmaRows } from "../common";
import {
  alignRigvedaHymn,
  fixGriffith,
  parseAddressees,
  parseAufrecht,
  parseGriffith,
  repairDcsForm,
  type AlignedRigvedaToken,
} from "./alignment";
import { MANDALAS } from "./site";
import { CACHE, DCS_HYMNS } from "./sources";

export async function build({ dcs: dictionary }: Dictionaries): Promise<CollectionBuild> {
  const aufrechtByHymn = parseAufrecht(await Bun.file(join(CACHE, "vedaweb/aufrecht.csv")).text());
  const griffithByStanza = fixGriffith(
    parseGriffith(await Bun.file(join(CACHE, "vedaweb/griffith.csv")).text()),
    await Bun.file(join(import.meta.dir, "data", "griffith-fixes.tsv")).text(),
  );
  const addresseesByHymn = parseAddressees(await Bun.file(join(CACHE, "vedaweb/addressees.json")).text());

  const lemmaRows: LemmaRows = new Map();
  const labelledMorphs = new Set<string>();
  let grammaticalWords = 0;
  let multiwordTokens = 0;
  let unanalysedTokens = 0;
  let alignedTokens = 0;
  let rejectedTokens = 0;

  function piecesFor(tokens: readonly AlignedRigvedaToken[], table: AnalysisTable): Piece[] {
    const pieces: Piece[] = [];
    for (const token of tokens) {
      if (pieces.length) pieces.push(" ");
      const multiword = token.words.length > 1;
      if (multiword) multiwordTokens++;
      const ids = token.words.map((word) => {
        grammaticalWords++;
        const key = sanskrit.fold(word.lemma);
        const matches = word.misc.LemmaId
          ? [dictionary.byId.get(word.misc.LemmaId)]
          : dictionary.byWord.get(key) ?? [];
        if (word.misc.LemmaId && !matches[0]) throw new Error(`Unknown DCS LemmaId ${word.misc.LemmaId}`);
        countRows(lemmaRows, key, matches);
        const morph = dcsMorph(word.upos, word.features);
        if (!labelledMorphs.has(morph)) {
          sanskrit.describeMorph(morph); // Throws on any word class, feature or value without an English label.
          labelledMorphs.add(morph);
        }
        const unsandhied = repairDcsForm(word.misc.Unsandhied || word.form);
        return table.add(
          multiword || unsandhied !== token.form.normalize("NFC")
            ? [word.lemma, morph, "e", unsandhied]
            : [word.lemma, morph, "e"],
        );
      });
      if (!ids.length) unanalysedTokens++;
      pieces.push([token.form, ids]);
    }
    return pieces;
  }

  const hymnsByMandala = new Map<number, (typeof DCS_HYMNS)[number][]>();
  for (const h of DCS_HYMNS) {
    const list = hymnsByMandala.get(h.mandala) ?? [];
    list.push(h);
    hymnsByMandala.set(h.mandala, list);
  }

  const works: Work[] = [];
  const tables = new Map<string, AnalysisTable>();
  const mandalaSummary: string[] = [];

  for (const mandalaSpec of MANDALAS) {
    const slug = `mandala-${mandalaSpec.number}`;
    const hymns = hymnsByMandala.get(mandalaSpec.number) ?? [];
    if (hymns.length !== mandalaSpec.hymns) {
      throw new Error(`Expected ${mandalaSpec.hymns} hymns in Maṇḍala ${mandalaSpec.number}, got ${hymns.length}`);
    }
    const table = new AnalysisTable();
    tables.set(slug, table);
    const rows: Row[] = [];

    for (const h of hymns) {
      const hk = `${String(h.mandala).padStart(2, "0")}.${String(h.hymn).padStart(3, "0")}`;
      const aufStanzas = aufrechtByHymn.get(hk);
      if (!aufStanzas?.length) throw new Error(`Missing Aufrecht stanzas for RV ${hk}`);
      const dcsRaw = await Bun.file(join(CACHE, h.relPath)).text();
      const { stanzas, stats } = alignRigvedaHymn(h.mandala, h.hymn, aufStanzas, dcsRaw);
      alignedTokens += stats.aligned;
      rejectedTokens += stats.rejected;

      const addressee = addresseesByHymn.get(hk);
      for (const st of stanzas) {
        const stanzaKey = `${hk}.${String(st.stanza).padStart(2, "0")}`;
        const english = griffithByStanza.get(stanzaKey);
        if (english === undefined) throw new Error(`Missing Griffith translation for RV ${stanzaKey}`);

        const id = `${h.hymn}.${st.stanza}`;
        const opens = st.stanza === 1;
        const lines = st.lines.map((lineTokens, idx) => [
          ...piecesFor(lineTokens, table),
          idx === st.lines.length - 1 ? "\u00A0||" : "\u00A0|",
        ]);

        // Keep the English addressee heading on the translation side only so the Outline rail displays the Sanskrit opening words.
        const head = { key: `h${h.hymn}`, kind: "head" as const, label: String(h.hymn) };
        const saUnits: SourceUnit[] = [
          ...(opens ? [{ ...head, lines: [] }] : []),
          { key: `rv-sa-${id}`, kind: "stanza", label: String(st.stanza), lines },
        ];
        const enUnits: TextUnit[] = [
          ...(opens ? [{ ...head, lines: addressee ? [addressee] : [] }] : []),
          { key: `rv-en-${id}`, kind: "stanza", label: String(st.stanza), lines: [english] },
        ];
        rows.push({ id, sides: { sa: saUnits, en: enUnits } });
      }
    }
    works.push({ slug, rows, analyses: table.list, notes: {} });
    mandalaSummary.push(`Maṇḍala ${String(mandalaSpec.number).padStart(2)}: ${String(hymns.length).padStart(3)} hymns, ${String(rows.length).padStart(4)} stanzas`);
  }

  // Fill unannotated Rigveda tokens (e.g. stanzas DCS leaves unannotated) with candidate analyses ("a") attested for
  // the exact same folded surface form elsewhere in the Rigveda, most frequent first.
  type Tally = Map<string, { lemma: string; morph: string; count: number }>;
  const attested = new Map<string, Tally>();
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
    vei: true,
    summary: [
      ...mandalaSummary,
      `DCS: ${grammaticalWords.toLocaleString()} grammatical words, ${multiwordTokens.toLocaleString()} multiword tokens; labelled morphologies: ${labelledMorphs.size}`,
      `alignment: ${alignedTokens.toLocaleString()} exact edition tokens, ${candidateTokens.toLocaleString()} candidate-filled, ${unanalysedTokens.toLocaleString()} unanalysed (${rejectedTokens} strict-rejected)`,
    ],
  };
}
