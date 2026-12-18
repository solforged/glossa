// Pinned sources for the Hebrew Bible edition. Each file is checked against its SHA-256 after download.
//
// Open Scriptures Hebrew Bible (OSHB, morphhb): the Westminster Leningrad Codex text (public domain) with the OSHB
// Parsing Project's lemma and morphology for every word (CC BY 4.0), pinned to the commit below.
//
// Open Scriptures Hebrew Lexicon: Brown–Driver–Briggs (1906, public domain) and Strong (1894, public domain) as the
// project encoded them, with the index files that join the OSHB lemma numbers to BDB entries (CC BY 4.0 on the
// compilation), pinned to the commit below.
//
// JPS TaNaKH 1917, the Jewish Publication Society's translation (public domain), from eBible.org. eBible regenerates
// its zip files, so the zip itself cannot be hashed: the hash pins each book's file extracted from it, and the build
// stops if eBible changes the text.
import { BOOKS } from "./books";

export const OSHB_COMMIT = "3d15126fb1ef74867fc1434be1942e837932691f";
export const LEXICON_COMMIT = "21c9add13bc727d3a951361778e97e3ff7afd1ce";

export interface Source {
  url: string;
  /** SHA-256 of the file, or of the member of the zip archive at `url`. */
  sha256: string;
  /** The member of a zip archive. */
  member?: string;
}

const OSHB = `https://raw.githubusercontent.com/openscriptures/morphhb/${OSHB_COMMIT}`;
const LEXICON = `https://raw.githubusercontent.com/openscriptures/HebrewLexicon/${LEXICON_COMMIT}`;

/** SHA-256 of each book's OSHB file and of its JPS file in eBible's archive, by OSHB book name (books.ts). */
const BOOK_HASHES: Readonly<Record<string, readonly [oshb: string, jps: string]>> = {
  Gen: ["0526e5c9a5fb4d907847645f954ed3d1268fa69decbd872056cedd2668d86449", "885bdcabcdca76ceba4d0cf4e11ae73bc83a306985779cf0b0476e9d85e2edc7"],
  Exod: ["04868367cdacb6ccdc61488e923e20f918172042e6437842a0621f63ac5b847f", "d68a3d48cffb4ed75999abc8ed19f64afe67a0440ee77ccb59fdf4ffcfe24f47"],
  Lev: ["e21e70265c9ef500182f8ccb4f4e1186e5a79e1169d24cef23cc479baf07b191", "50d51817f0e93d8912676744905996fc25d1c82308af0254a6c4bee638a8e652"],
  Num: ["02e4febfcc027d10b3e35e4f091eae67a40d26f37b6254faac6b4af053fe4896", "2085906b7dc66e179d743270b5e4e36eaf7cafa2912cf420eb4486fe94f06dcc"],
  Deut: ["04f8087442a1e67a631cd70f2ac4e42fe0a780ae132edb165a3a29f3f290358f", "d7e43580d750179214e553014f321a55ece20ca414648d3fd30097b47a21c998"],
  Josh: ["a066200ab2269c0a86a2e9ba119a3d0fce8c5f7ecc44bb53ec134b83dffc6006", "be4851fc62e94a7e0262bcfb8c1691eed49d33b2240cd80f9eea162eb0437f11"],
  Judg: ["3b3a909f04041dbd52dc6b7293a96ce75d94db8a90fdeda878943db7b8fac57f", "4823a061eb694865fffef98b59c344e6d2ff3cd96391f3c3a604004cef87845b"],
  "1Sam": ["960432732c22286b82d80b6b25af8d10dc5f2e82a4e5e48b2e3a1b1eea17f3cb", "6a60d9d11f5a67364fd108dc257c0e8bcad194253b0da37e5929036403e49e2f"],
  "2Sam": ["e7793e141ed94eadbd2dfb23936abbb4062e81a7dcd41114a6e36644f50b8333", "a9697f9fa77a00ae49063795784c39b8ef2892c06a18d6e5f34f2e9607496dac"],
  "1Kgs": ["832ba10f605dce34c4888ee0a795d91edc2b293391d6ae9c36c36c6350761a3e", "1bfc9d12c8bf2435943a5bde4e23841c8622ac8bcf8cc4714bdde2abf8889c37"],
  "2Kgs": ["056db5393beaef0a1159d9bcaac7dfd865df9bab2eb240ea90e9fa3f0c0e7449", "913c3c716bb6318d759556fcdd5f3b2feb2e3359528d6f344ff9aa0fd7a60927"],
  Isa: ["0807678de609bdef284bed5400b94ddab570d101b593c7f59ae1939015572fa2", "41234ede3783518e8208184f8d3432109f1224cffa08157e03bf0517285e2da2"],
  Jer: ["1a7ad7bc26a2cae1d3964230e8eb73043bc1f32505cb86cd69a25261dc39f493", "1f695220ebc52cd6c0e6483e8e13f87a6d9dff2a066a5bd352377a356adf3feb"],
  Ezek: ["90bf8adfa66b2f6695c702263fe668755c99c6afc386202c12de4f704f5d4e46", "2741610037e9974db5ce7891e0b4b0f1258fac488c9fd50cb09309115cbc7977"],
  Hos: ["f38ae44a3a97d142768bd5f4d40e77b69265184f9a5aec9e6af1b9b226e8daae", "dacd62c550060c2d082490b5b9b1bc6c89da6902ec2b3d6a2ae23831ad8c48e3"],
  Joel: ["c0fefc6881afe949b023968106cdccc05a690734b8bb6e9aa48914d77e5369af", "894a96379e8eba2375da27e7efea4747bb6781a743e8e078898f01280b6ee865"],
  Amos: ["6ad94c6a18076762f1a458720c62156d354e5111ee25719b7792b70792d0084d", "2d7ff2dedee14a894939900321c14f88a3aaa193618616611a5e0ed86d0bed14"],
  Obad: ["1e893e552a7ed7e2e6d4048637ff5da8a2853a9e4432f4095cede80b959d850c", "d3079de020120d22e8d891e6472b5368935713213f8f0fc56d4fe58589b29bee"],
  Jonah: ["1e1afcc3aaba1399d5c884ee106894c6bfca87c8c81fa57783ab75a923eee17d", "34da98e26aa76c3bc1bc53b5ac1e7dcbd683e7f5bc08093508d45dd64ebca685"],
  Mic: ["267e111adc1b941e32444816af07aa136ecde02cb315cd42597f78b393e67a01", "bf4ca779e2b83a677e123ca82386c2b2795902770ce17e592d82e5fa13b727cc"],
  Nah: ["5993b28bdbee3c922e3e93002d343a655493e8bd45e3472f3b62d77beadcb62c", "5c9098024bc1c88a71ce32e53ba9a33624674689ff637f7e24b396306560ea48"],
  Hab: ["2592b212d816775adc8dac46bd0c46263982c308a186dde64dfb8239c57bd2d1", "c443cb09844b5d27dab60f85fd3682c067b3ce23b611ee224d3413c1b6a433dd"],
  Zeph: ["eb5bd2a745fba1ffeed31dfafd834ce7c290929c992390be1a2b9451d22dea2e", "ac7db692b57dcbc532e9c5316b49199d7df1e39454bb2fe13584221835b8979a"],
  Hag: ["26ebbae4fe491cf89ce70e1264cbcbf66a562b497cb214b677e67a9a43ad545c", "1a1bb92a1fdad82b2925e2203a82d1dfa7e9204bb102bb5244a1d96c33fc00f2"],
  Zech: ["2e287c8d0e0abd3bf601eb8ef9b4ee6ca3ae12cf36c0ed1612a7dcca54a2e777", "78e7426bacd28022220d8ec1f4333a9208b91efa3bcf260d778e737f9f3634da"],
  Mal: ["1583e6a701406dce7b8c2bf85e3522ec31383756de130685fc7c2eb6df8964b2", "82d3fb6a82ac52a88b6d0c9913a6c03c2a56364e74a876e3fa773e66d36c9e19"],
  Ps: ["fe55eef316a65fb0f46d833d526ca2fd722e86ff7339f1a39f0c5b7f9062ced2", "847c1d2be8b0c5af3e436d40f7cd163a143bf9364e384a98dfa8de520aa79814"],
  Prov: ["964f99c00239b53b854c4686c99490c8d1ac7664784a30afdfc23781a3abb161", "497ded8bdf44664cb8e13ac54dbded9afe0317da79e4710b1abc93c54b5d991f"],
  Job: ["7db3311184122f37a8fd52f3c7c0c4a6d2da7b77ee82f4fdb26bcba9171d297f", "10ca40809be87e6f621c776f8fdd7cd378e19891d4eace5849adf74f54ea2d55"],
  Song: ["5cd6ae36d32c059aaf794af5a5eaed914ac643486db3e412eb0b969760db82ca", "b74bcc38217be171203d6ca67478db54a9ac821ce6b1149fe022e709c03cae00"],
  Ruth: ["fb6a2660383c7176941cb87b2be182ef634b66d49d057635869f4d9cb1f0a11e", "090637991cbcdd9458ccdb9872c9c2b028008a2f893d0c1b9e47942cfe092d33"],
  Lam: ["be68fc6a913313367280c2596e28733ee8cf877c12a65227237733b40d0248c4", "a94aaf8ec083685c2161d7d9400e8e17576e8e7079147b1169d7a1f262bad1e7"],
  Eccl: ["2dfc858d19048f6479eca33b9fe781c2d7e9059e9ae3ab0b37b802d3afec02bb", "be432187ad6e5dbdf8c080cc708401fc98e7ee056ff912d3123a1e85608864a4"],
  Esth: ["f9b5b8adaf504dcac409bb6a27c9328967f47eeb4e920070cd53ef5301299019", "d2a11bee7eb699be69c4ab6a1779e00099cfe6f96cb9b4437b58c931e5bcd70d"],
  Dan: ["bc69d0fa9708dacb11ea6d587509250bf1bcc1b4343eac2d6e97f8b41518fc0d", "d6e979b9249f33e19a21aff71a02267502d8e2999401931bbd3184543826f402"],
  Ezra: ["fb28ff697d0ee17eba5b4db47fb7261ee1870cea0d5701bfc77c9e28d4138129", "d68e2939c7bdc0acda132ecf0a7de819bc24be6f00bb4958bef59d87974dcc7b"],
  Neh: ["be082e95c206469122455b9849d4dd08da50c817732d8198c1beece90402801a", "ce3380a69b55e64fafdaa7fed347d4e31386264b77b2bf639eab8eff4705f640"],
  "1Chr": ["8b59992b6607c6ca0fc423813be8cc244f011c1da32bc8485c0c0f581a897ed4", "7c6c2901a184d80579de1749471b8475ab7f5707d0675af684a75702f98b51b9"],
  "2Chr": ["507294e8ca0fcf31ec25fe62fa24a7f2581f53116519bf08cfe96ff85e9c99fb", "984653a2051b5f5aa14497de0088a4f5d6f9b0d480e8d432738301cbe15b96a1"],
};

const JPS_ZIP = "https://ebible.org/Scriptures/engjps_usfm.zip";

/** Cache path → source. */
export const SOURCES: Readonly<Record<string, Source>> = {
  ...Object.fromEntries(BOOKS.flatMap((book) => {
    const [oshb, jps] = BOOK_HASHES[book.osis]!;
    return [
      [`oshb/${book.osis}.xml`, { url: `${OSHB}/wlc/${book.osis}.xml`, sha256: oshb }],
      [`jps/${book.jps}`, { url: JPS_ZIP, member: book.jps, sha256: jps }],
    ];
  })),
  "lexicon/AugIndex.xml": { url: `${LEXICON}/AugIndex.xml`, sha256: "e7217ca8ff8ff3f21f9cf1bbe87411adf55f6aa88bcf5ed9ddc886cc6b160c5d" },
  "lexicon/LexicalIndex.xml": { url: `${LEXICON}/LexicalIndex.xml`, sha256: "8f7a605c58899d2f44430149c143c00903976e1e91232476677972a69e5bc85f" },
  "lexicon/BrownDriverBriggs.xml": { url: `${LEXICON}/BrownDriverBriggs.xml`, sha256: "2b52658a4323d91674cda4090ab8b3ebddfff640f4f18143c28300e80b2c38f8" },
};
