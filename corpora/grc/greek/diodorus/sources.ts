// Pinned sources of Diodorus in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// Perseus canonical-greekLit (CC BY-SA 4.0): the Greek of Friedrich Vogel's edition, Diodori Bibliotheca historica,
// vol. 1 (Leipzig: Teubner, 1888; public domain), perseus-grc5, Books 1–5, divided by book, chapter and section.
//
// LacusCurtius (Bill Thayer): C. H. Oldfather's English of Book I, Diodorus of Sicily, vol. 1 (Loeb Classical Library,
// 1933; public domain, its copyright not renewed), with his notes, in four pages: chapters 1–29, 30–41, 42–68 and 69–98.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0): lemma, part-of-speech tag
// and syntax for every word of the same Perseus text, by its tagger.
import { GLAUX_COMMIT, PERSEUS_COMMIT } from "../herodotus/sources";

const WORK = `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0060/tlg001/tlg0060.tlg001`;
const THAYER = "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Diodorus_Siculus";

export const FILES = {
  greek: "bibliotheca.xml",
  english: ["oldfather-1a.html", "oldfather-1b.html", "oldfather-1c.html", "oldfather-1d.html"],
  glaux: "glaux.xml",
} as const;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [FILES.greek]: [`${WORK}.perseus-grc5.xml`, "430f5375f95c6dcaef62fd6ce0016513cbe9c114d990935fccf60ae773e05fa4"],
  [FILES.english[0]]: [`${THAYER}/1A*.html`, "50d3b6850ff475db0273a1f98b1bad56c570c418fce00b61d59784420c822fbb"],
  [FILES.english[1]]: [`${THAYER}/1B*.html`, "91315c1b9271d3f6d0f8c7db3cec4352dc41308b7fc8219426953b8d97c9e570"],
  [FILES.english[2]]: [`${THAYER}/1C*.html`, "0dbc37b15520c6eb3a1ad6f05aabc95cae7bd3c925295488138424d2b782e2ca"],
  [FILES.english[3]]: [`${THAYER}/1D*.html`, "df01b7b6225d75c3d7b25da847c14a905a4bf12de0f1f33d064e34f7406dfeb9"],
  [FILES.glaux]: [
    `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml/0060-001.xml`,
    "316c8574b30b4abf7a05eee3d75d7289e6aaa890f5cab2c99f469c649f410202",
  ],
};
