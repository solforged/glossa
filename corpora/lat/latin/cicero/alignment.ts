// Repairs to Cicero's sources, each checked so that it is dropped once the source is corrected.

/**
 * Falconer's English of De Senectute (Perseus phi0474.phi051.perseus-eng1) marks section 36 as a second section 35.
 * Throws when the file no longer does.
 */
export function repairEnglish(slug: string, xml: string): string {
  if (slug !== "de-senectute") return xml;
  const milestone = '<milestone unit="section" n="35"/>';
  const first = xml.indexOf(milestone);
  const second = xml.indexOf(milestone, first + 1);
  if (first < 0 || second < 0 || xml.includes('<milestone unit="section" n="36"/>')) {
    throw new Error("Falconer's De Senectute no longer numbers section 36 as 35; remove the repair");
  }
  return `${xml.slice(0, second)}<milestone unit="section" n="36"/>${xml.slice(second + milestone.length)}`;
}
