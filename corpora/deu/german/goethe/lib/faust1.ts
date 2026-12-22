// Parses Johann Wolfgang von Goethe's Faust I from GerDraCor TEI XML (Hamburger Ausgabe via TextGrid) and aligns it
// speech-for-speech and stanza-for-stanza with Bayard Taylor's 1870–1871 metrical English translation (PG #14591).
//
// Assigns the standard Weimar / Hamburger Ausgabe canonical line numbers (1–4612), handling shared antilabe lines
// (106 split continuations across speakers or mid-line stage directions) and the unnumbered prose scene
// "Trüber Tag. Feld." between lines 4398 and 4399.
import { DOMParser, type Element as XmlElement } from "@xmldom/xmldom";

export interface SceneMeta {
  readonly index: number;
  readonly id: string;
  readonly deHead: string;
  readonly enHead: string;
  /** Canonical Weimar / Hamburger Ausgabe verse range; 0 for the prose scene "Trüber Tag. Feld.". */
  readonly startLine: number;
  readonly endLine: number;
}

export const FAUST1_SCENES: readonly SceneMeta[] = [
  { index: 0, id: "zueignung", deHead: "Zueignung", enHead: "Dedication", startLine: 1, endLine: 32 },
  { index: 1, id: "vorspiel", deHead: "Vorspiel auf dem Theater", enHead: "Prelude at the Theatre", startLine: 33, endLine: 242 },
  { index: 2, id: "prolog", deHead: "Prolog im Himmel", enHead: "Prologue in Heaven", startLine: 243, endLine: 353 },
  { index: 3, id: "nacht", deHead: "Nacht", enHead: "I. Night", startLine: 354, endLine: 807 },
  { index: 4, id: "vor-dem-tor", deHead: "Vor dem Tor", enHead: "II. Before the City-Gate", startLine: 808, endLine: 1177 },
  { index: 5, id: "studierzimmer-1", deHead: "Studierzimmer", enHead: "III. The Study", startLine: 1178, endLine: 1529 },
  { index: 6, id: "studierzimmer-2", deHead: "Studierzimmer", enHead: "IV. The Study", startLine: 1530, endLine: 2072 },
  { index: 7, id: "auerbachs-keller", deHead: "Auerbachs Keller in Leipzig", enHead: "V. Auerbach’s Cellar in Leipzig", startLine: 2073, endLine: 2336 },
  { index: 8, id: "hexenkueche", deHead: "Hexenküche", enHead: "VI. Witches’ Kitchen", startLine: 2337, endLine: 2604 },
  { index: 9, id: "strasse-1", deHead: "Straße", enHead: "VII. A Street", startLine: 2605, endLine: 2677 },
  { index: 10, id: "abend", deHead: "Abend", enHead: "VIII. Evening", startLine: 2678, endLine: 2804 },
  { index: 11, id: "spaziergang", deHead: "Spaziergang", enHead: "IX. Promenade", startLine: 2805, endLine: 2864 },
  { index: 12, id: "nachbarin-haus", deHead: "Der Nachbarin Haus", enHead: "X. The Neighbor’s House", startLine: 2865, endLine: 3024 },
  { index: 13, id: "strasse-2", deHead: "Straße", enHead: "XI. Street", startLine: 3025, endLine: 3072 },
  { index: 14, id: "garten", deHead: "Garten", enHead: "XII. Garden", startLine: 3073, endLine: 3204 },
  { index: 15, id: "gartenhaeuschen", deHead: "Ein Gartenhäuschen", enHead: "XIII. A Garden-Arbor", startLine: 3205, endLine: 3216 },
  { index: 16, id: "wald-und-hoehle", deHead: "Wald und Höhle", enHead: "XIV. Forest and Cavern", startLine: 3217, endLine: 3373 },
  { index: 17, id: "gretchens-stube", deHead: "Gretchens Stube", enHead: "XV. Margaret’s Room", startLine: 3374, endLine: 3413 },
  { index: 18, id: "marthens-garten", deHead: "Marthens Garten", enHead: "XVI. Martha’s Garden", startLine: 3414, endLine: 3543 },
  { index: 19, id: "am-brunnen", deHead: "Am Brunnen", enHead: "XVII. At the Fountain", startLine: 3544, endLine: 3586 },
  { index: 20, id: "zwinger", deHead: "Zwinger", enHead: "XVIII. Donjon", startLine: 3587, endLine: 3619 },
  { index: 21, id: "nacht-valentin", deHead: "Nacht. Straße vor Gretchens Türe", enHead: "XIX. Night. Street before Margaret’s Door", startLine: 3620, endLine: 3775 },
  { index: 22, id: "dom", deHead: "Dom", enHead: "XX. Cathedral", startLine: 3776, endLine: 3834 },
  { index: 23, id: "walpurgisnacht", deHead: "Walpurgisnacht", enHead: "XXI. Walpurgis-Night", startLine: 3835, endLine: 4222 },
  { index: 24, id: "walpurgisnachtstraum", deHead: "Walpurgisnachtstraum", enHead: "XXII. Walpurgis-Night’s Dream", startLine: 4223, endLine: 4398 },
  { index: 25, id: "trueber-tag", deHead: "Trüber Tag. Feld.", enHead: "XXIII. Dreary Day. A Field", startLine: 0, endLine: 0 },
  { index: 26, id: "nacht-offen-feld", deHead: "Nacht. Offen Feld.", enHead: "XXIV. Night. Open Field", startLine: 4399, endLine: 4404 },
  { index: 27, id: "kerker", deHead: "Kerker", enHead: "XXV. Dungeon", startLine: 4405, endLine: 4612 },
];

/**
 * Zero-based indices in GerDraCor's raw verse-line stream (4,719 <l> elements plus the 6 <p> lines of
 * "Nacht. Offen Feld.") that continue the preceding canonical Weimar verse line (antilabe or mid-line stage break).
 * Index 2063 ("Muhme, der Schlange,") is a GerDraCor line-wrap of line 2049 and is joined directly onto 2062;
 * the remaining 106 indices are genuine continuation half-lines, yielding exactly 4,612 canonical verse lines.
 */
const WRAPPED_LINE_IDX = 2063;
const CONT_INDICES = new Set<number>([
  299, 300, 484, 488, 817, 1332, 1341, 1538, 1539, 1541, 1708, 1709, 1797, 1847, 2066, 2095, 2100, 2107, 2199, 2203,
  2216, 2225, 2280, 2292, 2333, 2337, 2344, 2350, 2351, 2381, 2651, 2699, 2705, 2743, 2773, 2885, 2910, 2989, 3046,
  3048, 3049, 3059, 3074, 3099, 3112, 3147, 3171, 3209, 3228, 3229, 3231, 3232, 3234, 3237, 3250, 3258, 3260, 3263,
  3267, 3268, 3269, 3271, 3273, 3274, 3275, 3276, 3360, 3406, 3483, 3492, 3495, 3498, 3503, 3543, 3546, 3578, 3598,
  3620, 3627, 3628, 3643, 3655, 3791, 3793, 3794, 3797, 3798, 3804, 3809, 4058, 4061, 4113, 4114, 4212, 4214, 4215,
  4280, 4281, 4313, 4570, 4580, 4604, 4641, 4708, 4716, 4717,
]);

/** Four inline stage directions that TextGrid/GerDraCor absorbed into the end of a verse <l>. */
const MERGED_STAGE_RE =
  /^(Und nicht einmal dir!|Es geht nicht zu mit rechten Dingen!|Als alle Weisheit dieser Welt\.|Treff' ich dich!)\s+(Es klopft\.|Er küßt ihre Hand\.|Er küßt sie\.)$/u;

export interface NumberedLine {
  text: string;
  lineNo: number;
  isCont: boolean;
}

export type DeItem =
  | { kind: "stage"; text: string }
  | { kind: "verse"; lines: NumberedLine[] }
  | { kind: "prose"; text: string };

export interface DeTurn {
  speaker: string;
  items: DeItem[];
}

export interface DeScene {
  meta: SceneMeta;
  openingStages: string[];
  turns: DeTurn[];
}

export type EnItem =
  | { kind: "stage"; text: string }
  | { kind: "verse"; lines: string[] }
  | { kind: "prose"; text: string };

export interface EnTurn {
  speaker: string;
  items: EnItem[];
}

export interface EnScene {
  meta: SceneMeta;
  openingStages: string[];
  turns: EnTurn[];
}

/** One German unit inside a planned row; `par` indexes the tagged paragraph in goethe/data/conllu/faust-1.conllu. */
export type PlannedDeUnit =
  | { kind: "head"; text: string }
  | { kind: "prose"; par: number; speaker?: string; text: string }
  | { kind: "stanza"; par: number; firstLine: number; speaker?: string; lines: string[] };

export type PlannedEnUnit =
  | { kind: "head"; text: string }
  | { kind: "prose"; speaker?: string; text: string }
  | { kind: "stanza"; stichic: true; speaker?: string; lines: string[] };

export interface PlannedRow {
  id: string;
  de: PlannedDeUnit[];
  en: PlannedEnUnit[];
}

export interface TaggedParagraph {
  par: number;
  text: string;
}

export interface Faust1Plan {
  rows: PlannedRow[];
  /** Every non-heading German text unit in order (`par = 1..N`), whose exact string UDPipe 2 tags and verifies. */
  paragraphs: TaggedParagraph[];
  deScenes: DeScene[];
  enScenes: EnScene[];
}

const clean = (s: string): string => s.replace(/\s+/gu, " ").trim();

/** Formats a stage direction with outer parentheses if not already parenthesized. */
function wrapStage(text: string): string {
  const t = clean(text);
  if (!t) return "";
  return t.startsWith("(") && t.endsWith(")") ? t : `(${t})`;
}

/** Parses GerDraCor's Faust I TEI XML into 28 structured scenes with exact canonical Weimar line numbers 1–4612. */
export function parseFaust1German(xml: string): DeScene[] {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const divs = [...doc.getElementsByTagName("div")].filter((d) => d.getAttribute("type") === "scene");
  if (divs.length !== FAUST1_SCENES.length) {
    throw new Error(`GerDraCor Faust I: expected ${FAUST1_SCENES.length} scene divs, found ${divs.length}`);
  }

  let rawIdx = 0;
  let canonLine = 0;

  const takeVerseLine = (rawText: string): { line?: NumberedLine; trailingStage?: string; mergedIntoPrev?: string } => {
    const idx = rawIdx++;
    if (idx === WRAPPED_LINE_IDX) {
      return { mergedIntoPrev: rawText };
    }
    const isCont = CONT_INDICES.has(idx);
    if (!isCont) canonLine++;
    const m = MERGED_STAGE_RE.exec(rawText);
    if (m) {
      return { line: { text: m[1]!, lineNo: canonLine, isCont }, trailingStage: m[2]! };
    }
    return { line: { text: rawText, lineNo: canonLine, isCont } };
  };

  const scenes: DeScene[] = [];

  for (let s = 0; s < divs.length; s++) {
    const meta = FAUST1_SCENES[s]!;
    const div = divs[s]!;
    const isProseScene = s === 25;
    const isOpenField = s === 26;
    const openingStages: string[] = [];
    const rawTurns: DeTurn[] = [];

    const appendLineToTurn = (turn: DeTurn, rawText: string, newGroup: boolean): void => {
      const taken = takeVerseLine(rawText);
      if (taken.mergedIntoPrev) {
        const last = turn.items.at(-1);
        if (!last || last.kind !== "verse" || !last.lines.length) {
          throw new Error(`Faust I: cannot merge wrapped line "${taken.mergedIntoPrev}"`);
        }
        last.lines[last.lines.length - 1]!.text += ` ${taken.mergedIntoPrev}`;
        return;
      }
      const line = taken.line!;
      const last = turn.items.at(-1);
      if (!newGroup && last && last.kind === "verse") {
        last.lines.push(line);
      } else {
        turn.items.push({ kind: "verse", lines: [line] });
      }
      if (taken.trailingStage) {
        turn.items.push({ kind: "stage", text: taken.trailingStage });
      }
    };

    for (let c = div.firstChild; c; c = c.nextSibling) {
      if (c.nodeType !== 1) continue;
      const el = c as XmlElement;
      if (el.localName === "head" || el.localName === "pb") continue;

      if (el.localName === "stage") {
        const st = clean(el.textContent ?? "");
        if (!st) continue;
        if (!rawTurns.length) openingStages.push(st);
        else rawTurns.at(-1)!.items.push({ kind: "stage", text: st });
        continue;
      }

      if (el.localName === "lg") {
        // Zueignung (scene 0) and Gretchens Stube (scene 17) have bare <lg> without <sp>.
        let turn = rawTurns[0];
        if (!turn) {
          turn = { speaker: s === 17 ? "Gretchen" : "", items: [] };
          rawTurns.push(turn);
        }
        let first = true;
        for (const l of [...el.getElementsByTagName("l")]) {
          appendLineToTurn(turn, clean(l.textContent ?? ""), first);
          first = false;
        }
        continue;
      }

      if (el.localName === "sp") {
        let speaker = "";
        let curTurn: DeTurn = { speaker: "", items: [] };
        const emitted: DeTurn[] = [];

        const ensureTurn = () => {
          if (!emitted.length) {
            curTurn.speaker = speaker;
            emitted.push(curTurn);
          }
        };

        for (let sc = el.firstChild; sc; sc = sc.nextSibling) {
          if (sc.nodeType !== 1) continue;
          const child = sc as XmlElement;
          if (child.localName === "pb") continue;

          if (child.localName === "speaker") {
            speaker = clean(child.textContent ?? "").replace(/\.$/u, "");
            if (emitted.length === 0) curTurn.speaker = speaker;
            continue;
          }

          if (child.localName === "stage") {
            const st = clean(child.textContent ?? "");
            if (!st) continue;
            // Missing <sp> splits in GerDraCor:
            if (s === 8 && st === "Mephistopheles in obiger Stellung.") {
              curTurn = { speaker: "Mephistopheles", items: [{ kind: "stage", text: "in obiger Stellung." }] };
              emitted.push(curTurn);
              continue;
            }
            if (s === 8 && st.startsWith("Die Hexe mit großer Emphase")) {
              curTurn = { speaker: "Die Hexe", items: [{ kind: "stage", text: st }] };
              emitted.push(curTurn);
              continue;
            }
            if (s === 23 && st.startsWith("Faust, Mephistopheles, Irrlicht")) {
              curTurn = { speaker: "Faust, Mephistopheles, Irrlicht", items: [{ kind: "stage", text: "im Wechselgesang." }] };
              emitted.push(curTurn);
              continue;
            }
            ensureTurn();
            curTurn.items.push({ kind: "stage", text: st });
            continue;
          }

          if (child.localName === "lg") {
            ensureTurn();
            let first = true;
            for (const l of [...child.getElementsByTagName("l")]) {
              const t = clean(l.textContent ?? "");
              // Missing <sp> split in GerDraCor Scene 12 (Der Nachbarin Haus): Marthe speaks line 2896.
              if (s === 12 && t.startsWith("Es ist ein fremder Herr")) {
                curTurn = { speaker: "Marthe", items: [] };
                emitted.push(curTurn);
                first = true;
              }
              appendLineToTurn(curTurn, t, first);
              first = false;
            }
            continue;
          }

          if (child.localName === "l") {
            const t = clean(child.textContent ?? "");
            if (s === 12 && t.startsWith("Es ist ein fremder Herr")) {
              curTurn = { speaker: "Marthe", items: [] };
              emitted.push(curTurn);
              appendLineToTurn(curTurn, t, true);
              continue;
            }
            ensureTurn();
            const last = curTurn.items.at(-1);
            appendLineToTurn(curTurn, t, !(last && last.kind === "verse"));
            continue;
          }

          if (child.localName === "p") {
            ensureTurn();
            const t = clean(child.textContent ?? "");
            if (isOpenField) {
              appendLineToTurn(curTurn, t, true);
            } else if (isProseScene) {
              curTurn.items.push({ kind: "prose", text: t });
            } else {
              throw new Error(`Faust I scene ${s}: unexpected <p> "${t}"`);
            }
            continue;
          }
        }

        if (!emitted.length && speaker) {
          emitted.push({ speaker, items: [] });
        }
        rawTurns.push(...emitted);
      }
    }

    // Fold stage-only <sp> wrappers onto the preceding turn (e.g. "Faust ab." in Spaziergang, "Faust blickt wild umher."
    // in Trüber Tag) and rejoin consecutive turns of the same speaker interrupted only by a stage direction.
    const turns: DeTurn[] = [];
    for (const turn of rawTurns) {
      const hasBody = turn.items.some((it) => it.kind !== "stage");
      if (!hasBody) {
        const stText = turn.items
          .map((it) => (it.kind === "stage" ? it.text : ""))
          .filter(Boolean)
          .join(" ");
        const combined = turn.speaker && !stText.startsWith(turn.speaker) ? `${turn.speaker} ${stText}`.trim() : stText;
        if (combined) {
          if (!turns.length) openingStages.push(combined);
          else turns.at(-1)!.items.push({ kind: "stage", text: combined });
        }
        continue;
      }
      const prev = turns.at(-1);
      // Merge consecutive Mephistopheles turns split only by a mid-speech stage direction (Hexenküche 2583 "Nur frisch
      // hinunter!", Spaziergang "Faust ab.", Trüber Tag "Faust blickt wild umher.").
      const firstVerseLine = turn.items.find((it) => it.kind === "verse")?.lines[0]?.text ?? "";
      if (
        prev &&
        prev.speaker === turn.speaker &&
        prev.speaker === "Mephistopheles" &&
        (s === 11 || s === 25 || (s === 8 && firstVerseLine.startsWith("Nur frisch hinunter!")))
      ) {
        prev.items.push(...turn.items);
        continue;
      }
      turns.push(turn);
    }

    // Verify exact canonical scene line bounds!
    const sceneLines = turns.flatMap((t) => t.items.flatMap((it) => (it.kind === "verse" ? it.lines : [])));
    if (meta.startLine > 0) {
      if (!sceneLines.length) throw new Error(`Faust I scene ${s} (${meta.deHead}): no verse lines`);
      const firstNo = sceneLines[0]!.lineNo;
      const lastNo = sceneLines.at(-1)!.lineNo;
      if (firstNo !== meta.startLine || lastNo !== meta.endLine) {
        throw new Error(
          `Faust I scene ${s} (${meta.deHead}): line numbers ${firstNo}–${lastNo}, expected ${meta.startLine}–${meta.endLine}`,
        );
      }
    }

    scenes.push({ meta, openingStages, turns });
  }

  if (canonLine !== 4612) {
    throw new Error(`Faust I German: final canonical line ${canonLine}, expected 4612`);
  }
  return scenes;
}

/** Converts Bayard Taylor's ALL-CAPS speaker cue to clean Title Case for small-caps rendering. */
function formatTaylorSpeaker(raw: string): string {
  const SMALL = new Set(["of", "the", "and", "in", "on", "to", "a", "an", "from", "with", "at", "by", "o’", "into"]);
  const words = clean(raw).replace(/\.$/u, "").split(/\s+/u);
  return words
    .map((word, idx) =>
      word
        .split("-")
        .map((part, pIdx) => {
          const lower = part.toLowerCase();
          if (idx > 0 && pIdx === 0 && SMALL.has(lower)) return lower;
          return lower.replace(/^\p{L}/u, (ch) => ch.toUpperCase());
        })
        .join("-"),
    )
    .join(" ");
}

/** Strips Project Gutenberg's `_..._` italic markers without altering words or punctuation. */
function stripItalics(s: string): string {
  return clean(s.replace(/_/gu, ""));
}

/** Formats a Taylor stage direction cleanly, stripping `_..._` italics and normalizing outer delimiters to `(...)`. */
function cleanTaylorStage(raw: string): string {
  const s = stripItalics(raw).replace(/^\[(.*?)\]?$/u, "($1)").replace(/^\((.*?)\)?$/u, "($1)");
  return wrapStage(s);
}

const TAYLOR_SCENE_MARKERS: readonly [number, RegExp][] = [
  [0, /Again ye come, ye hovering Forms!/u],
  [1, /MANAGER\s+DRAMATIC POET\s+MERRY-ANDREW/u],
  [2, /^PROLOGUE IN HEAVEN$/mu],
  [3, /^FIRST PART OF THE TRAGEDY\n+I\n+NIGHT$/mu],
  [4, /^II\n+BEFORE THE CITY-GATE$/mu],
  [5, /^III\n+THE STUDY$/mu],
  [6, /^IV\n+THE STUDY$/mu],
  [7, /^V\n+AUERBACH’S CELLAR IN LEIPZIG$/mu],
  [8, /^VI\n+WITCHES’ KITCHEN$/mu],
  [9, /^VII\n+STREET$/mu],
  [10, /^VIII\n+EVENING/mu],
  [11, /^IX\n+PROMENADE$/mu],
  [12, /^X\n+THE NEIGHBOR’S HOUSE$/mu],
  [13, /^XI\n+A STREET$/mu],
  [14, /^XII\n+GARDEN$/mu],
  [15, /^XIII\n+A GARDEN-ARBOR$/mu],
  [16, /^XIV\n+FOREST AND CAVERN$/mu],
  [17, /^XV\n+MARGARET’S ROOM$/mu],
  [18, /^XVI\n+MARTHA’S GARDEN$/mu],
  [19, /^XVII\n+AT THE FOUNTAIN$/mu],
  [20, /^XVIII\n+DONJON$/mu],
  [21, /^XIX\n+NIGHT$/mu],
  [22, /^XX\n+CATHEDRAL$/mu],
  [23, /^XXI\n+WALPURGIS-NIGHT$/mu],
  [24, /^XXII\n+WALPURGIS-NIGHT’S DREAM$/mu],
  [25, /^XXIII\n+DREARY DAY$/mu],
  [26, /^XXIV\n+NIGHT$/mu],
  [27, /^XXV\n+DUNGEON$/mu],
];

const NON_SPEAKER_HEADINGS =
  /^(CAROUSAL|A SMALL|THE HARTZ|_District|OBERON AND TITANIA|INTERMEZZO|A FIELD|OPEN FIELD|STREET BEFORE|SERVICE,|THE LORD THE HEAVENLY|MANAGER\s+DRAMATIC|FAUST\s+MEPHISTOPHELES|FAUST\s+MARGARET|MARGARET\s+FAUST|MARGARET\s+_and_)/u;

/** Detects an ALL-CAPS speaker cue line in Taylor (optionally carrying an inline stage direction). */
function parseTaylorSpeakerLine(line: string): { speaker: string; stage?: string } | null {
  const t = line.trim();
  if (!t || t.startsWith("(") || t.startsWith("[") || NON_SPEAKER_HEADINGS.test(t)) return null;
  // Accepts both `(_stage_)` and PG #14591's occasional `(_stage)_` typo.
  const paren = /^([A-Z0-9’'.,\- ]+?)\s*(_?\(.+\)_?)\s*$/u.exec(t);
  const head = (paren ? paren[1]! : t).trim();
  if (!/[A-Z]/u.test(head) || /[a-z]/u.test(head)) return null;
  return { speaker: formatTaylorSpeaker(head), ...(paren ? { stage: cleanTaylorStage(paren[2]!) } : {}) };
}

/** Parses Bayard Taylor's Faust I (PG #14591 14591-0.txt) into 28 structured scenes. */
export function parseFaust1Taylor(txt: string): EnScene[] {
  const norm = txt.replace(/\r\n/gu, "\n");
  if (!norm.includes("wherefore tums my gaze")) throw new Error("Taylor PG #14591: the misreading \"tums\" is gone; remove the repair");
  const stripped = norm
    .replace("wherefore tums my gaze", "wherefore turns my gaze")
    .replace(/\[Illustration:[\s\S]*?\]/giu, "")
    .replace(/\[Illustration\]/giu, "");
  const endIdx = stripped.indexOf("*** END OF THE PROJECT GUTENBERG EBOOK");
  if (endIdx < 0) throw new Error("Taylor PG #14591: missing end marker");

  const slices: { index: number; body: string }[] = [];
  const starts: { index: number; start: number; bodyStart: number }[] = [];
  let cursor = 0;
  for (const [index, re] of TAYLOR_SCENE_MARKERS) {
    const m = re.exec(stripped.slice(cursor, endIdx));
    if (!m) throw new Error(`Taylor PG #14591: missing scene ${index}`);
    const abs = cursor + m.index;
    starts.push({
      index,
      start: abs,
      bodyStart: index === 0 || index === 1 ? abs : abs + m[0].length,
    });
    cursor = abs + m[0].length;
  }
  for (let i = 0; i < starts.length; i++) {
    const s = starts[i]!;
    const end = i + 1 < starts.length ? starts[i + 1]!.start : endIdx;
    slices.push({ index: s.index, body: stripped.slice(s.bodyStart, end).trim() });
  }

  return slices.map(({ index, body }): EnScene => {
    const meta = FAUST1_SCENES[index]!;
    const isProse = index === 25;
    const singleVoiceScene = index === 0 || index === 17 || index === 20;
    const rawLines = body.split("\n");
    const openingStages: string[] = [];
    const rawTurns: EnTurn[] = [];

    let inParen = false;
    let parenBuf = "";
    let inBracket = false;
    let bracketBuf = "";
    let proseBuf: string[] = [];
    let blankSinceLastLine = false;

    const pushStage = (st: string) => {
      const cleaned = cleanTaylorStage(st);
      if (!cleaned) return;
      if (!rawTurns.length) openingStages.push(cleaned);
      else rawTurns.at(-1)!.items.push({ kind: "stage", text: cleaned });
    };

    const flushProse = () => {
      if (!proseBuf.length) return;
      const text = stripItalics(proseBuf.join(" "));
      proseBuf = [];
      if (!rawTurns.length) rawTurns.push({ speaker: "", items: [{ kind: "prose", text }] });
      else rawTurns.at(-1)!.items.push({ kind: "prose", text });
    };

    for (let i = 0; i < rawLines.length; i++) {
      const rawLine = rawLines[i]!;
      const t = rawLine.trim();
      if (!t) {
        if (isProse) flushProse();
        blankSinceLastLine = true;
        continue;
      }

      if (inParen) {
        parenBuf += ` ${t}`;
        if (t.includes(")")) {
          inParen = false;
          pushStage(parenBuf);
          parenBuf = "";
        }
        continue;
      }
      if (inBracket) {
        bracketBuf += ` ${t}`;
        if (t.includes("]") || t.endsWith(".") || t.endsWith("_")) {
          inBracket = false;
          pushStage(bracketBuf);
          bracketBuf = "";
        }
        continue;
      }

      // Scene subtitle / cast entrance lines (e.g. "FAUST MEPHISTOPHELES", "A SMALL, NEATLY KEPT CHAMBER").
      if (NON_SPEAKER_HEADINGS.test(t) || (!rawTurns.length && index === 2 && t === "MEPHISTOPHELES")) {
        if (!rawTurns.length) openingStages.push(stripItalics(t));
        else pushStage(t);
        blankSinceLastLine = false;
        continue;
      }

      // Standalone stage directions in parens or brackets, or musical tempo cues (_Fortissimo_., _pianissimo_).
      // Parenthesized verse lines without italics (e.g. "(These elements),—", "(The witch’s tricks)") stay verse.
      if (/^_?\(/u.test(t) && (t.includes("_") || t.endsWith(".)"))) {
        if (isProse) flushProse();
        if (t.includes(")")) {
          pushStage(t);
        } else {
          inParen = true;
          parenBuf = t;
        }
        blankSinceLastLine = false;
        continue;
      }
      if (/^_?\[/u.test(t)) {
        if (isProse) flushProse();
        if (t.includes("]") || t.endsWith(".") || t.endsWith("_")) {
          pushStage(t);
        } else {
          inBracket = true;
          bracketBuf = t;
        }
        blankSinceLastLine = false;
        continue;
      }
      if (/^_(Fortissimo|pianissimo)_?\.?$/iu.test(t)) {
        pushStage(t);
        blankSinceLastLine = false;
        continue;
      }

      // Speaker cues
      if (!singleVoiceScene) {
        const spk = parseTaylorSpeakerLine(t);
        if (spk) {
          if (isProse) flushProse();
          rawTurns.push({
            speaker: spk.speaker,
            items: spk.stage ? [{ kind: "stage", text: spk.stage }] : [],
          });
          blankSinceLastLine = false;
          continue;
        }
      } else if (!rawTurns.length) {
        const spk = parseTaylorSpeakerLine(t);
        if (spk) {
          rawTurns.push({
            speaker: spk.speaker,
            items: spk.stage ? [{ kind: "stage", text: spk.stage }] : [],
          });
          blankSinceLastLine = false;
          continue;
        }
        rawTurns.push({ speaker: "", items: [] });
      }

      if (isProse) {
        proseBuf.push(t);
        blankSinceLastLine = false;
        continue;
      }

      if (!rawTurns.length) rawTurns.push({ speaker: "", items: [] });
      const turn = rawTurns.at(-1)!;

      // Inline trailing exit direction: e.g. `But away! [_Exeunt_.`
      let verseText = t;
      let trailingStage: string | undefined;
      const inlineExit = /\s+_?\[(?:_?Ex(?:it|eunt)[^\]]*)\]?\.?$/u.exec(verseText);
      if (inlineExit) {
        trailingStage = inlineExit[0].trim();
        verseText = verseText.slice(0, inlineExit.index).trim();
      }
      const cleanVerse = stripItalics(verseText);

      // Rejoin PG #14591 wrapped long verse lines (lowercase continuation directly after an unpunctuated line).
      const prevItem = turn.items.at(-1);
      const isPgWrap =
        !blankSinceLastLine &&
        prevItem?.kind === "verse" &&
        prevItem.lines.length > 0 &&
        /^[a-z]/u.test(cleanVerse) &&
        !/(?:[.!?:"”]|—)$/u.test(prevItem.lines.at(-1)!);

      if (isPgWrap) {
        prevItem!.lines[prevItem!.lines.length - 1] += ` ${cleanVerse}`;
      } else if (!blankSinceLastLine && prevItem?.kind === "verse") {
        prevItem.lines.push(cleanVerse);
      } else {
        turn.items.push({ kind: "verse", lines: [cleanVerse] });
      }

      if (trailingStage) pushStage(trailingStage);
      blankSinceLastLine = false;
    }
    if (isProse) flushProse();

    // Fold 0-line speaker headings (entrance directions like "FAUST AND WAGNER", "FAUST AND MEPHISTOPHELES") into
    // stage directions, and repair PG #14591's one stray "FAUST" speaker heading in Scene II (lines 1005–1006 belong
    // to the Old Peasant's speech).
    const turns: EnTurn[] = [];
    for (const turn of rawTurns) {
      const hasBody = turn.items.some((it) => it.kind !== "stage");
      if (!hasBody) {
        const st = [turn.speaker, ...turn.items.map((it) => (it.kind === "stage" ? it.text : ""))]
          .filter(Boolean)
          .join(" ");
        if (st) {
          if (!turns.length) openingStages.push(st);
          else turns.at(-1)!.items.push({ kind: "stage", text: cleanTaylorStage(st) });
        }
        continue;
      }
      if (
        index === 4 &&
        turn.speaker === "Faust" &&
        turns.at(-1)?.speaker === "Old Peasant" &&
        turn.items[0]?.kind === "verse" &&
        turn.items[0].lines[0]?.startsWith("No test or trial you evaded")
      ) {
        turns.at(-1)!.items.push(...turn.items);
        continue;
      }
      turns.push(turn);
    }

    return { meta, openingStages, turns };
  });
}

const verseLineCount = (items: readonly (DeItem | EnItem)[]): number =>
  items.reduce((n, it) => n + (it.kind === "verse" ? it.lines.length : 0), 0);

/** Splits a numbered verse array into consecutive contiguous-line chunks (breaking whenever a continuation shares a lineNo). */
function splitContiguousLineChunks(lines: readonly NumberedLine[]): NumberedLine[][] {
  const out: NumberedLine[][] = [];
  for (const line of lines) {
    const cur = out.at(-1);
    if (cur && line.lineNo === cur.at(-1)!.lineNo + 1) {
      cur.push(line);
    } else {
      out.push([line]);
    }
  }
  return out;
}

/**
 * Aligns German and English Faust I into reader rows and ordered German tagging paragraphs.
 *
 * Keeps exact 1-to-1 speech-turn correspondence across all 28 scenes, subdividing long speeches and stanzaic songs
 * (like Zueignung and Gretchens Stube) at German stanza/stage breaks whenever German and English have identical verse
 * line counts in that turn so the two columns stay visually aligned.
 */
export function alignFaust1(deXml: string, taylorTxt: string): Faust1Plan {
  const deScenes = parseFaust1German(deXml);
  const enScenes = parseFaust1Taylor(taylorTxt);

  const rows: PlannedRow[] = [];
  const paragraphs: TaggedParagraph[] = [];
  const usedIds = new Set<string>();

  const nextPar = (text: string): number => {
    const par = paragraphs.length + 1;
    paragraphs.push({ par, text });
    return par;
  };

  const uniqueVerseId = (lineNo: number): string => {
    const base = String(lineNo);
    if (!usedIds.has(base)) {
      usedIds.add(base);
      return base;
    }
    for (const suffix of ["b", "c", "d", "e"]) {
      const id = `${base}${suffix}`;
      if (!usedIds.has(id)) {
        usedIds.add(id);
        return id;
      }
    }
    throw new Error(`Faust I: too many rows starting at line ${lineNo}`);
  };

  const buildDeUnits = (items: readonly DeItem[], speaker: string): PlannedDeUnit[] => {
    const out: PlannedDeUnit[] = [];
    let pendingSpeaker = speaker || undefined;
    for (const item of items) {
      if (item.kind === "stage") {
        const text = wrapStage(item.text);
        if (!text) continue;
        // If a speaker has a stage direction before their first line (e.g. "Faust (mit einem Bund Schlüssel...)"),
        // attach the speaker cue to the opening stage direction so it prints once above the turn.
        const spk = pendingSpeaker;
        pendingSpeaker = undefined;
        out.push({ kind: "prose", par: nextPar(text), ...(spk ? { speaker: spk } : {}), text });
      } else if (item.kind === "prose") {
        const spk = pendingSpeaker;
        pendingSpeaker = undefined;
        out.push({ kind: "prose", par: nextPar(item.text), ...(spk ? { speaker: spk } : {}), text: item.text });
      } else {
        for (const chunk of splitContiguousLineChunks(item.lines)) {
          const spk = pendingSpeaker;
          pendingSpeaker = undefined;
          const texts = chunk.map((l) => l.text);
          out.push({
            kind: "stanza",
            par: nextPar(texts.join(" ")),
            firstLine: chunk[0]!.lineNo,
            ...(spk ? { speaker: spk } : {}),
            lines: texts,
          });
        }
      }
    }
    return out;
  };

  const buildEnUnits = (items: readonly EnItem[], speaker: string): PlannedEnUnit[] => {
    const out: PlannedEnUnit[] = [];
    let pendingSpeaker = speaker || undefined;
    for (const item of items) {
      if (item.kind === "stage") {
        const text = wrapStage(item.text);
        if (!text) continue;
        const spk = pendingSpeaker;
        pendingSpeaker = undefined;
        out.push({ kind: "prose", ...(spk ? { speaker: spk } : {}), text });
      } else if (item.kind === "prose") {
        const spk = pendingSpeaker;
        pendingSpeaker = undefined;
        out.push({ kind: "prose", ...(spk ? { speaker: spk } : {}), text: item.text });
      } else {
        const spk = pendingSpeaker;
        pendingSpeaker = undefined;
        out.push({ kind: "stanza", stichic: true, ...(spk ? { speaker: spk } : {}), lines: item.lines });
      }
    }
    return out;
  };

  /**
   * Splits a multi-stanza / multi-stage verse turn into sub-rows when German and English have identical line counts.
   * Each sub-row takes one German verse block (plus any immediately preceding/trailing stage directions) and the exact
   * corresponding slice of English verse lines (plus any English stage directions at the same line offsets).
   */
  const splitMatchedTurn = (
    deTurn: DeTurn,
    enTurn: EnTurn,
  ): { de: DeItem[]; en: EnItem[]; firstLine: number; firstSub: boolean }[] | null => {
    const deVerseBlocks = deTurn.items.filter((it) => it.kind === "verse");
    if (deVerseBlocks.length <= 1) return null;
    const totalDe = verseLineCount(deTurn.items);
    const totalEn = verseLineCount(enTurn.items);
    if (totalDe === 0 || totalDe !== totalEn) return null;

    // Group German items into chunks, one per verse block (attaching leading stages before first verse and trailing
    // stages after the last verse, and attaching mid-speech stages to the block that follows them).
    const deChunks: { items: DeItem[]; lineCount: number; firstLine: number }[] = [];
    let pendingStages: DeItem[] = [];
    for (const it of deTurn.items) {
      if (it.kind === "stage") {
        pendingStages.push(it);
      } else if (it.kind === "verse") {
        deChunks.push({
          items: [...pendingStages, it],
          lineCount: it.lines.length,
          firstLine: it.lines[0]!.lineNo,
        });
        pendingStages = [];
      }
    }
    if (pendingStages.length && deChunks.length) {
      deChunks.at(-1)!.items.push(...pendingStages);
    }

    // Index English items by verse line offset so English stage directions stay attached to the right chunk.
    const enStagesAt = new Map<number, EnItem[]>();
    const enAllLines: string[] = [];
    for (const it of enTurn.items) {
      if (it.kind === "stage") {
        const at = enAllLines.length;
        const list = enStagesAt.get(at);
        if (list) list.push(it);
        else enStagesAt.set(at, [it]);
      } else if (it.kind === "verse") {
        enAllLines.push(...it.lines);
      }
    }

    const result: { de: DeItem[]; en: EnItem[]; firstLine: number; firstSub: boolean }[] = [];
    let cursor = 0;
    for (let c = 0; c < deChunks.length; c++) {
      const ch = deChunks[c]!;
      const end = cursor + ch.lineCount;
      const enItems: EnItem[] = [];
      // Build English sub-items across [cursor, end), preserving any mid-chunk stage directions at their exact offset.
      let segStart = cursor;
      for (let pos = cursor; pos < end; pos++) {
        const stages = enStagesAt.get(pos);
        if (stages?.length) {
          if (pos > segStart) enItems.push({ kind: "verse", lines: enAllLines.slice(segStart, pos) });
          enItems.push(...stages);
          segStart = pos;
        }
      }
      if (end > segStart) enItems.push({ kind: "verse", lines: enAllLines.slice(segStart, end) });
      if (c === deChunks.length - 1) {
        const trailing = enStagesAt.get(end);
        if (trailing?.length) enItems.push(...trailing);
      }
      result.push({ de: ch.items, en: enItems, firstLine: ch.firstLine, firstSub: c === 0 });
      cursor = end;
    }
    return result;
  };

  for (let s = 0; s < FAUST1_SCENES.length; s++) {
    const de = deScenes[s]!;
    const en = enScenes[s]!;
    const meta = de.meta;
    if (de.turns.length !== en.turns.length) {
      throw new Error(
        `Faust I scene ${s} (${meta.deHead}): turn mismatch DE=${de.turns.length} vs EN=${en.turns.length}`,
      );
    }

    // Scene header row (plus opening setting/cast stage directions).
    if (usedIds.has(meta.id)) throw new Error(`Faust I: duplicate scene id ${meta.id}`);
    usedIds.add(meta.id);
    const deHeadUnits: PlannedDeUnit[] = [
      { kind: "head", text: meta.deHead },
      ...de.openingStages.map((st): PlannedDeUnit => {
        const text = wrapStage(st);
        return { kind: "prose", par: nextPar(text), text };
      }),
    ];
    const enHeadUnits: PlannedEnUnit[] = [
      { kind: "head", text: meta.enHead },
      ...en.openingStages.map((st): PlannedEnUnit => ({ kind: "prose", text: wrapStage(st) })),
    ];
    rows.push({ id: meta.id, de: deHeadUnits, en: enHeadUnits });

    // Speech turns
    let proseNo = 0;
    for (let t = 0; t < de.turns.length; t++) {
      const deTurn = de.turns[t]!;
      const enTurn = en.turns[t]!;

      if (meta.startLine === 0) {
        // Trüber Tag. Feld. (prose scene)
        proseNo++;
        const id = `${meta.id}.${proseNo}`;
        usedIds.add(id);
        rows.push({
          id,
          de: buildDeUnits(deTurn.items, deTurn.speaker),
          en: buildEnUnits(enTurn.items, enTurn.speaker),
        });
        continue;
      }

      const subRows = splitMatchedTurn(deTurn, enTurn);
      if (subRows) {
        for (const sub of subRows) {
          rows.push({
            id: uniqueVerseId(sub.firstLine),
            de: buildDeUnits(sub.de, sub.firstSub ? deTurn.speaker : ""),
            en: buildEnUnits(sub.en, sub.firstSub ? enTurn.speaker : ""),
          });
        }
      } else {
        const firstVerse = deTurn.items.find((it) => it.kind === "verse");
        if (!firstVerse || firstVerse.kind !== "verse" || !firstVerse.lines.length) {
          throw new Error(`Faust I scene ${s} turn ${t}: missing verse lines`);
        }
        rows.push({
          id: uniqueVerseId(firstVerse.lines[0]!.lineNo),
          de: buildDeUnits(deTurn.items, deTurn.speaker),
          en: buildEnUnits(enTurn.items, enTurn.speaker),
        });
      }
    }
  }

  return { rows, paragraphs, deScenes, enScenes };
}
