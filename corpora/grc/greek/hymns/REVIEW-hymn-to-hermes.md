# *Homeric Hymn to Hermes*: review notes

The Greek is Hugh G. Evelyn-White's text (Loeb, 1914), as Perseus gives it, in GLAUx 2.1's tokens and automatic annotation (`0013-004`, pinned in [sources.ts](sources.ts)). It has 580 lines and six added lines (91a, 409a–b, 526a, 568a–b), which the editor takes from other manuscripts. It builds with the other hymns' code ([build.ts](build.ts)). Five more lemmas are mapped to the dictionaries' headwords (`LEMMA_FIXES`):

- *amphaneein* (16) to ἀναφαίνω;
- *anapērōsas* (41) to ἀναπηρόομαι;
- *probibōn* (149) to προβιβῶν;
- *kataeimenon* (228) to καταειμένος;
- *kateerxe* (356) to κατείργω.

GLAUx's page-break markers ("G?" at 110, 316 and 416) are removed by the shared GLAUx reader.

The English in [hymn-to-hermes.en.md](hymn-to-hermes.en.md) is a new AI-assisted prose translation, an episode or speech to a row. **No reader of Greek has reviewed it yet.** Six translators drafted it, and three reviewers checked every sentence against the Greek.

## Conventions

- Epithets recur in one rendering each: "Maia's son", "the Slayer of Argos" (*Argeiphontēs*), "the Far-shooter" (*Hekatos*, *Hekaergos*), "the luck-bringer" (*eriounios*), "the guide" (*diaktoros*).
- Speeches are in quotation marks, closed at the end of each row and reopened in the next. Speech quoted within a speech is in single quotes.

## Check first

1. **41–42, 119**: *aiōn*, the tortoise's and the cows' "marrow" or "life".
2. **86** and **133**: the editor marks both lines as corrupt (†), and the English gives the likeliest sense.
3. **295–298**: the omen Hermes sends as Apollo lifts him.
4. **346–349**: the tracks that went "neither on feet nor on hands".
5. **552–566**: the Thriae, the bee-maidens of Parnassus, and their honey-prophecy.

## Recommendations

- The Hymn to Apollo (`0013-003`) is the last of the long hymns. It needs one line in [sources.ts](sources.ts), an entry in [site.ts](site.ts) and its English.
- Vergados's commentary (de Gruyter, 2013) and Richardson's (Cambridge, 2010) are the standard aids to check this hymn.
