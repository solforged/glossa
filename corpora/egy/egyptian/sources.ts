// Pinned sources for the Middle Egyptian reader. Each file is checked against its SHA-256 on fetch and build.
//
// Texts: AED-TEI, Corpus of Egyptian Texts for the AED (Simon D. Schweitzer; CC BY-SA 4.0), from the data of the
// Thesaurus Linguae Aegyptiae: per text the transliteration with lemma and morphology, the German translation of each
// sentence (_st) and of each word (_wt), and the hieroglyphs of each word (_hiero).
//
// Dictionary: AED, the Ancient Egyptian Dictionary (CC BY-SA 4.0), one HTML page per lemma. The entries of the lemmas
// the texts use are kept in data/aed.jsonl, pinned here; `bun corpora/egy/egyptian/fetch.ts --aed` rewrites it from
// the pages of AED_COMMIT.
export const AED_TEI_COMMIT = "462c722e0323e05641aea2eee8cdf1e27303d939";
const TEI = `https://raw.githubusercontent.com/simondschweitzer/aed-tei/${AED_TEI_COMMIT}/files`;

export const AED_COMMIT = "0d7fb01defcdd49e83c7fc01aece845f03269fa9";
export const AED = `https://raw.githubusercontent.com/simondschweitzer/aed/${AED_COMMIT}`;

/** SHA-256 of data/aed.jsonl. */
export const AED_SHA = "c40148ed3acb8a074782bcca6674a02c0b2d8de995a981c64fd10de7aaabb817";

/** The texts by work: the papyri Berlin P 10499 (R) and P 3022 (B) of Sinuhe, and St. Petersburg 1115. */
export const TEXT_IDS = {
  "sinuhe-r": "QZCOZWR7YVAGNLPTMZIMHL6TYQ",
  "sinuhe-b": "JIPPXMXOTNCQDIKJIQVYWMKOWU",
  "shipwrecked-sailor": "QUFWZTEPLRE4NHKCPAJXGSAOSQ",
} as const;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  "tei/QZCOZWR7YVAGNLPTMZIMHL6TYQ.xml": [`${TEI}/QZCOZWR7YVAGNLPTMZIMHL6TYQ.xml`, "5e68a5d4fbc4127c1a77ef84a75b876783c5ed1de24c29005cadf1677769e072"],
  "tei/QZCOZWR7YVAGNLPTMZIMHL6TYQ_st.xml": [`${TEI}/QZCOZWR7YVAGNLPTMZIMHL6TYQ_st.xml`, "cee9721b8f3ff94730739fec5d3930ab72624427bcafb5e7e4da81a1506b7549"],
  "tei/QZCOZWR7YVAGNLPTMZIMHL6TYQ_wt.xml": [`${TEI}/QZCOZWR7YVAGNLPTMZIMHL6TYQ_wt.xml`, "fad6f1a42de0c0c1fed54957b351ea55f89e9b3b468e8bf2958615b7a938ecf1"],
  "tei/QZCOZWR7YVAGNLPTMZIMHL6TYQ_hiero.xml": [`${TEI}/QZCOZWR7YVAGNLPTMZIMHL6TYQ_hiero.xml`, "d23408b7a6dea07b165b80df6b06804552a6c7d78e1ba31520ed37b5e59c8b93"],
  "tei/JIPPXMXOTNCQDIKJIQVYWMKOWU.xml": [`${TEI}/JIPPXMXOTNCQDIKJIQVYWMKOWU.xml`, "68b6e5949b17457582080d30f76c467b4850884247b7950a9b28032065700b7f"],
  "tei/JIPPXMXOTNCQDIKJIQVYWMKOWU_st.xml": [`${TEI}/JIPPXMXOTNCQDIKJIQVYWMKOWU_st.xml`, "22409e3cbd7d0a8d356f3f28b17295e0c8f00a8b2dfcc7ab77484f96b5deed00"],
  "tei/JIPPXMXOTNCQDIKJIQVYWMKOWU_wt.xml": [`${TEI}/JIPPXMXOTNCQDIKJIQVYWMKOWU_wt.xml`, "32a7822e5362665ffa71d75c318f5c0daac7a4a47614d87f64a0a7babbf53c46"],
  "tei/JIPPXMXOTNCQDIKJIQVYWMKOWU_hiero.xml": [`${TEI}/JIPPXMXOTNCQDIKJIQVYWMKOWU_hiero.xml`, "eb80eb70cdbb0a3462625c939896cf21f475d545a822e5c77118d11beefd3829"],
  "tei/QUFWZTEPLRE4NHKCPAJXGSAOSQ.xml": [`${TEI}/QUFWZTEPLRE4NHKCPAJXGSAOSQ.xml`, "636bcb55694954cd0dbd2f7b7d2a2dc9d2b996a388c3c10c7600955c17b32b8d"],
  "tei/QUFWZTEPLRE4NHKCPAJXGSAOSQ_st.xml": [`${TEI}/QUFWZTEPLRE4NHKCPAJXGSAOSQ_st.xml`, "042d9e7716fac449b85d56140e7aa49d0b80e73d21cf92a03a1135efdff8aefe"],
  "tei/QUFWZTEPLRE4NHKCPAJXGSAOSQ_wt.xml": [`${TEI}/QUFWZTEPLRE4NHKCPAJXGSAOSQ_wt.xml`, "da99c79d1a541571d8a5346ca6331082bd984741cb86de7b3c45b0e05c8e7c10"],
  "tei/QUFWZTEPLRE4NHKCPAJXGSAOSQ_hiero.xml": [`${TEI}/QUFWZTEPLRE4NHKCPAJXGSAOSQ_hiero.xml`, "4163cf2d6ecc961b3d2ff6977f8001f2c4fcfb21812e9a35c4520a94434564e8"],
};
