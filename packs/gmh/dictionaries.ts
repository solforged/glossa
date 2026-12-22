import type { Dictionary } from "../../src/lang/types";

export const DICTIONARIES: readonly Dictionary[] = [{
  id: "names",
  title: "Name",
  fullTitle: "Names in the texts",
  style: "names",
}, {
  id: "glossary",
  title: "In these texts",
  fullTitle: "Glosses of words as these texts use them",
  style: "article",
  corpusOnly: true,
}, {
  id: "wright",
  title: "Wright",
  fullTitle: "Joseph Wright, A Middle High German Primer (1917), glossary",
  style: "article",
  // The Primer's own abbreviations, which it also uses inside glosses ("av. away"). "sing." is left out: it is an
  // English word too.
  abbreviations: {
    "sm.": "strong masculine", "sf.": "strong feminine", "sn.": "strong neuter", "smf.": "strong masculine or feminine",
    "smn.": "strong masculine or neuter", "sfn.": "strong feminine or neuter", "snm.": "strong neuter or masculine",
    "snf.": "strong neuter or feminine", "swm.": "strong or weak masculine", "swf.": "strong or weak feminine",
    "wm.": "weak masculine", "wf.": "weak feminine", "wn.": "weak neuter", "wmf.": "weak masculine or feminine",
    "sv.": "strong verb", "wv.": "weak verb", "pret.-pres.": "preterite-present verb", "anom. v.": "anomalous verb",
    "aj.": "adjective", "av.": "adverb", "pr.": "pronoun", "cj.": "conjunction", "conj.": "conjunction",
    "prep.": "preposition", "num.": "numeral", "interj.": "interjection", "pn.": "proper name", "pl.": "plural",
    "gen.": "genitive", "dat.": "dative", "acc.": "accusative", "neut.": "neuter", "pret.": "preterite",
    "pres.": "present", "subj.": "subjunctive", "refl.": "reflexive", "pp.": "past participle",
    "p.p.": "past participle", "superl.": "superlative", "infl.": "inflected", "c.": "with",
  },
}, {
  id: "wikt",
  title: "Wiktionary",
  fullTitle: "Wiktionary, Middle High German entries (via kaikki.org)",
  style: "article",
}];
