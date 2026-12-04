# *Homeric Hymn to Aphrodite*: review notes

The Greek is Hugh G. Evelyn-White's text (Loeb, 1914), as Perseus gives it, in GLAUx 2.1's tokens and automatic annotation (`0013-005`, pinned in [sources.ts](sources.ts)). It has 293 lines. Evelyn-White prints lines 87–88 after 90, and the reader prints them in his order. It builds with the Hymn to Demeter's code ([build.ts](build.ts)). Four more lemmas are mapped to the dictionaries' headwords (`LEMMA_FIXES`):

- *apoergmenē* (47) to ἀπείργω;
- *ekgegaontes* (197) to ἐκγίγνομαι;
- *tarbeskon* (251) to ταρβέω;
- *onotaston* (254) to ὀνοστός.

The English in [hymn-to-aphrodite.en.md](hymn-to-aphrodite.en.md) is a new AI-assisted prose translation, 17 rows of an episode or speech each. **No reader of Greek has reviewed it yet.** Four translators drafted it, two reviewers checked every sentence against the Greek, and an auditor read it again. The review fixed:

- 53 (Zeus casts longing for Anchises into Aphrodite's heart, not his);
- 157–158 (the bed already spread);
- 239 *toion* (such a one as Tithonus);
- two sentences that had run across rows, at 126 and 218.

## Conventions

- Epithets recur in one rendering each: "laughter-loving Aphrodite" (*philommeidēs*), "golden Aphrodite", "Ida of the many springs", "mother of wild beasts", "the Slayer of Argos".
- Aphrodite's lying speech (108–142) and her long speech after the reveal (192–290) are in quotation marks, reopened at each row.

## Check first

1. **87** *epignamptas helikas kalukas te*: the jewellery (spiral brooches or bracelets, and earrings shaped like flower-cups).
2. **173–174** *kak keupoiētoio melathrou*: her head reaching the roof-beam.
3. **198–199**: the name Aeneas, from *ainon achos*, "dread grief". A note gives the wordplay.
4. **244–246** *homoiion* (old age), and **254** *schetlion, ouk onomaston*.
5. **284** *kalukōpidos*: "with eyes like flower-buds".

## Recommendations

- The annotation is GLAUx's automatic tagging and is unchecked. The Perseus treebank, which annotated the Hymn to Demeter by hand, does not include this hymn.
- Next hymns: Apollo (3) and Hermes (4), both in GLAUx (`0013-003`, `0013-004`). Each needs only a line in [sources.ts](sources.ts), an entry in [site.ts](site.ts) and its English.
- To check the draft, read it against Faulkner's commentary (Oxford, 2008) and Olson's edition (de Gruyter, 2012).
