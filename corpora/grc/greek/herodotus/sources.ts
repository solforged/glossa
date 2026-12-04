// Pinned sources of Herodotus in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// Perseus canonical-greekLit (CC BY-SA 4.0): the Greek of A. D. Godley's Loeb, Herodotus (1920–1925; public domain),
// perseus-grc2, and Godley's English of the same edition, as Perseus "modernized" it (perseus-eng2), with his notes.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0): lemma, part-of-speech tag
// and syntax for every word of the same Perseus text. Nearly half its sentences are annotated by hand (GLAUx marks
// them "manual"), the rest by its tagger.
export const PERSEUS_COMMIT = "6d5136fa5a7b50578a054e2217be0cab6badc935";
export const GLAUX_COMMIT = "be838c1ac152a0a8380ffbb0844504d7d253c1d6"; // tag v2.1

const WORK = `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0016/tlg001/tlg0016.tlg001`;

export const FILES = { greek: "greek.xml", english: "godley.xml", glaux: "glaux.xml" } as const;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [FILES.greek]: [`${WORK}.perseus-grc2.xml`, "7fd6034abe6b90ce1d0b844ed7a24d5c19f85ccc6c2baa3e4aa30ef294b0bc2e"],
  [FILES.english]: [`${WORK}.perseus-eng2.xml`, "6ae88c800e6fb5b378377afa34cca2061bad567053afe9ea7cb95902c9ddf602"],
  [FILES.glaux]: [
    `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml/0016-001.xml`,
    "5ee675b5f7be6713e73561b65f4511bb6189faa9c5419cdac03a0b7fef77cbac",
  ],
};
