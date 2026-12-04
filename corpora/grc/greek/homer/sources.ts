// Pinned sources of Homer in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// GLAUx (Keersmaekers, KU Leuven, v2.1): its Iliad and Odyssey are the Ancient Greek Dependency Treebank's hand
// annotation, corrected and with GLAUx's lemmas (εἶπε under λέγω, γαῖα under γῆ), as for Hesiod. The files hold the
// whole poems; the build reads the books it lists.
//
// Perseus canonical-greekLit: the Greek text (perseus-grc2: for the Iliad Monro and Allen's Oxford text, for the
// Odyssey the Greek of A. T. Murray's Loeb) and A. T. Murray's English prose (perseus-eng3, Loeb 1924 and 1919, public
// domain); Perseus's encoding is CC BY-SA 4.0.
//
// AGDT 2.1 (Perseus Digital Library, Tufts University; CC BY-SA 3.0 US), the treebank GLAUx corrected, is no source of
// the build: tools/review.ts reads it to list the words where the two treebanks disagree, for review.
export const GLAUX_COMMIT = "be838c1ac152a0a8380ffbb0844504d7d253c1d6"; // tag v2.1
export const PERSEUS_COMMIT = "a6eb0cc3e6f6e382934a2c8b33577d2fb4371e00";
export const AGDT_COMMIT = "bf4334f0af5e13d16b04c1cccd6237e683ac6f5f";

const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;
const PERSEUS = `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0012`;
const AGDT = `https://raw.githubusercontent.com/PerseusDL/treebank_data/${AGDT_COMMIT}/v2.1/Greek/texts`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  "glaux-iliad.xml": [`${GLAUX}/0012-001.xml`, "d1fd7bea5d97c6ceaeb318b1a76aa281d301b2c3d2cae6ed3a2a7d55547fe9d9"],
  "glaux-odyssey.xml": [`${GLAUX}/0012-002.xml`, "6015f5811a49828346d6cd5a312955c250413e563421f7284c603ce0578b14ba"],
  "iliad-greek.xml": [`${PERSEUS}/tlg001/tlg0012.tlg001.perseus-grc2.xml`, "ae8b617018c6e5af14cbab9ce6082438c0f103eafd0a4c67bdae4588cca5eaa4"],
  "odyssey-greek.xml": [`${PERSEUS}/tlg002/tlg0012.tlg002.perseus-grc2.xml`, "7d7ffafb6c51f8c230c0af3d6c0a6e5c7613cc0a016cc5681fb6e34972b86088"],
  "iliad-murray.xml": [`${PERSEUS}/tlg001/tlg0012.tlg001.perseus-eng3.xml`, "a7f3aa8c2e34efbd631e2c80a8c6705daa214262e07ccc9dd09ed66b59e8f0ee"],
  "odyssey-murray.xml": [`${PERSEUS}/tlg002/tlg0012.tlg002.perseus-eng3.xml`, "199ed8cda2d5928253639afbed564d6beceee2ed4bd25036a2c1730b4738393b"],
};

/** AGDT's Iliad and Odyssey, for tools/review.ts only: cache path → [URL, SHA-256]. */
export const REVIEW_SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  "agdt-iliad.xml": [`${AGDT}/tlg0012.tlg001.perseus-grc1.tb.xml`, "1a7cacbc9460a7acce4a6c7004007619dd8acf1f6e210b3d9f8a3d3e2518c8d9"],
  "agdt-odyssey.xml": [`${AGDT}/tlg0012.tlg002.perseus-grc1.tb.xml`, "e936cc7d0bb3fe61cd0ca83b047e745b495668d12fefe7d4e434d3818febd31d"],
};
