// Pinned sources of Aristophanes in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0) is both the text and its
// annotation (lib/glaux-text.ts): its tokens of the Perseus text (Hall and Geldart), each with its line and speaker.
// The English (english.ts) is Hickie's Clouds and the anonymous Birds from canonical-greekLit, the Acharnians, Knights,
// Wasps, Peace, Thesmophoriazusae, Ecclesiazusae and Plutus from Perseus's hopper (O'Neill's Complete Greek Drama,
// 1938), and the Lysistrata and Frogs, which Perseus does not publish from a public-domain version, from Project
// Gutenberg's "Eleven Comedies" (1912).
import { GLAUX_COMMIT, PERSEUS_COMMIT } from "../epictetus/sources";

const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;
const PERSEUS = `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0019`;
const HOPPER = "https://www.perseus.tufts.edu/hopper/dltext?doc=Perseus%3Atext%3A1999.01";

/** Each work's GLAUx file, by work slug: its GLAUx number and SHA-256. */
export const WORKS = {
  acharnians: ["0019-001", "94e447e7cdba166aa3e9d4ea7804d9ee75e4d16af15a0fbcbc3d61a239abb3bb"],
  knights: ["0019-002", "96a2241cd096076f0006f069f138d40b6c622c6affe41393516fa1722966d966"],
  clouds: ["0019-003", "8a0f3f00cca66dd410efa8127a62d20baa1d8d20c9916239ef0f7a3e1a975596"],
  wasps: ["0019-004", "7c00ac06a3e26689d30b2f7527d5687f31a95c7fc058e597352104b6df889667"],
  peace: ["0019-005", "d31b646e57dc59986eb259510ad69d3decd45e3ba2e48788ae998de4d31abda0"],
  birds: ["0019-006", "35ee08cdf44a94ea75f75ec35f8ed33104ef8903fc80e25b6e47b7b1ee6acc86"],
  lysistrata: ["0019-007", "c44efca7588e760222efad9fb22b7c375cad64cceeaf00b501c6dbe2ded8c10c"],
  thesmophoriazusae: ["0019-008", "48feead96f7f66f078942bd25004c9bbbd68b49d3985a7cb4d5e8cd05910d2e7"],
  frogs: ["0019-009", "b172a1d926e94e36313a136030ddd10b4bb458223d97e5827c49f02779edefb4"],
  ecclesiazusae: ["0019-010", "400901712d1aed262d55b44361c01277692c52cfc6ab204f2478c43633efe858"],
  plutus: ["0019-011", "b79344493fa7642e1b72094eabaf21a3e5cbb47a4a762e97605d442ea45dc5be"],
} as const satisfies Record<string, readonly [string, string]>;

export type AristophanesWork = keyof typeof WORKS;
export const glauxFile = (work: AristophanesWork): string => `${work}.xml`;

/** Each work's translation, by work slug: its cache path. */
export const ENGLISH: Readonly<Record<AristophanesWork, string>> = {
  acharnians: "acharnians.en.xml",
  knights: "knights.en.xml",
  clouds: "clouds.en.xml",
  wasps: "wasps.en.xml",
  peace: "peace.en.xml",
  birds: "birds.en.xml",
  lysistrata: "eleven-comedies-1.txt",
  thesmophoriazusae: "thesmophoriazusae.en.xml",
  frogs: "eleven-comedies-2.txt",
  ecclesiazusae: "ecclesiazusae.en.xml",
  plutus: "plutus.en.xml",
};

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  ...Object.fromEntries(
    Object.entries(WORKS).map(([work, [file, sha]]) => [glauxFile(work as AristophanesWork), [`${GLAUX}/${file}.xml`, sha] as const]),
  ),
  "clouds.en.xml": [`${PERSEUS}/tlg003/tlg0019.tlg003.perseus-eng2.xml`, "2a76658a57cdb806dd620b0afd116f637127c1c3186c9c4d9ffcf32ce8239381"],
  "birds.en.xml": [`${PERSEUS}/tlg006/tlg0019.tlg006.perseus-eng2.xml`, "1a8faa44b856dc6aceffecede6cb3d6655f6fbd265b963cecec9d828b81b9ddd"],
  "acharnians.en.xml": [`${HOPPER}.0240`, "6651554e5c4b29b8cf9d8617a72f2cd9d37cfb0ede6439a5f5d6e65693bc6384"],
  "ecclesiazusae.en.xml": [`${HOPPER}.0030`, "ba515b898e735b7f5b75d0917c09c8f6d6ecc6bb78cc5870d0d1c227dea9220d"],
  "knights.en.xml": [`${HOPPER}.0034`, "a9e4562c16506e39954877944840b6a03c5dc12e3a05cd07cb4478a5594bbb3b"],
  "peace.en.xml": [`${HOPPER}.0038`, "a13b8c0cb320d2bf0b7dd8e039df548b4d41c193ac8ff9981d6537dd5f7c9dbc"],
  "plutus.en.xml": [`${HOPPER}.0040`, "fcde78ce1ddc68fa32f320e942d16253dc004e9135fc436e5e5d4c2e4525ce69"],
  "thesmophoriazusae.en.xml": [`${HOPPER}.0042`, "753a2b927d4d1546cef0367bff641dfabfc7adc3283ece714f36c3c20eb16e24"],
  "wasps.en.xml": [`${HOPPER}.0044`, "08694f1503fc058dde94f5d7b4eb7062ba41b608cac4cd32f16f5acbdb3df696"],
  "eleven-comedies-1.txt": ["https://www.gutenberg.org/cache/epub/8688/pg8688.txt", "816359018c5ee6c049c70ffaedd5c02c15f3544b02173d8b48056eacb3f415e1"],
  "eleven-comedies-2.txt": ["https://www.gutenberg.org/cache/epub/8689/pg8689.txt", "b61311a609a309453dc4126e5cdddce76b698ab327b51fa661bad1206d90465a"],
};
