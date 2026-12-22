// Pure phrase/passage highlight invariants, tag normalization, citation formatting, and offline
// morphological structure analysis (clause roles, case groups, and agreement linking).
// Zero DOM or Web Worker dependencies.
import { formatCite } from "../../src/lib/cite";
import { parseMorph } from "../../src/lib/morph";
import type { WorkInfo } from "../../src/sites/types";
import { packGrammarFeatureLabel, VOCAB_KNOWN, type VocabStatus } from "./study";

/** Maximum consecutive passage rows a single saved highlight span may cross. */
export const MAX_HIGHLIGHT_ROWS = 4;
/** Maximum annotated source tokens in one saved highlight span. */
export const MAX_HIGHLIGHT_TOKENS = 80;
/** Maximum distinct tags per highlight and max length per tag. */
export const MAX_HIGHLIGHT_TAGS = 12;
export const MAX_TAG_CHARS = 40;

/**
 * Review lifecycle state of a saved highlight:
 * - `active`: scheduled in the FSRS due queue.
 * - `paused`: visible in the text and notebook, skipped in the due queue (still available in Practice).
 * - `mastered`: graduated automatically once stability reaches 21+ days, kept in text and Practice.
 */
export type HighlightReviewState = "active" | "paused" | "mastered";

export function isHighlightReviewState(v: unknown): v is HighlightReviewState {
  return v === "active" || v === "paused" || v === "mastered";
}

/** Promotes an active highlight to `mastered` once FSRS reaches Known stability; paused/mastered stay put. */
export function nextHighlightReviewState(
  current: HighlightReviewState,
  reviewedStatus: VocabStatus,
): HighlightReviewState {
  if (current === "active" && reviewedStatus === VOCAB_KNOWN) return "mastered";
  return current;
}

/**
 * Normalizes freeform tag input (comma-separated string or array) into a sorted, deduplicated list of
 * trimmed lowercase tags without leading `#`.
 */
export function normalizeTags(raw: string | readonly string[]): string[] {
  const parts = typeof raw === "string" ? raw.split(",") : raw;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    const clean = part
      .trim()
      .replace(/^#+/, "")
      .replace(/\s+/gu, " ")
      .toLocaleLowerCase("en")
      .slice(0, MAX_TAG_CHARS)
      .trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= MAX_HIGHLIGHT_TAGS) break;
  }
  return out.sort((a, b) => a.localeCompare(b, "en"));
}

export function parseTagsJson(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const parsed: unknown = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return normalizeTags(parsed.filter((x): x is string => typeof x === "string"));
  } catch {
    return [];
  }
}

/** A passage as Copy puts it on the clipboard: its words with their citation on the next line, then any note and link. */
export function citedCopy(quote: string | null, cite: string, note?: string | null, url?: string): string {
  return [quote ? `${quote}\n${cite}` : cite, note?.trim(), url].filter(Boolean).join("\n\n");
}

export interface ExportedNote {
  /** The work it is in; notes of one work come together. */
  heading: string;
  quote: string | null;
  cite: string;
  note: string | null;
  tags: readonly string[];
  url: string;
}

/** Notes as plain Markdown: a heading per work, each passage quoted with its linked citation over its note and tags. */
export function notesMarkdown(notes: readonly ExportedNote[]): string {
  let out = "# Notes\n";
  let heading = "";
  for (const n of notes) {
    if (n.heading !== heading) out += `\n## ${heading = n.heading}\n`;
    const quoted = [...(n.quote ? [...n.quote.split("\n"), ""] : []), `— [${n.cite}](${n.url})`];
    out += `\n${quoted.map((line) => `> ${line}`.trimEnd()).join("\n")}\n`;
    if (n.note) out += `\n${n.note}\n`;
    if (n.tags.length) out += `\nTags: ${n.tags.join(", ")}\n`;
  }
  return out;
}

/**
 * Formats a span citation range cleanly (e.g., `Inf. 24.1–4`, `Gen. 1.1–2`, or `1.1` when equal),
 * avoiding repeating the work abbreviation or a shared dotted prefix.
 */
export function formatSpanCite(
  work: Pick<WorkInfo, "slug" | "abbr" | "levels">,
  startCite: string,
  endCite?: string | null,
): string {
  const start = formatCite(work, startCite);
  if (!endCite || endCite === startCite) return start;
  const aParts = startCite.split(".");
  const bParts = endCite.split(".");
  if (aParts.length === bParts.length && aParts.length > 1 && aParts.slice(0, -1).join(".") === bParts.slice(0, -1).join(".")) {
    return `${start}–${bParts[bParts.length - 1]}`;
  }
  const end = formatCite(work, endCite);
  if (work.abbr && (end.startsWith(`${work.abbr} `) || end.startsWith(`${work.abbr}.`))) {
    return `${start}–${end.slice(work.abbr.length + 1)}`;
  }
  return `${start}–${end}`;
}

/** True when token `(rowOrd, tokIdx)` lies inside `[startOrd/startTok, endOrd/endTok]` inclusive. */
export function tokenInSpan(
  rowOrd: number,
  tokIdx: number,
  span: { startOrd: number; startTok: number; endOrd: number; endTok: number },
): boolean {
  if (rowOrd < span.startOrd || rowOrd > span.endOrd) return false;
  if (rowOrd === span.startOrd && tokIdx < span.startTok) return false;
  if (rowOrd === span.endOrd && tokIdx > span.endTok) return false;
  return true;
}

// ---------------------------------------------------------------------------------------------------------------
// Offline morphological structure & agreement analysis over local UD analyses

export type SpanTokenRole = "predicate" | "verbal" | "connector" | "nominal" | "other";

export interface SpanTokenAnalysisInput {
  lemmaId: number;
  lemma: string;
  homograph: string;
  morph: string;
  src: "e" | "a" | "w" | "n";
  seg: string | null;
  gloss: string;
}

export interface SpanTokenInput {
  cite: string;
  tokIdx: number;
  surface: string;
  analysisIds?: readonly number[];
  contextGloss?: string;
  analyses: readonly SpanTokenAnalysisInput[];
}

export interface SpanTokenPart {
  lemmaId: number;
  lemma: string;
  homograph: string;
  seg: string | null;
  pos: string;
  form: string;
  gloss: string;
  morph: string;
}

export interface SpanTokenBreakdown {
  index: number;
  cite: string;
  tokIdx: number;
  surface: string;
  contextGloss?: string;
  role: SpanTokenRole;
  /** Distinct segment parts for compounds/clitics, or a single primary reading. */
  parts: SpanTokenPart[];
  /** Number of additional candidate readings beyond the displayed reading(s). */
  altCount: number;
  /** UD `Case` values carried by this token (excluding `Cpd`). */
  cases: string[];
  /** Indices of other tokens in the span agreeing morphologically with this token. */
  agreeWith: number[];
}

export interface SpanRoleGroup {
  role: Exclude<SpanTokenRole, "other">;
  label: string;
  tokenIndices: number[];
}

export interface SpanCaseGroup {
  /** UD case value, e.g. `"Nom"`, `"Gen"`, `"Abl"`. */
  code: string;
  /** Grammar feature key, e.g. `"Case=Abl"`. */
  key: string;
  /** Pack-localized case name, e.g. `"ablative"`. */
  label: string;
  tokenIndices: number[];
}

export interface SpanStructureAnalysis {
  tokens: SpanTokenBreakdown[];
  roles: SpanRoleGroup[];
  caseGroups: SpanCaseGroup[];
}

const NONFINITE_VERBFORMS = new Set(["Part", "Inf", "Ger", "Gdv", "Sup", "Conv"]);
const CONNECTOR_UPOS = new Set(["SCONJ", "CCONJ", "ADP", "PART"]);
const NOMINAL_UPOS = new Set(["NOUN", "PROPN", "PRON", "ADJ", "DET", "NUM"]);
const CASE_ORDER = ["Nom", "Voc", "Acc", "Gen", "Dat", "Abl", "Ins", "Loc", "Par", "Com", "Ess", "Tra"];

const ROLE_LABELS: Readonly<Record<Exclude<SpanTokenRole, "other">, string>> = {
  predicate: "Verbs",
  verbal: "Participles & infinitives",
  connector: "Connectors & particles",
  nominal: "Nominals",
};

interface AgreeSig {
  upos: string;
  isHeadNominal: boolean;
  isModifier: boolean;
  cases: string[];
  numbers: string[];
  genders: string[];
}

function classifyRole(ud: string): SpanTokenRole {
  const { upos, feats } = parseMorph(ud);
  if (upos === "VERB" || upos === "AUX") {
    return feats.VerbForm?.some((v) => NONFINITE_VERBFORMS.has(v)) ? "verbal" : "predicate";
  }
  if (CONNECTOR_UPOS.has(upos)) return "connector";
  if (NOMINAL_UPOS.has(upos)) return "nominal";
  return "other";
}

function extractAgreeSig(ud: string): AgreeSig | null {
  const { upos, feats } = parseMorph(ud);
  const isParticiple = (upos === "VERB" || upos === "AUX") && Boolean(feats.VerbForm?.includes("Part"));
  if (!NOMINAL_UPOS.has(upos) && !isParticiple) return null;
  const cases = (feats.Case ?? []).filter((c) => c !== "Cpd");
  const numbers = feats.Number ?? [];
  const genders = feats.Gender ?? [];
  if (!cases.length && (!numbers.length || !genders.length)) return null;
  return {
    upos,
    isHeadNominal: upos === "NOUN" || upos === "PROPN" || upos === "PRON",
    isModifier: upos === "ADJ" || upos === "DET" || upos === "NUM" || isParticiple,
    cases,
    numbers,
    genders,
  };
}

function overlapsOrEmpty(a: readonly string[], b: readonly string[]): boolean {
  if (!a.length || !b.length) return true;
  return a.some((v) => b.includes(v));
}

function sigsAgree(a: AgreeSig, b: AgreeSig, useCase: boolean): boolean {
  if (useCase) {
    if (!a.cases.length || !b.cases.length) return false;
    if (!a.cases.some((c) => b.cases.includes(c))) return false;
    return overlapsOrEmpty(a.numbers, b.numbers) && overlapsOrEmpty(a.genders, b.genders);
  }
  // Caseless languages with gender+number inflection (e.g. Italian, French, Hebrew): link head nominals with modifiers.
  if (!((a.isHeadNominal && b.isModifier) || (b.isHeadNominal && a.isModifier))) return false;
  if (!a.genders.length || !b.genders.length || !a.numbers.length || !b.numbers.length) return false;
  return a.genders.some((g) => b.genders.includes(g)) && a.numbers.some((n) => b.numbers.includes(n));
}

function selectDisplayedAnalyses(analyses: readonly SpanTokenAnalysisInput[]): {
  shown: SpanTokenAnalysisInput[];
  altCount: number;
} {
  if (!analyses.length) return { shown: [], altCount: 0 };
  const hasCandidates = analyses.some((a) => a.src === "a" || a.src === "w");
  const segEdition = analyses.filter((a) => a.src === "e" && a.seg);
  const distinctSegs = new Set(segEdition.map((a) => a.seg));
  if (!hasCandidates && distinctSegs.size > 1) {
    // Compound / enclitic / proclitic token segmented into ordered grammatical words.
    const shown: SpanTokenAnalysisInput[] = [];
    const seen = new Set<string>();
    for (const a of segEdition) {
      const k = `${a.seg}\0${a.lemmaId}`;
      if (seen.has(k)) continue;
      seen.add(k);
      shown.push(a);
    }
    return { shown, altCount: Math.max(0, analyses.length - shown.length) };
  }
  const primary = analyses.find((a) => a.src === "e") ?? analyses[0]!;
  return { shown: [primary], altCount: Math.max(0, analyses.length - 1) };
}

/**
 * Builds an offline phrase/sentence-structure breakdown from a span's ordered tokens and their UD
 * morphological analyses: clause roles, case groups, and compatible agreement links across separated words.
 */
export function analyzeSpanStructure(
  tokens: readonly SpanTokenInput[],
  describeMorph: (morph: string) => { pos: string; form: string; props: readonly string[] },
): SpanStructureAnalysis {
  const sigsByToken: AgreeSig[][] = [];
  let spanHasCase = false;

  const breakdown: SpanTokenBreakdown[] = tokens.map((tok, index) => {
    const { shown, altCount } = selectDisplayedAnalyses(tok.analyses);
    const parts: SpanTokenPart[] = shown.map((a) => {
      const desc = a.morph ? describeMorph(a.morph) : { pos: "", form: "", props: [] };
      return {
        lemmaId: a.lemmaId,
        lemma: a.lemma,
        homograph: a.homograph,
        seg: a.seg,
        pos: desc.pos,
        form: desc.form,
        gloss: a.gloss,
        morph: a.morph,
      };
    });

    // Pick the most structurally salient role among displayed parts (for proclitic+noun like Arabic و + noun, prefer noun/verb over connector).
    const partRoles = shown.map((a) => (a.morph ? classifyRole(a.morph) : "other"));
    const rolePriority: readonly SpanTokenRole[] = ["predicate", "verbal", "nominal", "connector", "other"];
    const role = rolePriority.find((r) => partRoles.includes(r)) ?? "other";

    // Collect agreement signatures from displayed parts (or all analyses if displayed lacks case? Keep to displayed parts to avoid noisy wildcards).
    const sigs: AgreeSig[] = [];
    const caseSet = new Set<string>();
    for (const a of shown) {
      if (!a.morph) continue;
      const sig = extractAgreeSig(a.morph);
      if (!sig) continue;
      sigs.push(sig);
      for (const c of sig.cases) {
        caseSet.add(c);
        spanHasCase = true;
      }
    }
    sigsByToken.push(sigs);

    return {
      index,
      cite: tok.cite,
      tokIdx: tok.tokIdx,
      surface: tok.surface,
      ...(tok.contextGloss ? { contextGloss: tok.contextGloss } : {}),
      role,
      parts,
      altCount,
      cases: [...caseSet],
      agreeWith: [],
    };
  });

  // Compute pairwise morphological agreement links across the span.
  for (let i = 0; i < breakdown.length; i++) {
    const aSigs = sigsByToken[i]!;
    if (!aSigs.length) continue;
    for (let j = i + 1; j < breakdown.length; j++) {
      const bSigs = sigsByToken[j]!;
      if (!bSigs.length) continue;
      const matches = aSigs.some((a) => bSigs.some((b) => sigsAgree(a, b, spanHasCase)));
      if (matches) {
        breakdown[i]!.agreeWith.push(j);
        breakdown[j]!.agreeWith.push(i);
      }
    }
  }

  // Build role filter groups (predicates, verbals, connectors — nominals are covered by case/agreement).
  const roles: SpanRoleGroup[] = [];
  if (breakdown.length >= 2) {
    for (const role of ["predicate", "verbal", "connector"] as const) {
      const indices = breakdown.filter((t) => t.role === role).map((t) => t.index);
      if (indices.length) roles.push({ role, label: ROLE_LABELS[role], tokenIndices: indices });
    }
  }

  // Build ordered Case groups labeled in the pack's own terminology.
  const caseMap = new Map<string, number[]>();
  for (const tok of breakdown) {
    for (const code of tok.cases) {
      const list = caseMap.get(code);
      if (list) list.push(tok.index);
      else caseMap.set(code, [tok.index]);
    }
  }
  const caseGroups: SpanCaseGroup[] = [...caseMap.entries()]
    .sort(([a], [b]) => {
      const ia = CASE_ORDER.indexOf(a);
      const ib = CASE_ORDER.indexOf(b);
      if (ia !== ib) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      return a.localeCompare(b);
    })
    .map(([code, tokenIndices]) => {
      const key = `Case=${code}`;
      const label = packGrammarFeatureLabel(key, describeMorph) || code.toLowerCase();
      return { code, key, label, tokenIndices };
    });

  return { tokens: breakdown, roles, caseGroups };
}
