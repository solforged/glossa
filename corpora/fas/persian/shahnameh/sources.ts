// Pinned sources for the Shahnameh edition (Ferdowsi's Shāhnāma: the story of Rostam and Sohrab). Downloads are checked
// against their SHA-256; fetch.ts keeps what the build reads under .cache/sources/shahnameh. The morphology, the English
// and the alignment are not downloaded: they are checked into data/.
//
// Persian: Ganjoor's text (ganjoor.net, "ferdousi/shahname/sohrab", 21 sections, 1,057 couplets), from the JSON export
// of ganjoor/ganjoor-data at a fixed commit. Ganjoor names its source as the wiki "Wikidorj" and offers the Moscow
// edition (Bertels et al., 1960–71) beside it for comparison; it states no licence for the text, and says its texts
// are not necessarily free of copyright. lib/ganjoor.ts reads the couplets (two hemistichs each) from each section's
// `Verses`, and the CoNLL-U # text lines must be those couplets, so these pins cover the whole chain from the download
// to the page. The section files carry Ganjoor's AI summaries too; the reader does not use them.
//
// Morphology: data/conllu/<section>.conllu, Stanza's draft corrected couplet by couplet (data/ANNOTATION.md), pinned by
// CONLLU_SHA. A corrected file is a copy into data/conllu and a run of tools/pins.ts, which rewrites the pin block below.
//
// English: Arthur George and Edmond Warner, The Sháhnáma of Firdausí, vol. II (Kegan Paul, 1906), Part III, transcribed
// from the Internet Archive's scan (data/warner/FORMAT.md) and vendored, not downloaded; data/alignment.tsv pairs its
// paragraphs with the couplets. The build checks both against the Persian rather than by hash.
//
// Dictionaries: Francis Joseph Steingass, A Comprehensive Persian-English Dictionary (1892), as the University of
// Chicago's Digital Dictionaries of South Asia publish it, scraped into SQLite by Theodore S. Beers (steingass-scraper,
// MIT for the code), and the Wiktionary Persian entries (CC BY-SA 4.0 and GFDL) of kaikki.org's extract. The build reads
// data/wiktionary.jsonl, the entries of the corpus's lemmas, pinned by WIKTIONARY_SHA; `bun corpora/shahnameh/fetch.ts
// --kaikki` rewrites it from kaikki's current dump (KAIKKI_URL), and tools/pins.ts pins the result.

/** ganjoor/ganjoor-data at this commit: the story's category file and its 21 sections. */
export const GANJOOR = {
  commit: "7d7beabc1edfbddbd51835e979b309d653d25e39",
  path: "poets/ferdousi/shahname/sohrab",
  sha256: {
    "_cat": "19c495299a5aef7d456b4f019ca5820d0a330f5bc2f18ddd3d0af9a0c48611ca",
    "sh1": "4218d5b4964989570939225fc22ddaebed32ce8105a613e1bfdc00db917b9478",
    "sh2": "d22748c6259b8ba3ecd5e6bc5adb3a992a1f257350acc1616853a95aa02d1c60",
    "sh3": "b6cd393af4a9a4466134275820797389c2881064f58c6f72667d38a3c5bd4385",
    "sh4": "55049f5c7a4dbdaeea9f0d8be4ec6a08e0e5a04729cfd86efedb3c7bcaca1fc8",
    "sh5": "a77e51e0edb6612086377c0f44f2b4949d6094370fdec1c8fc159d8b9bd7222d",
    "sh6": "6baf214201da3b08a31091fda61b9c15335ec6f65631c3f31917123befe7adc9",
    "sh7": "5ab0f6088bfc68681dfe7cac11085326019cd2560e7f8367721f8dfdc0976cb6",
    "sh8": "acf1edc8bf3c2ee6ff59b734f33ab24f27abbb3f6bce6bdf7f26dcf6fba08ade",
    "sh9": "abf8acb45b130a5aaa4b292ecc27ec91bf0c01217161d6d391f656b7408cb85b",
    "sh10": "6f156db086fcb519daae824238a933a7536e932781044fe772414af8f77451b2",
    "sh11": "5561210ed3b390e04812a995460a434bdc68655a6f1009c05710d41164eb0ddf",
    "sh12": "52652f99bb282c04c7d9c527d2575a2db25f78eb462bf1b6a0bbabbe386eba68",
    "sh13": "31660bfb9c9465636a1fb2b41e4188f759c513063e96c5d9270cdd98d1b74057",
    "sh14": "8c620aa1c18e47465d247cbc992bfdf7d9845055a3b2c732e4f819d368595a08",
    "sh15": "21e60a22e0590fc57d23d367e85a2cea8ef076027460ed75457d3ac71d36bca3",
    "sh16": "89a561276b2e1115f3404513979a252e6231c41668f87fae5088b8f826f1b787",
    "sh17": "bde194fc0bd288afa74363583843059e872195779fc00cc191fb55cfe9b1024c",
    "sh18": "bdfdc3c061d4c50e7b607e0a66f3b484809adac4073cd2feb6a92a77bc612fe8",
    "sh19": "b6f07c3eb2ef7121f46a37eff543e0f39383b7c6fc5fe0491b093c3d228f84e7",
    "sh20": "92c5eff0a78c42ac40417564a287c69ce3b8188bcd7951dca3a1a00c39d34657",
    "sh21": "9cf70cb3886812a5e86f6ab42d28ed4436a166409fe959c9f7b17e53337063f0",
  },
} as const;

export type Section = Exclude<keyof typeof GANJOOR.sha256, "_cat">;
/** The story's sections in Ganjoor's order. */
export const SECTIONS = Object.keys(GANJOOR.sha256).filter((name): name is Section => name !== "_cat");

/** Steingass in SQLite (theodore-s-beers/steingass-scraper at this commit, entries.sqlite). */
export const STEINGASS = {
  url: "https://github.com/theodore-s-beers/steingass-scraper/raw/4f33acdaa65c0a076d4787450fbb65fce4f850ba/entries.sqlite",
  sha256: "5da34a130d11bc1aba18a71e56b578fb34cbc264395009d47044e7fdaf41055f",
} as const;

/** What fetch.ts derives, under .cache/sources/shahnameh (names relative to that directory). */
export const DERIVED = {
  /** Ganjoor's JSON files as downloaded: ganjoor/<name>.json. */
  ganjoor: "ganjoor",
  steingass: "steingass.sqlite",
} as const;

/** Warner's volume as scanned, for the credits. */
export const WARNER = {
  archive: "https://archive.org/details/FirdausiShahnamaTrWarnerVol2",
  pages: "118–187",
} as const;

/** kaikki.org's Persian Wiktionary dump (about 100 MB), the source of data/wiktionary.jsonl. Only fetched on request. */
export const KAIKKI_URL = "https://kaikki.org/dictionary/Persian/kaikki.org-dictionary-Persian.jsonl";

// The pin block below is rewritten by `bun corpora/shahnameh/tools/pins.ts`: the SHA-256 of every vendored CoNLL-U file
// and of the Wiktionary extract. Do not edit it by hand.
// <pins:begin>
/** SHA-256 of data/conllu/<section>.conllu. */
export const CONLLU_SHA: Readonly<Record<Section, string>> = {
  sh1: "816ce750da9a4ebb27b93ba8218737e0aae01778b5f4f3db0efad2433633c49c",
  sh2: "cd4841d87626b6fd98cabfc7629c7ef7e9145c10d6f2b6c5d17b3ff5f04788ce",
  sh3: "e76ae035434aefefffdcbc74b026674d935c4a31987caa185afbb5293e29c161",
  sh4: "bb3d36cc660b62c6d50e78d739b5514aedb4e014b7864480cdf2b873fa0fcf03",
  sh5: "0fdb3a4f4d26ffa4ff99627aa39d7d521bcfb0e477362dffaa9d6243c8ccf7de",
  sh6: "88eed8253b13953a7baec73883cdb9a8f6b23e6fabd2d1ee766696631f0cc6b6",
  sh7: "4c95b8847350679fd6d336065f61a4aa2dff393b59b082733d3a61f3ae1a48b2",
  sh8: "ccffb3f23730bf2f15f88f57b96da0f2c31c4c4a241a33039e85a7fc0ef39233",
  sh9: "ae3bfee17f0171ddc4cd0b672be82bbb60ceff826f8e7e9bd3139fb64e4df2a5",
  sh10: "a5c0fd0978731f915458438eb4fcd7727230c559cccd9bdbe069729b62dafb3d",
  sh11: "b289355c54540aa0bff7b1e5685ac15d757a9bd086960ac815e50d6a9413ed5d",
  sh12: "86020d990c2e30083d6c57c5286fb03a1f18511f2d49c11ae4d393e4e57193ee",
  sh13: "19eecca05c2da9ce8aee380ee17a8db5ca0f691d10b19425f3e5559edf317586",
  sh14: "33ff5ff9c37ce4b6e39df36098ceeb2f9eea6234c6d15d70e546918515d9b190",
  sh15: "8749ca9f594f4096781f7e1c51f9ace2b4f25d0620565ea15cce069681c8666d",
  sh16: "576739444e32c40ea13ee70ad8f9393e55ba162ea61e0145bb0cc2719a0a0513",
  sh17: "6169e12ec807488c45e652f656bddc3d5c4ec16494e0965a34447f54d8bb30e6",
  sh18: "1e250d00d25f844a722f35804180e18b91006c2beb4f7f1833ed4b99ee7329e6",
  sh19: "db3c7462d030ba5ab6fd3810777f4eb293358b95096b5d0d9a38ff95317099aa",
  sh20: "e9965ee3430b387bdc520445cca872ba5dfb4736d01a62a416033e7675bfa037",
  sh21: "f9ec971b3cd0ae4b84ef413dd66bc0cdab55d0a01a21e329df12b2d0cff000ca",
};

/** SHA-256 of data/wiktionary.jsonl. */
export const WIKTIONARY_SHA = "f2d24bf6cdc11150284a389677e0dbacd7e82dbc2f58b76ac24eef79c95f226f";
// <pins:end>
