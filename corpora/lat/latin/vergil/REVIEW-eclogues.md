# Vergil, *Eclogues*: review notes

The Latin is J. B. Greenough's text, as Perseus transcribes it (`phi0690.phi001.perseus-lat2`): ten eclogues, 830 lines. LASLA's annotation (`VergEclo`) is aligned an eclogue at a time ([lib/translated.ts](../lib/translated.ts)). Of the 5,631 words, 99.3% are annotated.

LASLA cites the poems as `Ecloga_N`, which [build.ts](build.ts) reads as books. Its refrain line 8.28a, which Greenough does not print, is read with 8.28. `ECLOGUE_FIXES` corrects five misprints of the transcription:

- 2.24 *Aracimtho* for *Aracyntho*;
- 7.3 *Trhyrsis* for *Thyrsis*;
- 8.5 *Illonis* for *Damonis*;
- 9.1, where Perseus drops the opening *Quo*;
- 9.39, a stray backtick.

The Eclogues sit in the Vergil collection beside the Aeneid, in a group of their own, also in the manuscript edition's contents ([app/src/manuscript/latin.ts](../../../app/src/manuscript/latin.ts)).

The English in [eclogues.en.md](eclogues.en.md) is a new AI-assisted prose draft with 63 rows, each a speech, an exchange or a paragraph of song. Speakers are named at each turn. **No reader of Latin has reviewed it yet.**

Five translators drafted it, three reviewers checked every line against the Latin, and two auditors read it again. The review fixed, for example, 1.72 *barbarus*, 3.3–4 (Neaera may prefer Menalcas), 6.24 *satis est potuisse videri*, 8.19–20 *testibus illis* and 8.66 *coniugis*.

## Conventions

- The refrains of Eclogue 8 are rendered the same way each time.
- Songs quoted within a speech, and the speeches within Silenus' song, are in single quotation marks.
- Perseus files 8.62–63, the poet's bridge to Alphesiboeus' song, under Damon. The English gives them no cue.

## Check first

1. **4.62–63** *cui non risere parentes*: the reading and the note.
2. **1.60** *in aequore*: "in the open sky" (Servius), or "on the plain".
3. **3.49–50** *vel qui venit ecce Palaemon*.
4. **2.18, 2.50** *vaccinia* and **4.19, 7.27** *baccar*: plants rendered by convention.
5. **8.66** *coniugis*: "my lover", where Daphnis is not her husband.

## Recommendations

- The *Georgics* are in LASLA (`VerGeor1–4`) and Perseus (`phi0690.phi002`). They need a work and its English, and the same build.
- Clausen's commentary on the *Eclogues* (Oxford, 1994) would settle most of the doubts above.
