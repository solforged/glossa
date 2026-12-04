# *Homeric Hymn to Demeter*: review notes

The Greek is Hugh G. Evelyn-White's text (Loeb, 1914), as Perseus gives it, in GLAUx 2.1's tokens of the Perseus treebank, which was annotated by hand (`0013-002`). It has 495 lines and three supplied ones (137a, 236a, 403a).

The single manuscript (Moscow, found 1777) is damaged, and the editor restored the lost words in square brackets. The build prints those words as supplied (`restored: true` in [build.ts](build.ts), read by [packs/grc/build/glaux.ts](../../../packs/grc/build/glaux.ts)). That covers 137a, 236–236a, 345, 387–404 and 462–470. GLAUx's one marker after 211 prints as the lacuna "…" (`lacunae: true`). Six lemmas are mapped to the dictionaries' headwords (`LEMMA_FIXES`).

The English in [hymn-to-demeter.en.md](hymn-to-demeter.en.md) is a new AI-assisted prose translation. Its 29 rows each hold an episode or a speech of 7 to 30 lines. **No reader of Greek has reviewed it yet.** Five translators drafted it, two reviewers checked every sentence against the Greek, and a final audit checked it again.

## Conventions

- Epithets recur as Homer's do, in one rendering each: "rich-haired Demeter", "Persephone of the slim ankles", "fair-crowned", "the Son of Kronos", "the slayer of Argos". Hades is "Host of Many" (*Poludegmōn*) and "Lord of Many" (*Polusēmantōr*).
- The editor's restorations are translated, and notes mark them.

## Check first

1. **23 and 328**: both lines carry a crux (†). The draft renders the likeliest sense of each.
2. **205** *orgais*: "moods" or "rites", and who is pleased.
3. **228–229**: *hupotamnon* and *antitomon*, the charms against the "Cutter".
4. **478–479**: *pareximen* and *acheein*, the secrecy of the Mysteries.
5. **387–404 and 462–470**: the restorations follow Evelyn-White. A modern edition (Richardson 1974, Foley 1994) restores differently in places.

## Recommendations

- The other Homeric Hymns are in GLAUx (`0013-001` to `0013-033`). They can follow with no new code, starting with Apollo (3), Hermes (4) and Aphrodite (5).
