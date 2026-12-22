// Pin the HTML, not the regenerated ebook or its plain-text counterpart: its page anchors and note calls are part of the citation.
// Each tome of the 1876 Lacroix edition is a separate Project Gutenberg ebook.
export const ID = "french-history";

export const TOMES = {
  1: { ebook: "47969", sha: "b0321f2c354518eb8633d99dee0c801311756f7411155adb992251c30550483f", mirror: "4/7/9/6/47969" },
  2: { ebook: "43321", sha: "259470b99e526b8f8e99fd2c1c3c3f9c264ec93b0c33987f4a1d9a149ae19716", mirror: "4/3/3/2/43321" },
  3: { ebook: "20415", sha: "ae75e7f66dfc48792f8a38f5f72923fd01c2c37dcfd25947074095c535998604", mirror: "2/0/4/1/20415" },
  4: { ebook: "22552", sha: "9e385475a66c9d54a8cc4a3bc273f45bd08dc52b4cd382f4800da47c95eeff3f", mirror: "2/2/5/5/22552" },
  5: { ebook: "41967", sha: "e96159115596e592fb96afb278f6fcf16876d4aa809e0d0b0c35d7a27fcde7fb", mirror: "4/1/9/6/41967" },
  6: { ebook: "42186", sha: "e84ad8750c40c1b61ce4204f0c5fa065bf8ea89ca4b930f1424727ff1eadafab", mirror: "4/2/1/8/42186" },
  7: { ebook: "42694", sha: "b9b080e47b04282672ae995620cb4de1492ac69731eaff2e7960bdea962bd862", mirror: "4/2/6/9/42694" },
  8: { ebook: "43311", sha: "1f0c5ee7da2017cbaf79dfe5c5185df5024ee092752d6cd7aca92c0e8949c465", mirror: "4/3/3/1/43311" },
  9: { ebook: "42662", sha: "3fe88c5376d264ece360aa791b00abfe9696827a4a98d57abdcad7fad904ef68", mirror: "4/2/6/6/42662" },
  10: { ebook: "42141", sha: "5576820866073635d7e2f4f8adf8fd17ee4b9c70a7b525d5da3ead2b7e3f3c75", mirror: "4/2/1/4/42141" },
  11: { ebook: "42744", sha: "fefefb45ef068d37eb6f0d9d73859d8da79b01353dca5ada2d2f3aba2cdf31bf", mirror: "4/2/7/4/42744" },
  12: { ebook: "39335", sha: "77a568a2f9fe95127fdcce646dbf480c08a271649462105df57766d98e637d2f", mirror: "3/9/3/3/39335" },
  13: { ebook: "39876", sha: "a98300c0e88953a4462fa3c840cc5f65311d6897328ccaf32b2455250eb9a645", mirror: "3/9/8/7/39876" },
  14: { ebook: "30602", sha: "3c724fcd4fc90a5b6bb7ad5ab505a72f61adcf6cef868576b500da150f3e2abf", mirror: "3/0/6/0/30602" },
  15: { ebook: "39877", sha: "871c48932d390f21103eed216598886c5b90eb2576c7dfb2c5f754c269be0fdb", mirror: "3/9/8/7/39877" },
  16: { ebook: "40189", sha: "f924db021e68bf46f21d05524e1d97445f638a93c7fdadc3502257d6ed8a2412", mirror: "4/0/1/8/40189" },
  17: { ebook: "29332", sha: "f8628459173b135b0848fa2f80beee015bd4b6eb861918a705b99cc89e1fdd31", mirror: "2/9/3/3/29332" },
  18: { ebook: "26859", sha: "9b4cae44ae1ec7309c8e73d0832cfc8796deec63eacc808a6cc595009dd9cc99", mirror: "2/6/8/5/26859" },
  19: { ebook: "24490", sha: "462d9756cf5f022fc6540ae1de64737c7a1a3922943cc41f5bb00839b085ec5f", mirror: "2/4/4/9/24490" },
} as const;
export type Tome = keyof typeof TOMES;
export const tomeNumbers = Object.keys(TOMES).map(Number) as Tome[];
export const htmlFile = (tome: Tome) => `${TOMES[tome].ebook}-h.htm`;

const entries = tomeNumbers.map(tome => [htmlFile(tome), TOMES[tome]] as const);
export const PIN = {
  reader: ID,
  sources: Object.fromEntries(entries.map(([file, { ebook, sha }]) =>
    [file, [`https://www.gutenberg.org/files/${ebook}/${ebook}-h/${file}`, sha]] as const)),
  mirrors: Object.fromEntries(entries.map(([file, { ebook, mirror }]) =>
    [file, [`https://mirrors.xmission.com/gutenberg/${mirror}/${ebook}-h/${file}`]] as const)),
};

// UDPipe 2 (french-gsd-ud-2.17-251125, CC BY-NC-SA 4.0) tags of each tome's printed lines (tools/tag.ts), kept outside git
// and pinned here.
export const CONLLU_SHA = {
  "michelet-t1": "8d974f04fc6220600b241f22f10e148180e22d0fff4f8ae038e7e4c10f5ef66c",
  "michelet-t2": "d1802b5eeff2262a07dd1659371daf3f14ebd8cb40936e49e5fe7cca84504eeb",
  "michelet-t3": "8f2e9db2baee8f542d2b94225d880e0392a09cebb9f07ed3aa82345083e5e75a",
  "michelet-t4": "8f6d4b52de2e0ca3afb8a0bae574537624198eb6197b4e3b0651c015e2b9aa6c",
  "michelet-t5": "d5ce88c4e3f01ad7d9e993a6a3ca3a47d8a82daf6de0b9af852bb10838309c24",
  "michelet-t6": "6ae7cc76efaec574bdfb887d7deadbbeef9fc31041186f7d3af0b261e885004a",
  "michelet-t7": "5f31d98b22f468d48bb8be364927b7a15f7a444e8839ec641861ac58de0ecbef",
  "michelet-t8": "c93f5fa80a68393680ce87e0b5c8522307208d9e95756a4753f416a056663b4e",
  "michelet-t9": "482a77feb14d3ea94b1202910dd0291374cff6a01b53daba02ce163c8d34cd2b",
  "michelet-t10": "c73fb6bb7159cdc9c245d831a15c80ce5912505ebda8a8116edfdb91e3856595",
  "michelet-t11": "d3cfcabfeb30a5c82ac46802c0fc524625fed340167eb6471dfceecf054c2861",
  "michelet-t12": "3fe78d77b04cf96b5e808002a8c89872e754592c4b202e70531b5478ab5e25b3",
  "michelet-t13": "8fa2341c4c9f7ef13b3441ce7e477a14824e985fac88844498199ae9a4d33ec1",
  "michelet-t14": "a5638c84b53eac3ad67497dd03566a278fc1177da02031cde4253d0abf653321",
  "michelet-t15": "7849cc41e5ded596ab701d686f8a8b71ba8a5558eca0397e884f6d4e8a1b0d49",
  "michelet-t16": "984a36e9435e161fcd7f2d16d40b496558aac958fc0c12414aa133ed592b3c4c",
  "michelet-t17": "03709984d81eae98e2828d3619d03d238d75ab792bbde8b9f1105e1d4ca183f8",
  "michelet-t18": "f92cb4745093c696cfed9c1d1a006cfa57d34a68086aeb45100059403aff85df",
  "michelet-t19": "849d7984ab9ea2b0dd189d66be80fc6be77e943209f6383b41908b2c4f7bb181",
};
