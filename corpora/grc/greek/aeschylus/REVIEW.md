# Aeschylus, *Agamemnon*: review notes

The Greek is the Perseus text (Herbert Weir Smyth's Loeb, 1926), as GLAUx 2.1 tokenizes and annotates it, with lines and speakers (`0085-005`). Its annotation is checked by hand, and every one of its 8,171 words has an analysis.

Twelve GLAUx lemmas are not in the dictionaries, and [build.ts](build.ts) handles them. Seven are mapped in `LEMMA_FIXES`, among them a tag written in the lemma's place at 950 (ξένην) and βρεσβύς for πρέσβυς. Five rare compounds go in `NO_ENTRY`, among them ἀτλησικάρδιος (430) and δυσφροίμιος (1216).

The English in [agamemnon.en.md](agamemnon.en.md) is a new AI-assisted prose draft. It has 85 rows, each a speech, an exchange or a stanza, with the speaker named at each row and turn. **No reader of Greek has reviewed it yet.**

Eight translators drafted it, four reviewers checked every line against the Greek, and two auditors read it again. The review fixed, for example, 122–124 (the seer recognizes the Atreidae as the hare-eaters), 167–170 (a lost negation), 1422–1425 (Clytemnestra offers to be ruled by the elders if they win) and 1590 (ξένια, a guest-gift). It also fixed the lion cub (716–736) and the "sea-purple" of the tapestries (946–947).

## Conventions

- Compound epithets are kept as compact English phrases, and images are kept in their order.
- The elders' debate (1346–1371) is one Chorus turn, with dashes where the voices change, because GLAUx gives it to the Chorus as a whole.
- Smyth's daggers (288, 557, 1324–1325 and others) are translated as printed, with a note.

## Check first

1. **104–137**: the omen of the eagles and the hare, especially στόμιον (132) and προτυπέν.
2. **346–347** ἐγρηγορὸς τὸ πῆμα … εἰ … μὴ τύχοι: "if" or "even if".
3. **485–487, 805–807, 984–987**: disputed texts and constructions, each rendered one way.
4. **822** ὑπερκότους: "overwhelming nets" is a placeholder.
5. **1324–1325**: the daggered curse. The roles of the datives are uncertain.
6. **1595** ἀνδρακάς and **1605** ("being the third"): the notes say only what the text says.

## Recommendations

- The *Libation Bearers* is now in the reader too: see [REVIEW-libation-bearers.md](REVIEW-libation-bearers.md). The *Eumenides* (`0085-007`) would complete the *Oresteia*.
- West's Teubner (1990) or Page's OCT (1972) is the modern text to prefer, and Fraenkel's commentary (1950) would settle most of the doubts above.
