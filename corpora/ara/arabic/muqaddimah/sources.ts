// Pinned sources of the Arabic shelf (reader `muqaddimah`): each text an OpenITI file, with its own data under
// data/<text>/, and the dictionaries they share. Downloads are checked against their SHA-256; fetch.ts keeps what the
// build reads under .cache/sources/muqaddimah. The morphology is not downloaded: the CoNLL-U is checked into
// data/<text>/conllu (the tagger is a model, and a build must not depend on it).
//
// Arabic: the Muqaddimah (Ibn Khaldūn, al-Muqaddima: the author's preface, the Introduction, the Book One preface and
// the six prefatory discussions, lines 39–3204 of the OpenITI file) is Khalīl Shaḥāda's edition (revised by Suhayl
// Zakkār, Dār al-Fikr, Beirut 1988), typed for al-Maktaba al-Shāmila #12320 and carried into OpenITI (release 2025.1.9,
// Zenodo 10.5281/zenodo.17767721) as mARkdown, CC BY-NC-SA 4.0. The file has no vowel marks. lib/texts.ts names the
// parser that derives a text's rows from its download (lib/openiti.ts for the Muqaddimah: page, folio and footnote
// markers stripped, verse and headings kept as rows); the CoNLL-U # text lines, joined by a space within a row, must be
// those rows, so these pins are the whole chain from the download to the page.
//
// Morphology: CAMeL Tools 1.6.0, the BERT-unfactored MSA disambiguator over the calima-msa-r13 analyser database (the
// database is GPL-2: lemma, root, part of speech and features are kept, CAMeL's English glosses are not). The CoNLL-U
// in data/<text>/conllu is that output, converted to Universal Dependencies by tools/annotate.py (clitic clusters as
// multiword tokens, a patch table for the words CAMeL cannot analyse) and then, REVIEW_STATUS says, checked by hand.
// CONLLU_SHA are the hashes of those files; the build throws if a file does not match, so a reviewed replacement is a
// copy into data/<text>/conllu and a run of tools/pins.ts, which rewrites the pin block below.
//
// English: a new translation made from the Arabic, the Muqaddimah's and the Ifāda's also checked against a French one
// (the Futūḥ has none to check against). data/<text>/en/<unit>.tsv (one line per Arabic row) and data/<text>/notes.tsv
// are vendored, not downloaded; they are not hashed, and the build checks them row by row against the text's units.json.
//
// Dictionaries: Lane's Arabic–English Lexicon in the Perseus TEI as amended by laneslexicon (free distribution with the
// credit "Text provided by Perseus Digital Library, with funding from The U.S. Department of Education and The Max
// Planck Society" and the availability statement intact), and the Wiktionary Arabic entries (CC BY-SA 4.0 and GFDL) of
// kaikki.org's extract. kaikki.org has deprecated its Arabic file, so the build reads data/wiktionary.json, the entries
// of the shelf's lemmas and what they redirect to, pinned by WIKTIONARY_SHA. tools/extract.ts re-derives that file from
// the pinned dump (KAIKKI) and the lemmas in every data/<text>/conllu, byte for byte, and `bun
// corpora/muqaddimah/fetch.ts --kaikki` checks the result against the pin whenever the dump can still be had.

/** The texts of the shelf, in the site's order: each one's OpenITI file and its name in the cache. */
export const TEXTS = {
  muqaddimah: {
    url: "https://raw.githubusercontent.com/OpenITI/0825AH/bae1fba53712c020fe43e3e60b37dfe61f2b64a8/data/0808IbnKhaldun/0808IbnKhaldun.Tarikh/0808IbnKhaldun.Tarikh.Shamela0012320-ara1.mARkdown",
    sha256: "581ef74982d8b208361f286a5a446dcf7be7df9008aed529cc952e12bd9729a5",
    bytes: 14_129_313,
    file: "openiti.mARkdown",
  },
  ifada: {
    url: "https://raw.githubusercontent.com/OpenITI/0650AH/15542bc9cc4373c7d7132735050ca1335060fd26/data/0629CabdLatifBaghdadi/0629CabdLatifBaghdadi.IfadaWaIctibar/0629CabdLatifBaghdadi.IfadaWaIctibar.LAL2021040601-ara2",
    sha256: "868567ee3f6b6409de57541458db743b971b3b222cadeab29480530c9a79bd87",
    bytes: 201_872,
    file: "ifada.mARkdown",
  },
  futuh: {
    url: "https://raw.githubusercontent.com/OpenITI/0275AH/44e1c36738a2bf5c14dafa232a6ae1891e6171cd/data/0257IbnCabdHakam/0257IbnCabdHakam.FutuhMisr/0257IbnCabdHakam.FutuhMisr.Shamela0011404-ara1.completed",
    sha256: "dddd24486e40b85ff8d60e3c1ec23a65399e1578ab3aba386de7ffec24d3ee8b",
    bytes: 880_369,
    file: "futuh.mARkdown",
  },
} as const;
export type TextId = keyof typeof TEXTS;
export const TEXT_IDS = Object.keys(TEXTS) as TextId[];

/** Lane's Lexicon, laneslexicon/lexicon_xml at f3c19fb. The tarball's one top directory is dropped when it is unpacked. */
export const LANE = {
  url: "https://github.com/laneslexicon/lexicon_xml/archive/f3c19fb29f2cf2e12de3f97b7ce2b7a0d6682ea6.tar.gz",
  sha256: "630d8bcdddf59bec019516631cb1290d26d016abdb378f3611df7b99cf190177",
  credit: "Text provided by Perseus Digital Library, with funding from The U.S. Department of Education and The Max Planck Society",
} as const;

/** kaikki.org's Arabic Wiktionary dump (868 MB), the source of data/wiktionary.json. Only fetched on request. */
export const KAIKKI = {
  url: "https://kaikki.org/dictionary/Arabic/kaikki.org-dictionary-Arabic.jsonl",
  sha256: "19eee17681c23b3da039878ee7c970d93b75a339989a17a842f14aa7f44ea236",
} as const;

/** What fetch.ts derives besides the texts (TEXTS[…].file), under .cache/sources/muqaddimah. */
export const DERIVED = {
  /** Lane's XML, one file per letter, unpacked. */
  lane: "lane",
  /** The full kaikki.org dump; present only after `fetch.ts --kaikki`. */
  kaikki: "kaikki-Arabic.jsonl",
} as const;

/** The tagger, for the credits. */
export const ANNOTATOR = { tool: "CAMeL Tools 1.6.0", model: "BERT-unfactored MSA", db: "calima-msa-r13" } as const;

/**
 * Where the review of data/<text>/conllu stands, for every text of the shelf: "machine-tagged" (CAMeL's output after
 * tools/annotate.py and its patch table, not yet read by a person) or "reviewed" (every word read and corrected, one
 * reviewer per unit, then a consistency pass across units).
 */
export const REVIEW_STATUS: "machine-tagged" | "reviewed" = "reviewed";

// The pin block below is rewritten by `bun corpora/muqaddimah/tools/pins.ts`: each text's review units in reading order
// and the SHA-256 of every vendored file. Do not edit it by hand.
// <pins:begin>
/** Each text's review units, in reading order (data/<text>/units.json). */
export const UNITS: Readonly<Record<TextId, readonly string[]>> = {
  "muqaddimah": ["preface", "introduction-1", "introduction-2", "book-one", "discussion-1", "discussion-2-1", "discussion-2-2", "discussion-2-3", "discussion-3", "discussion-4", "discussion-5", "discussion-6-1", "discussion-6-2", "discussion-6-3"],
  "ifada": ["ifada-preface", "ifada-1-1", "ifada-1-2", "ifada-1-3", "ifada-1-4-1", "ifada-1-4-2", "ifada-1-5", "ifada-1-6", "ifada-2-1", "ifada-2-2", "ifada-2-3"],
  "futuh": ["futuh-1", "futuh-2", "futuh-3", "futuh-4", "futuh-5", "futuh-6", "futuh-7", "futuh-8", "futuh-9", "futuh-10", "futuh-11", "futuh-12", "futuh-13", "futuh-14", "futuh-15", "futuh-16", "futuh-17", "futuh-18", "futuh-19", "futuh-20", "futuh-21", "futuh-22-1", "futuh-22-2", "futuh-23", "futuh-24", "futuh-25", "futuh-26-1", "futuh-26-2", "futuh-27", "futuh-28", "futuh-29", "futuh-30", "futuh-31", "futuh-32", "futuh-33", "futuh-34", "futuh-35", "futuh-36", "futuh-37", "futuh-38", "futuh-39", "futuh-40"],
};

/** SHA-256 of data/<text>/conllu/<unit>.conllu, by "<text>/<unit>". */
export const CONLLU_SHA: Readonly<Record<string, string>> = {
  "muqaddimah/preface": "7b3bdeb71507dbbb657d1007e835585a91f7c1dd1b6c6f051a395fcb7c69b985",
  "muqaddimah/introduction-1": "588dd56602df013fa48fb2b5bdca3ae1b2c0ed96e8bb9c79882fc2bae8f33819",
  "muqaddimah/introduction-2": "522ca29f989bd18da5c859ccaa85d323c4f642851e550d506d985ada9d60249c",
  "muqaddimah/book-one": "45a4d09920ba3ac59d1523d2283076c6eb1ef8a8ff69f3c475875d85a1a74c87",
  "muqaddimah/discussion-1": "e3a6d445cd5c0623e36ee906dd9d166530cfacd471ed90a2fb4c147cd47c621a",
  "muqaddimah/discussion-2-1": "992ad5577ff77f9b6d6e3b419d3a290e88a9cc99d4aec5c28c7f023353e4fc7f",
  "muqaddimah/discussion-2-2": "fa0941f6d1684cdb95a6c205144f9fb0c3dc5c557b0a3c859f0f10a6b892151b",
  "muqaddimah/discussion-2-3": "9aa1532e4b316c5f73c8c6e05f521ab209cb6a86f6f0e54544d587a1b6e3f5f8",
  "muqaddimah/discussion-3": "1e3937c447e09915a2db7760ce8d0582e3c217f1f19d547e2414f82e245c945c",
  "muqaddimah/discussion-4": "90de00720ddbe60eb5a4c63bf36cd6e61b9dcdfdc5960371c1b0b724f968c92e",
  "muqaddimah/discussion-5": "32d630eac6f824ca83f6ee08d11c945724912c9af3b17b7287dc8d5235afca30",
  "muqaddimah/discussion-6-1": "038287bed1d18169277a7d5e39098b305d271768c774b2fb332a1055f3c77de0",
  "muqaddimah/discussion-6-2": "844e01968c522831540556276092a4e92f5c9d62f44f04723ea7d316ca46fad8",
  "muqaddimah/discussion-6-3": "2f44bbaa8ead0c58c048d88db426bc36b04ad3f83fc061807e055ddc1b543dfa",
  "ifada/ifada-preface": "f074d32d6239730e0a4a6c1eba96f61bc5841b61920823c7a2742b5161f5cf6f",
  "ifada/ifada-1-1": "0b0ef796d0be04e22bd552b380c66d93df0aa9b251fa1070b6ab9755273deb45",
  "ifada/ifada-1-2": "694eec352b6c19826a9b7673d07e5e1ef693ecff249650bb3aa9c47fcd7dc60e",
  "ifada/ifada-1-3": "a83e8a0dddda1743b2ceca870f0c8046ba67b8bbed76ad57d1a04525480ce2f4",
  "ifada/ifada-1-4-1": "0489e372643e0141d5d0d3b1cd734b5ba85856342087e54c2a70e99ac77f1b81",
  "ifada/ifada-1-4-2": "b3abeb4810bb0fbddb4981cf936b6233839755f2d11d9083e66a47e4df454d23",
  "ifada/ifada-1-5": "7f08ec1ccf83d4ae31b2798446b0849264930af27fe09354fd23226b74ec61d0",
  "ifada/ifada-1-6": "6e88665cd6b18ee88284b1aade605aa1eecae2dc8fd2c45c84d618e9aa7b42d2",
  "ifada/ifada-2-1": "b5bd6403ff0597ceb1198af3c7a34b48a49bdc6906fb77669b5cd5fd2938d342",
  "ifada/ifada-2-2": "5c774fdd558da188cb4cc9263acdae86ea5f3c406813a3185b3178b0d8bbe1c8",
  "ifada/ifada-2-3": "b4025b6928e5e45f89a667331b1d469bb3786b25b522b1d2c8d44d9419eec159",
  "futuh/futuh-1": "ac51928bd8f323470a6ca4bd70b0fa2c4ec74416a55a4a95676533a3793941c5",
  "futuh/futuh-2": "ea87acca9be966072484a77815bb8753be3b3b9692f2a7c006baca7fd6a9e280",
  "futuh/futuh-3": "985a50d9906a928797b0d0611e10abc9821d65a2c78528ed5f00919637cc10a2",
  "futuh/futuh-4": "a993f30e8e4b1da532a2a3b220f6e480976efa92386e619a34be807965c2b863",
  "futuh/futuh-5": "b119377db4a92c4ea42a304a56b04644ce8426b09806238ca83bde1fc138ff2c",
  "futuh/futuh-6": "b40248407cec5afbd2c9c8bbd4293f3e5b41a312028bea79de1067c46e66e2a2",
  "futuh/futuh-7": "dc7f91159d54342fbac1cd200bdfbbc9a6d96906b496b528e8ceda4a36be1e34",
  "futuh/futuh-8": "b0eba8c6e143dfe24b7f58c8c103de9857c1e67b0120626ff2e23821482923c0",
  "futuh/futuh-9": "2977422e341662ab6b71b6f375f33ad9b1fad1da7376071919f3958192442deb",
  "futuh/futuh-10": "e5c2a27271825585f2c45d79c58c63434f3485ce97cbc91cc637cd92c96c601a",
  "futuh/futuh-11": "102f68c7c70030d96e34ae07e873c82e76ffe130487938e53b91b3c57a12b929",
  "futuh/futuh-12": "c623ecd1aed82df69068331f4d771966d4f3b249506f8dacedeb095a65224ef3",
  "futuh/futuh-13": "6ab3877fe88535f24b0bfb43e80299e28f6122830f634668c050480f630e2aa9",
  "futuh/futuh-14": "3db84f210f817ec08ce48bd53962f57ed8b41d0f5b92936e1971b2935c6be854",
  "futuh/futuh-15": "9da4a3cdefeb0dd72723be9fb870532a00f5c6517ed43ee48aac1f6f41898978",
  "futuh/futuh-16": "a69a295c7232e0fc4d17346f02e2a5b9036797689c3f22e8410d131ad81d5e24",
  "futuh/futuh-17": "864fd11ef2ff9d0dd1ff3de6d1fd32158267f2136f83f6191ad5fd3e2ecc85ff",
  "futuh/futuh-18": "16ae1878fedfa8c9cc471eb3239df6918e4f911b0da3996b4b89022dd925c080",
  "futuh/futuh-19": "e5c9a307644e2fe7889c4fd4a55f1afe83ee85c3c13c1a0565057e0866fa20c6",
  "futuh/futuh-20": "488a08b7135f5b097c5a3118fc9be63f5b3647d92d22bc1935ec84d24fcb2a99",
  "futuh/futuh-21": "e48a2f4c06ed1caca5728d0f2bc068c1f999916d1d2a683e815413755cf82022",
  "futuh/futuh-22-1": "ee61bf11f831c1cd13dfd10c393637558d59df21a61eadf455cff2130dbbd262",
  "futuh/futuh-22-2": "f6eaf7064dbda4588e5a5779d26ac2143556c81990b7e9e342ae336c47798a2a",
  "futuh/futuh-23": "dd71d4a01b1f47f9bcc4aaa336b4713441c6dc945df94e72c1b4a51edc3d53ff",
  "futuh/futuh-24": "bd429921c6db5e6012da0b4eb9f4d369ecc8839bc4fd74d7d23f6fe4a15fe444",
  "futuh/futuh-25": "71047ad51451149d8989dfeb8085f51f8db21981c47ae0b12bc8be288b0d2430",
  "futuh/futuh-26-1": "05a9f491eb9cff2b57de056776bb8ba42dbd3753e3c9bd8705bb42d2a808c6b1",
  "futuh/futuh-26-2": "fe2a28bf69dcb79c5031a1503824fb93353d325f4ccce847e5df07228d908ddf",
  "futuh/futuh-27": "f17673e205629797887cfa7fb506784fbfdc79cba2cf40ab334f9da2645d7e10",
  "futuh/futuh-28": "6544bc06f8931e521bfe26b3087b33299461c85faf67d5b9c344017f0d2409c4",
  "futuh/futuh-29": "57a2bf63cd149b20f5fd5c06562c1a143e365debbf5a068977915628af19b61c",
  "futuh/futuh-30": "de0e3d41ce2e95142f899c432cf9607c2ba30461f259e81805f7e7d517cb3d54",
  "futuh/futuh-31": "f419696832029604527455c25b6e0654019aab6687e8c63c91069a9e2bc7537b",
  "futuh/futuh-32": "080c6cef6d4480e262e311caa16b252e179779f754951337394de0822ee13fc0",
  "futuh/futuh-33": "e2641eb9ba33e6840e56d8547063cc55c95f4443b8f8060b78c2a8474ac6101c",
  "futuh/futuh-34": "4a91c32e0406df41b8faf0a4441d2d5f392a50b3fecce07beb843abdf79bb12a",
  "futuh/futuh-35": "9429ed2f179200b00a749660fca6bca4c067f9f3b7e8ec106bff45343383ba7a",
  "futuh/futuh-36": "1b7ae995ea4887ab6d14cf1a996314528491363d23178e65d0a29da2b66358af",
  "futuh/futuh-37": "4fe56cec68d8a72cca1fac0a7408ed976a199820e8347c6f919057c96570a4ec",
  "futuh/futuh-38": "4bab3c589544af2b0d2fa2751463887ac9fc4b9a2137634135ce86299d909381",
  "futuh/futuh-39": "571c396c58fe11acae15d98077cab4da2805ad18fb0de89623666bdf0898d961",
  "futuh/futuh-40": "57acb55015f1f5b1356de8ef8e8593cf178174abe8a3a73ac0c742dcc4af14a5",
};

/** SHA-256 of data/<text>/units.json. */
export const UNITS_SHA: Readonly<Record<TextId, string>> = {
  "muqaddimah": "64d3a7c196812597463b5ae7d7513cacc66a6a2d0ae675cdd072e0e819f3e1b7",
  "ifada": "d1d50288fdf14eab8104463505eaaeb11a47cdb6fa49f9935ae82caeb7a3fe23",
  "futuh": "ca1dedade23752327194259416d01df54cdb1598722769f65705e0a264eecd67",
};

/** SHA-256 of data/wiktionary.json. */
export const WIKTIONARY_SHA = "6b7524380d4cdc7ab5430797f0878db588babb3f287382a037a815b7635cc931";
// <pins:end>
