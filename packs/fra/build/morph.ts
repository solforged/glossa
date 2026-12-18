// Normalizes UD_French-GSD CoNLL-U features into the clean subset labelled by packs/fra/morph.ts.
// Drops syntax-tree metadata (ExtPos), clitic/stressed noise (Emph), redundant defaults (Degree=Pos, NumForm=Word),
// and orthographic flags (Hyph, Style, Typo). UD_French-GSD leaves Tense=Past off past participles (marking only
// present participles with Tense=Pres), so a participle without Tense gets Tense=Past.
const DROP_KEYS = new Set(["ExtPos", "Emph", "Hyph", "Style", "Typo", "Gender[psor]", "AdpType", "ConjType", "PunctType"]);

export function normalizeFrenchMorph(upos: string, rawFeats: string): string {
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
  if (feats.get("VerbForm") === "Part" && !feats.has("Tense")) {
    feats.set("Tense", "Past");
  }
  const kept = [...feats.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([k, v]) => `${k}=${v}`);
  return kept.length ? `${upos} ${kept.join("|")}` : upos;
}
