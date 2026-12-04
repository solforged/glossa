// Pinned sources of Thucydides in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// Perseus canonical-greekLit (CC BY-SA 4.0): the Greek of Henry Stuart Jones's Oxford text, Historiae (1910,
// reprinted 1942; public domain), perseus-grc2, and Richard Crawley's English, The History of the Peloponnesian War (1874; public domain),
// perseus-eng6.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0): lemma, part-of-speech tag
// and syntax for every word of the same Perseus text. About one sentence in five is annotated by hand (GLAUx marks
// them "manual"), the rest by its tagger.
export const PERSEUS_COMMIT = "6d5136fa5a7b50578a054e2217be0cab6badc935";
export const GLAUX_COMMIT = "be838c1ac152a0a8380ffbb0844504d7d253c1d6"; // tag v2.1

const WORK = `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0003/tlg001/tlg0003.tlg001`;

export const FILES = { greek: "greek.xml", english: "crawley.xml", glaux: "glaux.xml" } as const;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [FILES.greek]: [`${WORK}.perseus-grc2.xml`, "c418cbbc18d730ea4e0ba80d15425d89e21624c5eca1060f1430e11e1c478ac6"],
  [FILES.english]: [`${WORK}.perseus-eng6.xml`, "3037e1caf0b8d3a05a1adb53673d69357a1199e8b59bb10d76d6501a1363761e"],
  [FILES.glaux]: [
    `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml/0003-001.xml`,
    "33a78a2761749863a159078d45251deac169fe2d60338504e5f21bcd71d1e703",
  ],
};
