// Eddas and sagas: the Poetic and Prose Eddas and Njáls saga in Old Norse with Bellows's, Brodeur's and Dasent's
// English.
import { GROUPS, SAGAS, WORKS, type WorkDef } from "./catalog";
import type { ReaderSite } from "../../../src/sites/types";

function sources(def: WorkDef): { non: string; en: string } {
  const on = def.snorra
    ? "Snorra Edda, ed. Guðni Jónsson (via Icelandic Wikisource / Heimskringla.no)"
    : def.eae && def.bugge
      ? "Codex Regius, EAE electronic edition (2024); stanzas 30–37 from Bugge (1867)"
      : def.eae
        ? "Codex Regius (GKS 2365 4to), EAE electronic edition (2024)"
        : "Sophus Bugge, Norrœn fornkvæði (1867)";
  const en = def.bellows
    ? "Henry Adams Bellows (1923)"
    : def.brodeur
      ? "Arthur Gilchrist Brodeur (1916)"
      : "No public-domain English translation";
  return { non: on, en };
}

export const site: ReaderSite = {
  id: "edda",
  name: "Eddas and Sagas",
  shortName: "Eddas & Sagas",
  eyebrow: "Eddukvæði · Snorra Edda · Njáls saga",
  lede: "The Poetic and Prose Eddas and Njáls saga in Old Norse with a facing English translation. Click any Old Norse " +
    "word for its lemma, grammar and dictionary entry.",
  credits: "Old Norse: Codex Regius, EAE electronic edition (CC BY-SA 4.0); Bugge (1867); Snorra Edda ed. Guðni " +
    "Jónsson; Njáls saga from the Saga Corpus of the Árni Magnússon Institute (CC BY 4.0), respelled. English: Bellows " +
    "(1923); Brodeur (1916); Dasent (1861). Dictionaries: Zoëga (1910), Cleasby–Vigfússon (1874), Wiktionary.",
  corpus: "the Eddas and sagas",
  searchHint: "Accents and Old Norse letters are optional: <i>voluspa</i> finds <i>Völuspá</i>, <i>thorr</i> finds " +
    "<i>Þórr</i>.",
  searchPlaceholder: "e.g. Yggdrasill, “ask veit ek”, hammer",
  countNote: "Counts come from the Codex Regius edition’s own annotation and the Saga Corpus’s automatic tagging, " +
    "plus words elsewhere whose possible analyses all agree on one lemma. Glosses from Zoëga’s <i>Concise Dictionary of Old Icelandic</i> (1910) or " +
    "Wiktionary.",
  sides: [{ id: "non", role: "source", label: "Old Norse" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: [
    {
      id: "poetic-edda",
      title: "Poetic Edda",
      subtitle: "Eddukvæði",
      intro: "The anonymous mythological and heroic poems of medieval Iceland, most of them preserved in the " +
        "thirteenth-century Codex Regius (GKS 2365 4to). Poems from other manuscripts follow Sophus Bugge’s edition " +
        "of 1867. Most of the English is Henry Adams Bellows’s translation of 1923.",
    },
    {
      id: "prose-edda",
      title: "Prose Edda",
      subtitle: "Snorra Edda",
      intro: "Snorri Sturluson’s handbook of myth and poetic diction, written about 1220: the Prologue, " +
        "Gylfaginning, Skáldskaparmál and Háttatal. The Old Norse is Guðni Jónsson’s edition; the English is Arthur " +
        "Gilchrist Brodeur’s translation of 1916, which leaves out Háttatal.",
    },
    {
      id: "sagas",
      title: "Sagas",
      subtitle: "Íslendingasögur",
      intro: "Prose histories of the first Icelanders, written in the thirteenth century. The Old Norse is the text of " +
        "the Árni Magnússon Institute’s Saga Corpus, which follows a modern-spelling edition without the skaldic " +
        "stanzas; it is put here into the normalized spelling of the rest of the reader. Its words were tagged by " +
        "machine, so some lemmas and forms are wrong. The English is Sir George Dasent’s translation of 1861; it is set " +
        "against the Old Norse paragraph by paragraph, also by machine, and its stanzas have no Old Norse beside them.",
      notes: { credit: "Sir George Dasent, The Story of Burnt Njal (1861).", introLabel: "Introduction" },
    },
  ],
  groups: GROUPS,
  works: [...WORKS.map((def) => {
    const prose = def.collection === "prose" && def.slug !== "hattatal";
    return {
      slug: def.slug,
      abbr: def.abbr,
      title: def.title,
      english: def.english,
      summary: def.summary,
      collection: def.collection === "poetic" ? "poetic-edda" : "prose-edda",
      group: def.group,
      levels: [prose ? { name: "Chapter", list: true } : { name: "Stanza" }],
      sources: sources(def),
    };
  }), ...SAGAS.map((def) => ({
    slug: def.slug,
    abbr: def.abbr,
    title: def.title,
    english: def.english,
    summary: def.summary,
    collection: "sagas",
    group: def.group,
    levels: [{ name: "Chapter", list: true }, { name: "Paragraph" }],
    sources: {
      non: "Brennu-Njáls saga (Saga Corpus, Árni Magnússon Institute), in normalized spelling",
      en: "Sir George Dasent, The Story of Burnt Njal (1861)",
    },
  }))],
  sourceNotes: {
    a: `<span class="badge" title="Not annotated here; this spelling is annotated this way elsewhere in the Codex Regius edition">candidate</span>`,
    w: `<span class="badge" title="Not annotated here; a dictionary candidate">candidate</span>`,
    n: `<span class="badge" title="Not annotated here; read as a proper name from its spelling, with no grammatical analysis">name</span>`,
  },
  notes: { credit: "Henry Adams Bellows, The Poetic Edda (1923).", introLabel: "Translator’s introductory note (Bellows)" },
};
