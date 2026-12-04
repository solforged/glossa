// Pinned sources for Seneca's letters to Lucilius.
//
// Perseus canonical-latinLit: Richard M. Gummere's Latin of the Epistulae Morales (Loeb, 1917–1925), public domain;
// Perseus's encoding is CC BY-SA 4.0.
//
// LASLA (Laboratoire d'Analyse Statistique des Langues Anciennes, Université de Liège) lemmatized and tagged the
// letters, as CIRCSE converted them to CoNLL-U: CC BY-NC-SA 4.0. Release v1.0.1.
//
// English Wikisource (CC BY-SA 4.0): Gummere's facing English (public domain), transcribed page by page from the
// scans of the three Loeb volumes. Each letter's pages are read through the MediaWiki API at the revisions listed in
// gummere.ts, which tools/pin.ts writes.
import { LASLA_COMMIT, PERSEUS_COMMIT } from "../sources";
import { GUMMERE } from "./gummere";

export const LASLA_FILE = "lasla/Seneca_AdLuciliumEpistulaeMorales_SenEpist.conllup";
export const LATIN_FILE = "perseus/phi1017.phi015.perseus-lat2.xml";
/** Gummere's English of a letter, under the cache: the API's answer for its pages. */
export const englishFile = (letter: number): string => `gummere/${String(letter).padStart(3, "0")}.json`;

const WIKISOURCE_API = "https://en.wikisource.org/w/api.php";
/** The API query for the content of the given page revisions. */
export const revisionsUrl = (revids: readonly number[]): string =>
  `${WIKISOURCE_API}?action=query&format=json&formatversion=2&prop=revisions&rvprop=content&rvslots=main&revids=${revids.join("|")}`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [LASLA_FILE]: [
    `https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Seneca_AdLuciliumEpistulaeMorales_SenEpist.conllup`,
    "ad8a18c5c349d1675093a83701f80b47558ea6c13335b60ae9a441b395a7557e",
  ],
  [LATIN_FILE]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi1017/phi015/phi1017.phi015.perseus-lat2.xml`,
    "079db8ee6c09bd08233441a06d7fc5a1c15331f28d868257dcc97910dd7fb74d",
  ],
  ...Object.fromEntries(GUMMERE.map(([letter, revids, sha]) => [englishFile(letter), [revisionsUrl(revids), sha]])),
};
