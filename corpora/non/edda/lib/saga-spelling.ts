// The Saga Corpus prints the sagas in modern Icelandic spelling. These rules put a word back into the normalized Old
// Norse of the reader's other prose (Guðni Jónsson's Snorri Edda): "ok", "þat", "svá", "maðr", "kallat", "váru". That
// spelling writes æ for œ, so the vowels Icelandic has merged need no sorting out.

/** Words whose Old Norse form no rule gives. */
const WORDS: Readonly<Record<string, string>> = {
  og: "ok", "að": "at", eg: "ek", "ég": "ek", mig: "mik", "þig": "þik", sig: "sik", "mjög": "mjök", svo: "svá",
  "það": "þat", "hvað": "hvat", "hún": "hon", "úr": "ór", tvo: "tvá", "tvö": "tvau", "sjö": "sjau", "þeirra": "þeira",
  "þeirri": "þeiri", "þeirrar": "þeirar", hef: "hefi", hefur: "hefir", "hefurðu": "hefirðu", "annað": "annat",
  "mikið": "mikit", "lítið": "lítit", "meður": "með", "hingað": "hingat", "þangað": "þangat",
};

/** Adverbs and pronouns whose final -ur is Icelandic's, where Old Norse has a bare r. */
const BARE_R: Readonly<Record<string, true>> = Object.fromEntries(
  ("aftur niður austur suður norður vestur áður sundur heldur betur fremur lengur síður ofur undur okkur ykkur yður")
    .split(" ").map((word) => [word, true as const]),
);

/** Stems that end in r, which Icelandic has given a vowel in every form that ended with it: "vetur", "fagur". */
const R_STEMS = /(?:akur|aldur|galdur|sigur|silfur|veður|vetur|hreiður|fóður|hlátur|gróður|fagur|vitur|dapur|bitur|digur|lipur)$/;

/** The article's forms, which Old Norse has without the h. */
const article = (word: string): string => word.replace(/^h(?=i)/, "");

export interface Tagged {
  /** The word class letter of the corpus's tag. */
  pos: string;
  /** Nominative singular of a masculine (a noun, adjective, pronoun or participle). */
  nomMasc: boolean;
  /** Nominative singular of a feminine noun. */
  nomFem: boolean;
  /** Nominative or accusative plural of a noun. */
  plural: boolean;
  /** Ends in the neuter -t where Icelandic has -ð: a supine, or the nominative or accusative neuter singular. */
  neuter: boolean;
  /** Second or third person singular, present. */
  present: boolean;
  proper: boolean;
}

/** What a lemma is as a word of its own: the nominative singular of its gender. */
export function lemmaTag(tag: string, lemma: string): Tagged {
  const [pos = "", gender] = tag;
  // The lemma of a name that only has a plural ("Hólar", "Keldur") is the plural; a people's is the singular
  // ("Austfirðingur").
  const plural = tag[2] === "f" && /-[möse]$/.test(tag) && !(gender === "k" && lemma.endsWith("ur"));
  const noun = pos === "n" && !plural;
  return {
    pos,
    nomMasc: pos === "l" || pos === "f" || pos === "t" || (noun && gender === "k"),
    nomFem: noun && gender === "v",
    plural: false,
    neuter: false,
    present: false,
    proper: pos === "n" && /-[möse]$/.test(tag),
  };
}

/** What the corpus's tag says of the word, as far as spelling goes. */
export function spellingTag(tag: string): Tagged {
  const [pos = "", a = "", b = "", c = ""] = tag;
  const nominal = pos === "n" || pos === "l" || pos === "g";
  const participle = pos === "s" && a === "þ";
  // gender, number, case: at positions 1–3, save a pronoun's and a numeral's (2–4) and a participle's (3–5)
  const [gender, number, kase] = participle ? [tag[3], tag[4], tag[5]] : pos === "f" || pos === "t"
    ? [b, c, tag[4]]
    : nominal ? [a, b, c] : [];
  const nom = kase === "n" && number === "e";
  const direct = kase === "n" || kase === "o";
  return {
    pos,
    nomMasc: nom && gender === "k",
    nomFem: pos === "n" && nom && gender === "v",
    plural: pos === "n" && number === "f" && direct,
    // A noun's own stem may end in ð ("hlið"); only its article's -ið is the neuter's.
    neuter: (pos === "s" && a === "s") || (gender === "h" && number === "e" && direct && (pos !== "n" || tag[4] === "g")),
    present: pos === "s" && (a === "f" || a === "v") && tag[4] === "e" && tag[5] === "n" && tag[3] !== "1",
    proper: pos === "n" && /-[möse]$/.test(tag),
  };
}

/**
 * One modern word, or one lemma as the corpus gives it, in the old spelling. `isHeadword` says whether a dictionary
 * lists a spelling: it settles which words had a doubled r ("stórr", "herr") that Icelandic writes single.
 */
export function oldSpelling(
  word: string, tagged: Tagged, lemma: string, isHeadword: (word: string) => boolean,
): string {
  let old = word.toLowerCase();
  const own = lemma.toLowerCase();
  if (tagged.pos === "g") old = article(old);
  if (Object.hasOwn(WORDS, old)) old = WORDS[old]!;
  else if (old.startsWith("gissur")) {
    // Gizurr, whose u belongs to him
    old = `gizur${old.slice(6)}`;
    if (tagged.nomMasc && old === "gizur") old = "gizurr";
  } else {
    // z stood for a dental and s
    old = old.replace(/^(vei|gæ)sl/, "$1zl").replace(/^best/, "bezt").replace(/^(hel|lé|sí)st/, "$1zt")
      .replace(/^vott/, "vátt").replace(/^orust/, "orrust");
    // vo had not yet grown out of vá: "váru", "vápn", "ván", "hvárt"
    old = old.replace(/^((?:kv|hv|v))o(?=pn|n|r|ð)/, (match, onset: string) =>
      tagged.proper && !old.startsWith("vopn") ? match : `${onset}á`);
    old = old.replace(/^nokk/, "nökk");
    old = old.replace(/^(aft|nið|aust|suð|norð|vest)ur(?=[^aeiouyáéíóúýæö])/, "$1r");

    const lastR = old.endsWith("ur") && (
      Object.hasOwn(BARE_R, old)
      || R_STEMS.test(old)
      || tagged.nomMasc || tagged.nomFem || tagged.present
      || (tagged.plural && !tagged.proper && !own.endsWith("a"))
    );
    if (old === "nökkuð") old = "nökkut";
    else if (old === "nökkur") {
      if (tagged.nomMasc) old = "nökkurr";
    } else if (lastR) old = `${old.slice(0, -2)}r`;
    else if (tagged.nomMasc && /[aeiouyáéíóúýæö]r$/.test(old)) {
      // "Gunnar", "Þorgeir", "Þór" and the names on them; for other words the dictionaries decide.
      if (tagged.proper ? /(?:ar|ór|eir)$/.test(old) : isHeadword(`${old}r`)) old = `${old}r`;
    }
    if (tagged.neuter && /(?:i|a|u)ð$/.test(old)) old = `${old.slice(0, -1)}t`;
  }
  // Each part of a hyphened name keeps its capital ("Elliða-Grímsson").
  const parts = word.split("-");
  return old.split("-").map((part, i) =>
    /^\p{Lu}/u.test(parts[i]!) ? part[0]!.toUpperCase() + part.slice(1) : part).join("-");
}
