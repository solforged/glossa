// Pinned sources of the Latin prose reader. Dalton's English of Gregory (gregory/data/) is checked in: it was taken
// from the Internet Archive's scan of the 1927 translation (historyoffranksb0002omda), page heads and footnotes left
// out and the misreadings of the scan corrected.
export const CSEL_COMMIT = "2813e3a52b4206df0324299e5110e5bd0d95cee4";
export const PERSEUS_COMMIT = "ec4cd4eacc2fb15239e769bb45e8cc4770ee2412";
/** CIRCSE's LASLA, on whose analyses the annotation in the data directories was modelled (tools/tag.ts). */
export const LASLA_COMMIT = "c2e2bb6500b5ef9c6f5f31df6774423e9bb9fddc";

const livy = (edition: string) =>
  `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi0914/phi001/phi0914.phi001.perseus-${edition}.xml`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  "augustine/confessions.xml": [
    `https://raw.githubusercontent.com/OpenGreekAndLatin/csel-dev/${CSEL_COMMIT}/data/stoa0040/stoa001/stoa0040.stoa001.opp-lat1.xml`,
    "733d179607989d38524875d65788644aab32114dd76bbd5c0a143ea14911f07c",
  ],
  "augustine/pusey.txt": ["https://www.gutenberg.org/cache/epub/3296/pg3296.txt", "ef3fa6267968c875def9091a1882d14b525a85bbf6996a3e2f130a775b2e22d2"],
  "livy/latin.xml": [livy("lat3"), "20a4076ce8050c3e488e9e029b273b75abe6696d748f8540b75776f35ba1fb12"],
  "livy/roberts.xml": [livy("eng3"), "feae60b4440c4cab764b3ce635f6b77788c27f09152510dac00ead7e2c58516c"],
  "gregory/bsb00000747.zip": ["https://data.mgh.de/openmgh/bsb00000747.zip", "fe46e9d86ca2b3521a6defbc2a09c19689766128fafa4510effb2f59a47b1bbb"],
};
