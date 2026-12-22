// Latin Prose: Augustine's Confessions, Livy's books 1–10, 21 and 22 and Gregory of Tours's Histories II–IV beside
// English, each a collection. The analyses, glosses and dictionaries are the classical reader's (packs/lat).
import type { ReaderSite } from "../../../src/sites/types";
import { augustine } from "./augustine/site";
import { gregory } from "./gregory/site";
import { livy } from "./livy/site";

const COLLECTIONS = [augustine, livy, gregory] as const;

export const site: ReaderSite = {
  id: "latin-prose",
  name: "Latin Prose",
  shortName: "Latin Prose",
  eyebrow: "Sermo pedester · Latin",
  lede: "Augustine’s <i>Confessions</i>, Livy’s history of Rome (books 1–10, 21 and 22) and books II–IV of Gregory " +
    "of Tours’s <i>Histories</i>, paragraph by paragraph beside English. Click a Latin word for its lemma, grammar " +
    "and dictionary entries. Gregory’s Latin keeps the spellings and case endings of the sixth century.",
  credits: COLLECTIONS.map((c) => c.credits).join(" ") +
    " Lemmas and grammar: UDPipe’s EvaLatin 2024 model, checked against LASLA’s annotation of classical Latin " +
    "(Université de Liège, as converted by CIRCSE), " +
    "<a href=\"https://creativecommons.org/licenses/by-nc-sa/4.0/\">CC BY-NC-SA 4.0</a>. Dictionaries: Lewis and " +
    "Short (1879) and Frieze’s Aeneid vocabulary, revised by Dickinson College Commentaries, via Perseus, " +
    "<a href=\"https://creativecommons.org/licenses/by-sa/4.0/\">CC BY-SA 4.0</a>; Wiktionary’s Latin entries, " +
    "CC BY-SA 4.0.",
  corpus: "Latin Prose",
  searchHint: "Macrons, case and the letters v and j are optional: <i>uirum</i> finds <i>virum</i>.",
  searchPlaceholder: "e.g. confiteor, Hannibal, “rex Francorum”, mercy",
  countNote: "Counts use LASLA’s spelling of lemmas. Each part of an enclitic group (<i>senatusque</i>) counts " +
    "separately. Glosses come from Frieze’s Aeneid vocabulary (Dickinson College Commentaries, CC BY-SA 4.0), or else " +
    "from Lewis and Short, or Wiktionary (CC BY-SA 4.0).",
  sides: [{ id: "la", role: "source", label: "Latin" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: COLLECTIONS.map((c) => c.info),
  groups: COLLECTIONS.flatMap((c) => c.groups),
  works: COLLECTIONS.flatMap((c) => c.works),
  sourceNotes: {},
};
