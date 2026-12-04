# "Longinus", *On the Sublime*: review notes

The Greek is W. Rhys Roberts's text (Cambridge, 1907), as Perseus transcribes it, in GLAUx 2.1's tokens and automatic annotation (`0560-001`). GLAUx's analyses of this text were not checked by hand, so lemmas and tags are less reliable here than for Plato or Sophocles.

The build repairs what the dictionaries cannot place. `LEMMA_FIXES` in [build.ts](build.ts) maps 39 automatic lemmas to the dictionaries' headwords: Sappho's Aeolic forms in 10.2, crasis forms, Perseus's misprints and rare compounds. `NO_ENTRY` glosses two words no dictionary lists. `SLIPS` drops a stray token at 16.2, where Perseus prints σχήματος, ματος for Roberts's σχήματος.

The manuscript's lost leaves, which GLAUx marks, print as "…" (`lacunae: true`, [packs/grc/build/glaux.ts](../../../packs/grc/build/glaux.ts)). There are eight: 2.3/3.1, 9.4, 12.2, 18.2/19.1, 30.2/31.1, 37.1/38.1, 40.4 (verses the author omits) and 44.12. The four broken words at their edges have no analysis.

The English in [on-the-sublime.en.md](on-the-sublime.en.md) is a new AI-assisted translation. It has 50 rows, one per chapter, with the five longest chapters (9, 10, 15, 32 and 44) split at a section. **No reader of Greek has reviewed it yet.**

Seven translators drafted it, four reviewers checked every sentence against the Greek, and one editor read the whole. The review fixed, for example, 4.5 (prostitutes, not maidens, in his eyes), 9.10 (*entaphion* a funeral offering), 16.2 (the Marathon oath and its sequel, which a translator had cut short), 33.4 (whether one would rather be Homer or Apollonius) and 34.2 (Hyperides on Leto).

## Conventions

- *hupsos* is "sublimity" and *to hupsēlon* "the sublime". *phantasia* is "imagination", and in chapter 15 "visualisation". *pathos* is "emotion", *schēmata* "figures", *phrasis* "diction" and *sunthesis* "composition".
- Quotations are translated closely, so the critic's comments still make sense. Notes name their sources, with a reference only where it is certain.

## Check first

1. **Quotation references**: the notes' references (Homer, Demosthenes, Plato, Herodotus, Xenophon, Aratus) were written without a library. Check each, especially 32.5 (Plato, *Timaeus*), 38.1 (*On Halonnesus* 45), 39.4 (*On the Crown* 188) and 43.5 (Xenophon, *Memorabilia* 1.4.6).
2. **10.2**, Sappho fr. 31: the text and the last line (*alla pan tolmaton*) deserve a careful look.
3. **39.4**: the rhythm of Demosthenes' sentence and the corrupt *epeitoige*.
4. **44.9**: *pros tēs* lacks its noun, and the English supplies nothing.
5. **12.2–4**: the comparison of Demosthenes and Cicero runs across a lacuna, and the draft's "demonstrates" for *apodei…* is a guess.

## Recommendations

- GLAUx's markers (lemma "G") may be lacunae in other texts too: Aristotle's *Constitution of the Athenians* has twenty, which the reader now drops. Turning on `lacunae` there would print them, after checking each against the edition.
- A hand check of the automatic annotation would raise this text to the standard of Plato's.
