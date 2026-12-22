// Pinned sources of Diodorus in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// Perseus canonical-greekLit (CC BY-SA 4.0): the Greek, divided by book, chapter and section, in three files. Books 1–5,
// Friedrich Vogel, Diodori Bibliotheca historica, vols. 1–2 (Leipzig: Teubner, 1888–1890), perseus-grc5; Books 11–17,
// the Loeb edition's Greek, perseus-grc4; Books 18–20, Curt Theodor Fischer, vols. 4–5 (Teubner, 1903–1906),
// perseus-grc6. All public domain.
//
// LacusCurtius (Bill Thayer): the English of the Loeb Classical Library, with its notes, each book in several pages:
// C. H. Oldfather (to 15.19, 1933–1954), C. L. Sherman (15.20–16.65, 1952), C. Bradford Welles (16.66–17, 1963) and
// Russel M. Geer (18–20, 1947–1954). Public domain, their copyrights not renewed.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0): lemma, part-of-speech tag
// and syntax for every word of the same Perseus text, by its tagger.
import { GLAUX_COMMIT, PERSEUS_COMMIT } from "../herodotus/sources";

const WORK = `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0060/tlg001/tlg0060.tlg001`;
const THAYER = "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Diodorus_Siculus";

/** Each book's English pages' SHA-256, in order: Thayer names a book's pages A, B, C. */
const PAGES: Readonly<Record<string, readonly string[]>> = {
  "1": ["50d3b6850ff475db0273a1f98b1bad56c570c418fce00b61d59784420c822fbb", "91315c1b9271d3f6d0f8c7db3cec4352dc41308b7fc8219426953b8d97c9e570", "0dbc37b15520c6eb3a1ad6f05aabc95cae7bd3c925295488138424d2b782e2ca", "df01b7b6225d75c3d7b25da847c14a905a4bf12de0f1f33d064e34f7406dfeb9"],
  "2": ["e55cbc68f5ab76c84718232278a2db93e080d4cbb09ccd1a0103bf6a61d1aa22", "4fe395d7a7a5e340cec6187ae1fb39aa169a641e90e098f661c3a725dca7fa09"],
  "3": ["ec02ac0f798f9405ddc6674f1504b0a087f610ac138b5756a70a22f6dcc2dfc1", "9c955b0191f4f7c9c88b2eb539d42fa1faee455af13252f07913dcae439f428e", "9fa7394226bdf8cfdd53763368f992996c9ebdb4f4921fde66289f6b9a73f8fa", "a9de7778a9cb0c6ab357ef722b661e9a41ccafcbb0798a327f904ce3165ac22f", "2f994278f4c3a3eda85678be32da950a22a63084793752b045d56989b2ed55fe"],
  "4": ["ea1e8e925e151de18aacb71a13b50c1fe9fcc0229e2879edac54a4cc3d844df5", "8a019acb5053ee3478fca77ad96e85a2d7539fcbd65c0a4eb814b977898b5518", "f0b413c20f5fd52685b21acbbce53a05fd98989e1c228f20487702e4045d950e", "78029ac4acdfe4a0ef60e0f31c4d8593d8644230a9207cad589cdadd2c53c9f0"],
  "5": ["0b507b1139b36a8f858a46e1b3526d0b2d10918be8550b92c15dd653471f86ac", "dc7434e93e224e5c17d3e480b9e6300ab4d946dc3ae7f046a078351358d9d435", "da91c3e862f1e71f4b041d404e0a2a27984659497cb023914c2db8791a7b41ca", "3c98674fd3e2ea3792f89115841b8390aa3402b6c88cf4e5ecf4e9ce94063ce8"],
  "11": ["274d5a2b246126e210169106e1d57c94d28c76aba972b19584693594263329f6", "6508566128dca3bc259e4e5a6a7ce36082d55448e6fca9e2610cb8a051214acb", "649a07a7485cb9a0abd23ac6da2bbad054d029e8e50a8e2df40106593be011d2", "95e6ec4901d07940633a640aaffef2f112e35afba84d92c991432b544a4bc1ef"],
  "12": ["ecc5b136445556a7fc5feda533acd5c1d03838048c1eb9c08278d7cda49482ae", "48659a2169512c5371f1e90c597e8d9754ff41e54ee9cb4123c6862e873530ea", "7f88a5611c30708045d5e03b2cf0caa1eb99582b4adb321383a76edeb2191be3", "72bc3e770e9aec29074e8bc88305747816d894cd65be85add49300ef46c92edd"],
  "13": ["12f39c5c0947b0fcd34407a6b565da1432676e4cf982621be1d0d0545f337781", "4b873fe54a6e310b7468607f9d3fa372c48be67030e67fa31428a5a512f2cd03", "5c8d0dbd43568516e7b44b5b5180c5f0602c34dd095eefa26dcf348d0610ef2b", "9fa7bdd25a0688fdcb69e4870dfa956296b1ed2dd710392e0d5c9bcab315acf7", "664d98435af099b3eee84c803ed4c5e22191065275519dcfbeb6cb3aa53b0292"],
  "14": ["82fb8692ee310c76f3afa1a02bf7d5ceaa67835ea3d45221cd1f717dfa153578", "c1d5b8cc2c73293bed00a320cd145189f1f6682a74b9b155bcffb2e7fe46d1e8", "9fe1ec961786577cf16ac08dd69090aeff115a14d7ec6251e3102e5f81e5ff3d", "eac9d3bd4de007394a04644dcf548b18d14b39622d59ce5884882959beb5d598", "280e3e82c7dd4f760ca8c8fe1c75462d066257790d86fbf7f747b1162cc8231d", "3b89aabd411abcd2879fa3d16df44362ee333983dbb083ffe35fb1fcbaebc68b", "2b75070062904e6dd01451c6e8768a77ff08b46ff69c4f827f9979a0fd307d57"],
  "15": ["ca3110f1dc7fa9bb805b776add421c4b142e6284173db58ad3955d018b2e9f1e", "11d6cedefd6da1624f9b07b1526a7661547b61ac4c8abafb44a087a98bc38106", "94a96fa5832bcb8b5c0be356b22e3be3b085ba944e8f91709789d0ea1b31d26f", "096c4136bfd2093bfaaac69adf4be4d856e651640e45098492ae4294f598ab2f", "e878f82455b309dd032c1a77f9a913fcf46fae2588d8e6fb6805051fd8d04db0"],
  "16": ["57ea7f2a13bada99196d915e3bed2f1253db9486c790c284d3b3292a86bb567f", "29377d4478159d68b631c309b1bfad97edffecc5a3ee4dea5408b53406164458", "1d9079c9e18bb3d79219d9e9a0bbcd6d660c073ee423239927154336b49b935d", "ea6bdbcbedd62791e08fa1caa47f5c9caf0af5e3bb3aa92a50b91e9560c0602a"],
  "17": ["a8535be17c0b2c3e0879c803a55223718a74f8b6d2c66c09d271eedd1cf56d0e", "0a2e9134b3fcd445135181fb36e2fb201848e14538af2092e61375bc8f17bcae", "2e640ed7e13fb76a88b26cf06dee5756f00431be072e8c2afb3368570fd81cbe", "9066930dfd5a2e5dceaec646e051196754932eb2abc1f7514c631d039160d3f1", "a9c9b6a1a89c3adf9a2bb5d74272ae1f44ce48e18b12623d550106cffb5bd42f", "ea8cdb28cdc185dd8cb8e9b1d9aa205e6fbb770dd8d0354ceefe127c1aea3b1c"],
  "18": ["44ff4d9cbe5d5a577b11354406d74f8ac2a1f8f8d1851d2a2b11e93274974c1f", "dbd13b609af4d7a5adc64d9195342052bb0f62efe71afeb65288aa87d895bf15", "a1bc159cea4c9524c72618ea2e91a3b574be8d009ee046010736048a80552084"],
  "19": ["28009a88fb9c9f01b6a7679faa4d7823591b4b72af54d63afeae6e0abf1f7e43", "d2e93afc21e8315963a8fc1910acfbc184838847e3a9049ff267f54e0e907595", "aa5dadf83aeb83dfd1bea7bde04bd208d5cc25c44897f532d78bcdd44e135df4", "918c8019482a890a2efe94768307f7a42b837b6e99f36818077152b0625cc6c5", "db56f63eba812a29c9c43a7b0643cdb073cf6ed72c7db948aa029ad520e86ed4", "806a17bbddeb892161b80fa79318dc29823f00d070a6008e9613c75085df1434"],
  "20": ["5a442ed68372aabb1df4ae4e92ab699b1d1a804423c914e3b7a0b28a2a1136ae", "5a728f5fc06219a9e7a896af79176758a9d45967384a0ae3351570c507f9bddb", "d57f92fe25fe056eb98556c53f27b91a4254785dd358cd50954962658b5cbe7e", "b7fea142a83f907e4bc6be6b078b985e7e89dd95cb1febb80343aa20f40918f7", "4683ec1f3452232bce3e95dc4c28e85571953d986896e7ba856a1ef4e5384995"],
};

export const BOOKS: readonly string[] = Object.keys(PAGES);

/** Book 1's four pages keep the names they were cached under first. */
const page = (book: string, p: number): string =>
  `${book === "1" ? "oldfather" : "loeb"}-${book}${String.fromCharCode(97 + p)}.html`;

export const englishFiles = (book: string): string[] => PAGES[book]!.map((_, p) => page(book, p));

/** The Greek file that holds a book. */
export const greekFile = (book: string): string =>
  (Number(book) <= 5 ? "bibliotheca.xml" : Number(book) <= 17 ? "bibliotheca-11.xml" : "bibliotheca-18.xml");

export const GLAUX = "glaux.xml";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  "bibliotheca.xml": [`${WORK}.perseus-grc5.xml`, "430f5375f95c6dcaef62fd6ce0016513cbe9c114d990935fccf60ae773e05fa4"],
  "bibliotheca-11.xml": [`${WORK}.perseus-grc4.xml`, "166fd9d2ce7461a876e3a3210b88267c0e622f79854729c12b0bb0e113212289"],
  "bibliotheca-18.xml": [`${WORK}.perseus-grc6.xml`, "388ab57d77d4c4c0601468d16538e2c2c3bfb4a9825214f28591467ba3b9db91"],
  ...Object.fromEntries(Object.entries(PAGES).flatMap(([book, shas]) => shas.map((sha, p) =>
    [page(book, p), [`${THAYER}/${book}${String.fromCharCode(65 + p)}*.html`, sha] as const]))),
  [GLAUX]: [
    `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml/0060-001.xml`,
    "316c8574b30b4abf7a05eee3d75d7289e6aaa890f5cab2c99f469c649f410202",
  ],
};
