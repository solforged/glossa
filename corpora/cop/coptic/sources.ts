// Pinned sources of the Coptic reader. Each file is checked against its SHA-256.
//
// Coptic Scriptorium (https://github.com/CopticScriptorium/corpora, at one commit), whose documents each state their
// license. Gospel of Thomas: thomas.gospel, Paul C. Dilley's edition of Nag Hammadi Codex II with Caroline T. Schroeder,
// Lydia Bremer-McCollum and Amir Zeldes, CC BY 4.0. Gospel of Mark: bohairic.mark, the Bohairic text of the Marcion
// project (Hany Takla), after G. W. Horner's edition, its text public domain and its annotation CC BY 4.0. The Sahidic
// New Testament there (Sahidica) has its own restrictive license and is not used.
//
// The Comprehensive Coptic Lexicon (KELLIA, Coptic Dictionary Online; BBAW and FU Berlin), CC BY-SA 4.0, and its table of
// Bohairic lemmas.
//
// Wiktionary's Coptic entries (CC BY-SA 4.0), as extracted by kaikki.org: the build reads an extract kept in data/,
// pinned by WIKTIONARY_SHA; `bun corpora/cop/coptic/fetch.ts --kaikki` rewrites it from the current dump.
//
// The English of Mark is Horner's translation of the same Bohairic text (The Coptic Version of the New Testament in the
// Northern Dialect, vol. 1, 1898; public domain), transcribed into data/horner-mark.tsv from the Internet Archive's scan
// (copticversionofn01horn). The English of Thomas, data/thomas.tsv, was written for this reader.

const CORPORA = "https://raw.githubusercontent.com/CopticScriptorium/corpora/6fb51458e7156dd5387c2b2dca207aac1692e4d0/";

/** Cache path → SHA-256. */
const PINS: Readonly<Record<string, string>> = {
  "thomas.tt": "59a9f10437d5a059fe62249b83d3bf0ae078a40c4fd511094cf419bb7adf3403",
  "thomas.conllu": "65316ad0bd18a99161aad14d1b6cdf2946186756b769753b7d27019ccee5b155",
  "mark/01.tt": "083a0a01e54110ca47a0fc65f349604fec2d5e310f46a9051a297c56a3eb6733",
  "mark/01.conllu": "c6c8d3f083fae98459290e92ad5f0451314fadf70a4411341c1b72c282b4ba6b",
  "mark/02.tt": "1c37060a3b7998f91538296ada8adc607d3c8cd68829312615e1115ee9e369a4",
  "mark/02.conllu": "515cbf44dd08af2d5dec04117772bd5f2279445ed954e1b7e86c05a03821b806",
  "mark/03.tt": "2ef510b557168c747715b97ad0b9ce1a60d1f2b681f4e2f7e8d1a096cd9bbea0",
  "mark/03.conllu": "ba2586470f909b3678d3cb6c96e7febd4a165adc9d9465fcd307b611d88cee1f",
  "mark/04.tt": "6a109e660a4c658c73b8bd1a3e3356d807301a52660727bddfc3b93da5a2c512",
  "mark/04.conllu": "76143ab5cf1d839f4f2abcd033a13a19fdb61f7bd9de509728373832b1e7534a",
  "mark/05.tt": "b388cba8ae29ed2ed1c213e671b7acfe9f8f2092caa0ee09194d259cc7ccdfd7",
  "mark/05.conllu": "d163a6f21434e374cad3cf4f7d7fcb054dd7c5235728e41b9301945cc62af2b0",
  "mark/06.tt": "bcabac718c4e5534ae70669eccbf4c8f77c432bdb37d81f967f80cb64331d345",
  "mark/06.conllu": "8a78adb92094f407c1d3ae4dc6e89825bed422035053a43edf4b01fa62c9856e",
  "mark/07.tt": "4be73744a560d268f18409482f8e7afd0c54c0ce9857c501f246199d24beda6a",
  "mark/07.conllu": "07c4d0ff881091de3e6e3b27cbf734baf7c0655d0f219fc70a1c38d1928611e4",
  "mark/08.tt": "dc11b57d12fadccc26fe57cc37309f7411619eabbd3e515218989d25ddef76a8",
  "mark/08.conllu": "f10f87c057594c296e3e700a3fab2fb523ab38fe50c49770bfe873d0196abb9a",
  "mark/09.tt": "2a527e0b17d8d54697b0a68aeb331c7b33af6a5fd6e987ebe31cd6e17b1fad15",
  "mark/09.conllu": "889a753601ff0a30a8690765b3cd5852ff480228ca048e43e11c80376e349aee",
  "mark/10.tt": "d064549111cd9ee21e4e844fe8409332fe0f393b8f0687f79d27bd54261d81ac",
  "mark/10.conllu": "ba2084b01cad6cb8ab9c42c18e7cc856078b0c83542128617601de6d5c2d3ca1",
  "mark/11.tt": "8c7d2921b34b297ac266c08e5c03fb8294400f60dc7570341ae7e94bc2dc1868",
  "mark/11.conllu": "a87cc7a6bf2558d8e22d2c78d06ed4693f4ac931ef11fd0fe98c6674e1b26108",
  "mark/12.tt": "e93cb6d21723b78442df053f74cf6ff2f0ce3c64d301fcd41f259eb73c04d961",
  "mark/12.conllu": "f10924839d1366b6fa7a608d11260c7591232b730a3be0c586abd6f0f1643728",
  "mark/13.tt": "349c8fbc35964793a99f490ada7644a55d2890a0fc7225e0b973a68f3914dd36",
  "mark/13.conllu": "1de39165891b3989b9aa96ea66aee3c04385cf18753e7415cc129d233e49bbb0",
  "mark/14.tt": "fc157b002cf961b902b7ad8b533c27fb860aced1f3cdac439ed9567d44b7ebfd",
  "mark/14.conllu": "df5ddb73385f0739c503d1a5ecdadf4fd06b9aecefe4d39b13c0614338eae755",
  "mark/15.tt": "00a6bf1815f3889a2b7ffaf28afa16afbef87ee948c87d232f7b329a35aae751",
  "mark/15.conllu": "23b69c2ee4b559767c07d42b286715a2cb3bb1dfb4d11a41c2f883c1a7261ba1",
  "mark/16.tt": "4b563647dcd9c83507580ae2ae7742cc2450832a0f370e27ab1b1ecfff8f738c",
  "mark/16.conllu": "55251bd5d862054f6a9b59b87c101338a746b78c946eb7a1766a5c1d34b0f4ff",
};

/** A cache path's address in Coptic Scriptorium's repository. */
function address(rel: string): string {
  const [, chapter, format] = /^(?:mark\/(\d\d)|thomas)\.(tt|conllu)$/u.exec(rel)!;
  const [dir, name] = chapter === undefined
    ? ["thomas-gospel/thomas.gospel", "thomas_gospel"]
    : ["bohairic.mark/bohairic.mark", `bohairic.Mark_${chapter}`];
  return `${CORPORA}${dir}_${format!.toUpperCase()}/${name}.${format}`;
}

export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  ...Object.fromEntries(Object.entries(PINS).map(([rel, sha]) => [rel, [address(rel), sha] as const])),
  "lexicon.xml": ["https://raw.githubusercontent.com/KELLIA/dictionary/f365e2d239bd12b6897f3a761487e40d384b2b24/" +
    "xml/Comprehensive_Coptic_Lexicon-v1.2-2020.xml", "ace84fce11b76386a6adb9888b2cb947056954fc9fe9c04aa0676b1f595fd43d"],
  // The lexicon's Bohairic lemmas and the entries they belong to (same repository and license).
  "bohairic.tab": ["https://raw.githubusercontent.com/KELLIA/dictionary/f365e2d239bd12b6897f3a761487e40d384b2b24/" +
    "data/supplemental_entries.tab", "9cc7a89e31d8ad6470a2a5f07eda0039cd8b9eabe85074b8ba106c867d1715b6"],
};

export const KAIKKI_URL = "https://kaikki.org/dictionary/Coptic/kaikki.org-dictionary-Coptic.jsonl";
/** SHA-256 of data/wiktionary.jsonl. */
export const WIKTIONARY_SHA = "f0f90a1ec85ef59c4c6b54a8edebf6cb96fa4cbc69cc85aecb8a5c0e804e0cc7";
