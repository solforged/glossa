// Evelyn-White's Greek and facing English (Loeb, 1914), encoded by Perseus (CC BY-SA 4.0).
// GLAUx 2.1 carries the Perseus Ancient Greek Dependency Treebank's annotation of both poems.
export const PERSEUS_COMMIT = "6d5136fa5a7b50578a054e2217be0cab6badc935";
export const GLAUX_COMMIT = "be838c1ac152a0a8380ffbb0844504d7d253c1d6";

const PERSEUS = `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0020`;
const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;

export const POEMS = [
  { slug: "works-and-days", tlg: "002", verses: 831 },
  { slug: "theogony", tlg: "001", verses: 1042 },
] as const;

const SHA: Readonly<Record<string, string>> = {
  "001-grc.xml": "846289213bae92120391e15e67d19f539d2809c4dab14ce8a9f614a376a7b1dd",
  "001-eng.xml": "230db15ef349bca4a14af13441ce67f85889482ba68612252095988a7ba9505b",
  "001-glaux.xml": "30cbded40431b8a91e1b6280dc5448ce0d55b4d81e06216e18d9aad396cb6ec9",
  "002-grc.xml": "1f46dbb85cff3090a8044ee2c02bea0e13e9ca9c2d3aafa9c0b9ef2028f18d18",
  "002-eng.xml": "06ac7fd7d66cca92c887d47d39f26ae85b2dbcf8c3784791dea1ef3518f5a090",
  "002-glaux.xml": "7f1bb9f1b2df920770b7fb3f63f9507771d46e11f20d76820db03a11e866193a",
};

export const SOURCES: Readonly<Record<string, readonly [string, string]>> = Object.fromEntries(POEMS.flatMap(({ tlg }) => {
  const work = `${PERSEUS}/tlg${tlg}/tlg0020.tlg${tlg}`;
  const urls = { grc: `${work}.perseus-grc2.xml`, eng: `${work}.perseus-eng2.xml`, glaux: `${GLAUX}/0020-${tlg}.xml` };
  return Object.entries(urls).map(([side, url]) => {
    const file = `${tlg}-${side}.xml`;
    return [file, [url, SHA[file]!]];
  });
}));
