// Normalizes UD_German-GSD CoNLL-U features (plus STTS XPOS cues for separable verb particles, infinitive zu, and modal
// verbs) into the clean subset labelled by packs/deu/morph.ts.
const DROP_KEYS = new Set(["ExtPos", "Hyph", "Style", "Typo", "Gender[psor]", "AdpType", "ConjType", "PunctType"]);

export function normalizeGermanMorph(upos: string, rawFeats: string, xpos = ""): string {
  const feats = new Map<string, string>();
  if (rawFeats && rawFeats !== "_") {
    for (const part of rawFeats.split("|")) {
      const eq = part.indexOf("=");
      if (eq <= 0) continue;
      const key = part.slice(0, eq);
      const val = part.slice(eq + 1);
      if (DROP_KEYS.has(key)) continue;
      if (key === "Degree" && val === "Pos") continue;
      if (key === "NumForm" && val === "Word") continue;
      if (key === "NameType" && val === "Oth") continue;
      feats.set(key, val);
    }
  }
  // Enrich with STTS cues that UD_German-GSD leaves in XPOS rather than FEATS.
  let outUpos = upos;
  if (xpos === "PTKVZ") {
    outUpos = "PART";
    feats.set("PartType", "Vbp");
  } else if (xpos === "PTKZU") {
    outUpos = "PART";
    feats.set("PartType", "Inf");
  } else if (xpos === "VMFIN" || xpos === "VMINF" || xpos === "VMPP") {
    feats.set("VerbType", "Mod");
  }
  const kept = [...feats.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([k, v]) => `${k}=${v}`);
  return kept.length ? `${outUpos} ${kept.join("|")}` : outUpos;
}
