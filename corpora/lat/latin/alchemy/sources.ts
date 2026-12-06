// Witnesses used to edit the passages checked in beside this file. The build reads the local edition, not OCR.
// EMLAP v0.5, CC BY-SA 4.0 (see site.ts): page array indices 216–217 = printed pp. 196–197 (Pseudo-Geber);
// indices 287–289 = printed pp. 267–269 (Speculum alchemiae, ch. VI); indices 383, 385–386, 391 = printed pp. 363,
// 365–366, 371 (Tablet and Hortulanus, chs. II and XI).
// The Mirror of Alchimy (1597), anonymous English translation, pp. 12–14, 16–17, 19 and 25–26, via Project Gutenberg.
export const SOURCES = {
  "de-alchemia-1541.json": [
    "https://raw.githubusercontent.com/CCS-ZCU/EMLAP_ETL/v0.5/data/emlap_annotated_textblocks/De_alchemia1541_MDZ_MBS.json",
    "de8255f56f3e936493458073f47a307e1c64274af179821ebf075f0472e01a3c",
  ],
  "mirror-1597.html": [
    "https://www.gutenberg.org/files/58393/58393-h/58393-h.htm",
    "fb692d68195ee277ebd37b97c55c7d8117567f947214b87a015671a21fbdff00",
  ],
  "asclepius-thomas.xml": [
    "https://raw.githubusercontent.com/Mythologos/Notre-Dame-Digitized-Latin-Collection/977a0ba28582eb32b3c83c8933d97efb689fb0b6/data/stoa0030p/stoa001/stoa0030p.stoa001.nd-dlc-lat1.xml",
    "b1315a8fb6652936bebeb9a20d53b2fee994d5f36b2c7c2a08972eb280adbb3f",
  ],
  "civitas-hoffmann.xml": [
    "https://raw.githubusercontent.com/OpenGreekAndLatin/csel-dev/2813e3a52b4206df0324299e5110e5bd0d95cee4/data/stoa0040/stoa003/stoa0040.stoa003.opp-lat3.xml",
    "ee65f8941721f4ccb9425ea90412581334c075238102986c9978fda503a716f4",
  ],
  // Bardenhewer (1882), §1: the two printed pages used for the transcription.
  "liber-de-causis-163.jpg": [
    "https://archive.org/download/diepseudoaristo01bardgoog/page/n190.jpg",
    "5ff78f8fc04e6670f23a0c2a42cab20b23a2225d0a7cfd73cb2692337b8665e7",
  ],
  "liber-de-causis-164.jpg": [
    "https://archive.org/download/diepseudoaristo01bardgoog/page/n191.jpg",
    "4c51bb0e83f378a2db18962cd9bc383f5c0770cbfdf7e2dec9cc66974f41ecff",
  ],
  // EMLAP v0.5, Basel 1561: page indices 16–23 = printed pp. 14–21, book I, canons I–II.
  "rupescissa-1561.json": [
    "https://raw.githubusercontent.com/CCS-ZCU/EMLAP_ETL/v0.5/data/emlap_annotated_textblocks/Rupescissa1561_De_Consideratione_Quintae_essentie_rerum_GB.json",
    "49844af93351086d8e8be9d72900323d2ec222cec833db75803de5db16073594",
  ],
} as const;
