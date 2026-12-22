/** SHA-256 of data/conllu/<slug>.conllu: the tagger's reading of each source line, corrected by hand (tools/rows.ts). */
export const CONLLU_SHA: Readonly<Record<string, string>> = {
  hunayn: "95cf081226ae41130626183db58c76936b8f978e6d5d0081b0a00dcdf9302ba8",
  medina: "1c0e9f66ab4612acf8e2c0613d3d0564e6e2c9d0437c1df555780131ce066bb7",
  kindi: "74730d1f3d5af89577c7563309e387710e6fc532fc62ab634421f4a86155e55a",
  tabari: "40f0e113253ea5a9ba604e2536eea4fba279cee60af334357dfc629cba2fa8d7",
  tafhim: "14ff6197a6d0d96c5de7e8a8274e3a50093f79fca35af19500bf295fcdc98bea",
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
