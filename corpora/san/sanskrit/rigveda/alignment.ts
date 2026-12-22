// Canonical Aufrecht (VedaWeb) normalization and stanza-local DCS alignment for the Rigveda.
import { alignSanskritSection, type AlignedSurfaceToken, type SectionAlignmentStats } from "../../../../packs/san/build/align";
import { parseConllu } from "../../../../packs/san/build/conllu";

export interface AufrechtStanza {
  stanza: number;
  lines: string[];
}

export type AlignedRigvedaToken = AlignedSurfaceToken;

export interface AlignedRigvedaStanza {
  stanza: number;
  lines: AlignedRigvedaToken[][];
}

export type HymnAlignmentStats = SectionAlignmentStats;

/**
 * Normalizes VedaWeb's Aufrecht ISO-15919 + Vedic pitch-accent transcription into canonical unaccented IAST
 * matching packs/san/script.ts (so Devanagari rendering is exact, including retroflex ळ and Vedic pluta ३).
 */
export function normalizeAufrecht(text: string): string {
  // Strip TITUS editorial brackets on RV 4.14.5 and repair the single exclamation typo in RV 8.60.15 (DCS confirms mātroḥ).
  // Protect palatal ś/Ś before NFD accent stripping, since NFD decomposes ś into s + combining acute (U+0301).
  let s = text
    .replaceAll("\\!\\", "")
    .replaceAll("//", "")
    .replaceAll("māt!róḥ", "mātróḥ")
    .normalize("NFC")
    .replaceAll("ś", "\uE001")
    .replaceAll("Ś", "\uE002")
    .normalize("NFD")
    // Where an independent svarita meets the next accent, VedaWeb writes a second vowel to carry the mark:
    // `vīryāā̀ṇi` is vīryāṇi, `divīā̀va` divīva, `tanvaì` tanvi.
    .replace(/(?<=[aiu]\u0304)a\u0304\u0300|a(?=i\u0300)/gu, "")
    // Drop Vedic pitch accents (grave U+0300, acute U+0301); keep macrons, underdots, candrabindu, and vocalic rings.
    .replace(/[\u0300\u0301]/gu, "")
    .normalize("NFC")
    .replaceAll("\uE001", "ś")
    .replaceAll("\uE002", "Ś");
  // Convert Aufrecht's dotted ḷ (U+1E37 = Vedic retroflex lateral ळ) BEFORE converting vocalic l̥ -> ḷ (ऌ).
  s = s.replaceAll("\u1E37", "ḻ");
  // Aufrecht encodes long vocalic ṝ as double r̥r̥ (e.g. pitr̥r̥ṇām, stotr̥r̥n) or r̥̄.
  s = s.replace(/r\u0325r\u0325/gu, "ṝ");
  s = s.replace(/r(?:\u0325\u0304|\u0304\u0325)/gu, "ṝ").replace(/r\u0325/gu, "ṛ");
  s = s.replace(/l(?:\u0325\u0304|\u0304\u0325)/gu, "ḹ").replace(/l\u0325/gu, "ḷ");
  // Remove editorial hiatus dot marker (`makṣv .itthā` -> `makṣv itthā`).
  s = s.replace(/\s+\./gu, " ");
  s = s.replaceAll("ṁ", "ṃ");
  return s.replace(/\s+/g, " ").trim().normalize("NFC");
}

/** Repairs DCS legacy halfwidth code points in Rigveda forms (intervocalic/pre-h U+FFB1 is Vedic ḻ; k\uFFB1p is ḷ). */
export function repairDcsForm(text: string): string {
  return text
    .replace(/\uFFDE/gu, "ṝ")
    .replace(/(?<=[k])\uFFB1(?=[p])/gu, "ḷ")
    .replace(/\uFFB1/gu, "ḻ")
    .normalize("NFC");
}

/** Parses VedaWeb's aufrecht.csv into a map from "MM.HHH" hymn keys to ordered stanzas. */
export function parseAufrecht(csv: string): Map<string, AufrechtStanza[]> {
  const byStanza = new Map<string, string[]>();
  for (const rawLine of csv.trim().split(/\r?\n/)) {
    if (!rawLine) continue;
    const [id, , text] = rawLine.split("\t");
    if (!id || text === undefined) throw new Error(`Malformed Aufrecht row: ${rawLine}`);
    const list = byStanza.get(id);
    if (list) list.push(text);
    else byStanza.set(id, [text]);
  }
  const byHymn = new Map<string, AufrechtStanza[]>();
  for (const [id, rawLines] of byStanza) {
    const m = /^(\d{2}\.\d{3})\.(\d{2})$/.exec(id);
    if (!m) throw new Error(`Invalid Aufrecht stanza id: ${id}`);
    const hymnKey = m[1]!;
    const stanza = Number(m[2]);
    const list = byHymn.get(hymnKey) ?? [];
    list.push({ stanza, lines: rawLines.map(normalizeAufrecht) });
    byHymn.set(hymnKey, list);
  }
  for (const list of byHymn.values()) list.sort((a, b) => a.stanza - b.stanza);
  return byHymn;
}

/** A dash as the CSV types it: a run of hyphens, or one stuck to a single side ("food -I speak", "woke- and", "cause.-Come"). */
const HYPHEN_DASH = /\s*-{2,}\s*|(?<=\S) -(?=[\p{L}'])|(?<=\p{L})- (?=\p{L})|(?<=[!?.:;,])-(?=\p{L})/gu;

/** Parses VedaWeb's griffith.csv into a map from "MM.HHH.SS" stanza ids to Griffith's English text. */
export function parseGriffith(csv: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const rawLine of csv.trim().split(/\r?\n/)) {
    if (!rawLine) continue;
    const tab = rawLine.indexOf("\t");
    if (tab < 1) throw new Error(`Malformed Griffith row: ${rawLine}`);
    const id = rawLine.slice(0, tab);
    const text = rawLine.slice(tab + 1).replace(HYPHEN_DASH, " – ").replace(/–(?: –)+/g, "–").trim();
    if (out.has(id)) throw new Error(`Duplicate Griffith stanza: ${id}`);
    out.set(id, text);
  }
  return out;
}

/**
 * Puts right the stanzas of VedaWeb's griffith.csv that are cut short, run into the next or misread, from
 * data/griffith-fixes.tsv (id and text, as in the CSV). The wording there is Griffith's second edition (1896) as
 * Wikisource and sanskritweb.net transcribe it, checked against scans of the print where they differ. Throws on a
 * stanza the CSV lacks and on a fix that changes nothing.
 */
export function fixGriffith(stanzas: Map<string, string>, fixes: string): Map<string, string> {
  for (const [id, text] of parseGriffith(fixes)) {
    const original = stanzas.get(id);
    if (original === undefined) throw new Error(`Griffith fix for unknown stanza ${id}`);
    if (original === text) throw new Error(`Griffith fix for ${id} changes nothing`);
    stanzas.set(id, text);
  }
  return stanzas;
}

/** Parses VedaWeb's addressees.json into crisp English hymn headings ("MM.HHH" -> heading). */
export function parseAddressees(json: string): Map<string, string> {
  const raw = JSON.parse(json) as Record<string, readonly (readonly [string, string])[]>;
  const out = new Map<string, string>();
  for (const [key, pairs] of Object.entries(raw)) {
    // VedaWeb's misprints in the heads of RV 1.98 and 10.162.
    const en = pairs[0]?.[1]?.trim().replace(/\.+$/u, "").replace(/\s+/g, " ").replace("Viasvanara", "Vaisvanara").replace("damaing", "damaging");
    if (!en) continue;
    out.set(key, en[0]!.toUpperCase() + en.slice(1));
  }
  return out;
}

// Single documented DCS source blank in RV 10.4 (sent_id 609359_1, token 5: FORM=_ with LEMMA=pra, Aufrecht `prá`).
const RV_10_4_BLANK_TARGET = "5\t_\tpra\tADP\t_\t_\t6\tadvmod\t_\tLemmaId=216277|OccId=4295116|Unsandhied=_";
const RV_10_4_BLANK_FIXED = "5\tpra\tpra\tADP\t_\t_\t6\tadvmod\t_\tLemmaId=216277|OccId=4295116|Unsandhied=pra";

/**
 * Aligns a DCS Rigveda hymn's CoNLL-U sentences onto Aufrecht's canonical Śākala Saṃhitā stanzas.
 * Rejects any token assignment exceeding the sandhi edit threshold rather than attaching an unrelated analysis.
 */
export function alignRigvedaHymn(
  mandala: number,
  hymn: number,
  stanzas: readonly AufrechtStanza[],
  dcsRaw: string,
): { stanzas: AlignedRigvedaStanza[]; stats: HymnAlignmentStats } {
  let source = dcsRaw;
  if (mandala === 10 && hymn === 4) {
    if (!source.includes(RV_10_4_BLANK_TARGET)) throw new Error("Changed DCS RV 10.4 blank-form exception");
    source = source.replace(RV_10_4_BLANK_TARGET, RV_10_4_BLANK_FIXED);
  }
  const sentences = parseConllu(source, repairDcsForm);
  const { units, stats } = alignSanskritSection(
    stanzas.map((st) => st.lines),
    sentences,
    (w) => repairDcsForm(w.misc.Unsandhied || w.form),
  );
  return {
    stanzas: stanzas.map((st, i) => ({ stanza: st.stanza, lines: units[i]! })),
    stats,
  };
}
