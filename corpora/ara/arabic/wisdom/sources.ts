/** SHA-256 of data/conllu/<slug>.conllu: the tagger's reading of each source line, corrected by hand (tools/rows.ts). */
export const CONLLU_SHA: Readonly<Record<string, string>> = {
  hunayn: "c26aa8cc7ffdeaa56eae79051b219f445929b33829043df8bfe10e21439c6b11",
  medina: "c87bfebde72200b174e3918652154c21563c462102096e576899f55764618e44",
  kindi: "9e945d7b274560eb2d034837b85723a1543a627769774a43d933954c343f1b10",
  tabari: "a5325e717aa5fd070d2add8a9ecc4a68c6159da4e72c541bda0bfcfab0f03627",
  tafhim: "f30cb9e42a5457d3d1475c92ceddbd8b676a21fed79d8f19c8d03b8cfe9e01e3",
};

// SHA-256 of the local bilingual editions. Each file names its source, modifications and reuse terms:
// hunayn: DCGAS TEI, Bergsträsser 1925, preface and entry 3 (CC BY-SA 4.0).
// medina: OpenITI v2025.1.9, Shamela0023833-ara1.completed, I, pp. 501–504 (CC BY-NC-SA 4.0).
// kindi: Abū Rīda, Rasāʾil I (1950), pp. 97–105, transcribed from the AUB scan.
// tabari: OpenITI Shamela0009783BK1-ara1.mARkdown, Dār al-Maʿārif V, pp. 351–355 (CC BY-NC-SA 4.0).
export const PINS = {
  hunayn: "5e3b1511a0a45c2b910b1012d352b91ebf92fd504394c30820f8600120883921",
  medina: "59204c518e74fc833cf4f1b11df44eb6d1d7b7dba6f955014d1e8570fa2ddf99",
  kindi: "49667abe59b95c21e490ed21f80d9f7f8d1f76f0ff100a6dbc4a7e5704f3e5de",
  tabari: "c455487054ba86ac8b0abe37777ce45fa2e061a9d009fb51f33912735f3ae06e",
};
