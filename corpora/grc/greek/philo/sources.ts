// Pinned sources of Philo in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// First1KGreek (Open Greek and Latin, CC BY-SA 4.0): the Greek of Leopold Cohn and Siegfried Reiter's edition,
// Philonis Alexandrini opera quae supersunt, vol. 6 (Berlin: Reimer, 1915; public domain), 1st1K-grc1, a corrected OCR
// transcription, and C. D. Yonge's English, The Works of Philo Judaeus, vol. 4 (London: Bohn, 1855; public domain),
// 1st1K-eng1, with his notes; both divided into Cohn and Reiter's sections.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0): lemma, part-of-speech tag
// and syntax for every word, by its tagger, of a copy on the Greek Wikisource of nearly the same text.
import { FIRST1K_COMMIT } from "../anna/sources";
import { GLAUX_COMMIT } from "../herodotus/sources";

const WORK = `https://raw.githubusercontent.com/OpenGreekAndLatin/First1KGreek/${FIRST1K_COMMIT}/data/tlg0018/tlg030/tlg0018.tlg030`;

export const FILES = { greek: "flaccus.xml", english: "yonge.xml", glaux: "glaux.xml" } as const;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [FILES.greek]: [`${WORK}.1st1K-grc1.xml`, "e12a3b67c3ba1a415e0281c8ea83b911048d9e18f54ba0f54c24b5ceb26b2e6f"],
  [FILES.english]: [`${WORK}.1st1K-eng1.xml`, "bbc3376625ceef84105a57134cea5209dbb27c6404aa29ba581bf23e35034200"],
  [FILES.glaux]: [
    `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml/0018-030.xml`,
    "9b3d24ed42c77a616d781153340481ef0bb82acda289f6365f6f1d4c2a378de8",
  ],
};
