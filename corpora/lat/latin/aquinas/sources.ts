// Pin the bilingual HTML and the three splits of the Index Thomisticus Treebank (UD 2.17).
export const OPERA = "8a671bc2d09450b13f2a510df3a49d8001dc9574";
export const ITTB = "9d01db4e4d9b194ab1421a0a6fd4fa5b052c640f";
export const MIRROR = `https://github.com/Geremia/AquinasOperaOmnia/tree/${OPERA}`;
export const TREEBANK = `https://github.com/UniversalDependencies/UD_Latin-ITTB/tree/${ITTB}`;

export const ARCHIVE = "opera.zip";
export const SPLITS = ["dev", "test", "train"] as const;
export const treebankFile = (split: typeof SPLITS[number]) => `ittb-${split}.conllu`;

export const SOURCES = {
  [ARCHIVE]: [`https://codeload.github.com/Geremia/AquinasOperaOmnia/zip/${OPERA}`, "d63f6748648a5dc93dad24e03a6ee236c26a277676ea71bee1da82e8787429c2"],
  ...Object.fromEntries(SPLITS.map((split, i) => [treebankFile(split), [
    `https://raw.githubusercontent.com/UniversalDependencies/UD_Latin-ITTB/${ITTB}/la_ittb-ud-${split}.conllu`,
    ["fd0b609a70f418dcbb47762b38c985ffd208a02d919b72d995836cf578ad032b",
      "8c8d63ab7789537a4b38a2d06d3ad534ca227aa478afecf3049b286d93362149",
      "c92da0a24bc74c2eaf8c13bd8a592e6777462c1aef0535cee6e46ce782fcb2cb"][i]!,
  ] as const])),
} as const;
