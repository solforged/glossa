// Pinned sources of Xenophon's Hellenica and Anabasis in the Ancient Greek reader. Each file is checked against its
// SHA-256 after download.
//
// Perseus canonical-greekLit (CC BY-SA 4.0): the Greek of E. C. Marchant's Oxford text, Opera omnia vols. 1 and 3
// (1900, 1904; public domain), perseus-grc2, and Carleton L. Brownson's English, Loeb Classical Library (1918–1922;
// public domain), perseus-eng2.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0): lemma, part-of-speech tag
// and syntax for every word of the same Perseus texts. About one sentence in ten of the Hellenica is annotated by hand
// (GLAUx marks them "manual"), none of the Anabasis; the rest is its tagger's.
export const PERSEUS_COMMIT = "6d5136fa5a7b50578a054e2217be0cab6badc935";
export const GLAUX_COMMIT = "be838c1ac152a0a8380ffbb0844504d7d253c1d6"; // tag v2.1

const PERSEUS = `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0032`;
const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;

/** Each work, by its cache directory: its TLG number, and the SHA-256s of its Greek, its English and its GLAUx file. */
const TEXTS: Readonly<Record<string, readonly [tlg: string, greek: string, english: string, glaux: string]>> = {
  hellenica: [
    "001",
    "690fc6545396f37b7419c7da09b0ec0ae70f319dce0d8aa8b9dce39ca95f4a9c",
    "a0746b1e1e3a44c34f7fbe41369643f3aa614f6a2b54ab127f5d3fd24b323cf8",
    "094ae787430b22e68be265359a87e9aa4c2023b34cc7a27f8a03e8dfced14d2f",
  ],
  anabasis: [
    "006",
    "5bf59352cab3dec763ecff9f4061385b8307146d2501432a5f5b178d6f31a4c2",
    "f4c88203196a4f2ed315d47642d10f9515c568374139ba1e25e7934312586ea7",
    "19588704269e06a28c9ef353266a4886266cf14578a8adee1ef1ebfc0fba3244",
  ],
};

/** A work's cache files, by its directory ("anabasis"). */
export const filesOf = (work: string) =>
  ({ greek: `${work}/greek.xml`, english: `${work}/brownson.xml`, glaux: `${work}/glaux.xml` }) as const;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = Object.fromEntries(
  Object.entries(TEXTS).flatMap(([work, [tlg, greekSha, englishSha, glauxSha]]) => {
    const files = filesOf(work);
    const perseus = `${PERSEUS}/tlg${tlg}/tlg0032.tlg${tlg}`;
    return [
      [files.greek, [`${perseus}.perseus-grc2.xml`, greekSha]],
      [files.english, [`${perseus}.perseus-eng2.xml`, englishSha]],
      [files.glaux, [`${GLAUX}/0032-${tlg}.xml`, glauxSha]],
    ];
  }),
);
