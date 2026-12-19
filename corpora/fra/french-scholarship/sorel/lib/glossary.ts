// Glossary of Georges Sorel's terms in La Ruine du monde antique (1902; 2nd ed., 1925) that Wiktionary's French
// entries lack: century numerals, the Italian and Latin words he uses, and a few compounds.
import type { GlossaryItem } from "../../../../../scripts/core/glossary";

export const GLOSSARY: readonly GlossaryItem[] = [
  { head: "XVIe", pos: "numeral", gloss: "sixteenth (century), printed in small capitals: XVIe siècle" },
  { head: "XVIIe", pos: "numeral", gloss: "seventeenth (century), printed in small capitals: XVIIe siècle" },
  { head: "XVIIIe", pos: "numeral", gloss: "eighteenth (century), printed in small capitals: XVIIIe siècle" },
  { head: "XIXe", pos: "numeral", gloss: "nineteenth (century), printed in small capitals: XIXe siècle" },
  { head: "V", pos: "numeral", gloss: "Roman numeral V (book or chapter V)" },
  { head: "VII", pos: "numeral", gloss: "Roman numeral VII (book or chapter VII)" },
  { head: "XVI", pos: "numeral", gloss: "Roman numeral XVI (book or chapter XVI)" },
  { head: "liv.", pos: "abbreviation", gloss: "livre: book (of a work), in citations: liv. III" },
  { head: "L.", pos: "abbreviation", gloss: "initial of a first name (L. = Louis, Lucien …), or the letter of a final note (note finale L)" },
  {
    head: "mafiosi",
    pos: "noun",
    gloss: "(Italian, plural of mafioso) members of the Sicilian mafia, men of the point of honor; Sorel likens the vagabond monks of the fourth century to them (Note P, Moines et mafiosi)",
  },
  { head: "libre-penseur", pos: "noun", gloss: "freethinker; plural libres-penseurs" },
  { head: "ultra-scientifique", pos: "adjective", gloss: "beyond science, ultra-scientific: knowledge sought by ways above reason (chapter IX)" },
  { head: "prélibation", pos: "noun", gloss: "foretaste (Latin praelibatio): a first taste of what is to come, said of the joys of heaven" },
];
