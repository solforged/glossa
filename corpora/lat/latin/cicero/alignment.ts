// Repairs to Cicero's sources, each checked so that it is dropped once the source is corrected.

/** Slips in Perseus's English, by work: [as it has them, as printed]. */
const MISPRINTS: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  "de-amicitia": [['human experience <pb xml:id="p.189"/> ence', 'human experience <pb xml:id="p.189"/>']],
  "de-senectute": [["119 ff.. where", "119 ff. where"]],
  "in-catilinam-1": [["tolerate it..", "tolerate it."], ["bated by my", "hated by my"], ["a baud of", "a band of"], ["tyranically", "tyrannically"]],
};

/**
 * A work's English with its MISPRINTS mended and, in Falconer's De Senectute (Perseus phi0474.phi051.perseus-eng1),
 * which marks section 36 as a second section 35, that mark put right. Throws when a file no longer has a fault.
 */
export function repairEnglish(slug: string, source: string): string {
  const xml = (MISPRINTS[slug] ?? []).reduce((text, [printed, meant]) => {
    if (!text.includes(printed)) throw new Error(`${slug}: no "${printed}"; remove the repair`);
    return text.replace(printed, meant);
  }, source);
  if (slug !== "de-senectute") return xml;
  const milestone = '<milestone unit="section" n="35"/>';
  const first = xml.indexOf(milestone);
  const second = xml.indexOf(milestone, first + 1);
  if (first < 0 || second < 0 || xml.includes('<milestone unit="section" n="36"/>')) {
    throw new Error("Falconer's De Senectute no longer numbers section 36 as 35; remove the repair");
  }
  return `${xml.slice(0, second)}<milestone unit="section" n="36"/>${xml.slice(second + milestone.length)}`;
}
