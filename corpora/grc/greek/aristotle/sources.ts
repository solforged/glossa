// Pinned sources of Aristotle in the Ancient Greek reader: the Politics, the Constitution of the Athenians, the
// Nicomachean Ethics, the Eudemian Ethics, the Metaphysics, the Rhetoric, the Poetics and the Economics. Each file is
// checked against its SHA-256 after download.
//
// Perseus canonical-greekLit (CC BY-SA 4.0):
// - Politics (tlg0086.tlg035): Greek (perseus-grc2, Ross OCT) and Harris Rackham's Loeb English (perseus-eng2, 1932/1944).
// - Constitution of the Athenians (tlg0086.tlg003): Greek of Frederic G. Kenyon's Oxford text (1920; public domain), perseus-grc2.
// - Nicomachean Ethics (tlg0086.tlg010): Greek of Ingram Bywater's Oxford text (1894; public domain), perseus-grc2,
//   and Harris Rackham's Loeb English (1926; public domain), perseus-eng2.
// - Eudemian Ethics (tlg0086.tlg009): Greek of Franz Susemihl's Teubner text (1884; public domain), perseus-grc2,
//   and Harris Rackham's Loeb English (perseus-eng2, 1935).
// - Metaphysics (tlg0086.tlg025): Greek of W. D. Ross (Oxford, 1924; public domain), perseus-grc2, and Hugh
//   Tredennick's Loeb English (perseus-eng2, 1933–1935).
// - Rhetoric (tlg0086.tlg038): Greek of W. D. Ross (OCT, 1959), perseus-grc2, and John Henry Freese's Loeb English
//   (1926; public domain), perseus-eng2.
// - Poetics (tlg0086.tlg034): Greek of Immanuel Bekker (1831; public domain), digicorpus-grc2, and W. Hamilton Fyfe's
//   Loeb English (perseus-eng2, 1939).
// - Economics (tlg0086.tlg029, books 1–2): Greek and Loeb English of G. Cyril Armstrong (1935), perseus-grc2 / eng2.
//
// English Wikisource (CC BY-SA 4.0): Frederic G. Kenyon's English of the Athenian Constitution (Oxford, 1921; public
// domain), revised for his 1920 Oxford Greek text, read through the MediaWiki API at the pinned revision below.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0): lemma, part-of-speech tag
// and syntax for every word of the same Perseus texts. About a quarter of the Politics (872 of 3,169 sentences) is
// annotated by hand (GLAUx marks them "manual"); the rest and the other seven works are tagged automatically.
import { GLAUX_COMMIT, PERSEUS_COMMIT } from "../epictetus/sources";

export { GLAUX_COMMIT, PERSEUS_COMMIT };

const PERSEUS = `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0086`;
const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;

/** Pinned English Wikisource revision of Kenyon's 1921 translation of the Athenian Constitution. */
export const KENYON_REVISION = 15710661;

/** Cache files for each Perseus-English treatise ("politics", "metaphysics", etc.). */
export const perseusFiles = (work: string, englishName: "rackham.xml" | "english.xml" = "english.xml") =>
  ({ greek: `${work}/greek.xml`, english: `${work}/${englishName}`, glaux: `${work}/glaux.xml` }) as const;

/** Cache files for the Constitution of the Athenians (Perseus Greek + Wikisource Kenyon English). */
export const ATH_POL_FILES = {
  greek: "athenian-constitution/greek.xml",
  english: "athenian-constitution/kenyon.json",
  glaux: "athenian-constitution/glaux.xml",
} as const;

const PERSEUS_WORKS: Readonly<Record<string, readonly [
  tlg: string, greekEdition: string, englishName: "rackham.xml" | "english.xml", greekSha: string, englishSha: string, glauxSha: string,
]>> = {
  politics: [
    "035", "perseus-grc2", "rackham.xml",
    "8f75cf5319d89f9330c4b65ebb3ed8f2e0f2e36873fcea3d5237c674cd5ff878",
    "bc208045921e0d91ffbd183e6ddc5f38135f7119daaa9e571b66b56c65d76567",
    "16d937c4bee8cda90082c0d41c8af90fdd9b167629833a3e5d9a8b5ac18c5403",
  ],
  "nicomachean-ethics": [
    "010", "perseus-grc2", "rackham.xml",
    "a203a8d2e793b06884b135c23a5726ce36fc4796a6651589becb7cdf86ee42ae",
    "48b644fdab785b6e3624339946b3b2bccb328950e948460d94510d7352429edf",
    "fd97a280d7b4919a6fcb4d786e6c255e689956c752b06472d0b170fd33a94515",
  ],
  "eudemian-ethics": [
    "009", "perseus-grc2", "rackham.xml",
    "13af0a98be83b7f4aaf93f98a500c5bd3871b64d54fc71cb5dfadc27410c106d",
    "4786d6b8e62ce36e74a08174efae0ff5e4daf77ac2e8438eaea8ff999cc0d98b",
    "498a2e5224f51d3a80c25d911fc152641cc5857e845d3bbacb39f5bdc84cd6a3",
  ],
  metaphysics: [
    "025", "perseus-grc2", "english.xml",
    "d643d407fae3e39884c31a1c38d5a386fa8ed7ceeb3e14f98231ea2c4f9c8050",
    "4800d7d04a045af09ecadcfd490d929050f71d71a76aeb404189e2a7eb8ea4e4",
    "40e9b5d8c55995cebd0c211679e9451b5e4d46ffe2c535b8d4d71a8620023562",
  ],
  rhetoric: [
    "038", "perseus-grc2", "english.xml",
    "029229b79ad748470b3e857ce5756c38adc931e75972a8836a27d7aed75863c3",
    "b831790ab5d0a7d9ab8e17b97bd5ab9c6ee33af3ded0facaa523268995c8aa4b",
    "f04cc45092966871c592100ab0ea7e5a20bb4d890c5b8828a9f107d64a4c7a19",
  ],
  poetics: [
    "034", "digicorpus-grc2", "english.xml",
    "9b6f7ce12112f36aef8e466f107974a40a3909496e6a71d26ca2184cd6fad0fc",
    "38e8389877362b60620a90a033f58909e05001580c982c0a88b16fc597927b47",
    "738b147f96c39b75eee085493bffa2ce2d1e2703c68ed2c189e72edfb3795666",
  ],
  economics: [
    "029", "perseus-grc2", "english.xml",
    "816d358752f0b4bf756c07b16be5e5b54faeeb04fefca3e176b2636516db3fe4",
    "94db9f9b0f009fdc8d27dea0316dac571723d2636a847e8d4162d19b9e33369d",
    "bc9478a73ea1caaab3e20d2ab20cb2456e289b26cf26e0b3e3c9aa3e2ef175ed",
  ],
};

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  ...Object.fromEntries(
    Object.entries(PERSEUS_WORKS).flatMap(([work, [tlg, greekEdition, englishName, greekSha, englishSha, glauxSha]]) => {
      const files = perseusFiles(work, englishName);
      const perseus = `${PERSEUS}/tlg${tlg}/tlg0086.tlg${tlg}`;
      return [
        [files.greek, [`${perseus}.${greekEdition}.xml`, greekSha]],
        [files.english, [`${perseus}.perseus-eng2.xml`, englishSha]],
        [files.glaux, [`${GLAUX}/0086-${tlg}.xml`, glauxSha]],
      ];
    }),
  ),
  [ATH_POL_FILES.greek]: [
    `${PERSEUS}/tlg003/tlg0086.tlg003.perseus-grc2.xml`,
    "6e0c298a511e05d9e287860f1c98344f4c409ed5f6f18e8c9ef0cb6974ae8e1a",
  ],
  [ATH_POL_FILES.english]: [
    "https://en.wikisource.org/w/api.php?action=query&format=json&formatversion=2&prop=revisions&rvprop=content" +
      `&rvslots=main&revids=${KENYON_REVISION}`,
    "a87601b08cafb47a4d6c806c6f700b5b2f2729b9d64c0b573ff7f79d1a871536",
  ],
  [ATH_POL_FILES.glaux]: [
    `${GLAUX}/0086-003.xml`,
    "0151cf13c5594cc73179a570fca3d8cda7bf59bbe53ce6f87b5321fb24202d20",
  ],
};
