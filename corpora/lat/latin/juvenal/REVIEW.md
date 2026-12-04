# Juvenal, *Satire* 10: review notes

The Latin is G. G. Ramsay's Loeb text (1918), as Perseus transcribes it (`phi1276.phi001.perseus-lat2`, satire 10): 366 lines. LASLA's annotation (`JuvSatur`) is aligned to the satire as one passage, in the same way as the reader's other own translations ([lib/translated.ts](../lib/translated.ts)). Of the 2,362 words, 99.5% are annotated.

[build.ts](build.ts) adapts both sources:

- LASLA cites the satires as `Satura_10`, which the build reads as book 10.
- LASLA's damaged *quandoquidem* (146) is repaired from all sixteen satires.
- Two Perseus misprints are corrected in `TEXT_FIXES`: *centumque* for *contumque* (20) and *videnda* for *ridenda* (124).

The English in [satire-10.en.md](satire-10.en.md) is a new AI-assisted prose draft with 27 rows, each a paragraph of the poem. **No reader of Latin has reviewed it yet.**

Four translators drafted it, two reviewers checked every line against the Latin, and an auditor read it again. The review fixed, for example:

- 84–86 (the "Ajax" badly defended is Tiberius, not Sejanus);
- 180–181 (Xerxes, not the winds, rages with the scourge);
- 211–212 (the harpist Seleucus);
- 286–288 (Lentulus spared that torment);
- 313–318 (the adulterer and the matron).

## Conventions

- The famous phrases are rendered so they can be recognized: "bread and circuses" (81), "a sound mind in a sound body" (356).
- The crowd's gossip about Sejanus (67–89) is in quotation marks, one voice at a time.
- Two rows (90, 203) open where Perseus's punctuation runs on, at the start of a new English sentence.

## Check first

1. **84–88**: *Aiax ut male defensus*, and the gossip's voices.
2. **220–224**: the stock names (Oppia, Themison, Basilus, Hirrus, Maura, Hamillus). The note says only what the text supports.
3. **313–314** *astro Martis*: the note takes it as Mars caught in Vulcan's net.
4. **27** *geminata* and **32** *contrarius auctor*.
5. **222**: the verb supplied for Basilus.

## Recommendations

- LASLA annotates all sixteen satires, and Perseus has their Latin. Each could be added with this build by changing `SATIRE` into a list. Satire 3 (Rome) and Satire 1 (why write satire) are the natural companions.
- Courtney's commentary on Juvenal (1980) would settle most of the doubts above.
