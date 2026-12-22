// Pinned sources of Polybius in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// Perseus canonical-greekLit (CC BY-SA 4.0): the Greek of the Histories in Theodor Büttner-Wobst's edition (Leipzig:
// Teubner, 1889–1905), perseus-grc2, public domain.
//
// LacusCurtius (Bill Thayer): W. R. Paton's English (Loeb Classical Library, 1922–1927), with its notes, a page to each
// book. Public domain. Paton prints nothing under Books 17, 19 and 37, which are lost.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0): lemma, part-of-speech tag
// and syntax for every word of the same Perseus text, by its tagger.
import { GLAUX_COMMIT, PERSEUS_COMMIT } from "../herodotus/sources";

const THAYER = "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius";

/** Each book's English page's SHA-256. */
const PAGES: Readonly<Record<string, string>> = {
  "1": "c604f11d42818ecd507d876722815fe7d7d9e5764b95823761aab663f81871ea",
  "2": "3fc141f55f03a229431d7a8461497d05d975125f4e752c261b0ae39eb4739154",
  "3": "98e00cdd55a0a51b63bbd05fc6629056933121711118f42e53ea4750ecbca630",
  "4": "fbd5e64bc5a34a86a94dfdf807065322a25686ee645b287b752941dbf30e1bd4",
  "5": "3eb76f503c5f0f620678b5292e36d27f532850b126995c0fdd7d705e818b47a0",
  "6": "b0aa9492552eac64ecaaf71866f6c2ee56412c603f9cbe0a5aca1108bdb20db7",
  "7": "1a225920dae1a4de34f6be9cd4942fbd1c9a05a00a47fb8a0624ad7374059866",
  "8": "07fd0eeec7abfe638d5e4b7bea856dd688a6966d59ddb2ffaf029c9434644121",
  "9": "8ea2c9518457be1edcff4ab6ce40f73aa2b01d3bdc2c1f4c3b31b9e9abbfe7b3",
  "10": "c7578faeab320e9c2a98b3865588cebdaad1a35c91beb8a6d96bf28a2600095b",
  "11": "2a3058492defce14c85ae99d3579fa665ab72e58a7112e7b6dafea748b3377b9",
  "12": "977d63dcd6dcd04b8df309165a68e0723b6cd60456f0a5a317f9755403151489",
  "13": "9134f33642aaef28a3481fe763cb4070ddf44082f99bc4711cc49aaa3a53d546",
  "14": "a750dc65e2aa07217afa4ab17f9b27698e479052cffd2c1c0e82e7d3c98b5dfa",
  "15": "43acf12000749d25fb8fbb11301645c86855bc7858c4e3b7a128e97a0d71b86b",
  "16": "2a8d632074b8759a5662387f59ada16d881c764b83b0f8dbc6f95fcfa3c5a878",
  "18": "83a89c8ec08e7bad6a359c4848b4f71bfbac449b973f714705926ba0b7119bd5",
  "20": "cbd1d99286956e98a6d6d17568ab143ecc5fd4d99442d7ebf76147ceee786d32",
  "21": "932a585a812cf88f210c3bdb03850b519798960a020b5c68767c19298b7f6215",
  "22": "d8fabe95c5a74e4d2d490f9ef988f9d36824ffe9484666347c12d90241be3d43",
  "23": "023a02c50eaa5aff37fd5f17020f45604dcfcf7e2b20648d2ebc70e98bada0a8",
  "24": "ba8e4505868d762b8dc47dc6a092655262545a65553202d7241b2e896a1a1503",
  "25": "4222b1d09943f9a5adc585fe5ad37c4974df8f58660d87923c2eb1e1130611c4",
  "26": "ead044e8a819d9afa789fe0b8687e6f317b1211872f7adbc85d58c52ee3fdf71",
  "27": "956292beb5b05d0b023b3b9fd1eeb77e05a09fc2a5d13a98c10386345bcada1b",
  "28": "bffd6c7c19c0bdb68e17c2221fafbe95f22751a2d525d318ac29d8977768edad",
  "29": "23fe0dc4c815f79ca60c9f7fdb4ac3d5bd8927c9bd654c4f3a58f5be1ab95275",
  "30": "b65081493bb90ea5ed1b3465b13d06bc778292200e6d5eae08fe055e99b77202",
  "31": "b9f6d84efc383cffdccda54f17f4563193a9d5e3a2d0bfa12aff3c710dddd9a4",
  "32": "4b2c58edb55ec051da52afc2e7ae0cfdf94e7d8f1936f8db6af7215495a4e0d7",
  "33": "1cb898d87233da9d84278cf4ae9bf03af1f340bd1e5096ed60b5a541f07600d5",
  "34": "8378f38c6be20d686e40b887fc41f384e650b0fdf516e45b0dc436a160489916",
  "35": "8d32d17095e32ee8d4e94205ad0b5d5db224d59e3a20d39753541cef4805e745",
  "36": "63e795516e884bef9cac0bd4a06ca1e23ec9cccfc306d2028e71eb1db463abd4",
  "38": "200667b783eccd3a105c9d467926bdcdd92bb36e46bc36b70ba4257656226fef",
  "39": "fe9bae279dbe923eb0fec1c16e4cec04a5e4534c623349fec146eb05f3340c19",
};

export const BOOKS: readonly string[] = Object.keys(PAGES).sort((a, b) => Number(a) - Number(b));

export const GREEK = "histories.xml";
export const GLAUX = "glaux.xml";
export const englishFile = (book: string): string => `paton-${book}.html`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [GREEK]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0543/tlg001/tlg0543.tlg001.perseus-grc2.xml`,
    "67a11bf37202f859561428af9dd6aceedf6a9608f0ae1a1e8359dfc9892382c7",
  ],
  [GLAUX]: [
    `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml/0543-001.xml`,
    "503fece178079c611674d8570148591f7a149bd79ffddbe889cb922a41a66be2",
  ],
  ...Object.fromEntries(Object.entries(PAGES).map(([book, sha]) => [englishFile(book), [`${THAYER}/${book}*.html`, sha] as const])),
};
