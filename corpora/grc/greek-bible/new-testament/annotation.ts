// Repairs to the Tischendorf edition's lemmas, and the lemmas no dictionary lists (corpora/grc/greek-bible/new-testament/build.ts).

/** Friberg's lemmas as the edition gives them → the lemma the reader shows. */
export const LEMMAS: Readonly<Record<string, string>> = {
  // The indefinite pronoun, written with the grave accent it has in the text; τίς is the interrogative.
  "τὶς": "τις",
  // Two adverbs written in crasis, which the edition lemmatizes as their two words: the lemma is the written word.
  "τὸ ὄνομα": "τοὔνομα",
  "τὸ ἐναντίον": "τοὐναντίον",
};

/**
 * Passages that a book's file gives twice, by file and first verse. The edition has John 7:53–8:11 first without
 * accents, in the wording of Codex Bezae (ἐπὶ ἁμαρτίᾳ in 8:3, ἐκπειράζοντες αὐτὸν οἱ ἱερεῖς in 8:4), then in
 * Tischendorf's own text, accented, which PROIEL's Greek New Testament has too. The reader keeps the second.
 */
export const TWICE: Readonly<Record<string, string>> = { JOH: "7.53" };

/** Lemmas that neither Dodson, the Middle Liddell nor the LSJ lists, with the reason (names need none). */
export const NO_ENTRY: Readonly<Record<string, string>> = {
  "ἱνατί": "ἵνα τί, “why?”, written as one word, which the dictionaries give under ἵνα",
  "εἴπως": "εἴ πως, “if somehow”, written as one word",
  "μήτιγε": "μήτι γε, “how much more”, written as one word",
  "περισσοτέρως": "the adverb of περισσότερος, under which the dictionaries give it",
  "χξζ": "the number 666 written in letters (Revelation 13:18)",
};
