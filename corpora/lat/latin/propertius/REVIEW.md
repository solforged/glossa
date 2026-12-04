# Propertius, *Elegies* 1: review notes

The Latin is Lucian Mueller's Teubner text (1898), as Perseus transcribes it (`phi0620.phi001.perseus-lat3`, from the Latin Library), book 1: 22 poems, with the eighth printed as 8a and 8b, 705 lines. LASLA's annotation (`Propert1`) is aligned poem by poem, as for Catullus ([lib/translated.ts](../lib/translated.ts)).

[build.ts](build.ts) adapts both sources:

- LASLA cites the poems as `Poema_8a`, which the build reads as poem 8, and each half takes LASLA's lines within its own.
- The transcription drops "sol" from *solum* and *solus* six times, leaving "m" and "s". `TEXT_FIXES` restores Mueller's words: 1.7.11, 1.10.13, 1.12.13, 1.13.2, 1.18.24 and 1.18.30.
- It also omits the last line of 1.2 (1.2.32), which LASLA has. `UNPRINTED` allows for it, and a note gives its sense.

The English in [elegies-1.en.md](elegies-1.en.md) is a new AI-assisted prose draft with 38 rows, a poem or part of a long poem each. **No reader of Latin has reviewed it yet.**

Six translators drafted it, two reviewers checked every line against the Latin, and two auditors read it again. The review fixed, for example:

- 1.11.21 (may I have no care);
- 1.13.27 (nor has she let your past disdain return);
- 1.16 (the door speaks throughout, and quotes the lover's song at 17–44);
- 1.20.13–16 (Hercules wept beside the untamed Ascanius);
- 1.22.5–8 (the parenthesis on the Etruscan dust).

## Conventions

- Mueller moves lines from their manuscript order in several poems (1.8a, 1.11, 1.15, 1.16). The English follows his order without notes, since the rows show his Latin.
- Speeches (Cynthia's in 1.3, the door's in 1.16, the dead soldier's in 1.21) are in quotation marks.

## Check first

1. **The transpositions**: a reader comparing a modern text (Heyworth, Oxford, 2007) will find a different order.
2. **1.13.30** *una tribus*.
3. **1.11.21–22**: whose watchfulness.
4. **1.17.9–10, 1.17.28**: who *tu* is, and *parcite socio … litoribus*.
5. **1.20.51** *tuos monitus servabis amores*.

## Recommendations

- LASLA annotates all four books. Perseus has their Latin in this transcription, which would need the same "sol" check. Book 2 is next.
- Mueller's text is old, and a modern text (Heyworth's) would be a better base if one becomes available in a free edition.
- Fedeli's commentary on Book 1 (1980) would settle most of the doubts above.
