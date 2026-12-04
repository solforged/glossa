// Pinned sources of Epictetus in the Ancient Greek reader: Arrian's Discourses and the Enchiridion. Each file is
// checked against its SHA-256 after download.
//
// Perseus canonical-greekLit (CC BY-SA 4.0): the Greek of Heinrich Schenkl's Teubner text, Epicteti Dissertationes ab
// Arriano digestae (editio maior, 1916; public domain), perseus-grc2, and George Long's English, The Discourses of
// Epictetus, with the Encheiridion and Fragments (1877, as reprinted 1890; public domain), perseus-eng3.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0): lemma, part-of-speech tag
// and syntax for every word of the same Perseus texts, by its tagger.
export const PERSEUS_COMMIT = "6d5136fa5a7b50578a054e2217be0cab6badc935";
export const GLAUX_COMMIT = "be838c1ac152a0a8380ffbb0844504d7d253c1d6"; // tag v2.1

const PERSEUS = `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0557`;
const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;

/** Each work, by its cache directory: its TLG number, and the SHA-256s of its Greek, its English and its GLAUx file. */
const TEXTS: Readonly<Record<string, readonly [tlg: string, greek: string, english: string, glaux: string]>> = {
  discourses: [
    "001",
    "8b4749107af1c96221c5fdb95341627c035e67b32498baf86cea9a9b694239d8",
    "0a015f2935848ac576c6b7532e08e297badddc94b9c6aa764dff53ffed2d8563",
    "2e74679e92e38675f740f891299dd871e3055f8c2aa1d901192be40a2380c3d8",
  ],
  enchiridion: [
    "002",
    "8142571a22ea88d560c0b77797751515a18b08655a28696695727a4f68fc7882",
    "1b9fb44a14888736340f64629116c0797cda3309d64d5f93a9b38979c1dd0db0",
    "b1eb317fa368603ffd4808b2cc13a0314a9fc14b08edfce1ea379f1aaa3e257b",
  ],
};

/** A work's cache files, by its directory ("discourses"). */
export const filesOf = (work: string) =>
  ({ greek: `${work}/greek.xml`, english: `${work}/long.xml`, glaux: `${work}/glaux.xml` }) as const;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = Object.fromEntries(
  Object.entries(TEXTS).flatMap(([work, [tlg, greekSha, englishSha, glauxSha]]) => {
    const files = filesOf(work);
    const perseus = `${PERSEUS}/tlg${tlg}/tlg0557.tlg${tlg}`;
    return [
      [files.greek, [`${perseus}.perseus-grc2.xml`, greekSha]],
      [files.english, [`${perseus}.perseus-eng3.xml`, englishSha]],
      [files.glaux, [`${GLAUX}/0557-${tlg}.xml`, glauxSha]],
    ];
  }),
);
