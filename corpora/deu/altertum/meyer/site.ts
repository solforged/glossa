import { strict as assert } from "node:assert";
import type { Collection, WorkInfo } from "../../../../src/sites/types";
import { readSections } from "./volume";

const TITLE = "Geschichte des alten Aegyptens";
const MEYER = `Eduard Meyer, ${TITLE} (Berlin: G. Grote, 1887)`;
const DUMICHEN = "Johannes Dümichen, Geographie des alten Aegyptens, Schrift und Sprache seiner Bewohner " +
  `(title page: ${TITLE}, Berlin: G. Grote, 1879)`;

const summaries: Record<string, string> = {
  "meyer-preliminaries": "The wrapper of the final installment, the publisher’s binding directions and the 1887 title pages.",
  "meyer-preface": "Meyer explains why he wrote a separate history rather than continuing Dümichen’s account.",
  "meyer-dumichen-title": "The heading of Dümichen’s introduction and the original title pages of 1879.",
  "meyer-nile": "How the annual flood laid down the soil of the Nile Valley and sustained its agriculture.",
  "meyer-geography": "Dümichen reads the lists of Egyptian districts, or nomes, carved along the bases of temple walls.",
  "meyer-upper": "The nomes of the Nile Valley, beginning at the Nubian frontier, with the temples and tombs of Thebes.",
  "meyer-lower": "The cities and nomes of the Delta and the difficulty of tracing the ancient branches of the Nile.",
  "meyer-writing": "Egyptian scripts and the decipherment of hieroglyphs, with a plate of the Rosetta Stone.",
  "meyer-title": "The separate title page that opens Meyer’s part of the volume.",
  "meyer-introduction": "What monuments and written records can tell us about the early history of Egypt.",
  "meyer-chronology": "Meyer’s table of dynasties and his reasons for doubting the earliest dates.",
  "meyer-1-1": "The Nile Valley, the surrounding deserts and the routes through the oases.",
  "meyer-1-2": "Early farming in the valley and Meyer’s account of the nomes as independent states.",
  "meyer-1-3": "Local gods, the powers ascribed to them and the rites by which people sought their protection.",
  "meyer-1-4": "The rulers of Upper and Lower Egypt and the signs of a double kingship after unification.",
  "meyer-1-5": "The royal residence at Memphis and the duties of the officials who served the king.",
  "meyer-1-6": "How Meyer connects the rise of a single kingship with the worship of Rê and Horus.",
  "meyer-1-7": "Offerings for the dead, scenes on tomb walls and the fate of the dead in the cult of Osiris.",
  "meyer-1-8": "The kings who built the pyramids and the evidence of private tombs, including Ptahhotep’s at Saqqara.",
  "meyer-1-9": "The last kings of the Sixth Dynasty and the conflicting accounts of their successors.",
  "meyer-2-1": "The Theban kings of the Eleventh Dynasty and their expeditions to the Red Sea.",
  "meyer-2-2": "The royal administration, provincial government and the work of the scribes.",
  "meyer-2-3": "The kings of the Twelfth Dynasty and the extension of Egyptian rule into Nubia.",
  "meyer-2-4": "Meyer traces the idea of a single solar deity in Egyptian religious texts.",
  "meyer-2-5": "The end of the Twelfth Dynasty and the succession of short reigns recorded in the Turin Papyrus.",
  "meyer-2-6": "Manetho’s account of the Hyksos conquest and the rulers who settled in the eastern Delta.",
  "meyer-3-1": "The Theban war against the Hyksos and the pursuit of their forces into Palestine.",
  "meyer-3-2": "Egypt’s campaigns in Asia and Hatshepsut’s expedition to Punt.",
  "meyer-3-3": "The cult of the sun god and the temples and monuments of the Eighteenth Dynasty.",
  "meyer-3-4": "Akhenaten, whom Meyer calls Chuenaten, and his attempt to replace the older cults with that of Aten.",
  "meyer-3-5": "The collapse of Akhenaten’s reforms and the restoration of the old cults under his successors.",
  "meyer-3-6": "The struggle for Syria and the peace treaty between Ramses II and the Hittites.",
  "meyer-3-7": "The reign of Ramses II as recorded in temple inscriptions, official letters and literary texts.",
  "meyer-3-8": "The migrations and attacks by land and sea recorded in the reigns of Merneptah and Ramses III.",
  "meyer-3-9": "The successors of Ramses III and the growing power of the priesthood at Thebes.",
  "meyer-4-1": "Libyan soldiers in Egyptian service, the rise of Shoshenq and his campaign in Palestine.",
  "meyer-4-2": "The kingdom of Kush and the march of its king Pi‘anchi down the Nile.",
  "meyer-4-3": "Assyrian expansion in Syria and the struggle with the kings of Kush for control of Egypt.",
  "meyer-4-4": "The rise of Psammetichus of Sais and the place of Greek soldiers and traders in Egypt.",
  "meyer-4-5": "The fall of Assyria, Nebuchadnezzar’s campaign against Egypt and the reign of Amasis.",
  "meyer-4-6": "Cambyses’ conquest and the relations between Egypt’s priests and the Persian kings.",
  "meyer-4-7": "From Alexander and the Ptolemies to Roman rule, the spread of Christianity and the use of Coptic.",
  "meyer-illustrations": "The sources and artists of the illustrations printed in both parts of the volume.",
  "meyer-plates": "Sources for the full-page plates, from the falls of the Nile to the pyramids of Meroë.",
  "meyer-spreads": "The double plates include the temple of Dendera, the sayings of Ptahhotep and the Rosetta Stone.",
  "meyer-supplements": "The plan of Karnak, a facsimile of an Egyptian letter and other inserts.",
  "meyer-maps": "Maps of the Nile, Thebes, the nomes of Upper Egypt and the Middle and New Kingdoms.",
  "meyer-contents": "The printed chapter list for Dümichen’s introduction and the four books of Meyer’s history.",
  "meyer-errata": "Corrections to the text, captions and maps, followed by the date the printer finished setting the volume.",
};

export function meyerCollection(morphNote: string): Collection {
  const sources = (edition: string) => ({
    de: `${edition}. Machine-assisted transcription. ${morphNote}`,
    en: "A machine-assisted draft translation from the German, including the notes and captions.",
  });
  const meyer = sources(MEYER);
  const dumichen = sources(DUMICHEN);
  const groups = new Set<string>();
  const works: WorkInfo[] = [];
  for (const [start, section] of readSections()) {
    const page = start.slice(0, start.indexOf("."));
    const summary = summaries[section.slug];
    assert(summary, `Missing summary for ${section.slug}`);
    groups.add(section.group);
    works.push({
      ...section,
      collection: "meyer",
      // One abbreviation for the volume, so that a printed page ("Äg. m206") is found in whichever section holds it.
      abbr: "Äg.",
      summary,
      levels: [{ name: "Page", list: true, example: page }, { name: "Block" }],
      sources: page.startsWith("d") || section.slug === "meyer-dumichen-title" ? dumichen : meyer,
    });
  }
  return {
    info: {
      id: "meyer",
      title: "Eduard Meyer",
      subtitle: `${TITLE} · History of Ancient Egypt`,
      intro: "Johannes Dümichen’s introduction (title page dated 1879) follows the Nile from the Nubian frontier to " +
        "the Delta and describes Egyptian writing and language. Eduard Meyer’s four books (1887) trace Egypt’s " +
        "history from the early kingdoms to Roman rule. The German transcription and English translation are " +
        "machine-assisted drafts. The text and notes download for offline reading. Notes appear in parallel on " +
        "their own rows. The 809 facsimiles, including plates, maps and foldouts, load on demand. " +
        "In citations, <i>f</i> marks the front matter, <i>d</i> Dümichen " +
        "and <i>m</i> Meyer. A letter after the page marks an insert; the number after the dot is the block.",
      notes: { credit: "The author’s note, in German and English.", introLabel: "About this text" },
    },
    groups: [...groups],
    works,
    credits: `${MEYER}, with ${DUMICHEN}, in Wilhelm Oncken’s <i>Allgemeine Geschichte in Einzeldarstellungen</i>, I.1. ` +
      'Facsimiles from the Munich copies <a href="https://archive.org/details/11623000bsb">A</a> and ' +
      '<a href="https://archive.org/details/17051560078888bsb-11623048">C</a>. The German was collated with the ' +
      '<a href="https://archive.org/details/bub_gb_U6TNAAAAMAAJ">Michigan copy</a>. The second line of the Philae ' +
      'plate caption comes from the <a href="https://archive.org/details/bub_gb_3g6Ea0jouBcC/page/n52">Oxford copy</a>. ' +
      "The transcription and English translation are machine-assisted drafts.",
  };
}
