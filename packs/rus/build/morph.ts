// Normalizes UD_Russian-SynTagRus CoNLL-U features into the clean subset labelled by packs/rus/morph.ts.
// Drops syntax-tree metadata (ExtPos), redundant defaults (Degree=Pos, NumForm=Word, NameType=Oth), and orthographic
// noise flags (Hyph, Style, Typo) while keeping every lexical and inflectional feature.

const DROP_KEYS = new Set(["ExtPos", "Hyph", "Style", "Typo"]);

export function normalizeRussianMorph(upos: string, rawFeats: string): string {
  if (!rawFeats || rawFeats === "_") return upos;
  const kept: string[] = [];
  for (const part of rawFeats.split("|")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const key = part.slice(0, eq);
    const val = part.slice(eq + 1);
    if (DROP_KEYS.has(key)) continue;
    if (key === "Degree" && val === "Pos") continue;
    if (key === "NumForm" && val === "Word") continue;
    if (key === "NameType" && val === "Oth") continue;
    kept.push(`${key}=${val}`);
  }
  return kept.length ? `${upos} ${kept.join("|")}` : upos;
}
