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
