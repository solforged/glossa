// Pinned sources of Arrian in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// Perseus canonical-greekLit (CC BY-SA 4.0): the Greek of the Anabasis in A. G. Roos's edition, Flavii Arriani Anabasis
// Alexandri (Leipzig: Teubner, 1907), and of the Indica in Rudolf Hercher and Alfred Eberhard's Arriani Nicomediensis
// scripta minora (Teubner, 1885), both perseus-grc2, public domain.
//
// Project Gutenberg 46976: Edward James Chinnock, The Anabasis of Alexander (London: Hodder and Stoughton, 1884), public
// domain, with his footnotes.
//
// Internet Ancient History Sourcebook: E. Iliff Robson's English of the Indica, Arrian, vol. 2 (Loeb Classical Library,
// 1933), public domain in the United States, its copyright not renewed.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0): lemma, part-of-speech tag
// and syntax for every word of the same Perseus texts, by its tagger.
import { GLAUX_COMMIT, PERSEUS_COMMIT } from "../herodotus/sources";

const PERSEUS = `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0074`;
const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;

export const ANABASIS = { greek: "anabasis.xml", english: "chinnock.html", glaux: "anabasis-glaux.xml" } as const;
export const INDICA = { greek: "indica.xml", english: "robson.html", glaux: "indica-glaux.xml" } as const;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [ANABASIS.greek]: [`${PERSEUS}/tlg001/tlg0074.tlg001.perseus-grc2.xml`, "d2c38397168edb4c65b43feb6a3004922ed99d0112ec180a0f31b8e1e3d49d7b"],
  [ANABASIS.english]: [
    "https://www.gutenberg.org/cache/epub/46976/pg46976-images.html",
    "b3032a02db13e5d3074f8f0947ddcf4f620e046a16c605632a3aeda00bf29119",
  ],
  [ANABASIS.glaux]: [`${GLAUX}/0074-001.xml`, "ab2621be94a8012226c30736f1df7f63695d6e9807ed5a26f4e9e4e9fe88e768"],
  [INDICA.greek]: [`${PERSEUS}/tlg002/tlg0074.tlg002.perseus-grc2.xml`, "a8f56360d5faf8c34be75614313ecdd5a6e9a61473ef16ade204c6174836d13b"],
  [INDICA.english]: [
    "https://sourcebooks.web.fordham.edu/ancient/arrian-bookVIII-India.asp",
    "4b18556e304bf2c12a684f852f6bf931e7ceb4bb5280535e1c4b0645a0133644",
  ],
  [INDICA.glaux]: [`${GLAUX}/0074-002.xml`, "efcd78bdf0e3d87c3dce145f32301a0401e35a976179a04c74632a43b16a8dee"],
};
