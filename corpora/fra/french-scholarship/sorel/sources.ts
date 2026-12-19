// Pinned sources for Georges Sorel's La Ruine du monde antique. Conception matérialiste de l'histoire (2nd ed., Paris:
// Marcel Rivière, 1925, with a foreword by Édouard Berth).
//
// French text: transcribed for this reader from the Bayerische Staatsbibliothek's scan of its copy (SCAN), the one
// digitized copy of this edition, and checked against two OCR readings of each page (data/TEXT.md); vendored as
// page-cut paragraph TSVs under data/fr/ and pinned by SHA-256.
//
// Lemmas and morphology: UDPipe 2 (french-gsd-ud-2.17-251125, CC BY-NC-SA 4.0), vendored per work under data/conllu/
// and pinned by SHA-256 below.
//
// Dictionary: Wiktionary's French entries (CC BY-SA 4.0 / GFDL) in packs/fra/data/wiktionary.jsonl, shared by the
// French readers (`READER=sorel bun run fetch --kaikki` regenerates it from the current dump).

/** The Bayerische Staatsbibliothek's digitized copy (shelfmark Pol.g. 1074 n-19), with its IIIF manifest. */
export const SCAN = {
  id: "bsb11128288",
  page: "https://www.digitale-sammlungen.de/en/view/bsb11128288",
  manifest: "https://api.digitale-sammlungen.de/iiif/presentation/v2/bsb11128288/manifest",
} as const;

/** The works of La Ruine du monde antique in print order. */
export const WORK_SLUGS = [
  "ruine-avant-propos",
  "ruine-avertissement-1",
  "ruine-avertissement-2",
  "ruine-hypotheses",
  "ruine-1",
  "ruine-2",
  "ruine-3",
  "ruine-4",
  "ruine-5",
  "ruine-6",
  "ruine-7",
  "ruine-8",
  "ruine-9",
  "ruine-10",
  "ruine-11",
  "ruine-note-a",
  "ruine-note-b",
  "ruine-note-c",
  "ruine-note-d",
  "ruine-note-e",
  "ruine-note-f",
  "ruine-note-g",
  "ruine-note-h",
  "ruine-note-i",
  "ruine-note-j",
  "ruine-note-k",
  "ruine-note-l",
  "ruine-note-m",
  "ruine-note-n",
  "ruine-note-o",
  "ruine-note-p",
  "ruine-eglise",
  "ruine-conclusions",
] as const;

/** SHA-256 of each work's French source TSV, data/fr/<slug>.tsv. */
export const SOURCE_SHA: Readonly<Record<(typeof WORK_SLUGS)[number], string>> = {
  "ruine-avant-propos": "deaf0ea4fc5c4723e276180a91dbd58dfb83c4b4f10d3f04c2e4e8a94228afe9",
  "ruine-avertissement-1": "1e04ee3f27f2a2801c046ee849af9ad11b402a6b741d6c7d454fafe5c716f6d2",
  "ruine-avertissement-2": "ad419bb4cd9856b1caa532b3299bb425594c55180f14cd5378e9a9c1ef4dbfd1",
  "ruine-hypotheses": "e7874599e4c203ac4667cc9e69d677fa3be54b5362edd5a34ecc425a98b8f1d6",
  "ruine-1": "fcfc66f39153d32b25ac603f11d9e2fd377bc5c66a733d913628e2706c2282fb",
  "ruine-2": "89e775a232abd717d72dc49c59aefedce4c6f78e1731dd399a46a75c330e9c7f",
  "ruine-3": "8d0fb4992f52ffdcec2c835bec74b66d6acacdf4f3bb76ec1c3ed1235e18768c",
  "ruine-4": "190c03179b7c9123b5cee5065923307bda5c557fc5b377686d75b72a04423228",
  "ruine-5": "5474d59df089f5f7598dc5898cc517ae3e369430474dc310d716b422a994eedb",
  "ruine-6": "51b12611166abecab4dfe39514464302c00b6dc25fa51535ac615d2d4ae3d24c",
  "ruine-7": "9d138707dc08b035256c909e19f638ba177a95b52913dc6e040f3b2c57d53e27",
  "ruine-8": "720f2b836d3c698a8c53f814212b49ea3cc750bd5ef528a319b6818ea892a4c4",
  "ruine-9": "2697e16e1a0c8858a0e3c29570dc06e2a2fd13de320c131f8487490a39fb13e2",
  "ruine-10": "19a5b62de577f15098c3104f5f9e83610677219e1bc669c7beaf4fd93ea3d04a",
  "ruine-11": "92e1f7d3fb5e736e2aba8f520cb6cfa1c5a98e05e56ab8605299ada40d6b3e68",
  "ruine-note-a": "7ec2342b2b2a16bc43c88cf7542fa7a591e34688926bec0919de2e7bde3572d7",
  "ruine-note-b": "98dd010956ebf9ba39916e66e9045479f69b4a5b2b419ced6369fb7bda921c5e",
  "ruine-note-c": "4d9478dceaf3ec30de619f3a9fe40122c29b6e9f4e98328ee9aab2f0a4deb523",
  "ruine-note-d": "b90434c62c5007f085864bc3217d2fb250be43f4361e7a81d6d0226afddac9e1",
  "ruine-note-e": "d289fc1d83b037d2a4d6581952e8f51a633904de97dceb56b5342781e3a226d9",
  "ruine-note-f": "954baca8f87497ced0543fe3b3a136c67f6c1cf588ee19caa08ebb3798e5a1d3",
  "ruine-note-g": "7b87c52227c0dcaf82c4a0f060ed113374e54a67101c7aade56be9a8e1550f3b",
  "ruine-note-h": "0ffa0ae6f4efa0cc5f6a286a19f2c38c3e9a226e49b7064e86ba84c90d2f9c50",
  "ruine-note-i": "cd0ff3b93319e0c5075d6c6002a0b9e9064a93b3ab0ca5be7134cba8362d93a7",
  "ruine-note-j": "51196d652a91e7a9a6f33134a6c7d5ab74861eb8314a255b705ab99620b2a9ef",
  "ruine-note-k": "bf54ccf28c922c0329f714082973d950b6fc1f4b6cb14082b6ff3c1ddd4b5db6",
  "ruine-note-l": "5e284cf0ef818ab4de3d5fad5664aaa730f2cc273439286decdfcc8d0138abfa",
  "ruine-note-m": "1a788490c92d2f1eb63cb27a28e9cc188943bc12edc1faacd8eb3e4381147904",
  "ruine-note-n": "0f45a66080f2dba07dd57cddfc437062a85a88cebc494521b039f0bbbc3ebcbb",
  "ruine-note-o": "bfb8c137a75b4ff916b34f7deeceba7e3314193ad1038c582773101a16a57709",
  "ruine-note-p": "cabb02f0aa7c9a64c5d92c03bb1ae71fe44bc53bf1122327b1548c8811e780e7",
  "ruine-eglise": "8a56026680ecd5bdb37691ea6dcfa2ba96c345634603d3c02986b2e846a3c7e0",
  "ruine-conclusions": "ea29490a49b238ea0a5b31e68811e8b589cb17e72f984c0e32e8c7c0ee32a9e6",
};

/** SHA-256 of each work's UDPipe 2 CoNLL-U, data/conllu/<slug>.conllu. */
export const CONLLU_SHA: Readonly<Record<(typeof WORK_SLUGS)[number], string>> = {
  "ruine-avant-propos": "9cd4176361998aa0e370607d50655debffb97be1903d33d1135ae881d10abe36",
  "ruine-avertissement-1": "edaff2a13a1ebb4694b3b5061db4e07c4e4bff22c9c4ddd3fa38d59afb24cee7",
  "ruine-avertissement-2": "6d1e7cf1cab92b2dc167fe5236a22719097e4e778213446d4161cbc3e0fc0b4c",
  "ruine-hypotheses": "c7e950270ee407f9056208befd987f1ad8edce7fb261d0d4a19b113cc65832c8",
  "ruine-1": "f9fad90a008e4295f0a72984854f240c3068d9798cf01ae2373bd450b052214d",
  "ruine-2": "190abed3c0b134c6f23c5b347f248a07047a57c5695ef0cf300105553f9206a8",
  "ruine-3": "d12300d712b35f345e6db49f83384d810d5177cf7dbf3c829cc8b6bbcf4d648a",
  "ruine-4": "4aa0762e2acb090ee451bf6b46c6d26bce20b4551f95c3a4537efeeb8d0c5af0",
  "ruine-5": "13cf47d27a409e81342a81a0688ac25d157f3173859a0f7d88a64674609889db",
  "ruine-6": "4fd26213eff6bcadd2c61b8683092f17075aa9a727c6983b72443ca14eb6c594",
  "ruine-7": "49b8d1a6d1d94fa18016fc9c3b0349693ddd14c0cb2dbbeb54806decda95a703",
  "ruine-8": "7d3f30f7d0b7f2ac94970ba162ffdec1db1716e39955d3c23aeba98186f65d80",
  "ruine-9": "7aa73d52ab10598c82833b273ea4190b29745d089e9be8e692b5b61ecd379bd7",
  "ruine-10": "0074601943339c80a45c88122c99a8254b8f9f94dfa570fccc22f6589e9001d3",
  "ruine-11": "4928a78506a33cfc93f121634dbfd15bae5d3cc988c81e482fd710bdfe991054",
  "ruine-note-a": "8e690119616c1b2da03cde069db8cc170b0179b7c435d49a48b12e81a04d1d0d",
  "ruine-note-b": "46cc700a5bfbe0a7a9c172f1ea0034899690a5ee40077a34e27dd850d42814f3",
  "ruine-note-c": "8d3a40f66e49ef5f2ca5a2bf50e34cfe5c1b8f025292189546f50cbc7ac9d391",
  "ruine-note-d": "79512795212fb5d5e8baee9eb1552fa862fb0e18116c15713005da883fcba053",
  "ruine-note-e": "cdf92309110cc84b03f24792f6e611f87d49e32a78997922936853c8257671a3",
  "ruine-note-f": "7a41ee63d2546ba475f196b4af823be62c68dba930cba53b1ace36a9f2417af1",
  "ruine-note-g": "a9e2d56cbe25b795d26503bb54fbd1104a3f48fa6cc2541aefe39a003b363612",
  "ruine-note-h": "cd88fd86705b38b2da8ac16e41247d3a5b3ae452106a182b2067854354aca33a",
  "ruine-note-i": "5794fde966ce30eb2cb36810eefb42dd94343f55d2f72269129f6fc5c8ffe686",
  "ruine-note-j": "cfe42ee2077310033c75db96fa2a22d094a877b452ee1c08a23c43e19d3d4fda",
  "ruine-note-k": "4b9acff4c072747b70aed7dbffa3ae6d1c1dda845cadfb69662dce28fc8249d3",
  "ruine-note-l": "05c9ef31fdbb2357fae266fece9c300d27736c442b533b9ad99377f713dc0e00",
  "ruine-note-m": "6d7c2de3722111ff42442fcb3271db33b12abe57982a3229605fcb12c69c34be",
  "ruine-note-n": "b7e0d269a4e83222796866f130ef9e6b654a17533ed51d38851fcfcc8b04fe59",
  "ruine-note-o": "27bb4017d7d0e76140b265cda739a0786852351d5e4eaaf7f431c0d5d4164737",
  "ruine-note-p": "3db3394681507a8f688c5d31cd7096e0271378ad3f5e7662c7f8bb9e3a81c8e9",
  "ruine-eglise": "0b8d23557de38bee91431550cedead6d088aa55eca99a6fef8d19843ae5a8aa4",
  "ruine-conclusions": "cb258b4878854887c4b08be98031ce7979b470fa8ecd13a0bf157bacaba4cb0d",
};
